import React,{useState,useMemo,useRef} from 'react'
import {Layers,Brain,PenLine,PanelsTopLeft,BookOpen,RotateCcw,ArrowRight,Shuffle,Undo2,CalendarDays} from 'lucide-react'
import {Text,shuffle,type Question} from './main'
import raw from './data/learning.json?raw'
import dRaw from './data/dates.json?raw'
import './learning.css'

type Card={q:number,p:number,kind:number,front:string,back:string}
type Gap={q:number,p:number,kind:number,before:string,answer:string,after:string}
type Task={q:number,method:string,subject:string,model:boolean,labels:string[],items:{text:string,p:number}[]}
type Rate=(id:number,ok:boolean,partial?:boolean,key?:string)=>void
const kit:{cards:Card[],blanks:Gap[],tasks:Task[]}=JSON.parse(raw)
const dates:{q:number,p:number,date:string,warning:string}[]=JSON.parse(dRaw)
const tabs=['Флеш-карталар','Бос орын','Біртіндеп ашу','Әдеби талдау']
const ico=[Layers,PenLine,Brain,PanelsTopLeft]
const cardTypes=['Дата мен оқиға','Автор мен шығарма','Шығарма мен тақырып','Зерттеуші мен еңбек','Термин мен анықтама','Кейіпкер мен шығарма','Әдеби бағыт пен өкілдері','Көркемдік тәсіл мен мысал','Үзінді мен тірек сөз']
const gapTypes=['Даталар','Есімдер','Шығармалар','Терминдер']
const ratings=['Білмедім','Қиналдым','Білемін','Оңай']
const methods=Array.from(new Set(kit.tasks.map(t=>t.method)))
function identity(prefix:string,s:string){
 let h=0
 for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0
 return prefix+h.toString(36)
}
export const bank=kit.cards.map(item=>({...item,key:identity('f'+item.q+'-',item.front+item.back)}))
export const gaps=kit.blanks.map(item=>({...item,key:identity('g'+item.q+'-',item.before+item.answer+item.after)}))
function norm(s:string){return s.normalize('NFC').toLocaleLowerCase('kk').replace(/[\p{P}\s]+/gu,'')}
export function matchesGap(g:Gap,s:string){
 if(g.kind!==0)return !!norm(s)&&norm(s)===norm(g.answer)
 const clean=(x:string)=>x.trim().replace(/[‐‑‒–—−]/g,'-').replace(/\s*-\s*/g,'-')
 return clean(s)===clean(g.answer)
}
function stored<T,>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
function Original({q,p}:{q:Question,p?:number}){
 return <details className="original" key={q.id+'-'+p}><summary><BookOpen/>Түпнұсқа жауап · № {q.id}</summary>
 <h3>{q.question}</h3>
 {p&&p>0?<button className="selected mt-3" onClick={e=>e.currentTarget.closest('details')?.querySelector('.answer')?.children[p-q.originalBlocks[0].paragraph]?.scrollIntoView({block:'center'})}>{p}-абзацқа өту</button>:null}
 <Text q={q}/></details>
}
function Cue({q,rate}:{q:Question,rate:Rate}){
 const [keyCount,K]=useState(0),[showDate,D]=useState(false),[part,P]=useState(0),[reveal,R]=useState(0),[full,F]=useState(false),[saved,S]=useState('')
 const blocks=q.originalBlocks.filter(b=>b.text.replace(/^Жауап:/,'').trim()||b.image)
 const b=blocks[part]
 const words=Array.from(new Set([...q.keywords,...q.people,...q.literaryTerms,...q.works])).filter(w=>w.trim()&&q.originalAnswer.toLowerCase().includes(w.toLowerCase()))
 const ds=dates.filter(e=>e.q===q.id)
 const near=ds.find(e=>e.p===b.paragraph)||ds[0]
 function change(n:number){P(n);R(0);D(false);F(false)}
 return <><div className="bar my-4">
 <button className="selected" disabled={keyCount===words.length} onClick={()=>K(keyCount+1)}>{keyCount?'Келесі тірек сөз':'Бірінші тірек сөз'}</button>
 <button onClick={()=>D(!showDate)}><CalendarDays/>{showDate?'Датаны жасыру':'Маңызды дата'}</button></div>
 <div className="bar">{words.slice(0,keyCount).map(w=><span className="tag l1" key={w}>{w}</span>)}</div>
 {showDate&&<p>{near?near.date+' · '+near.p+'-абзац '+(near.warning?' · Құжатта әртүрлі берілген дерек. '+near.warning:''):'Осы жауаптан нақты жыл табылмады.'}</p>}
 <div className="bar mt-5"><button disabled={!part} onClick={()=>change(part-1)}>← Алдыңғы</button><small>Абзац · {part+1} / {blocks.length}</small><button disabled={part===blocks.length-1} onClick={()=>change(part+1)}>Келесі →</button></div>
 <div className="bar my-3"><button onClick={()=>R(1)} disabled={!b.text.trim()}>Бастапқы сөз</button><button onClick={()=>R(2)}>Толық абзац</button><button className="primary" onClick={()=>F(!full)}>{full?'Жауапты жасыру':'Толық жауап'}</button></div>
 {full?<Text q={q}/>:reveal===2?<Text q={{...q,originalBlocks:[b]}}/>:reveal===1?<h2>{b.text.replace(/^Жауап:/,'').match(/[\p{L}\d]+(?:[-–][\p{L}\d]+)*/u)?.[0]}…</h2>:null}
 <div className="bar mt-4"><button onClick={()=>{change(0);K(0);S('')}}><RotateCcw/>Қайта еске түсіру</button>{[false,true].map(ok=><button key={String(ok)} onClick={()=>{rate(q.id,ok);S(ok?'Есіме түсті':'Қайталау керек')}} className={saved===(ok?'Есіме түсті':'Қайталау керек')?'selected':''}>{ok?'Есіме түсті':'Қайталау керек'}</button>)}</div></>
}
function Board({task,rate}:{task:Task,rate:Rate}){
 const {items,labels,method,q}=task
 const free=q===88
 const [model,M]=useState<number[]|null>(()=>free?stored<number[]|null>('insert88',null):items.map((_,i)=>i))
 const [row,U]=useState(()=>items.map(()=>-1)),[pick,B]=useState(-1),[checked,C]=useState(false),[lost,L]=useState(false)
 const [order,A]=useState(()=>shuffle(items.map((_,i)=>i)))
 function clear(){U(items.map(()=>-1));B(-1);C(false);A(shuffle(order))}
 function place(at:number,x=pick){
 if(x===-1){if(row[at]!==-1)U(row.map((v,j)=>j===at?-1:v));C(false);return}
 const next=row.map((v,i)=>v===x?-1:i===at?x:v)
 U(next);B(-1);C(false)
 }
 const correct=model&&row.every((x,i)=>x===model[i])
 function verify(){
 if(!model){M(row);try{localStorage.insert88=JSON.stringify(row)}catch{L(true)}clear();return}
 C(true);rate(q,!!correct,true,'board:'+q+task.subject)
 }
 return <div className="method">
 <h3>{method} {task.subject&&' · '+task.subject}</h3>
 <p>{free?(model?'Сақтаған өз жіктеуіңізді қайта құрастырыңыз.':'Жеке INSERT кестеңізді жасаңыз. Әр үзіндіні өз түсінігіңізге сай бөліп, сақтаңыз.'):task.model?'Бұл — түпнұсқа үзінділерінен құрастырылған жаттығу үлгісі. Басқа талдау да мүмкін.':'Үзінділерді құжаттағы жіктеу бойынша орналастырыңыз.'}</p>
 {q===74&&<p>Жауапта үш поэма жеке-жеке салыстырылмаған. Шығыс дәстүрі мен Абайдың тәсілін салыстырыңыз.</p>}
 <p>Үзіндіні таңдап, ұяшықты басыңыз немесе сүйреп апарыңыз. Орналасқан үзіндіні бассаңыз, ол тізімге қайтады.</p>
 <div className="pieces">{order.filter(x=>!row.includes(x)).map(x=><button draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',String(x));B(x)}} key={x} aria-pressed={pick===x} className={pick===x?'selected':''} onClick={()=>B(pick===x?-1:x)}>{items[x].text}</button>)}</div>
 <div className={'slots board'+methods.indexOf(method)}>{labels.map((label,i)=><button key={label} className={checked?(model![i]===row[i]?'yes':'no'):''} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain');if(order.some(x=>String(x)===v))place(i,+v)}} onClick={()=>place(i)}>
 <b>{label}</b><span>{row[i]>=0?items[row[i]].text:'＋ Үзіндіні орналастыру'}</span>
 {checked&&model![i]!==row[i]&&<small>Үлгі бойынша · {items[model![i]].text}</small>}</button>)}</div>
 <div className="bar"><button className="primary" disabled={row.includes(-1)||checked} onClick={verify}>{model?'Тексеру':'Жіктеуді сақтап, жаттығу'}</button><button onClick={clear}><RotateCcw/>Қайта бастау</button>
 {free&&model&&<button onClick={()=>{M(null);clear()}}>Жаңа жіктеу</button>}</div>
 {checked&&<p role="status">{correct?'Барлық ұяшық дұрыс!':row.filter((x,i)=>x===model![i]).length+' / '+row.length+' ұяшық үлгімен сәйкес келді.'}</p>}
 {lost&&<p>Жіктеу осы жаттығу біткенше ғана сақталады.</p>}
 </div>
}
type Props={all:Question[],pool:Question[],start:number,rate:Rate,reduce:boolean}
export function Learning({all,pool,start,rate,reduce}:Props){
 const [mode,M]=useState(start),[kind,K]=useState(-1),[id,I]=useState(0),[review,V]=useState(false)
 const [scores,H]=useState(()=>stored<Record<string,number>>('learning-ratings',{})),[error,E]=useState(false)
 const [round,T]=useState(0),[at,N]=useState(0),[flip,F]=useState(false),[input,B]=useState(''),[checked,C]=useState(false)
 const box=useRef<HTMLDivElement>(null)
 const categories=mode===0?cardTypes:mode===1?gapTypes:mode===3?methods:[]
 const source=mode===0?bank:gaps
 const qs=pool.filter(q=>mode===3?kit.tasks.some(t=>t.q===q.id&&(kind===-1||methods[kind]===t.method)):mode===2||kind===-1||source.some(x=>x.q===q.id&&x.kind===kind))
 const active=new Set(qs.filter(q=>!id||id===q.id).map(q=>q.id))
 const candidates=source.filter(c=>active.has(c.q)&&(kind===-1||c.kind===kind))
 const difficult=candidates.filter(c=>scores[c.key]<2)
 // Keep the order fixed while a user grades cards in a review session.
 const list=useMemo(()=>{
 const batch=mode<2?(review?difficult:candidates):mode===2?qs.filter(q=>active.has(q.id)):kit.tasks.filter(t=>active.has(t.q)&&(kind<0||t.method===methods[kind]))
 return round?shuffle([...batch]):[...batch]
 },[mode,kind,id,review,round])
 const row=list[at]
 const current=row?all[('q' in row?row.q:row.id)-1]:null
 const result=row&&'answer' in row&&matchesGap(row,input)
 function next(i:number){N(i);C(false);F(false);B('');if(box.current&&box.current.getBoundingClientRect().top<0)box.current.scrollIntoView({block:'start'})}
 function reset(){next(0);T(0)}
 function choose(i:number){M(i);K(-1);I(0);V(false);reset()}
 function mark(key:string,r:number){
 const data={...scores,[key]:r}
 H(data);try{localStorage.setItem('learning-ratings',JSON.stringify(data))}catch{E(true)}
 if(current)rate(current.id,r>=2,true,key)
 }
 return <div className={'learn '+(reduce?'still':'')}>
 <div className="bar practiceTabs">{tabs.map((label,i)=>{const Icon=ico[i];return <button key={i} className={mode===i?'selected':''} onClick={()=>choose(i)}><Icon/>{label}</button>})}</div>
 <div className="filters">
 {!!categories.length&&<select value={kind} aria-label="Жаттығу түрі" onChange={e=>{K(+e.target.value);if(mode===3||(+e.target.value!==-1&&!source.some(x=>x.q===id&&x.kind===+e.target.value)))I(0);reset()}}><option value={-1}>{mode===3?'Барлық әдіс':'Барлық бағыт'}</option>{categories.map((label,i)=><option key={i} value={i}>{label}</option>)}</select>}
 <select aria-label="Сұрақты таңдау" value={id} onChange={e=>{I(+e.target.value);reset()}}><option value={0}>Барлық сұрақ · {qs.length}</option>{qs.map(q=><option key={q.id} value={q.id}>№ {q.id} · {q.question.slice(0,75)}</option>)}</select>
 </div>
 {mode<2&&<div className="bar my-3"><button className={review?'selected':''} onClick={()=>{V(!review);reset()}}><Undo2/>Қиындарын қайталау · {difficult.length}</button><button onClick={()=>{T(round+1);next(0)}}><Shuffle/>Араластыру</button></div>}
 {error&&<p role="alert">Браузер бағаларды сақтай алмады.</p>}
 <div className="panel learnbox" ref={box}>
 {!current||!row?<><h3>{list.length?'Жаттығу аяқталды':review?'Қайталауға белгіленген тапсырма жоқ':'Осы сүзгіде жаттығу жоқ'}</h3><button className="selected mt-4" onClick={()=>choose(mode)}>Барлығын ашу</button></>:<>
 <div className="bar justify-between"><small>№ {current.id} · {current.level}</small><b>{at+1} / {list.length}</b></div>
 <div className="meter my-3"><div style={{width:(at+1)*100/list.length+'%'}}/></div>
 {mode>=2&&<h2>{current.question}</h2>}
 {mode<2&&<details><summary>Емтихан сұрағы</summary>{current.question}</details>}
 {'front' in row&&<>
 <button key={row.key} className={'flip '+(flip?'turned':'')} onClick={()=>F(!flip)} aria-pressed={flip} aria-label={flip?'Дұрыс жауап. '+row.back+' Сұраққа оралу':row.front+' Жауапты көру'}>
 <span className="rotor"><span className="face" aria-hidden={flip}><small>{cardTypes[row.kind]}</small><b>{row.front}</b><span>Жауапты көру үшін басыңыз</span></span>
 <span className="face reverse" aria-hidden={!flip}><small>Дұрыс жауап</small><b>{row.back}</b><span>Сұраққа оралу</span></span></span>
 </button>
 <div className="ratings4">{ratings.map((label,i)=><button className={'grade'+i} key={i} disabled={!flip} onClick={()=>{mark(row.key,i);next(at+1)}}>{label}</button>)}</div>
 {scores[row.key]!==undefined&&<p>Соңғы баға · {ratings[scores[row.key]]}</p>}
 </>}
 {'answer' in row&&<form key={row.key} onSubmit={e=>{e.preventDefault();if(!checked&&input.trim()){C(true);mark(row.key,result?2:0)}}}>
 <small>{gapTypes[row.kind]} · {row.p}-абзац</small>
 <div className="phrase">{row.before}<b> ______ </b>{row.after}</div>
 <p>{row.kind===0?'Жылды немесе жыл аралығын мәтіндегідей жазыңыз.':'Мәтіндегі сөзді жалғауымен жазыңыз. Регистр мен тыныс белгілері есепке алынбайды.'}</p>
 <input className="search mt-4" aria-label="Жасырылған жауап" placeholder="Жауабыңыз" autoComplete="off" required value={input} disabled={checked} onChange={e=>B(e.target.value)}/>
 {checked?<div role="status" className={'feedback '+(result?'yes':'no')}><b>{result?'Дұрыс!':'Дұрыс жауап — '+row.answer}</b><p>{row.before}<mark>{row.answer}</mark>{row.after}</p>{!result&&<button type="button" onClick={()=>{B('');C(false)}}>Қайта көру</button>}</div>:<button type="submit" className="primary" disabled={!input.trim()}>Тексеру</button>}
 </form>}
 {'originalBlocks' in row&&<Cue key={row.id} q={current} rate={rate}/>}
 {'items' in row&&<Board key={row.q+row.subject} task={row} rate={rate}/>}
 {mode<2&&'p' in row&&(flip||checked)&&dates.filter(e=>e.p===row.p&&e.warning).slice(0,1).map(e=><p key={e.p} className="caution">Құжатта әртүрлі берілген дерек · {e.warning}</p>)}
 <Original q={current} p={'p' in row?row.p:undefined}/>
 <div className="bar justify-between"><button disabled={at===0} onClick={()=>next(at-1)}>← Алдыңғы</button><button onClick={()=>next(at+1)}>{at+1===list.length?'Аяқтау':'Келесі'}<ArrowRight/></button></div>
 </>}
 </div></div>
}

