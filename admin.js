import {auth,db,firebaseConfig,ADMIN_EMAIL} from "./firebase.js";
import {initializeApp,deleteApp} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {collection,doc,onSnapshot,query,orderBy,limit,runTransaction,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let GOAL=5,clients=[],sel=null,base=[],subs=[],hist={p:[],r:[]},shown=null,prevN=0;
const icons=()=>window.lucide&&lucide.createIcons();
const ms=t=>t?.toMillis?t.toMillis():Date.now();
const fmt=t=>new Date(ms(t)).toLocaleString('es-EC',{dateStyle:'medium',timeStyle:'short'});
const drop='<path d="M12 2C12 2 5 10 5 15a7 7 0 0014 0c0-5-7-13-7-13z"/>';
const msgs={'auth/invalid-email':"Escribe el correo completo.",'auth/invalid-credential':"Correo o contraseña incorrectos.",'auth/user-disabled':"Cuenta deshabilitada.",'auth/too-many-requests':"Demasiados intentos, espera un momento."};
function toast(m,bad){const t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2700)}
function ask(t){return new Promise(r=>{const d=$('dConf');$('ct').textContent=t;d.returnValue='';d.onclose=()=>r(d.returnValue==='ok');d.showModal()})}
async function busy(b,fn){b.disabled=true;b.classList.add('spin');try{await fn()}catch(e){toast(e.message||'Ocurrió un error',1)}finally{b.disabled=false;b.classList.remove('spin')}}
$('lb').onclick=()=>busy($('lb'),async()=>{$('lerr').textContent="";try{await signInWithEmailAndPassword(auth,$('le').value.trim(),$('lp').value)}catch(e){$('lerr').textContent=msgs[e.code]||"No se pudo entrar."}});
$('lsetup').onclick=()=>busy($('lsetup'),async()=>{$('lerr').textContent="";const e=$('le').value.trim().toLowerCase();if(e!==ADMIN_EMAIL){$('lerr').textContent="Usa el correo "+ADMIN_EMAIL;return}
try{await createUserWithEmailAndPassword(auth,e,$('lp').value)}catch(x){$('lerr').textContent=x.code==='auth/email-already-in-use'?"La administradora ya existe: solo presiona Entrar.":x.code==='auth/weak-password'?"La contraseña necesita 6 o más caracteres.":"No se pudo crear la cuenta."}});
async function createClient(name,last,login,pass){name=name.trim();last=last.trim();login=login.trim().toLowerCase();
if(!name||!last||!login)throw new Error("Completa nombre, apellido y usuario.");if(pass.length<6)throw new Error("La contraseña necesita 6 o más caracteres.");
const email=login.includes('@')?login:login.replace(/[^a-z0-9]/g,'')+'@sellos.app';if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Error("Usuario o correo no válido.");
const sec=initializeApp(firebaseConfig,'sec'+Date.now()),sa=getAuth(sec);
try{const r=await createUserWithEmailAndPassword(sa,email,pass);await signOut(sa);
await setDoc(doc(db,'users',r.user.uid),{name,lastName:last,fullName:name+' '+last,email,login,role:'client',stamps:0,totalPurchases:0,rewardsEarned:0,rewardsRedeemed:0,createdAt:serverTimestamp()});return r.user.uid}
catch(e){throw new Error(e.code==='auth/email-already-in-use'?"Ese usuario ya existe.":e.message)}finally{deleteApp(sec)}}
$('lp').onkeydown=e=>{if(e.key==='Enter')$('lb').click()};
$('out').onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{base.forEach(f=>f());subs.forEach(f=>f());base=[];subs=[];shown=null;sel=null;let ok=false;
if(u){ok=u.email===ADMIN_EMAIL;if(!ok){await signOut(auth);$('lerr').textContent="Esta cuenta no tiene permisos de administradora.";return}}
$('login').classList.toggle('hide',ok);$('app').classList.toggle('hide',!ok);if(ok){start();icons()}});
function start(){const err=()=>toast("Sin permiso o sin conexión",1);
base.push(onSnapshot(doc(db,'settings','program'),s=>{GOAL=s.exists()?s.data().goal:5;$('goal').value=GOAL;stats();renderList();renderDet()},err));
base.push(onSnapshot(collection(db,'users'),s=>{clients=s.docs.map(d=>({id:d.id,...d.data()}));stats();renderList();renderDet()},err));
base.push(onSnapshot(query(collection(db,'activity'),orderBy('createdAt','desc'),limit(8)),s=>{$('act').innerHTML=s.docs.map(d=>{const a=d.data();return `<div><span>${a.type==='stamp'?'Sello':'Canje'} · ${esc(a.clientName)}</span><span>${fmt(a.createdAt)}</span></div>`}).join('')||'<p class="s">Sin actividad aún.</p>'},()=>{}))}
function stats(){$('s1').textContent=clients.length;$('s2').textContent=clients.reduce((a,c)=>a+(c.totalPurchases||0),0);$('s3').textContent=clients.filter(c=>c.stamps>=GOAL).length}
$('gb').onclick=async()=>{const g=parseInt($('goal').value);if(!(g>=1&&g<=50))return toast("Entre 1 y 50 sellos",1);
if(await ask(`¿Cambiar la meta a ${g} sellos?`))busy($('gb'),async()=>{await setDoc(doc(db,'settings','program'),{goal:g});toast("Meta actualizada")})};
$('q').oninput=renderList;
function renderList(){const q=$('q').value.toLowerCase(),a=clients.filter(c=>(c.fullName+c.email).toLowerCase().includes(q)).sort((x,y)=>x.fullName.localeCompare(y.fullName,'es'));let h="",l="";
a.forEach(c=>{const L=c.fullName[0].toUpperCase();if(L!==l){h+=`<div class="letra">${esc(L)}</div>`;l=L}h+=`<div class="item ${c.id===sel?'sel':''}" data-id="${c.id}"><span>${esc(c.fullName)}<br><small>${esc(c.login||c.email)}</small></span><b>${Math.min(c.stamps,GOAL)}/${GOAL}</b></div>`});
$('list').innerHTML=h||'<p class="s">Sin resultados.</p>';$('list').querySelectorAll('.item').forEach(e=>e.onclick=()=>select(e.dataset.id))}
function select(id){sel=id;subs.forEach(f=>f());hist={p:[],r:[]};const e=()=>{};
subs=[onSnapshot(query(collection(db,'users',id,'purchases'),orderBy('createdAt','desc')),s=>{hist.p=s.docs.map(d=>d.data());renderDet()},e),
onSnapshot(query(collection(db,'users',id,'redemptions'),orderBy('createdAt','desc')),s=>{hist.r=s.docs.map(d=>d.data());renderDet()},e)];renderList();renderDet()}
function renderDet(){const c=clients.find(x=>x.id===sel);if(!c){shown=null;$('det').innerHTML='<p class="s">Selecciona o crea un cliente.</p>';return}
const free=c.stamps>=GOAL,n=Math.min(c.stamps,GOAL),same=shown===c.id,from=same?Math.min(prevN,n):0;prevN=n;shown=c.id;
const rows=[...hist.p.map(x=>({t:x.createdAt,k:'Recarga (sello)'})),...hist.r.map(x=>({t:x.createdAt,k:'Canje de recarga gratis'}))].sort((a,b)=>ms(b.t)-ms(a.t));
$('det').innerHTML=`<div class="${same?'':'fade'}"><h2>${esc(c.fullName)}</h2><p class="s">${esc(c.email)} · Registro: ${fmt(c.createdAt)}</p>
<p class="s">${c.totalPurchases} compras · ${c.rewardsEarned} recompensas obtenidas · ${c.rewardsRedeemed} canjeadas</p>
<div class="drops">${Array.from({length:GOAL},(_,i)=>`<div class="drop${i<from?' on':''}"><svg class="base" viewBox="0 0 24 24">${drop}</svg><svg class="fill" viewBox="0 0 24 24">${drop}</svg></div>`).join('')}</div>
<svg width="0" height="0"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab0ff"/><stop offset="1" stop-color="#1f7ae0"/></linearGradient></defs></svg>
<div class="row" style="justify-content:center"><span class="badge ${free?'ok':''}">${free?'¡Recompensa disponible!':`Faltan ${GOAL-c.stamps} sellos`}</span></div>
<div class="row" style="justify-content:center;margin-top:16px">${free?'<button id="red"><i data-lucide="gift" class="ic"></i> Canjear recompensa</button>':'<button id="add"><i data-lucide="plus" class="ic"></i> Agregar sello</button>'}</div>
<h2 style="margin-top:22px">Historial</h2><ul class="hist">${rows.map((r,i)=>`<li style="--i:${same?0:i}"><span>${r.k}</span><span>${fmt(r.t)}</span></li>`).join('')||'<li>Aún sin movimientos</li>'}</ul></div>`;
icons();const ds=$('det').querySelectorAll('.drop');for(let i=from;i<n;i++)setTimeout(()=>ds[i]?.classList.add('on','pop'),80+(i-from)*110);
if($('add'))$('add').onclick=async()=>{if(await ask(`¿Agregar un sello a ${c.fullName}?`))busy($('add'),async()=>{await tx(c.id,'stamp');toast("Sello agregado a "+c.name)})};
if($('red'))$('red').onclick=async()=>{if(await ask(`¿Canjear la recompensa de ${c.fullName}?`))busy($('red'),async()=>{await tx(c.id,'redeem');toast("Recompensa canjeada")})}}
// Operaciones transaccionales: evitan sellos y canjes duplicados
function tx(id,type){return runTransaction(db,async t=>{const ref=doc(db,'users',id),s=await t.get(ref),g=await t.get(doc(db,'settings','program')),goal=g.exists()?g.data().goal:5,d=s.data();
const act=doc(collection(db,'activity'));
if(type==='stamp'){if(d.stamps>=goal)throw new Error("Tiene una recompensa pendiente: canjéala primero.");const n=d.stamps+1;
t.update(ref,{stamps:n,totalPurchases:d.totalPurchases+1,rewardsEarned:d.rewardsEarned+(n>=goal?1:0)});t.set(doc(collection(db,'users',id,'purchases')),{createdAt:serverTimestamp()})}
else{if(d.stamps<goal)throw new Error("Aún no completa la tarjeta.");t.update(ref,{stamps:d.stamps-goal,rewardsRedeemed:d.rewardsRedeemed+1});t.set(doc(collection(db,'users',id,'redemptions')),{createdAt:serverTimestamp()})}
t.set(act,{type,clientId:id,clientName:d.fullName,createdAt:serverTimestamp()})})}
$('bNew').onclick=()=>{$('nerr').textContent="";$('dNew').showModal()};$('nx').onclick=()=>$('dNew').close();
$('ns').onclick=()=>busy($('ns'),async()=>{$('nerr').textContent="";try{const uid=await createClient($('nn').value,$('nl').value,$('nc').value,$('np').value);
['nn','nl','nc','np'].forEach(i=>$(i).value='');$('dNew').close();toast("Cliente creado");setTimeout(()=>select(uid),500)}catch(e){$('nerr').textContent=e.message||"No se pudo crear."}});
