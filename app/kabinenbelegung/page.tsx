import {APP_VERSION} from '@/components/club-header';
import {apiFetch as fetch,appPath} from '@/frontend/api';
'use client';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,DoorOpen,ExternalLink,RefreshCw,AlertTriangle,LoaderCircle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {CabinPlan} from '@/components/cabin-plan';
import type {CabinPlan as CabinData,CabinBooking} from '@/lib/cabin-allocation';
import {useAuth,can} from '@/frontend/auth';
import {EditBar,EditEntry,Sheet,OptionList,ReasonDialog,NoteField,useDayEditor,useEditOptions} from '@/components/day-edit';
import {clock} from '@/lib/training-plan';
import {sevenDays,shiftMatchDate,isMatchDate} from '@/lib/matches';
import '../platzbelegung/pitch.css';

type DayPlan={date:string;cabins:CabinData;warnings:string[];matchesRetrievedAt:string|null};
const label=(date:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'2-digit',month:'long',timeZone:'Europe/Berlin'}).format(new Date(date+'T12:00:00Z'));

export default function CabinPage(){
 const [day,setDay]=useState(()=>{const q=new URLSearchParams(window.location.search).get('date');return q&&isMatchDate(q)?q:sevenDays().from;});
 const [reload,setReload]=useState(0),[data,setData]=useState<DayPlan|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const current=data?.date===day?data:null;
 const {user}=useAuth();const mayEdit=can(user,'kabinen');
 const [editing,setEditing]=useState(()=>new URLSearchParams(window.location.search).get('bearbeiten')==='1');
 const [selected,setSelected]=useState<CabinBooking|null>(null),[dragging,setDragging]=useState<string|null>(null);
 const editor=useDayEditor('cabin',day,()=>{setSelected(null);setReload(v=>v+1);});
 const sheet=useEditOptions('cabin',day,selected?.team??null),drag=useEditOptions('cabin',day,dragging);
 const pitchEditor=useDayEditor('pitch',day,()=>{setSelected(null);setReload(v=>v+1);});
 const trainingId=selected&&selected.activities.length===1&&selected.activities[0]==='Training'?selected.sourceIds?.find(id=>!id.startsWith('match-')):undefined;
 const roomLabel=(id:unknown)=>sheet.options?.options.find(o=>o.id===id)?.label??drag.options?.options.find(o=>o.id===id)?.label??'';
 const pendingTitle=editor.pending?`${String(editor.pending.body.target)} → ${roomLabel(editor.pending.body.room)}`:'';
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');setData(null);
  (async()=>{try{
   const response=await fetch('/api/belegung?date='+day,{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw new Error('Cabin request failed');
   const result=await response.json() as DayPlan;
   if(!controller.signal.aborted)setData(result);
  }catch{if(!controller.signal.aborted)setError('Die Kabinenbelegung ist gerade nicht erreichbar. Bitte erneut laden.');}
  finally{if(!controller.signal.aborted)setLoading(false);}})();
  const interval=setInterval(()=>setReload(v=>v+1),300000);
  return()=>{controller.abort();clearInterval(interval);};
 },[day,reload]);
 const select=(value:string)=>{if(value!==day&&isMatchDate(value)){setDay(value);setData(null);setError('');}};
 const weekStart=shiftMatchDate(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));
 return <div className="app-shell pitch-app cabin-page"><header className="club-header"><div className="header-inner"><a className="club-brand" href={appPath('/')} aria-label="Zur Startseite"><img className="club-logo" src="https://www.vfl-ramsdorf.de/img/VfLRamsdorf.png" alt="VfL Ramsdorf"/><span className="club-name">RAMSDORF<small>Vereins-App</small></span></a><div className="header-actions"><span className="preview-badge">Version {APP_VERSION}</span><Button variant="ghost" size="icon" className="refresh" onClick={()=>setReload(v=>v+1)} disabled={loading} aria-label="Kabinenbelegung aktualisieren"><RefreshCw className={loading?'spin':''}/></Button></div></div></header>
 <main>
  <a href={appPath('/')} className="pitch-back"><ArrowLeft size={15}/> Übersicht</a>
  <div className="page-heading"><div><p className="eyebrow">Fußball / Umziehen & Ankommen</p><h1>Kabinenbelegung</h1><p className="intro">Kabinen für Training, Heimteams und Gäste.</p></div><span className="heading-symbol"><DoorOpen size={26}/></span></div>
  <div className="pitch-date-bar"><Button variant="outline" size="icon" aria-label="Kabinenbelegung vorheriger Tag" onClick={()=>select(shiftMatchDate(day,-1))}><ArrowLeft size={17}/></Button><label><CalendarDays size={17}/><input type="date" min="2000-01-01" max="2100-12-31" aria-label="Datum der Kabinenbelegung" value={day} onChange={e=>select(e.target.value)}/></label><Button variant="outline" size="icon" aria-label="Kabinenbelegung nächster Tag" onClick={()=>select(shiftMatchDate(day,1))}><ArrowRight size={17}/></Button><Button variant="outline" onClick={()=>select(sevenDays().from)}>Heute</Button></div>
  <div className="pitch-week" aria-label="Tag dieser Woche">{Array.from({length:7},(_,i)=>{const d=shiftMatchDate(weekStart,i);return <button key={d} onClick={()=>select(d)} aria-pressed={d===day} className={d===day?'active':''}><span>{['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</span><strong>{Number(d.slice(-2))}</strong></button>;})}</div>
  {mayEdit&&user&&(editing?<EditBar day={day} user={user} onDone={()=>{setEditing(false);setSelected(null);}}/>:<EditEntry user={user} label="Bearbeiten" onStart={()=>setEditing(true)}/>)}
  <div className="allocation-banner" aria-live="polite" aria-atomic="true">
   {loading&&<div className="pitch-notice neutral"><LoaderCircle className="spin" size={20}/><div><strong>Kabinen werden abgeglichen</strong><p>{label(day)} · Training und Heimspiele</p></div></div>}
   {error&&<div className="pitch-notice danger" role="alert"><AlertTriangle size={20}/><div><strong>Abgleich nicht möglich</strong><p>{error}</p><Button variant="outline" onClick={()=>setReload(v=>v+1)}>Erneut laden</Button></div></div>}
   {current&&<>
    {!!current.cabins.notes?.length&&<div className="pitch-notice warning"><AlertTriangle size={20}/><div><strong>Geänderte Kabinenbelegung</strong>{current.cabins.notes.map(n=><p key={n}>{n}</p>)}</div></div>}
    {current.cabins.conflicts.length>0&&<div className="pitch-notice warning"><AlertTriangle size={20}/><div><strong>Abstimmung nötig · {current.cabins.conflicts.length} {current.cabins.conflicts.length===1?'Zuordnung offen':'Zuordnungen offen'}</strong><p>Die betroffenen Mannschaften stehen unter „Noch ohne Kabine“.</p></div></div>}
    {!current.cabins.confirmed&&<div className="pitch-notice warning"><AlertTriangle size={20}/><div><strong>Vorläufiger Kabinenplan</strong><p>Der Spielabgleich ist unvollständig. Weitere Heim- und Gastteams können hinzukommen.</p></div></div>}
   </>}
  </div>
  {current&&<><CabinPlan plan={current.cabins} title={label(day)} edit={mayEdit&&editing?{onTap:b=>setSelected(b),dragging,onDragStart:t=>setDragging(t),onDragEnd:()=>setDragging(null),targets:drag.options?Object.fromEntries(drag.options.options.map(o=>[o.id,o])):null,
    onDrop:room=>{const team=dragging;setDragging(null);if(!team)return;const o=drag.options?.options.find(x=>x.id===room);if(o?.status==='current')return;void editor.send({target:team,action:'move',room});}}:undefined}/><p className="pitch-updated">{current.matchesRetrievedAt?'Spiele abgeglichen: '+new Date(current.matchesRetrievedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+' · ':''}Automatische Aktualisierung alle 5 Minuten bei geöffneter App.</p></>}
  {selected&&<Sheet title={selected.team} sub={`${selected.activities.join(' + ')} · ${clock(selected.start)}–${clock(selected.end)} · nur für ${label(day)}`} onClose={()=>setSelected(null)}>
   <h4>In Kabine verschieben</h4>
   {sheet.error&&<p className="de-error">{sheet.error}</p>}
   {!sheet.options&&!sheet.error&&<p className="de-sub"><LoaderCircle className="spin" size={15}/> Kabinen werden geprüft …</p>}
   {sheet.options&&<OptionList options={sheet.options.options} busy={editor.busy} onPick={o=>void editor.send({target:selected.team,action:'move',room:o.id})}
    describe={o=>o.status==='current'?(o.sharing?.length?'geteilt mit '+o.sharing.join(', '):'allein'):[o.sharing?.length?'teilt mit '+o.sharing.join(', '):'allein',o.moved?.length?'dafür wechselt: '+o.moved.slice(0,3).join('; ')+(o.moved.length>3?` und ${o.moved.length-3} weitere`:''):''].filter(Boolean).join(' · ')}/>}
   <h4>Notiz</h4><NoteField initial={selected.manual?.note??''} busy={editor.busy} onSave={note=>void editor.send({target:selected.team,action:'note',note})}/>
   <h4>Weitere Änderungen</h4>
   <div className="de-actions">
    {trainingId&&can(user,'plaetze')&&<button type="button" className="de-btn danger" disabled={pitchEditor.busy} onClick={()=>{if(window.confirm(`Training ${selected.team} am ${label(day)} absagen?`))void pitchEditor.send({target:trainingId,action:'cancel'});}}>⊘ Training fällt aus</button>}
    {trainingId&&can(user,'plaetze')&&<a className="de-btn" href={appPath(`/platzbelegung?date=${day}&bearbeiten=1`)}>🕒 Zeit / Platz ändern</a>}
    <button type="button" className="de-btn" disabled={editor.busy||!selected.manual} onClick={()=>void editor.reset(selected.team)}>↺ Zurücksetzen</button>
   </div>
   {(editor.error||pitchEditor.error)&&<p className="de-error" role="alert">{editor.error||pitchEditor.error}</p>}
  </Sheet>}
  {editor.pending&&<ReasonDialog issues={editor.pending.issues} title={pendingTitle} busy={editor.busy} onCancel={editor.cancelPending} onConfirm={r=>void editor.confirm(r)}/>}
  {!selected&&editor.error&&<p className="de-error" role="alert">{editor.error}</p>}
  <footer className="footer"><span>VfL Ramsdorf · Seit 1936</span><a href="https://www.vfl-ramsdorf.de/" target="_blank" rel="noopener noreferrer">Vereinswebsite <ExternalLink size={13}/></a></footer>
 </main></div>;
}
