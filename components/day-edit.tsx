import {useEffect,useState,type ReactNode} from 'react';
import {Pencil,X,AlertTriangle,LoaderCircle} from 'lucide-react';
import {api,ROLE_LABEL,type User} from '@/frontend/auth';
import './day-edit.css';

export type EditKind='pitch'|'cabin';
export type EditOption={id:string;label:string;status:'current'|'ok'|'issue';issues:string[];sharing?:string[];displaced?:string[];moved?:string[]};
export type EditOptions={target:string;kind:EditKind;team?:string;current:Record<string,unknown>;saved:Record<string,unknown>|null;options:EditOption[]};
export type ManualInfo={note?:string|null;reason?:string|null;by?:string|null};
type Pending={body:Record<string,unknown>;issues:string[]};
const short=(d:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));

/** Saving with the "rule broken → reason required" round trip. */
export function useDayEditor(kind:EditKind,day:string,onSaved:()=>void){
 const [pending,setPending]=useState<Pending|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function send(body:Record<string,unknown>){
  setBusy(true);setError('');
  try{const r=await api<{error?:string;issues?:string[]}>('/api/aenderungen','POST',{date:day,kind,...body});
   if(r.status===409&&r.data.issues?.length){setPending({body,issues:r.data.issues});return false;}
   if(r.status!==200)throw new Error(r.data.error??'Speichern fehlgeschlagen.');setPending(null);onSaved();return true;}
  catch(e){setError(e instanceof Error?e.message:'Speichern fehlgeschlagen.');return false;}finally{setBusy(false);}
 }
 async function reset(target:string){setBusy(true);setError('');try{const r=await api<{error?:string}>('/api/aenderungen','DELETE',{date:day,kind,target});if(r.status!==200)throw new Error(r.data.error??'Zurücksetzen fehlgeschlagen.');onSaved();return true;}catch(e){setError(e instanceof Error?e.message:'Zurücksetzen fehlgeschlagen.');return false;}finally{setBusy(false);}}
 return {send,reset,busy,error,setError,pending,cancelPending:()=>setPending(null),confirm:(reason:string)=>pending&&send({...pending.body,reason})};
}
export function useEditOptions(kind:EditKind,day:string,target:string|null){
 const [data,setData]=useState<EditOptions|null>(null),[error,setError]=useState('');
 useEffect(()=>{setData(null);setError('');if(!target)return;const c=new AbortController();
  api<EditOptions&{error?:string}>(`/api/aenderungen/optionen?date=${day}&kind=${kind}&target=${encodeURIComponent(target)}`,'GET',undefined,c.signal)
   .then(r=>{if(c.signal.aborted)return;if(r.status!==200)setError(r.data.error??'Auswahl nicht verfügbar.');else setData(r.data);}).catch(()=>{if(!c.signal.aborted)setError('Auswahl nicht verfügbar.');});
  return()=>c.abort();},[kind,day,target]);
 return {options:data,error};
}

export function EditEntry({user,onStart,label}:{user:User;onStart:()=>void;label:string}){
 return <div className="de-entry"><button type="button" className="de-edit-btn" onClick={onStart}><Pencil size={16}/>{label}</button><span>Angemeldet als {user.name}</span></div>;
}
export function EditBar({day,user,onDone}:{day:string;user:User;onDone:()=>void}){
 return <div className="de-bar" role="region" aria-label="Bearbeitungsmodus"><Pencil size={17}/><span><b>Bearbeitungsmodus · {short(day)}</b><small>{user.name} · {user.roles.map(r=>ROLE_LABEL[r]).join(', ')} · Änderungen gelten nur für diesen Tag</small></span><button type="button" onClick={onDone}>Fertig</button></div>;
}
export function Sheet({title,sub,onClose,children}:{title:string;sub?:string;onClose:()=>void;children:ReactNode}){
 useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};document.addEventListener('keydown',esc);return()=>document.removeEventListener('keydown',esc);},[onClose]);
 return <><div className="de-dim" onClick={onClose}/><div className="de-sheet" role="dialog" aria-modal="true" aria-label={title}><div className="de-grab"/><button type="button" className="de-close" aria-label="Schließen" onClick={onClose}><X size={20}/></button><h3>{title}</h3>{sub&&<p className="de-sub">{sub}</p>}{children}</div></>;
}
export function OptionList({options,onPick,busy,describe}:{options:EditOption[];onPick:(o:EditOption)=>void;busy:boolean;describe:(o:EditOption)=>string}){
 return <div className="de-options">{options.map(o=><button type="button" key={o.id} className={'de-opt '+o.status} disabled={busy||o.status==='current'} onClick={()=>onPick(o)}>
  <span><b>{o.label}</b><small>{o.status==='issue'?o.issues[0]:describe(o)}</small></span><span className="de-st">{o.status==='current'?'aktuell':o.status==='ok'?'möglich':'Regel verletzt'}</span></button>)}</div>;
}
export function ReasonDialog({issues,title,busy,onCancel,onConfirm}:{issues:string[];title:string;busy:boolean;onCancel:()=>void;onConfirm:(reason:string)=>void}){
 const [reason,setReason]=useState('');
 return <><div className="de-dim de-dim-top" onClick={onCancel}/><div className="de-modal" role="alertdialog" aria-modal="true" aria-labelledby="de-reason-title">
  <h3 id="de-reason-title"><AlertTriangle size={19}/> Regel wird verletzt</h3><p><b>{title}</b></p><ul>{issues.map(i=><li key={i}>{i}</li>)}</ul>
  <label htmlFor="de-reason">Grund (Pflicht, für alle sichtbar)</label><textarea id="de-reason" rows={2} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)} autoFocus/>
  <div className="de-row2"><button type="button" className="de-btn" onClick={onCancel}>Abbrechen</button><button type="button" className="de-btn de-primary" disabled={busy||reason.trim().length<3} onClick={()=>onConfirm(reason.trim())}>{busy?<LoaderCircle className="spin" size={16}/>:null}Trotzdem übernehmen</button></div>
 </div></>;
}
export function NoteField({initial,busy,onSave}:{initial:string;busy:boolean;onSave:(note:string)=>void}){
 const [note,setNote]=useState(initial);
 return <div className="de-note-edit"><label htmlFor="de-note">Notiz für alle (optional)</label><div><input id="de-note" maxLength={200} value={note} onChange={e=>setNote(e.target.value)} placeholder="z. B. Rasen nass, Trainer krank"/><button type="button" className="de-btn" disabled={busy||note===initial} onClick={()=>onSave(note)}>Speichern</button></div></div>;
}
/** Marker visible to everyone on manually changed cards. */
export function ManualBadge({manual}:{manual?:ManualInfo|null}){
 if(!manual)return null;
 return <span className="de-manual"><span className="de-manual-tag"><Pencil size={11}/> Manuell geändert{manual.by?' · '+manual.by:''}</span>{manual.note&&<span className="de-manual-note">{manual.note}</span>}{manual.reason&&<span className="de-manual-note">Grund: {manual.reason}</span>}</span>;
}
