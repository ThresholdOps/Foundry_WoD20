// #1447 kandydat 3a204198. MODEL serwera i klientów, NIE Foundry. Prawdziwy kod systemu z UP (karta, Item, Actor, blood-pool.js).
// Serwer: paczka jest niepodzielna (dokumentacja modifyBatch), create z istniejącym id, update/delete brakującego id = konflikt.
// RESP=mixed (domyślnie): konflikt nie rzuca wyjątku, pozostałe operacje zwracają proponowane dane. RESP=throw: wyjątek.
// PHANTOM=1: klient nakłada proponowane dane lokalnie mimo konfliktu. LAXDEL=1: serwer pomija brakujące id przy delete.
import {AsyncLocalStorage} from "node:async_hooks";
const als=new AsyncLocalStorage();const UP=process.env.UP,imp=p=>import(`file://${UP}/${p}`);
export const opt={mixed:process.env.RESP!=="throw",phantom:process.env.PHANTOM==="1",laxdel:process.env.LAXDEL==="1"};
const {installFoundryEnv}=await imp("tests/helpers/foundry-env.mjs");const {createPcActor,createBonus}=await imp("tests/helpers/fake-actor.mjs");
installFoundryEnv({config:{attributeSettings:"20th"}});const G=globalThis.game;
Object.defineProperty(globalThis,"game",{configurable:true,get:()=>als.getStore()?.game??G});
const realTimeout=globalThis.setTimeout;globalThis.setTimeout=(f,ms,...a)=>ms===25?setImmediate(f):realTimeout(f,ms,...a);
export const clone=x=>x===undefined?undefined:structuredClone(x);export const tick=()=>new Promise(r=>setImmediate(r));
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v);
const put=(o,p,v)=>{const k=p.split("."),l=k.pop();let t=o;for(const x of k)t=obj(t[x])?t[x]:(t[x]={});t[l]=obj(v)&&obj(t[l])?merge(t[l],v):clone(v)};
const expand=d=>{const r={};for(const[k,v]of Object.entries(d??{}))put(r,k,obj(v)?expand(v):v);return r};
function merge(a,b){for(const[k,v]of Object.entries(expand(b)))a[k]=obj(v)&&obj(a[k])?merge(a[k],v):clone(v);return a}
const diff=(a,b)=>{const r={};for(const[k,v]of Object.entries(b)){if(obj(v)&&obj(a?.[k])){const d=diff(a[k],v);if(Object.keys(d).length)r[k]=d}else if(JSON.stringify(a?.[k])!==JSON.stringify(v))r[k]=clone(v)}return r};
let rid=0;Object.assign(globalThis.foundry.utils,{duplicate:x=>x?.toObject?x.toObject():clone(x),deepClone:clone,expandObject:expand,mergeObject:(a,b,{inplace=true}={})=>merge(inplace?a:clone(a),b),diffObject:diff,randomID:()=>("R"+(++rid).toString(36)).padEnd(16,"x")});
globalThis.foundry.abstract={DataModel:class{},TypeDataModel:class{prepareDerivedData(){}}};
// klasy bazowe
globalThis.Item=class{async _preUpdate(){}async _onUpdate(){}prepareData(){}
 static updateDocuments(d,o){return cur().batch([{action:"update",documentName:"Item",parent:o.parent,updates:d}]).then(r=>r[0])}
 static createDocuments(d,o){return cur().batch([{action:"create",documentName:"Item",parent:o.parent,data:d.map(x=>({_id:x._id??foundry.utils.randomID(),...x}))}]).then(r=>r[0])}
 static deleteDocuments(d,o){return cur().batch([{action:"delete",documentName:"Item",parent:o.parent,ids:d}]).then(r=>r[0])}
 update(d,o={}){return this.constructor.updateDocuments([{...d,_id:this.id}],{...o,parent:this.actor})}};
globalThis.Actor=class{prepareData(){this.system=clone(this._source.system);for(const i of this.items)i.system=model(i)}
 update(d,o={}){return cur().batch([{action:"update",documentName:"Actor",updates:[{...d,_id:this.id}]}]).then(r=>r[0]?.[0])}};
let ADV;function model(i){const s=clone(i._source.system);if(i.type==="Advantage"&&ADV){Object.setPrototypeOf(s,ADV.prototype);Object.defineProperty(s,"parent",{value:i,enumerable:false});i.parent=i.actor;s.prepareDerivedData()}return s}
const cur=()=>als.getStore();
globalThis.foundry.documents={modifyBatch:ops=>cur().batch(ops)};
ADV=(await imp("module/items/datamodel/advantage-item-datamodel.js")).default;
const {WoDActor}=await imp("module/actor/data/wod-actor-base.js");const {WoDItem}=await imp("module/items/data/wod-item-base.js");const AH=await imp("module/scripts/action-helpers.js");
export function world({blood=12,gen=13,active=true,list=false}={}){const s=clone(createPcActor({}));s._id="actor";Object.assign(s.system,{abilities:{},advantages:{},movement:{},bio:{splatfields:{generation:{label:"wod.bio.vampire.generation",value:gen,mod:0}}}});
 Object.assign(s.system.settings,{attributes:{defaultmaxvalue:5},abilities:{defaultmaxvalue:5},powers:{defaultmaxvalue:5}});
 const e={type:"blood_pool_capacity",settingtype:"",value:2,isactive:active};
 const b=list?{_id:"bonus",type:"Item",name:"Relikt",effects:[],flags:{},system:{isactive:active,bonuslist:[e,{type:"health_buff",settingtype:"bruised",value:1,isactive:active}]}}:{...clone(createBonus({...e,_id:"bonus"})),effects:[],flags:{}};
 const max=10+(active?2:0);
 s.items=[{_id:"blood",type:"Advantage",name:"Blood Pool",effects:[],flags:{worldofdarkness:{bloodPool:{base:10}}},system:{id:"bloodpool",label:"Blood",group:"",permanent:0,temporary:blood,max,perturn:1,roll:0,settings:{isvisible:true,usetemporary:true,usepermanent:false,useroll:false,highertemporary:false,order:0}}},b];return new Server(s)}
const find=(src,o)=>o.documentName==="Actor"?null:o.parentId?src.items.find(i=>i._id===o.parentId)?.effects:src.items;
function apply(src,o){if(o.documentName==="Actor"){for(const u of o.updates){const{items,_id,...r}=clone(u);merge(src,r);for(const i of items??[]){const t=src.items.find(x=>x._id===i._id);if(t)merge(t,i)}}return}
 const c=find(src,o);if(!c)return;if(o.action==="update")for(const u of o.updates){const t=c.find(x=>x._id===u._id);if(t)merge(t,u)}else if(o.action==="create")for(const d of o.data){if(!c.some(x=>x._id===d._id))c.push(clone(d))}else for(const id of o.ids){const i=c.findIndex(x=>x._id===id);if(i>=0)c.splice(i,1)}}
const bad=(src,o)=>{if(o.documentName==="Actor")return false;const c=find(src,o);if(!c)return true;const has=id=>c.some(x=>x._id===id);return o.action==="update"?o.updates.some(u=>!has(u._id)):o.action==="create"?o.data.some(d=>has(d._id)):!opt.laxdel&&o.ids.some(id=>!has(id))};
export class Server{constructor(src){Object.assign(this,{src,inbox:[],clients:[],log:[],hold:null})}
 item(id){return this.src.items.find(i=>i._id===id)}raw(){const s=this.item("blood").system;return `${s.temporary}/${s.max}/${s.perturn}`}markers(){return this.item("blood").effects.length}
 step(){const i=this.inbox.findIndex(m=>!(this.hold&&this.hold(m)));if(i<0)return false;const[m]=this.inbox.splice(i,1);const err=[];const t=clone(this.src);for(const o of m.ops){const b=bad(t,o);err.push(b);if(!b)apply(t,o)}
  const fail=err.some(Boolean);if(!fail)this.src=t;this.log.push(`${m.from.name}:${fail?"KONFLIKT":"ok"} ${this.raw()}`);
  for(const c of this.clients)if(c.online&&(!fail||c===m.from))c.queue.push({...m,err,fail});return true}}
export class Client{constructor(s,name){Object.assign(this,{server:s,name,online:true,epoch:0,queue:[],errors:[]});this.game={...G,user:{id:name,isGM:name==="MG"},actors:{invalidDocumentIds:new Set(),get:()=>undefined}};s.clients.push(this);this.load()}
 run(f){return als.run(this,f)}
 load(){this.epoch++;this.queue=[];this.src=clone(this.server.src);this.build()}
 build(){this.run(()=>{const c=this,src=this.src;const a=this.actor??=Object.create(WoDActor.prototype);const items=(a.items??[]).slice();
  Object.assign(a,{_source:src,_id:"actor",id:"actor",type:src.type,name:src.name,permission:3,isOwner:true,parent:null,pack:null});a.toObject=()=>clone(c.src);
  a.items=src.items.map(s=>{const i=items.find(x=>x.id===s._id)??Object.create(WoDItem.prototype);Object.assign(i,{_source:s,_id:s._id,id:s._id,uuid:"Actor.actor.Item."+s._id,type:s.type,name:s.name,actor:a,documentName:"Item"});i.toObject=function(){return clone(this._source)};
   i.effects=new Map(s.effects.map(e=>[e._id,eff(e,i)]));i.effects.find=f=>[...i.effects.values()].find(f);return i});
  a.items.get=id=>a.items.find(i=>i.id===id);a.getEmbeddedDocument=(t,id)=>a.items.get(id);a.updateEmbeddedDocuments=(t,d,o={})=>WoDItem.updateDocuments(d,{...o,parent:a});a.createEmbeddedDocuments=(t,d,o={})=>WoDItem.createDocuments(d,{...o,parent:a});a.deleteEmbeddedDocuments=(t,d,o={})=>WoDItem.deleteDocuments(d,{...o,parent:a});a.prepareData()})}
 batch(ops){const w=ops.map(o=>{const r={action:o.action,documentName:o.documentName};if(o.documentName==="ActiveEffect")r.parentId=o.parent.id;const c=find(this.src,r);
   if(o.action==="update")r.updates=o.updates.map(u=>{const{_id,...x}=expand(u);const base=o.documentName==="Actor"?this.src:c.find(i=>i._id===_id);if(!base)throw Error("brak dokumentu "+_id);return{...diff(base,x),_id}});
   else if(o.action==="create")r.data=clone(o.data).map(d=>({effects:[],flags:{},...d}));else{r.ids=clone(o.ids);if(r.ids.some(id=>!c.some(x=>x._id===id)))throw Error("brak dokumentu do usuniecia")}return r});
  if(w.every(o=>o.action==="update"&&o.updates.every(u=>Object.keys(u).length===1)))return Promise.resolve(ops.map(()=>[]));
  return new Promise((ok,no)=>this.server.inbox.push({from:this,ops:w,ok,no,ep:this.epoch}))}
 recv(){const m=this.queue.shift();if(!m)return false;const mine=m.from===this&&m.ep===this.epoch;
  m.ops.forEach((o,i)=>{if(!m.fail||(opt.phantom&&!m.err[i]))apply(this.src,o)});this.build();
  if(mine){if(m.fail&&!opt.mixed)m.no(Error("konflikt"));else this.run(()=>m.ok(m.ops.map((o,i)=>m.err[i]?[]:ids(o).map(id=>o.documentName==="ActiveEffect"?eff(o.action==="delete"?{_id:id}:o.data.find(d=>d._id===id),this.actor.items.get(o.parentId)):o.documentName==="Actor"?Object.assign(this.actor,{documentName:"Actor"}):this.actor.items.get(id)??{id,documentName:"Item"}))))}return true}
 act(f){return this.run(f).catch(e=>{this.errors.push(e.message)})}
 click(n){return this.act(async()=>{const p={length:1,0:{dataset:{name:"system.temporary",itemid:"blood"}},find:()=>({length:12,removeClass(){},each(){}})};globalThis.$=()=>({closest:()=>p});return AH.OnDotCounterChange.call({locked:true,actor:this.actor},{preventDefault(){}},{dataset:{index:String(n-1),state:"x"}})})}
 toggle(){return this.act(()=>AH.OnItemActive.call({actor:this.actor,render(){}},{preventDefault(){}},{getAttribute:k=>k==="data-type"?"isactive":"bonus"}))}
 generation(){return this.act(()=>AH.OnGenerationChange.call({actor:this.actor,render(){}},{preventDefault(){}},{getAttribute:k=>k==="data-source"?"reduce":"generation"}))}
 view(){const l=this.actor.items.get("blood").system,m=this.actor.system.advantages.bloodpool.system;return `${l.temporary}/${l.max}/${l.perturn}|${m.temporary}/${m.max}`}}
const ids=o=>o.action==="update"?o.updates.map(u=>u._id):o.action==="create"?o.data.map(d=>d._id):o.ids;
const eff=(e,p)=>({id:e._id,documentName:"ActiveEffect",parent:p,flags:e.flags,getFlag:(s,k)=>e.flags?.[s]?.[k]});
export async function settle(s,cs=s.clients){for(let n=0,idle=0;idle<130;){await tick();let any=s.step();for(const c of cs)if(c.online)any=c.recv()||any;idle=any?0:idle+1;if(++n>5000)throw Error("PETLA")}}
export async function f5(s){for(const c of s.clients)if(c.online){c.load();await settle(s)}}
export const rig=o=>{const s=world(o);return{s,p:new Client(s,"Gracz"),g:new Client(s,"MG")}};
export const active=s=>{const b=s.item("bonus");return b?(b.system.bonuslist?.length?b.system.bonuslist[0].isactive:b.system.isactive):null};
