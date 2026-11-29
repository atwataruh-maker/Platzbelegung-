<?php
declare(strict_types=1);
namespace Vfl;
final class Auth {
 private static function state(array $extra=[]):never{Accounts::reset();$u=Accounts::current();App::json(['canManage'=>Accounts::can('helfer'),'username'=>$u['username']??null,'user'=>Accounts::public($u),'csrf'=>$_SESSION['csrf']]+$extra);}
 public static function handle(string $method):never{
  if($method==='GET')self::state();
  App::mutation();
  if($method==='DELETE'){$_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));self::state();}
  if($method==='PATCH')self::changePassword();
  if($method!=='POST')App::json(['error'=>'Methode nicht erlaubt.'],405);$body=App::body();$username=$body['username']??'';$password=$body['password']??'';
  if(!is_string($username)||!is_string($password)||strlen($username)>80||strlen($password)>1024)App::json(['error'=>'Ungültige Anmeldedaten.'],400);
  $username=strtolower(trim($username));$now=time();Accounts::migrate();DB::query('DELETE FROM vfl_login_limits WHERE expires < ?',[$now]);
  foreach([['ip:'.($_SERVER['REMOTE_ADDR']??'unknown'),10],['user:'.$username,30]] as [$key,$limit]){
   $bucket=hash('sha256',$key);DB::query('INSERT INTO vfl_login_limits (bucket,attempts,expires) VALUES (?,1,?) ON DUPLICATE KEY UPDATE attempts=attempts+1',[$bucket,$now+900]);
   $count=DB::query('SELECT attempts FROM vfl_login_limits WHERE bucket=?',[$bucket])->fetchColumn();if($count>$limit){header('Retry-After: 900');App::json(['error'=>'Zu viele Anmeldeversuche. Bitte in 15 Minuten erneut versuchen.'],429);}
  }
  $user=DB::query('SELECT * FROM vfl_admins WHERE username=?',[$username])->fetch();
  $valid=password_verify($password,$user['password_hash']??'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.');
  if(!$user||!$valid)App::json(['error'=>'Benutzername oder Passwort ist falsch.'],401);
  if(!(int)$user['active'])App::json(['error'=>'Dieses Konto ist deaktiviert. Bitte beim Hauptadmin melden.'],403);
  if(password_needs_rehash($user['password_hash'],PASSWORD_DEFAULT))DB::query('UPDATE vfl_admins SET password_hash=? WHERE username=?',[password_hash($password,PASSWORD_DEFAULT),$username]);
  session_regenerate_id(true);$_SESSION['admin']=$username;$_SESSION['last_seen']=time();$_SESSION['csrf']=bin2hex(random_bytes(32));
  Accounts::log('anmeldung',$username);self::state();
 }
 /** Own password; required after the first sign-in with the start password. */
 private static function changePassword():never{
  $u=Accounts::current();if(!$u)App::json(['error'=>'Bitte anmelden.'],401);$body=App::body();
  $current=$body['currentPassword']??null;$new=$body['newPassword']??null;
  if(!is_string($current)||!is_string($new)||strlen($current)>1024||strlen($new)>200)App::json(['error'=>'Ungültige Eingaben.'],400);
  $row=DB::query('SELECT password_hash FROM vfl_admins WHERE username=?',[$u['username']])->fetch();
  if(!$row||!password_verify($current,$row['password_hash']))App::json(['error'=>'Das bisherige Passwort stimmt nicht.'],401);
  if(mb_strlen($new)<Accounts::MIN_PASSWORD)App::json(['error'=>'Das neue Passwort braucht mindestens '.Accounts::MIN_PASSWORD.' Zeichen.'],400);
  if($new===$current||Accounts::isStartPassword($new))App::json(['error'=>'Bitte ein eigenes, neues Passwort wählen (nicht das Startpasswort).'],400);
  DB::query('UPDATE vfl_admins SET password_hash=?, must_change=0 WHERE username=?',[password_hash($new,PASSWORD_DEFAULT),$u['username']]);
  session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));Accounts::log('passwort','eigenes Passwort geändert');self::state(['passwordChanged'=>true]);
 }
}
