import {useEffect,useState} from 'react';
import {apiFetch,csrf} from './api';
export type Role='admin'|'plaetze'|'kabinen'|'helfer';
export const ROLE_LABEL:Record<Role,string>={admin:'Hauptadmin',plaetze:'Plätze',kabinen:'Kabinen',helfer:'Helferbörse'};
export type User={username:string;name:string;roles:Role[];mustChange:boolean};
export type AuthState={user:User|null;canManage:boolean;csrf:string};
/** Role check mirrors the server: Hauptadmin may do everything, nothing before the first password change. */
export const can=(user:User|null|undefined,role:Role)=>!!user&&!user.mustChange&&(user.roles.includes('admin')||user.roles.includes(role));

export async function api<T>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<{status:number;data:T}>{
 const r=await apiFetch(path,{method,signal,cache:'no-store',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json().catch(()=>({error:'Unerwartete Antwort vom Server.'}));if((data as {csrf?:string})?.csrf)csrf((data as {csrf:string}).csrf);
 return {status:r.status,data:data as T};
}
export function useAuth(){
 const [state,setState]=useState<AuthState|null>(null),[revision,setRevision]=useState(0);
 useEffect(()=>{const c=new AbortController();api<AuthState>('/api/auth','GET',undefined,c.signal).then(r=>{if(!c.signal.aborted&&r.status===200)setState(r.data);}).catch(()=>{});return()=>c.abort();},[revision]);
 return {auth:state,user:state?.user??null,refresh:()=>setRevision(v=>v+1),set:setState};
}
