import {APP_VERSION} from '@/components/club-header';
import {apiFetch as fetch,appPath} from '@/frontend/api';
'use client';
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import type React from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,Check,ExternalLink,RefreshCw,AlertTriangle,LoaderCircle,MapPin,ArrowRightLeft,Shield,CalendarX,Building2,Pencil} from 'lucide-react';
import {usePublicData} from '@/hooks/use-public-data';
import {hallDay,germanDate,type HallPlan} from '@/lib/hall-plan';
import {useAuth,can} from '@/frontend/auth';
import {EditBar,EditEntry,Sheet,OptionList,ReasonDialog,NoteField,ManualBadge,useDayEditor,useEditOptions,type EditOption} from '@/components/day-edit';
import {Button} from '@/components/ui/button';
import {UpcomingMatches} from '@/components/upcoming-matches';
import {sevenDays,shiftMatchDate,isMatchDate} from '@/lib/matches';
import {SOURCE,PLAN_LABEL} from '@/lib/plan';
import {clock,fieldLabel,type Field} from '@/lib/training-plan';
import type {Allocation,Booking} from '@/lib/pitch-allocation';
import {laneEntries,turfLayout} from '@/lib/pitch-layout';
type SourceState={state:'verified';origin:'upload';checkedAt:string};
import './pitch.css';
type DayPlan=Allocation&{source:SourceState;season:string;matchesRetrievedAt:string|null};
const label=(date:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'2-digit',month:'long',timeZone:'Europe/Berlin'}).format(new Date(date+'T12:00:00Z'));
const fields:{title:string;className:string;lanes:{title:string;fields:Field[]}[]}[]=[
 {title:'Kunstrasen',className:'turf',lanes:[{title:'KuRa 1 · Vorne',fields:['k1a','k1b']},{title:'KuRa 2 · Hinten',fields:['k2a','k2b']}]},
 {title:'Trainingsrasen',className:'grass',lanes:[{title:'1/3 · Großspielform',fields:['r1']},{title:'2/3',fields:['r2']},{title:'3/3',fields:['r3']},{title:'Reserve-Ecke',fields:['corner']}]},
 {title:'Hauptplatz',className:'main-pitch',lanes:[{title:'Hälfte 1',fields:['main1']},{title:'Hälfte 2',fields:['main2']}]}];
function PitchTeamLogo({src}:{src?:string}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[src]);
 return <span className="pitch-team-logo">{src&&!failed?<img src={src} alt="" width="22" height="22" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<Shield size={16} aria-hidden="true"/>}</span>;
}
/** Option ids of the server (Overrides::FIELD_OPTIONS) by lane fields. */
const OPTION_FOR:Record<string,string>={'k1a,k1b':'k1','k2a,k2b':'k2','r1':'r1','r2':'r2','r3':'r3','corner':'corner','main1':'main1','main2':'main2'};
type PitchEdit={onTap:(b:Booking)=>void;dragging:string|null;onDragStart:(id:string)=>void;onDragEnd:()=>void;onDrop:(option:string)=>void;targets:Record<string,EditOption>|null};
function DropOverlay({lanes,edit,columns}:{lanes:{title:string;fields:Field[]}[];edit:PitchEdit;columns:number}){
 return <div className="de-lane-drops" style={{gridTemplateColumns:`repeat(${columns},minmax(0,1fr))`}}>{lanes.map(l=>{const id=OPTION_FOR[l.fields.join(',')];const t=edit.targets?.[id];
  return <div key={l.title} className={'de-lane-drop'+(t?(t.status==='current'?' current':t.status==='ok'?' de-drop-ok':' de-drop-issue'):'')} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();edit.onDrop(id);}}>
   <b>{l.title}</b><small>{!t?'wird geprüft …':t.status==='current'?'aktuell':t.status==='ok'?'✓ '+(t.displaced?.length?'dafür weichen aus: '+t.displaced.join(', '):'frei'):'✕ '+t.issues[0]}</small></div>;})}</div>;
}
function BookingCard({booking,style,wide=false,edit}:{booking:Booking;style?:CSSProperties;wide?:boolean;edit?:PitchEdit}){
 const editable=!!edit&&booking.kind==='training'&&booking.segments.length>0;
 const min=Math.min(...booking.segments.map(s=>s.start)),max=Math.max(...booking.segments.map(s=>s.end));
 return <li style={style} data-wide={wide||undefined} className={'pitch-booking '+booking.kind+(booking.moved||booking.manual?.action==='move'?' relocated':'')+(editable?' de-editable':'')+(editable&&edit?.dragging===booking.id?' de-dragging':'')}
  {...(editable&&edit?{role:'button',tabIndex:0,'aria-label':booking.title+' bearbeiten',draggable:true,onClick:()=>edit.onTap(booking),onKeyDown:(e:React.KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit.onTap(booking);}},onDragStart:(e:React.DragEvent)=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',booking.id);edit.onDragStart(booking.id);},onDragEnd:()=>edit.onDragEnd()}:{})}>
  <div className="booking-top"><time>{clock(min)}–{clock(max)}</time><span>{booking.kind==='match'?(wide?'Spiel · beide Hälften':'Spiel'):booking.kind==='reserve'?'Reserve':booking.manual?.action==='move'?'Manuell':booking.moved?'Verschoben':'Training'}</span></div>
  {booking.kind==='match'&&(booking.clubTeams?.length||booking.category)&&<p className="pitch-match-team"><b>{booking.clubTeams?.length?booking.clubTeams.join(' & '):booking.category}</b>{booking.clubTeams?.length&&booking.category?<small> · {booking.category}</small>:null}</p>}
  {booking.kind==='match'&&booking.teams?<div className="pitch-match-teams" aria-label={booking.title}>
   <div><PitchTeamLogo src={booking.teams.homeLogo}/><strong>{booking.teams.home}</strong></div><span className="pitch-versus" aria-hidden="true">vs.</span><div><PitchTeamLogo src={booking.teams.awayLogo}/><strong>{booking.teams.away}</strong></div>
  </div>:<strong>{booking.title}</strong>}
  {booking.kind==='match'&&<p>Anstoß {booking.kickoff} · inkl. Zeitpuffer</p>}
  {booking.kind==='reserve'&&<p>Für zusätzliche Heimspiele vorgesehen</p>}
  {booking.segments.map((s,i)=><p key={i} className="booking-area">{booking.segments.length>1?`${clock(s.start)}–${clock(s.end)} · `:''}{fieldLabel(s.fields)}</p>)}
  {booking.moved&&<p className="booking-change"><ArrowRightLeft size={13}/> Zuvor: {[...new Set(booking.original?.map(s=>fieldLabel(s.fields)))].join(' / ')}</p>}
  {booking.manual&&<ManualBadge manual={booking.manual}/>}
  {booking.url&&<a href={booking.url} target="_blank" rel="noopener noreferrer">Spieldetails <ExternalLink size={12}/></a>}
 </li>;
}
function HallView({day,label,children}:{day:string;label:string;children:ReactNode}){
 const {data:plan,error,loading,retry}=usePublicData<HallPlan>('/api/halle');
 const hall=hallDay(plan,day);
 return <section className="pitch-section hall-section" aria-labelledby="hall-title">
  <div className="pitch-section-heading"><div><p className="eyebrow">Hallenzeiten</p><h2 id="hall-title">{label}</h2></div>{hall.active&&<span>{hall.teams} {hall.teams===1?'Training':'Trainings'}</span>}</div>
  {children}
  {loading&&!plan&&<div className="pitch-skeleton" role="status">Hallenplan wird geladen …</div>}
  {error&&!plan&&<div className="pitch-notice danger" role="alert"><AlertTriangle size={20}/><div><strong>Hallenplan nicht erreichbar</strong><Button variant="outline" onClick={retry}>Erneut laden</Button></div></div>}
  {plan&&<>
   <div className="pitch-source-note current"><Check size={17}/><p><strong>{plan.title}</strong><span>Gilt vom {germanDate(plan.validFrom)} bis {germanDate(plan.validTo)}. Ergänzend zum Platzplan; die Platzbelegung bleibt unverändert.</span></p></div>
   {!hall.active?<p className="pitch-empty hall-off">An diesem Tag gilt kein Hallenplan.</p>:<>
    <div className="pitch-legend"><span className="legend-training">Training</span><span className="legend-free">Freie Fußball-Hallenzeit</span></div>
    <div className="cabin-grid hall-grid">{hall.halls.map(h=><section key={h.id} className="cabin-room" aria-label={h.name}>
     <header><Building2 size={21}/><div><h3>{h.name}</h3>{h.venue&&<p>{h.venue}</p>}</div></header>
     {h.slots.length?<ul>{h.slots.map(s=><li key={s.start+s.hall} className={'hall-slot'+(s.team?'':' free')}>
      <div className="cabin-time"><time>{s.start}–{s.end}</time><span>{s.team?'Training':'frei'}</span></div>
      <strong>{s.team??'Freie Fußball-Hallenzeit'}</strong>
     </li>)}</ul>:<p className="pitch-empty">Keine Fußball-Hallenzeit</p>}
    </section>)}</div>
   </>}
  </>}
 </section>;
}
export default function PitchPage(){
 const [date,setDate]=useState<string|null>(()=>{const q=new URLSearchParams(window.location.search).get('date');return q&&isMatchDate(q)?q:sevenDays().from;});
 const [reload,setReload]=useState(0),[data,setData]=useState<DayPlan|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const today=sevenDays().from,day=date??today;
 const current=data?.date===day?data:null;
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');setData(null);
  (async()=>{try{
   const response=await fetch('/api/belegung?date='+day,{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw new Error('Belegung konnte nicht geladen werden.');
   const result=await response.json() as DayPlan;
   if(!controller.signal.aborted)setData(result);
  }catch{if(!controller.signal.aborted)setError('Die Belegung ist gerade nicht erreichbar. Bitte erneut laden.');}
  finally{if(!controller.signal.aborted)setLoading(false);}})();
  const interval=setInterval(()=>setReload(v=>v+1),300000);
  return()=>{controller.abort();clearInterval(interval);};
 },[day,reload]);
 const select=(value:string|null)=>{if(value!==date){setDate(value);if((value??today)!==day){setData(null);setError('');}}};
 const weekStart=shiftMatchDate(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));
 const [view,setView]=useState<'plaetze'|'halle'>(()=>new URLSearchParams(window.location.search).get('ansicht')==='halle'?'halle':'plaetze');
 const trainings=current?.bookings.filter(b=>b.kind==='training')??[];
 const {user}=useAuth();const mayEdit=can(user,'plaetze');
 const [editing,setEditing]=useState(()=>new URLSearchParams(window.location.search).get('bearbeiten')==='1');
 const [selected,setSelected]=useState<Booking|null>(null),[dragging,setDragging]=useState<string|null>(null);
 const editor=useDayEditor('pitch',day,()=>{setSelected(null);setReload(v=>v+1);});
 const sheet=useEditOptions('pitch',day,selected?.id??null),drag=useEditOptions('pitch',day,dragging);
 const optionLabel=(id:unknown)=>sheet.options?.options.find(o=>o.id===id)?.label??drag.options?.options.find(o=>o.id===id)?.label??'';
 const pendingBooking=editor.pending?current?.bookings.find(b=>b.id===editor.pending?.body.target):null;
 const pendingTitle=editor.pending?`${pendingBooking?.title??String(editor.pending.body.target)} → ${editor.pending.body.action==='time'?`${String(editor.pending.body.start)}–${String(editor.pending.body.end)} Uhr`:optionLabel(editor.pending.body.field)}`:'';
 const pitchEdit:PitchEdit|undefined=mayEdit&&editing&&view==='plaetze'?{onTap:b=>setSelected(b),dragging,onDragStart:id=>setDragging(id),onDragEnd:()=>setDragging(null),targets:drag.options?Object.fromEntries(drag.options.options.map(o=>[o.id,o])):null,
  onDrop:option=>{const id=dragging;setDragging(null);if(!id||!option)return;if(drag.options?.options.find(o=>o.id===option)?.status==='current')return;void editor.send({target:id,action:'move',field:option});}}:undefined;
 const [timeStart,setTimeStart]=useState(''),[timeEnd,setTimeEnd]=useState('');
 useEffect(()=>{if(selected&&selected.segments.length){setTimeStart(clock(Math.min(...selected.segments.map(s=>s.start))));setTimeEnd(clock(Math.max(...selected.segments.map(s=>s.end))));}},[selected]);
 const switchView=(v:'plaetze'|'halle')=>{setView(v);const q=new URLSearchParams(window.location.search);if(v==='halle')q.set('ansicht','halle');else q.delete('ansicht');history.replaceState(null,'',window.location.pathname+(q.size?'?'+q:''));};
 const dateControls=<>
   <div className="pitch-date-bar"><Button variant="outline" size="icon" aria-label="Vorheriger Tag" onClick={()=>select(shiftMatchDate(day,-1))}><ArrowLeft size={17}/></Button><label><CalendarDays size={17}/><input type="date" min="2000-01-01" max="2100-12-31" aria-label="Datum" value={day} onChange={e=>{if(isMatchDate(e.target.value))select(e.target.value);}}/></label><Button variant="outline" size="icon" aria-label="Nächster Tag" onClick={()=>select(shiftMatchDate(day,1))}><ArrowRight size={17}/></Button><Button variant="outline" onClick={()=>select(today)}>Heute</Button></div>
   <div className="pitch-week" aria-label="Tag dieser Woche">{Array.from({length:7},(_,i)=>{const d=shiftMatchDate(weekStart,i);return <button key={d} onClick={()=>select(d)} aria-pressed={d===day} className={d===day?'active':''}><span>{['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</span><strong>{Number(d.slice(-2))}</strong></button>;})}</div>
 </>;
 return <div className="app-shell pitch-app"><header className="club-header"><div className="header-inner"><a className="club-brand" href={appPath('/')} aria-label="Zur Startseite"><img className="club-logo" src="https://www.vfl-ramsdorf.de/img/VfLRamsdorf.png" alt="VfL Ramsdorf"/><span className="club-name">RAMSDORF<small>Vereins-App</small></span></a><div className="header-actions"><span className="preview-badge">Version {APP_VERSION}</span><Button variant="ghost" size="icon" className="refresh" onClick={()=>setReload(v=>v+1)} disabled={loading} aria-label="Belegung und Spiele aktualisieren"><RefreshCw className={loading?'spin':''}/></Button></div></div></header>
 <main>
  <a href={appPath('/')} className="pitch-back"><ArrowLeft size={15}/> Übersicht</a>
  <div className="page-heading"><div><p className="eyebrow">Fußball / Plätze & Training</p><h1>Platzbelegung</h1><p className="intro">Ein Tag. Alle Plätze. Änderungen im Blick.</p></div><span className="heading-symbol"><MapPin size={26}/></span></div>
  <nav className="pitch-view-switch" aria-label="Ansicht"><button type="button" aria-pressed={view==='plaetze'} onClick={()=>switchView('plaetze')}>Plätze</button><button type="button" aria-pressed={view==='halle'} onClick={()=>switchView('halle')}>Halle</button></nav>
  {view==='plaetze'&&mayEdit&&user&&(editing?<EditBar day={day} user={user} onDone={()=>{setEditing(false);setSelected(null);}}/>:<EditEntry user={user} label="Bearbeiten" onStart={()=>setEditing(true)}/>)}
  {view==='halle'?<HallView day={day} label={label(day)}>{dateControls}</HallView>:<>
  <div className="allocation-banner" aria-live="polite" aria-atomic="true">
   {loading&&<div className="pitch-notice neutral"><LoaderCircle className="spin" size={20}/><div><strong>Belegung wird abgeglichen</strong><p>Trainingsplan und Heimspiele für {label(day)}</p></div></div>}
   {error&&<div className="pitch-notice danger" role="alert"><AlertTriangle size={20}/><div><strong>Abgleich nicht möglich</strong><p>{error}</p><Button variant="outline" onClick={()=>setReload(v=>v+1)}>Erneut laden</Button></div></div>}
   {current&&<>
    {(current.manual??[]).length>0&&<div className="pitch-notice changed"><Pencil size={20}/><div><strong>{current.manual!.length===1?'Manuelle Änderung':`${current.manual!.length} manuelle Änderungen`} · {label(day)}</strong><ul>{current.manual!.map(m=><li key={m.team}><b>{m.team} · {m.action==='move'&&m.newTime?m.newTime:m.time}</b><span>{m.action==='cancel'?'fällt aus':m.action==='move'?<>{m.from} <ArrowRight size={13}/> {m.to}</>:'Notiz'}</span><small>{[m.note,m.reason?'Grund: '+m.reason:'',m.by?'von '+m.by:''].filter(Boolean).join(' · ')}</small>
     {pitchEdit&&m.action==='cancel'&&<button type="button" className="de-btn" onClick={()=>{const c=current.cancelled.find(x=>x.manual&&x.team===m.team);if(c?.id)void editor.reset(c.id);}}>↺ Zurücksetzen</button>}</li>)}</ul></div></div>}
    {current.changes.length>0&&<div className="pitch-notice changed"><ArrowRightLeft size={22}/><div><strong>{current.changes.length===1?'Training verschoben':`${current.changes.length} Trainings verschoben`} · {label(day)}</strong><ul>{current.changes.map(c=><li key={c.team}><b>{c.team} · {c.time}</b><span>{c.from} <ArrowRight size={13}/> {c.to}</span><small>{c.reason}</small></li>)}</ul></div></div>}
    {(current.cancelled??[]).length>0&&<div className="pitch-notice changed"><CalendarX size={22}/><div><strong>{current.cancelled.length===1?'Training entfällt':`${current.cancelled.length} Trainings entfallen`} · Spieltag</strong><ul>{current.cancelled.map(c=><li key={c.team}><b>{c.team} · {c.time}</b><span>{c.from}</span><small>{c.reason}</small></li>)}</ul></div></div>}
    {current.conflicts.length>0&&<div className="pitch-notice danger"><AlertTriangle size={22}/><div><strong>Abstimmung nötig · {label(day)}</strong><ul>{current.conflicts.map(c=><li key={c}>{c}</li>)}</ul></div></div>}
    {current.warnings.length>0&&<div className="pitch-notice warning"><AlertTriangle size={20}/><div><strong>{current.automatic?'Hinweise zum Abgleich':'Automatik eingeschränkt'}</strong>{current.warnings.map(w=><p key={w}>{w}</p>)}</div></div>}
    {current.automatic&&!current.changes.length&&!(current.cancelled??[]).length&&!current.conflicts.length&&<div className="pitch-notice success"><Check size={20}/><div><strong>Keine Verschiebung erforderlich</strong><p>{label(day)} · Im hinterlegten Plan keine Überschneidung mit Heimspielen.</p></div></div>}
   </>}
  </div>
  <UpcomingMatches selectedDate={date} onDateChange={select} refreshKey={reload} onRefresh={()=>setReload(v=>v+1)}/>
  <section className="pitch-section" aria-labelledby="pitch-title">
   <div className="pitch-section-heading"><div><p className="eyebrow">Dein Tagesplan</p><h2 id="pitch-title">{label(day)}</h2></div><span>{trainings.length} Trainings</span></div>
   {dateControls}
   <div className="pitch-source-note current"><Check size={17}/><p><strong>{PLAN_LABEL}</strong><span>Grundlage: der bereitgestellte Belegungsplan. Heimspiele und daraus entstehende Platzwechsel werden automatisch ergänzt.</span></p><a href={appPath(SOURCE)} target="_blank" rel="noopener noreferrer" aria-label="Original-PDF öffnen"><ExternalLink size={18}/></a></div>
   {current&&!current.automatic&&<p className="pitch-paused">Grundplan ohne automatische Verschiebung. Gezeigte Spiele und Trainings können sich überschneiden; Flächen sind nicht als frei bestätigt.</p>}
   {loading&&<div className="pitch-skeleton" role="status">Platzübersicht wird geladen …</div>}
   {current&&<><div className="pitch-legend"><span className="legend-training">Training</span><span className="legend-match">Spiel</span><span className="legend-moved">Verschoben</span><span className="legend-reserve">Spielreserve</span></div>
   {fields.map(group=><section key={group.title} className={'pitch-ground '+group.className+(pitchEdit?.dragging?' de-drop-host':'')}>{pitchEdit?.dragging&&<DropOverlay lanes={group.lanes} edit={pitchEdit} columns={2}/>}<div className="pitch-ground-title"><span className="pitch-mini" aria-hidden="true"/><h3>{group.title}</h3><small>{group.className==='main-pitch'?'2 Hälften · Ausweichtraining':group.className==='turf'?'2 Hälften':'3 Bereiche + Reserve'}</small></div>{group.className!=='grass'?<div className="turf-board"><div className="turf-headings">{group.lanes.map(lane=><h4 key={lane.title}>{lane.title}</h4>)}</div>{turfLayout(current.bookings,[group.lanes[0].fields,group.lanes[1].fields]).length?<ul className="turf-bookings">{turfLayout(current.bookings,[group.lanes[0].fields,group.lanes[1].fields]).map(entry=><BookingCard key={entry.key} booking={entry.booking} wide={entry.span===2} edit={pitchEdit} style={{gridColumn:`${entry.column} / span ${entry.span}`,gridRow:entry.row}}/>)}</ul>:<p className="pitch-empty">Keine Belegung im hinterlegten Plan</p>}</div>:<div className="pitch-lanes">{group.lanes.map(lane=>{const entries=laneEntries(current.bookings,lane.fields);return <div className="pitch-lane" key={lane.title}><h4>{lane.title}</h4>{entries.length?<ul>{entries.map(b=><BookingCard key={b.id} booking={b} edit={pitchEdit}/>)}</ul>:<p className="pitch-empty">Keine Belegung im hinterlegten Plan</p>}</div>;})}</div>}</section>)}
   {!!trainings.filter(b=>!b.segments.length).length&&<div className="pitch-unassigned"><h3>Noch ohne Ausweichfläche</h3>{trainings.filter(b=>!b.segments.length).map(b=><p key={b.id}><strong>{b.title}</strong> · {b.original&&clock(b.original[0].start)} – bitte mit der Platzkoordination abstimmen.</p>)}</div>}
   <p className="pitch-updated">Plan übernommen: {new Date(current.source.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})}{current.matchesRetrievedAt?' · Spiele: '+new Date(current.matchesRetrievedAt).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}):''} · Automatischer Abgleich alle 5 Minuten bei geöffneter App.</p>
   </>}
  </section>
  <details className="pitch-rules"><summary>So werden die Plätze verteilt</summary><div><p><strong>Spiele haben Vorrang.</strong> G–E-Jugend: eine Kunstrasenhälfte. D–A-Jugend: beide Hälften. 1.–3. Herren: Hauptplatz. Andere bekannte Erwachsenenteams: kompletter Kunstrasen. Auswärtsspiele und abgesagte Spiele belegen keinen Platz.</p><p><strong>Trainingszeiten bleiben gleich.</strong> Zuerst bleibt jede konfliktfreie Einheit auf ihrer Fläche. Betroffene Teams wechseln für die gesamte Einheit. Kleinfeldteams können auf einen Rasenteil oder die Reserve-Ecke ausweichen. Größere Teams bekommen die Großspielform auf Rasen 1/3, Rasen 2/3 und 3/3 zusammen oder eine Kunstrasenhälfte. Für verschobenes Training wird kein kompletter Kunstrasen vergeben. Die 1. Herren und alle Jugendmannschaften können als letzte Option eine Hauptplatzhälfte nutzen; dort sind maximal zwei Trainings gleichzeitig möglich. Spiele blockieren beide Hauptplatzhälften. Die Raseneinteilung folgt weiterhin der PDF.</p><p><strong>Zeitannahmen für Spiele:</strong> 30 Minuten vorher zum Aufwärmen, 15 Minuten Halbzeit und 15 Minuten anschließend. Angenommene Spielzeit: G 60, F 40, E 50, D 60, C 70, B 80, A und Erwachsene 90 Minuten. Das sind Planungsvorgaben; Verlängerungen und tatsächliche Endzeiten sind nicht bekannt. Spielfeste und fehlende Zeiten erfordern Abstimmung.</p><p><strong>Quelle & Saison:</strong> Der bereitgestellte Sommerplan ersetzt den früheren Website-Plan. Er wiederholt sich wöchentlich bis zum nächsten Planwechsel; ein Winterplan ist nicht hinterlegt. SF Nordvelen ist entsprechend „ab Okt.“ ab Oktober 2026 berücksichtigt. Gemeinsame Gruppen und Spielreserven sind aus der PDF übernommen. Ferien, Platzsperren und kurzfristige Trainingsausfälle sind darin nicht abgebildet.</p><p>Bei einem neuen Saisonplan muss die neue PDF übernommen werden. Wenn Spieldaten fehlen, unvollständig oder veraltet sind, pausiert die automatische Verschiebung. Hinweise erscheinen im Banner. Vorläufige Ansetzungen werden mit Hinweis vorsorglich eingeplant. Die Berechnung gilt für diese App; sie ändert keine Vereins- oder FUSSBALL.DE-Buchung.</p><a href={appPath(SOURCE)} target="_blank" rel="noopener noreferrer">Originalplan ansehen <ExternalLink size={14}/></a></div></details>
  </>}
  {selected&&<Sheet title={selected.title} sub={`${clock(Math.min(...selected.segments.map(s=>s.start)))}–${clock(Math.max(...selected.segments.map(s=>s.end)))} · ${[...new Set(selected.segments.map(s=>fieldLabel(s.fields)))].join(' / ')} · nur für ${label(day)}`} onClose={()=>setSelected(null)}>
   <h4>Auf andere Fläche verschieben</h4>
   {sheet.error&&<p className="de-error">{sheet.error}</p>}
   {!sheet.options&&!sheet.error&&<p className="de-sub"><LoaderCircle className="spin" size={15}/> Flächen werden geprüft …</p>}
   {sheet.options&&<OptionList options={sheet.options.options} busy={editor.busy} onPick={o=>void editor.send({target:selected.id,action:'move',field:o.id})} describe={o=>o.status==='current'?'aktuelle Fläche':o.displaced?.length?'dafür weichen aus: '+o.displaced.join(', '):'frei'}/>}
   <h4>Zeit nur für diesen Tag ändern</h4>
   <div className="de-time"><label>Beginn<input type="time" value={timeStart} onChange={e=>setTimeStart(e.target.value)}/></label><label>Ende<input type="time" value={timeEnd} onChange={e=>setTimeEnd(e.target.value)}/></label><button type="button" className="de-btn" disabled={editor.busy} onClick={()=>void editor.send({target:selected.id,action:'time',start:timeStart,end:timeEnd})}>Speichern</button></div>
   <h4>Notiz</h4><NoteField initial={selected.manual?.note??''} busy={editor.busy} onSave={note=>void editor.send({target:selected.id,action:'note',note})}/>
   <h4>Weitere Änderungen</h4>
   <div className="de-actions"><button type="button" className="de-btn danger" disabled={editor.busy} onClick={()=>{if(window.confirm(`Training ${selected.title} am ${label(day)} absagen?`))void editor.send({target:selected.id,action:'cancel'});}}>⊘ Fällt aus</button>
    <button type="button" className="de-btn" disabled={editor.busy||!selected.manual} onClick={()=>void editor.reset(selected.id)}>↺ Zurücksetzen</button></div>
   {editor.error&&<p className="de-error" role="alert">{editor.error}</p>}
  </Sheet>}
  {editor.pending&&<ReasonDialog issues={editor.pending.issues} title={pendingTitle} busy={editor.busy} onCancel={editor.cancelPending} onConfirm={r=>void editor.confirm(r)}/>}
  {!selected&&editor.error&&<p className="de-error" role="alert">{editor.error}</p>}
  <footer className="footer"><span>VfL Ramsdorf · Seit 1936</span><a href="https://www.vfl-ramsdorf.de/" target="_blank" rel="noopener noreferrer">Vereinswebsite <ExternalLink size={13}/></a></footer>
 </main></div>;
}
