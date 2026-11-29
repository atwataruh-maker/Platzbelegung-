import {useEffect,useState,type FormEvent} from 'react';
import {LoaderCircle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {appPath} from './api';
import {api,can,ROLE_LABEL,useAuth,type AuthState,type Role} from './auth';
import './admin.css';

type Account={username:string;name:string;roles:Role[];active:boolean;mustChange:boolean;createdAt:string};
type Accounts={accounts:Account[];startPasswordSet:boolean;minPassword:number};
type Entry={at:string;username:string;action:string;details:string};
const ROLES=Object.keys(ROLE_LABEL) as Role[];
const ACTION:Record<string,string>={anmeldung:'Anmeldung',passwort:'Passwort geändert',startpasswort:'Startpasswort',
 'konto-angelegt':'Konto angelegt','konto-geaendert':'Konto geändert',tagesaenderung:'Tagesänderung',zurueckgesetzt:'Zurückgesetzt'};
const when=(iso:string)=>new Date(iso).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});

function Login({onDone}:{onDone:(s:AuthState)=>void}){
 const [name,setName]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');const r=await api<AuthState&{error?:string}>('/api/auth','POST',{username:name,password});setBusy(false);if(r.status!==200)return setError(r.data.error??'Anmeldung fehlgeschlagen.');setPassword('');onDone(r.data);}
 return <form onSubmit={submit} className="admin-form"><Label htmlFor="admin-name">Benutzername</Label><Input id="admin-name" autoComplete="username" value={name} onChange={e=>setName(e.target.value)} required/>
  <Label htmlFor="admin-password">Passwort</Label><Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/>
  {error&&<p role="alert" className="helper-error">{error}</p>}<Button type="submit" disabled={busy}>{busy?'Anmeldung …':'Anmelden'}</Button></form>;
}
function PasswordForm({forced,onDone}:{forced:boolean;onDone:(s:AuthState)=>void}){
 const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[repeat,setRepeat]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[ok,setOk]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setError('');setOk(false);if(next!==repeat)return setError('Die beiden neuen Passwörter stimmen nicht überein.');
  setBusy(true);const r=await api<AuthState&{error?:string}>('/api/auth','PATCH',{currentPassword:current,newPassword:next});setBusy(false);
  if(r.status!==200)return setError(r.data.error??'Passwort konnte nicht geändert werden.');setCurrent('');setNext('');setRepeat('');setOk(true);onDone(r.data);}
 return <form onSubmit={submit} className="admin-form">
  {forced&&<p className="admin-hint">Du meldest dich zum ersten Mal an oder dein Passwort wurde zurückgesetzt. Bitte lege jetzt ein eigenes Passwort fest (mindestens 10 Zeichen).</p>}
  <Label htmlFor="pw-current">{forced?'Startpasswort':'Bisheriges Passwort'}</Label><Input id="pw-current" type="password" autoComplete="current-password" value={current} onChange={e=>setCurrent(e.target.value)} required/>
  <Label htmlFor="pw-new">Neues Passwort</Label><Input id="pw-new" type="password" autoComplete="new-password" minLength={10} value={next} onChange={e=>setNext(e.target.value)} required/>
  <Label htmlFor="pw-repeat">Neues Passwort wiederholen</Label><Input id="pw-repeat" type="password" autoComplete="new-password" minLength={10} value={repeat} onChange={e=>setRepeat(e.target.value)} required/>
  {error&&<p role="alert" className="helper-error">{error}</p>}{ok&&<p className="admin-ok">Passwort geändert.</p>}
  <Button type="submit" disabled={busy}>{busy?'Speichern …':'Passwort speichern'}</Button></form>;
}
function RolePicker({value,onChange,disabled,id}:{value:Role[];onChange:(r:Role[])=>void;disabled?:boolean;id:string}){
 return <div className="admin-roles" role="group" aria-label="Rollen">{ROLES.map(r=><label key={r} className={value.includes(r)?'on':''}><input type="checkbox" id={`${id}-${r}`} disabled={disabled} checked={value.includes(r)} onChange={e=>onChange(e.target.checked?[...value,r]:value.filter(x=>x!==r))}/>{ROLE_LABEL[r]}</label>)}</div>;
}
function AccountsPanel({me}:{me:string}){
 const [data,setData]=useState<Accounts|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[info,setInfo]=useState('');
 const [start,setStart]=useState(''),[name,setName]=useState(''),[username,setUsername]=useState(''),[roles,setRoles]=useState<Role[]>(['kabinen']);
 const load=async()=>{const r=await api<Accounts&{error?:string}>('/api/konten');if(r.status!==200)setError(r.data.error??'Konten nicht verfügbar.');else setData(r.data);};
 useEffect(()=>{void load();},[]);
 async function call(method:string,body:Record<string,unknown>,message:string){setBusy(true);setError('');setInfo('');const r=await api<{error?:string}>('/api/konten',method,body);setBusy(false);if(r.status>=300){setError(r.data.error??'Aktion fehlgeschlagen.');return false;}setInfo(message);await load();return true;}
 if(!data)return <section className="admin-card">{error?<p className="helper-error">{error}</p>:<p><LoaderCircle className="spin" size={16}/> Konten werden geladen …</p>}</section>;
 return <section className="admin-card" aria-labelledby="accounts-title"><h2 id="accounts-title">Konten & Rollen</h2>
  <p className="intro">Rollen: <b>Plätze</b> und <b>Kabinen</b> dürfen Tagesänderungen machen, <b>Helferbörse</b> verwaltet Gesuche, <b>Hauptadmin</b> darf alles und verwaltet die Konten.</p>
  {error&&<p role="alert" className="helper-error">{error}</p>}{info&&<p className="admin-ok">{info}</p>}
  <details className="admin-box" open={!data.startPasswordSet}><summary>Standard-Startpasswort {data.startPasswordSet?'· festgelegt':'· noch nicht festgelegt'}</summary>
   <p className="admin-hint">Neue und zurückgesetzte Konten bekommen dieses Passwort. Nach der ersten Anmeldung muss es geändert werden. Gib es persönlich oder telefonisch weiter.</p>
   <form className="admin-inline" onSubmit={async e=>{e.preventDefault();if(await call('PUT',{startPassword:start},'Startpasswort gespeichert.'))setStart('');}}><Input type="password" autoComplete="new-password" minLength={data.minPassword} placeholder={`mind. ${data.minPassword} Zeichen`} value={start} onChange={e=>setStart(e.target.value)} required aria-label="Neues Startpasswort"/><Button type="submit" disabled={busy}>Speichern</Button></form>
  </details>
  <h3>Neues Konto</h3>
  <form className="admin-form" onSubmit={async e=>{e.preventDefault();if(await call('POST',{name,username,roles},`Konto ${username} angelegt – Anmeldung mit dem Startpasswort.`)){setName('');setUsername('');}}}>
   <Label htmlFor="acc-name">Name</Label><Input id="acc-name" value={name} onChange={e=>setName(e.target.value)} placeholder="z. B. Paula Platz" required maxLength={80}/>
   <Label htmlFor="acc-user">Benutzername</Label><Input id="acc-user" value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} placeholder="z. B. paula.platz" required pattern="[a-z0-9][a-z0-9._\-]{2,39}"/>
   <Label>Rollen</Label><RolePicker id="new" value={roles} onChange={setRoles}/>
   <Button type="submit" disabled={busy||!data.startPasswordSet||!roles.length}>Konto anlegen</Button>{!data.startPasswordSet&&<p className="admin-hint">Zuerst das Startpasswort festlegen.</p>}
  </form>
  <h3>Alle Konten · {data.accounts.length}</h3>
  <ul className="admin-accounts">{data.accounts.map(a=><li key={a.username} className={a.active?'':'inactive'}>
   <div className="admin-acc-head"><b>{a.name||a.username}</b><small>{a.username}{a.username===me?' · du':''}{a.mustChange?' · Passwort noch nicht geändert':''}{a.active?'':' · deaktiviert'}</small></div>
   <RolePicker id={a.username} value={a.roles} disabled={busy} onChange={r=>{if(r.length)void call('PATCH',{username:a.username,roles:r},`Rollen von ${a.username} gespeichert.`);}}/>
   <div className="admin-acc-actions">
    <Button variant="outline" disabled={busy} onClick={()=>{if(window.confirm(`Passwort von ${a.username} auf das Startpasswort zurücksetzen?`))void call('PATCH',{username:a.username,resetPassword:true},`${a.username} muss sich mit dem Startpasswort neu anmelden.`);}}>Auf Startpasswort</Button>
    {a.username!==me&&<Button variant="outline" disabled={busy} onClick={()=>void call('PATCH',{username:a.username,active:!a.active},a.active?`${a.username} deaktiviert.`:`${a.username} aktiviert.`)}>{a.active?'Deaktivieren':'Aktivieren'}</Button>}
   </div></li>)}</ul>
 </section>;
}
function Protocol(){
 const [entries,setEntries]=useState<Entry[]|null>(null),[error,setError]=useState(''),[limit,setLimit]=useState(25);
 useEffect(()=>{api<{entries:Entry[];error?:string}>('/api/protokoll').then(r=>{if(r.status!==200)setError(r.data.error??'Protokoll nicht verfügbar.');else setEntries(r.data.entries);});},[]);
 return <section className="admin-card" aria-labelledby="log-title"><h2 id="log-title">Protokoll</h2><p className="intro">Die letzten 200 Anmeldungen, Kontoänderungen und Tagesänderungen.</p>
  {error&&<p className="helper-error">{error}</p>}{!entries&&!error&&<p><LoaderCircle className="spin" size={16}/> Wird geladen …</p>}
  {entries&&<ul className="admin-log">{entries.slice(0,limit).map((e,i)=><li key={i}><time>{when(e.at)}</time><b>{ACTION[e.action]??e.action}</b><span>{e.username} · {e.details}</span></li>)}</ul>}
  {entries&&entries.length>limit&&<Button variant="outline" onClick={()=>setLimit(l=>l+50)}>Mehr anzeigen ({entries.length-limit} weitere)</Button>}
 </section>;
}
export default function Admin(){
 const {auth,set}=useAuth();const user=auth?.user??null;
 async function logout(){const r=await api<AuthState>('/api/auth','DELETE',{});if(r.status===200)set(r.data);}
 return <main className="admin-main"><a href={appPath('/')}>← Zur Vereins-App</a>
  <section className="admin-card"><p className="eyebrow">VfL Ramsdorf · Verwaltung</p>
   {!auth?<p><LoaderCircle className="spin" size={16}/> Wird geladen …</p>:!user?<><h1>Anmeldung</h1><p className="intro">Alle Vereinsinformationen sind ohne Anmeldung zugänglich. Die Anmeldung ist für Personen, die Plätze, Kabinen oder Gesuche verwalten.</p><Login onDone={set}/></>
   :user.mustChange?<><h1>Eigenes Passwort festlegen</h1><p className="intro">Angemeldet als <strong>{user.name}</strong>.</p><PasswordForm forced onDone={set}/><button type="button" className="admin-link" onClick={()=>void logout()}>Abmelden</button></>
   :<><h1>Hallo {user.name}</h1><p className="intro">Rollen: {user.roles.map(r=>ROLE_LABEL[r]).join(', ')}</p>
    <div className="admin-links">
     {can(user,'plaetze')&&<a className="admin-go" href={appPath('/platzbelegung?bearbeiten=1')}>Plätze bearbeiten →</a>}
     {can(user,'kabinen')&&<a className="admin-go" href={appPath('/kabinenbelegung?bearbeiten=1')}>Kabinen bearbeiten →</a>}
     {can(user,'helfer')&&<a className="admin-go" href={appPath('/ehrenamt')}>Gesuche verwalten →</a>}
    </div>
    <details className="admin-box"><summary>Eigenes Passwort ändern</summary><PasswordForm forced={false} onDone={set}/></details>
    <Button variant="outline" onClick={()=>void logout()}>Abmelden</Button></>}
  </section>
  {user&&!user.mustChange&&can(user,'admin')&&<><AccountsPanel me={user.username}/><Protocol/></>}
 </main>;
}
