<?php
declare(strict_types=1);
namespace Vfl;
/** Personal accounts with roles, start password, audit log and the idempotent schema upgrade. */
final class Accounts {
 public const ROLES=['admin'=>'Hauptadmin','plaetze'=>'Plätze','kabinen'=>'Kabinen','helfer'=>'Helferbörse'];
 public const MIN_PASSWORD=10;
 private static ?array $user=null;private static bool $loaded=false;

 /** Adds the v0.16 columns/tables once; existing admins become Hauptadmin. Safe to run repeatedly. */
 public static function migrate():void{
  $marker=App::storage().'/schema-v016.done';if(is_file($marker))return;
  $columns=array_column(DB::query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='vfl_admins'")->fetchAll(),'COLUMN_NAME');
  foreach(['display_name'=>"VARCHAR(80) NOT NULL DEFAULT ''",'roles'=>"VARCHAR(120) NOT NULL DEFAULT ''",'must_change'=>'TINYINT NOT NULL DEFAULT 0','active'=>'TINYINT NOT NULL DEFAULT 1'] as $c=>$def)
   if(!in_array($c,$columns,true))DB::query("ALTER TABLE vfl_admins ADD COLUMN $c $def");
  DB::query("UPDATE vfl_admins SET roles='admin' WHERE roles=''");
  DB::query("CREATE TABLE IF NOT EXISTS vfl_settings (name VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, value TEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  DB::query("CREATE TABLE IF NOT EXISTS vfl_overrides (id INT AUTO_INCREMENT PRIMARY KEY, day CHAR(10) CHARACTER SET ascii NOT NULL, kind VARCHAR(8) CHARACTER SET ascii NOT NULL, target VARCHAR(120) NOT NULL, data TEXT NOT NULL, reason TEXT NULL, created_by VARCHAR(80) NOT NULL, updated_at VARCHAR(32) NOT NULL, UNIQUE KEY day_target (day,kind,target)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  DB::query("CREATE TABLE IF NOT EXISTS vfl_audit (id INT AUTO_INCREMENT PRIMARY KEY, at VARCHAR(32) NOT NULL, username VARCHAR(80) NOT NULL, action VARCHAR(40) NOT NULL, details TEXT NOT NULL, INDEX at_idx (at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  @file_put_contents($marker,gmdate('c'));
 }
 private static function roles(string $value):array{return array_values(array_intersect(array_keys(self::ROLES),array_map('trim',explode(',',$value))));}
 /** The signed-in, active account (reloaded per request so deactivation takes effect immediately). */
 public static function current():?array{
  if(self::$loaded)return self::$user;self::$loaded=true;$name=App::admin();if(!$name)return null;
  try{self::migrate();$row=DB::query('SELECT * FROM vfl_admins WHERE username=?',[$name])->fetch();}catch(\Throwable $e){error_log('VfL accounts: '.$e->getMessage());return null;}
  if(!$row||!(int)$row['active']){unset($_SESSION['admin']);return null;}
  return self::$user=['username'=>$row['username'],'name'=>$row['display_name']!==''?$row['display_name']:$row['username'],'roles'=>self::roles($row['roles']),'mustChange'=>(bool)(int)$row['must_change']];
 }
 public static function reset():void{self::$loaded=false;self::$user=null;}
 /** Role check; the Hauptadmin may do everything. A pending password change blocks all rights. */
 public static function can(string $role):bool{$u=self::current();return $u&&!$u['mustChange']&&(in_array('admin',$u['roles'],true)||in_array($role,$u['roles'],true));}
 public static function require(string $role):array{
  $u=self::current();if(!$u)App::json(['error'=>'Bitte anmelden.'],401);
  if($u['mustChange'])App::json(['error'=>'Bitte zuerst ein eigenes Passwort festlegen.'],403);
  if(!self::can($role))App::json(['error'=>'Dafür fehlt die Berechtigung „'.self::ROLES[$role].'“.'],403);return $u;
 }
 public static function public(?array $u):?array{return $u?['username'=>$u['username'],'name'=>$u['name'],'roles'=>$u['roles'],'mustChange'=>$u['mustChange']]:null;}
 public static function log(string $action,string $details):void{
  try{$u=self::current();DB::query('INSERT INTO vfl_audit (at,username,action,details) VALUES (?,?,?,?)',[gmdate('c'),$u['username']??'system',$action,mb_substr($details,0,2000)]);}catch(\Throwable $e){error_log('VfL audit: '.$e->getMessage());}
 }
 private static function startHash():?string{$v=DB::query("SELECT value FROM vfl_settings WHERE name='start_password'")->fetchColumn();return $v===false?null:(string)$v;}
 public static function isStartPassword(string $password):bool{try{$h=self::startHash();return $h!==null&&password_verify($password,$h);}catch(\Throwable){return false;}}
 private static function text(mixed $v,int $max):?string{if(!is_string($v))return null;$v=trim(preg_replace('/\s+/u',' ',$v)??'');return $v!==''&&mb_strlen($v)<=$max?$v:null;}
 private static function account(array $row):array{return ['username'=>$row['username'],'name'=>$row['display_name'],'roles'=>self::roles($row['roles']),'active'=>(bool)(int)$row['active'],'mustChange'=>(bool)(int)$row['must_change'],'createdAt'=>$row['created_at']];}
 private static function activeAdmins(?string $except=null):int{$n=0;foreach(DB::query('SELECT username,roles,active FROM vfl_admins')->fetchAll() as $r)if((int)$r['active']&&in_array('admin',self::roles($r['roles']),true)&&$r['username']!==$except)$n++;return $n;}

 /** /api/konten – Hauptadmin only. */
 public static function handle(string $method):never{
  $me=self::require('admin');self::migrate();
  if($method==='GET'){$rows=DB::query('SELECT * FROM vfl_admins ORDER BY username')->fetchAll();App::json(['accounts'=>array_map([self::class,'account'],$rows),'roles'=>self::ROLES,'startPasswordSet'=>self::startHash()!==null,'minPassword'=>self::MIN_PASSWORD]);}
  App::mutation();$body=App::body();
  if($method==='PUT'){
   $pw=$body['startPassword']??null;if(!is_string($pw)||mb_strlen($pw)<self::MIN_PASSWORD||mb_strlen($pw)>200)App::json(['error'=>'Das Startpasswort braucht mindestens '.self::MIN_PASSWORD.' Zeichen.'],400);
   DB::query("INSERT INTO vfl_settings (name,value) VALUES ('start_password',?) ON DUPLICATE KEY UPDATE value=VALUES(value)",[password_hash($pw,PASSWORD_DEFAULT)]);
   self::log('startpasswort','Standard-Startpasswort geändert');App::json(['ok'=>true]);
  }
  $username=strtolower(trim((string)($body['username']??'')));
  if(!preg_match('/^[a-z0-9][a-z0-9._-]{2,39}$/D',$username))App::json(['error'=>'Benutzername: 3–40 Zeichen, nur Kleinbuchstaben, Ziffern, Punkt, Minus oder Unterstrich.'],400);
  $roles=null;if(array_key_exists('roles',$body)){if(!is_array($body['roles']))App::json(['error'=>'Ungültige Rollen.'],400);$roles=array_values(array_intersect(array_keys(self::ROLES),$body['roles']));if(!$roles)App::json(['error'=>'Bitte mindestens eine Rolle wählen.'],400);}
  if($method==='POST'){
   $name=self::text($body['name']??'',80);if(!$name)App::json(['error'=>'Bitte einen Namen angeben.'],400);if(!$roles)App::json(['error'=>'Bitte mindestens eine Rolle wählen.'],400);
   $hash=self::startHash();if(!$hash)App::json(['error'=>'Bitte zuerst das Standard-Startpasswort festlegen.'],409);
   try{DB::query('INSERT INTO vfl_admins (username,password_hash,created_at,display_name,roles,must_change,active) VALUES (?,?,?,?,?,1,1)',[$username,$hash,gmdate('c'),$name,implode(',',$roles)]);}
   catch(\PDOException $e){if($e->getCode()==='23000')App::json(['error'=>'Diesen Benutzernamen gibt es schon.'],409);throw $e;}
   self::log('konto-angelegt',"$username ($name) · Rollen: ".implode(', ',array_map(fn($r)=>self::ROLES[$r],$roles)));
   App::json(['account'=>self::account(DB::query('SELECT * FROM vfl_admins WHERE username=?',[$username])->fetch())],201);
  }
  if($method!=='PATCH')App::json(['error'=>'Methode nicht erlaubt.'],405);
  $row=DB::query('SELECT * FROM vfl_admins WHERE username=?',[$username])->fetch();if(!$row)App::json(['error'=>'Konto nicht gefunden.'],404);
  $changes=[];$set=[];$args=[];
  if(array_key_exists('name',$body)){$name=self::text($body['name'],80);if(!$name)App::json(['error'=>'Bitte einen Namen angeben.'],400);$set[]='display_name=?';$args[]=$name;$changes[]="Name: $name";}
  if($roles!==null){
   if(!in_array('admin',$roles,true)&&in_array('admin',self::roles($row['roles']),true)&&self::activeAdmins($username)===0)App::json(['error'=>'Es muss mindestens ein aktiver Hauptadmin bleiben.'],409);
   $set[]='roles=?';$args[]=implode(',',$roles);$changes[]='Rollen: '.implode(', ',array_map(fn($r)=>self::ROLES[$r],$roles));
  }
  if(array_key_exists('active',$body)){$active=(bool)$body['active'];
   if(!$active&&$username===$me['username'])App::json(['error'=>'Das eigene Konto kann nicht deaktiviert werden.'],409);
   if(!$active&&in_array('admin',self::roles($row['roles']),true)&&self::activeAdmins($username)===0)App::json(['error'=>'Es muss mindestens ein aktiver Hauptadmin bleiben.'],409);
   $set[]='active=?';$args[]=$active?1:0;$changes[]=$active?'aktiviert':'deaktiviert';}
  if(!empty($body['resetPassword'])){$hash=self::startHash();if(!$hash)App::json(['error'=>'Bitte zuerst das Standard-Startpasswort festlegen.'],409);$set[]='password_hash=?';$args[]=$hash;$set[]='must_change=1';$changes[]='auf Startpasswort zurückgesetzt';}
  if(!$set)App::json(['error'=>'Keine Änderung angegeben.'],400);
  DB::query('UPDATE vfl_admins SET '.implode(',',$set).' WHERE username=?',[...$args,$username]);
  self::log('konto-geaendert',"$username: ".implode('; ',$changes));
  App::json(['account'=>self::account(DB::query('SELECT * FROM vfl_admins WHERE username=?',[$username])->fetch())]);
 }
 /** /api/protokoll – Hauptadmin only, newest first. */
 public static function protocol():never{
  self::require('admin');$rows=DB::query('SELECT at,username,action,details FROM vfl_audit ORDER BY id DESC LIMIT 200')->fetchAll();App::json(['entries'=>$rows]);
 }
}
