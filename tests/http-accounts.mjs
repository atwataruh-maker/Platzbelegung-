import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';
// Run after tests/http.mjs against the same disposable LOCAL installation.
// Env: TEST_ADMIN_PASSWORD (installer admin "vfl-test-admin"), TEST_DOCROOT (to seed the match cache).
const base=process.argv[2]??'http://127.0.0.1:8080';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+(?:\/[a-z0-9-]+)?$/.test(base),'Integration tests are restricted to localhost.');
const origin=new URL(base).origin,adminPassword=process.env.TEST_ADMIN_PASSWORD,docroot=process.env.TEST_DOCROOT;assert.ok(adminPassword&&docroot);
const day='2026-11-16';
const schedule={from:day,to:day,matches:[{id:'d1game',date:day,time:'18:00',category:'D-Junioren',competition:'Liga',home:'VfL Ramsdorf',away:'JSG SV Dorsten-Hardt / TuS Gahlen II',venue:'Kunstrasen',location:'Heim',status:'',url:'https://www.fussball.de/spiel/test/-/spiel/d1game'}],retrievedAt:new Date().toISOString(),stale:false,provisional:false,omittedRows:0};
fs.mkdirSync(path.join(docroot,'var/cache'),{recursive:true});fs.writeFileSync(path.join(docroot,`var/cache/matches-v2-${day}-${day}.json`),JSON.stringify({time:Math.floor(Date.now()/1000)+86400,data:schedule}));
function client(){let cookie='',token='';
 return async function request(p,method='GET',body){
  const headers={Cookie:cookie};if(method!=='GET'){headers.Origin=origin;headers['Content-Type']='application/json';headers['X-CSRF-Token']=token;}
  const r=await fetch(base+p,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const cookies=r.headers.getSetCookie();if(cookies.length)cookie=cookies.map(s=>s.split(';')[0]).join('; ');
  const data=await r.json().catch(()=>null);if(data?.csrf)token=data.csrf;return {status:r.status,data};
 };}
const admin=client();let r=await admin('/api/auth');
r=await admin('/api/auth','POST',{username:'vfl-test-admin',password:adminPassword});assert.equal(r.status,200);
assert.deepEqual(r.data.user.roles,['admin'],'installer account is Hauptadmin');assert.equal(r.data.user.mustChange,false);assert.equal(r.data.canManage,true);
// Accounts: start password required first.
r=await admin('/api/konten');assert.equal(r.status,200);assert.equal(r.data.startPasswordSet,false);
assert.equal((await admin('/api/konten','POST',{username:'platzwart',name:'Paula Platz',roles:['plaetze']})).status,409);
assert.equal((await admin('/api/konten','PUT',{startPassword:'kurz'})).status,400);
assert.equal((await admin('/api/konten','PUT',{startPassword:'VfL-Start-2026'})).status,200);
r=await admin('/api/konten','POST',{username:'platzwart',name:'Paula Platz',roles:['plaetze']});assert.equal(r.status,201,JSON.stringify(r.data));assert.equal(r.data.account.mustChange,true);
assert.equal((await admin('/api/konten','POST',{username:'platzwart',name:'Doppelt',roles:['kabinen']})).status,409);
assert.equal((await admin('/api/konten','POST',{username:'X!',name:'Ungültig',roles:['kabinen']})).status,400);
assert.equal((await admin('/api/konten','POST',{username:'keinerolle',name:'Ohne',roles:[]})).status,400);
assert.equal((await admin('/api/konten','PATCH',{username:'vfl-test-admin',roles:['plaetze']})).status,409,'last Hauptadmin keeps the role');
assert.equal((await admin('/api/konten','PATCH',{username:'vfl-test-admin',active:false})).status,409,'cannot deactivate yourself');
// New account: forced password change, no rights before that.
const paula=client();await paula('/api/auth');
r=await paula('/api/auth','POST',{username:'platzwart',password:'VfL-Start-2026'});assert.equal(r.status,200);assert.equal(r.data.user.mustChange,true);assert.equal(r.data.canManage,false);
assert.equal((await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-E1-Junioren',action:'move',field:'r2'})).status,403);
assert.equal((await paula('/api/konten')).status,403);
assert.equal((await paula('/api/auth','PATCH',{currentPassword:'falsch',newPassword:'Neues-Passwort-1'})).status,401);
assert.equal((await paula('/api/auth','PATCH',{currentPassword:'VfL-Start-2026',newPassword:'VfL-Start-2026'})).status,400);
assert.equal((await paula('/api/auth','PATCH',{currentPassword:'VfL-Start-2026',newPassword:'kurz'})).status,400);
r=await paula('/api/auth','PATCH',{currentPassword:'VfL-Start-2026',newPassword:'Paulas-Passwort-26'});assert.equal(r.status,200);assert.equal(r.data.user.mustChange,false);
// Roles: Plätze yes, Kabinen and Helferbörse no.
assert.equal((await paula('/api/aenderungen','POST',{date:day,kind:'cabin',target:'D2-Junioren',action:'move',room:'shared'})).status,403);
assert.equal((await paula('/api/helfer','POST',{})).status,403);
r=await paula(`/api/aenderungen/optionen?date=${day}&kind=pitch&target=1-D2-Junioren`);assert.equal(r.status,200,JSON.stringify(r.data));
assert.equal(r.data.options.length,9);assert.equal(r.data.options.filter(o=>o.status==='current').length,1);
const front=r.data.options.find(o=>o.id==='k1');assert.equal(front.status,'issue');assert.match(front.issues.join(' '),/Spiel VfL Ramsdorf/);
// Rule violation needs a reason.
r=await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-D2-Junioren',action:'move',field:'k1'});assert.equal(r.status,409);assert.ok(r.data.issues.length);
r=await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-D2-Junioren',action:'move',field:'k1',reason:'Spiel endet früher, Absprache mit Trainer'});assert.equal(r.status,200);
r=await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-E1-Junioren',action:'move',field:'r2',note:'Platzwart'});assert.equal(r.status,200);assert.deepEqual(r.data.issues,[]);
r=await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-E1-Junioren',action:'time',start:'17:15',end:'18:45'});assert.equal(r.status,200);
assert.equal((await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-E1-Junioren',action:'time',start:'19:00',end:'18:00'})).status,400);
r=await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-A-Junioren',action:'cancel',note:'Trainer krank'});assert.equal(r.status,200);
assert.equal((await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'gibt-es-nicht',action:'cancel'})).status,404);
// Everyone sees the result in the public day plan.
const guest=client();r=await guest(`/api/belegung?date=${day}`);assert.equal(r.status,200);
const book=id=>r.data.bookings.find(b=>b.id===id);
assert.deepEqual(book('1-D2-Junioren').segments[0].fields,['k1a','k1b']);assert.equal(book('1-D2-Junioren').manual.by,'Paula Platz');assert.match(book('1-D2-Junioren').manual.reason,/Spiel endet früher/);
assert.deepEqual(book('1-E1-Junioren').segments,[{start:1035,end:1125,fields:['r2']}]);assert.equal(book('1-E1-Junioren').manual.note,'Platzwart');
assert.ok(!book('1-A-Junioren'));assert.ok(r.data.cancelled.some(c=>c.team==='A-Junioren'&&c.manual&&/Trainer krank/.test(c.reason)));
assert.ok(!r.data.changes.some(c=>['D2-Junioren','E1-Junioren'].includes(c.team)),'manual moves are not listed as automatic moves');
assert.ok(!r.data.cabins.bookings.some(b=>b.team==='A-Junioren'),'cancelled training frees its cabin');
// Cabins (Hauptadmin): girls' room needs a reason, then it is fixed for the day.
r=await guest(`/api/belegung?date=${day}`);const girls=r.data.cabins.bookings.find(b=>b.team==='D1-Juniorinnen').room;assert.notEqual(r.data.cabins.bookings.find(b=>b.team==='D2-Junioren').room,girls);
r=await admin(`/api/aenderungen/optionen?date=${day}&kind=cabin&target=D2-Junioren`);assert.equal(r.status,200);assert.equal(r.data.options.length,4);
// Into the girls' room: the automatic plan moves the girls instead (no rule broken, but announced).
const girlsOption=r.data.options.find(o=>o.id===girls);assert.equal(girlsOption.status,'ok');assert.ok(girlsOption.moved.some(m=>m.startsWith('D1-Juniorinnen →')),JSON.stringify(girlsOption));
// Once the girls are fixed manually as well, the same move breaks the separation rule and needs a reason.
assert.equal((await admin('/api/aenderungen','POST',{date:day,kind:'cabin',target:'D1-Juniorinnen',action:'move',room:girls})).status,200);
r=await admin(`/api/aenderungen/optionen?date=${day}&kind=cabin&target=D2-Junioren`);assert.equal(r.data.options.find(o=>o.id===girls).status,'issue');assert.match(r.data.options.find(o=>o.id===girls).issues.join(' '),/Jungen- und Mädchenteam/);
assert.equal((await admin('/api/aenderungen','POST',{date:day,kind:'cabin',target:'D2-Junioren',action:'move',room:girls})).status,409);
r=await admin('/api/aenderungen','POST',{date:day,kind:'cabin',target:'D2-Junioren',action:'move',room:girls,reason:'Mädchen ziehen sich in der Halle um'});assert.equal(r.status,200);
r=await guest(`/api/belegung?date=${day}`);const d2=r.data.cabins.bookings.find(b=>b.team==='D2-Junioren');assert.equal(d2.room,girls);assert.equal(d2.manual.by,'vfl-test-admin');
// Reset and protocol.
assert.equal((await admin('/api/aenderungen','DELETE',{date:day,kind:'cabin',target:'D2-Junioren'})).status,200);assert.equal((await admin('/api/aenderungen','DELETE',{date:day,kind:'cabin',target:'D1-Juniorinnen'})).status,200);
r=await guest(`/api/belegung?date=${day}`);assert.ok(!r.data.cabins.bookings.find(b=>b.team==='D2-Junioren').manual);
assert.equal((await paula('/api/protokoll')).status,403);
r=await admin('/api/protokoll');assert.equal(r.status,200);const actions=r.data.entries.map(e=>e.action);
for(const a of ['startpasswort','konto-angelegt','passwort','tagesaenderung','zurueckgesetzt'])assert.ok(actions.includes(a),a);
assert.ok(r.data.entries.some(e=>/Regelverstoß/.test(e.details)&&/Spiel endet früher/.test(e.details)));
// Deactivation and password reset.
assert.equal((await admin('/api/konten','PATCH',{username:'platzwart',active:false})).status,200);
assert.equal((await paula('/api/aenderungen','POST',{date:day,kind:'pitch',target:'1-E1-Junioren',action:'note',note:'x'})).status,401,'deactivated accounts lose access at once');
const again=client();await again('/api/auth');assert.equal((await again('/api/auth','POST',{username:'platzwart',password:'Paulas-Passwort-26'})).status,403);
assert.equal((await admin('/api/konten','PATCH',{username:'platzwart',active:true,resetPassword:true})).status,200);
r=await again('/api/auth','POST',{username:'platzwart',password:'VfL-Start-2026'});assert.equal(r.status,200);assert.equal(r.data.user.mustChange,true);
console.log('PASS: accounts, roles, start password and forced change, deactivation/reset, pitch and cabin day changes with rule reasons, public plan, cancel frees cabin, reset, protocol.');
