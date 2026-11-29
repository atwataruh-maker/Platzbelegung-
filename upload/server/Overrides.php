<?php
declare(strict_types=1);
namespace Vfl;
/** Day-specific manual changes to the pitch and cabin plan ("Tagesänderungen"). */
final class Overrides {
 /** Field choices offered for moving a training (labels come from Planning::label). */
 public const FIELD_OPTIONS=['k1'=>['k1a','k1b'],'k2'=>['k2a','k2b'],'r1'=>['r1'],'r2'=>['r2'],'r3'=>['r3'],'r23'=>['r2','r3'],'corner'=>['corner'],'main1'=>['main1'],'main2'=>['main2']];
 private const KINDS=['pitch'=>'plaetze','cabin'=>'kabinen'];

 /** Saved changes of one day: ['pitch'=>[trainingId=>data], 'cabin'=>[team=>data]]. Never fails the public plan. */
 public static function load(string $day):array{
  $out=['pitch'=>[],'cabin'=>[]];
  try{Accounts::migrate();foreach(DB::query('SELECT kind,target,data,reason,created_by FROM vfl_overrides WHERE day=?',[$day])->fetchAll() as $r){
   $data=json_decode($r['data'],true);if(!is_array($data)||!isset($out[$r['kind']]))continue;$out[$r['kind']][$r['target']]=$data+['reason'=>$r['reason'],'by'=>$r['created_by']];
  }}catch(\Throwable $e){error_log('VfL overrides: '.$e->getMessage());}
  return $out;
 }
 /** Full day plan (pitches + cabins) including manual changes. */
 public static function plan(string $day,?array $schedule,?array $overrides=null):array{
  $o=$overrides??self::load($day);
  $a=Planning::allocate($day,$schedule,true,null,$o['pitch']);$a['cabins']=Cabins::allocate($a,$schedule,true,$o['cabin']);
  return $a;
 }
 private static function text(mixed $v,int $max):?string{if($v===null)return null;if(!is_string($v))return null;$v=trim(preg_replace('/\s+/u',' ',$v)??'');return $v===''?null:mb_substr($v,0,$max);}
 private static function minutes(mixed $v):?int{return is_string($v)&&preg_match('/^([01]\d|2[0-3]):([0-5]\d)$/D',$v,$m)?(int)$m[1]*60+(int)$m[2]:null;}
 /** Problems caused by one change: rule checks plus teams that lose their place compared to the plan without it. */
 private static function issues(string $day,?array $schedule,array $overrides,string $kind,string $target):array{
  $with=self::plan($day,$schedule,$overrides);$without=$overrides;unset($without[$kind][$target]);$before=self::plan($day,$schedule,$without);
  $issues=$kind==='pitch'?Planning::manualIssues($with,$target):Cabins::roomIssues($with['cabins'],$target,$day);
  $old=$kind==='pitch'?$before['conflicts']:$before['cabins']['conflicts'];$new=$kind==='pitch'?$with['conflicts']:$with['cabins']['conflicts'];
  foreach(array_diff($new,$old) as $c)$issues[]=$c;
  return ['issues'=>array_values(array_unique($issues)),'plan'=>$with,'before'=>$before];
 }
 private static function schedule(string $day):?array{try{return Matches::load($day,$day);}catch(\Throwable $e){error_log('VfL overrides schedule: '.$e->getMessage());return null;}}
 private static function trainingIds(string $day):array{return array_column(Planning::trainings($day),'team','id');}

 /** GET /api/aenderungen/optionen?date=&kind=&target= – choices with status for the edit sheet. */
 public static function options():never{
  $day=$_GET['date']??'';$kind=$_GET['kind']??'';$target=$_GET['target']??'';
  if(!is_string($day)||!Planning::validDate($day)||!is_string($kind)||!isset(self::KINDS[$kind])||!is_string($target)||$target===''||strlen($target)>120)App::json(['error'=>'Ungültige Anfrage.'],400);
  Accounts::require(self::KINDS[$kind]);session_write_close();
  $schedule=self::schedule($day);$saved=self::load($day);$current=self::plan($day,$schedule,$saved);$options=[];
  if($kind==='cabin'){
   $b=null;foreach($current['cabins']['bookings'] as $x)if($x['team']===$target){$b=$x;break;}if(!$b)App::json(['error'=>'Diese Mannschaft hat an diesem Tag keine Kabine.'],404);
   foreach(Cabins::ROOMS as $room){
    if($room===$b['room']){$options[]=['id'=>$room,'label'=>Cabins::name($room),'status'=>'current','issues'=>[],'sharing'=>$b['sharingWith']??[]];continue;}
    $try=$saved;$try['cabin'][$target]=['room'=>$room]+($saved['cabin'][$target]??[]);$try['cabin'][$target]['room']=$room;$r=self::issues($day,$schedule,$try,'cabin',$target);
    $nb=null;foreach($r['plan']['cabins']['bookings'] as $x)if($x['team']===$target){$nb=$x;break;}
    $was=array_column($r['before']['cabins']['bookings'],'room','team');$moved=[];
    foreach($r['plan']['cabins']['bookings'] as $x)if($x['team']!==$target&&isset($was[$x['team']])&&$was[$x['team']]!==$x['room'])$moved[]=$x['team'].' → '.($x['room']?Cabins::name($x['room']):'keine Kabine');
    $options[]=['id'=>$room,'label'=>Cabins::name($room),'status'=>$r['issues']?'issue':'ok','issues'=>$r['issues'],'sharing'=>$nb['sharingWith']??[],'moved'=>$moved];
   }
   App::json(['target'=>$target,'kind'=>$kind,'current'=>['room'=>$b['room'],'start'=>$b['start'],'end'=>$b['end'],'activities'=>$b['activities']],'saved'=>$saved['cabin'][$target]??null,'options'=>$options]);
  }
  $teams=self::trainingIds($day);if(!isset($teams[$target]))App::json(['error'=>'Dieses Training gibt es an diesem Tag nicht.'],404);
  $b=null;foreach($current['bookings'] as $x)if($x['id']===$target&&$x['kind']==='training'){$b=$x;break;}
  $cur=$b&&$b['segments']?array_values(array_unique(array_merge(...array_column($b['segments'],'fields')))):[];sort($cur);
  $start=$b&&$b['segments']?min(array_column($b['segments'],'start')):null;$end=$b&&$b['segments']?max(array_column($b['segments'],'end')):null;
  foreach(self::FIELD_OPTIONS as $id=>$fields){
   $sorted=$fields;sort($sorted);if($sorted===$cur){$options[]=['id'=>$id,'label'=>Planning::label($fields),'status'=>'current','issues'=>[],'displaced'=>[]];continue;}
   $try=$saved;$try['pitch'][$target]=array_replace($saved['pitch'][$target]??[],['fields'=>$fields]);unset($try['pitch'][$target]['cancel']);$r=self::issues($day,$schedule,$try,'pitch',$target);
   $moved=array_values(array_diff(array_column($r['plan']['changes'],'team'),array_column($r['before']['changes'],'team')));
   $options[]=['id'=>$id,'label'=>Planning::label($fields),'status'=>$r['issues']?'issue':'ok','issues'=>$r['issues'],'displaced'=>$moved];
  }
  App::json(['target'=>$target,'kind'=>$kind,'team'=>$teams[$target],'current'=>['fields'=>$cur,'start'=>$start===null?null:Planning::clock($start),'end'=>$end===null?null:Planning::clock($end),'cancelled'=>!$b],'saved'=>$saved['pitch'][$target]??null,'options'=>$options]);
 }

 /** POST (save) and DELETE (reset) /api/aenderungen. */
 public static function handle(string $method):never{
  if($method==='GET'){$day=$_GET['date']??'';if(!is_string($day)||!Planning::validDate($day))App::json(['error'=>'Ungültiges Datum.'],400);App::json(['changes'=>self::load($day)]);}
  App::mutation();$body=App::body();
  $day=$body['date']??'';$kind=$body['kind']??'';$target=$body['target']??'';
  if(!is_string($day)||!Planning::validDate($day)||!is_string($kind)||!isset(self::KINDS[$kind])||!is_string($target)||$target===''||strlen($target)>120)App::json(['error'=>'Ungültige Anfrage.'],400);
  $user=Accounts::require(self::KINDS[$kind]);session_write_close();
  if($kind==='pitch'&&!isset(self::trainingIds($day)[$target]))App::json(['error'=>'Dieses Training gibt es an diesem Tag nicht.'],404);
  $saved=self::load($day);$label=$kind==='pitch'?self::trainingIds($day)[$target]:$target;
  if($method==='DELETE'){
   DB::query('DELETE FROM vfl_overrides WHERE day=? AND kind=? AND target=?',[$day,$kind,$target]);
   Accounts::log('zurueckgesetzt',"$day · ".($kind==='pitch'?'Platz':'Kabine')." · $label");App::json(['ok'=>true]);
  }
  if($method!=='POST')App::json(['error'=>'Methode nicht erlaubt.'],405);
  $data=array_intersect_key($saved[$kind][$target]??[],array_flip(['fields','start','end','cancel','room','note']));$action=$body['action']??'';$log='';
  if($kind==='cabin'){
   if($action==='move'){$room=$body['room']??'';if(!in_array($room,Cabins::ROOMS,true))App::json(['error'=>'Unbekannte Kabine.'],400);$data['room']=$room;$log='Kabine → '.Cabins::name($room);}
   elseif($action!=='note')App::json(['error'=>'Unbekannte Änderung.'],400);
  }else{
   if($action==='move'){$id=$body['field']??'';if(!isset(self::FIELD_OPTIONS[$id]))App::json(['error'=>'Unbekannte Fläche.'],400);$data['fields']=self::FIELD_OPTIONS[$id];unset($data['cancel']);$log='Fläche → '.Planning::label($data['fields']);}
   elseif($action==='time'){$s=self::minutes($body['start']??null);$e=self::minutes($body['end']??null);if($s===null||$e===null||$s>=$e||$s<360)App::json(['error'=>'Bitte eine gültige Zeit angeben (Beginn vor Ende, ab 06:00).'],400);$data['start']=$s;$data['end']=$e;unset($data['cancel']);$log='Zeit → '.Planning::clock($s).'–'.Planning::clock($e);}
   elseif($action==='cancel'){$data=['cancel'=>true]+(isset($data['note'])?['note'=>$data['note']]:[]);$log='fällt aus';}
   elseif($action!=='note')App::json(['error'=>'Unbekannte Änderung.'],400);
  }
  if(array_key_exists('note',$body)){$note=self::text($body['note'],200);if($note===null)unset($data['note']);else $data['note']=$note;if($action==='note')$log='Notiz: '.($note??'entfernt');}
  if(!$data)App::json(['error'=>'Keine Änderung angegeben.'],400);
  $reason=self::text($body['reason']??null,300);$try=$saved;$try[$kind][$target]=$data;
  $issues=$action==='note'||!empty($data['cancel'])?[]:self::issues($day,self::schedule($day),$try,$kind,$target)['issues'];
  if($issues&&$reason===null)App::json(['error'=>'Diese Änderung verletzt eine Regel. Bitte einen Grund angeben.','issues'=>$issues],409);
  DB::query('INSERT INTO vfl_overrides (day,kind,target,data,reason,created_by,updated_at) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE data=VALUES(data),reason=VALUES(reason),created_by=VALUES(created_by),updated_at=VALUES(updated_at)',
   [$day,$kind,$target,json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$issues?$reason:($reason??null),$user['name'],gmdate('c')]);
  Accounts::log('tagesaenderung',"$day · ".($kind==='pitch'?'Platz':'Kabine')." · $label · $log".($issues?' · Regelverstoß: '.implode(' ',$issues).' · Grund: '.$reason:''));
  App::json(['ok'=>true,'issues'=>$issues]);
 }
}
