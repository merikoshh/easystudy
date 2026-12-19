import React,{useState,useMemo} from 'react'
import {CalendarDays,ArrowRight,BookOpen,Lightbulb,TriangleAlert,Search,ArrowUp,ArrowDown} from 'lucide-react'
import type {Question} from './main'
import index from './data/dates.json?raw'
import graph from './data/relations.json?raw'
import './dates.css'

type Entry={topic?:string,id:string,q:number,p:number,start:number,end:number,left:number,right:number,year:number,date:string,category:number,authors:string[],person:string,work:string,warning:string}
type Profile={name:string,ids:number[],works:[string,number][],terms:[string,number][],research:[string,string,number][]}
type Props={record?:(n:number,ok:boolean,partial:boolean,key:string)=>void,all:Question[],source:(q:number,p:number,start:number,end:number)=>void}
export const dates:Entry[]=JSON.parse(index),profiles:Profile[]=JSON.parse(graph)
const cats=['Қаламгерлердің өмір сүрген жылдары','Шығармалардың жазылуы','Шығармалардың жариялануы','Ғылыми зерттеулер','Тарихи оқиғалар','Оқу-ағарту тарихы']
const modes=['Барлық дата','Датадан оқиғаны тап','Оқиғадан датаны тап','Өмір жылдары','Шығарма жылы','Хронология','Ұқсас даталар','Қателерді қайталау']
const authors=[...new Set(dates.flatMap(e=>e.authors))].sort((a,b)=>a.localeCompare(b,'kk'))
const sorted=dates.slice().sort((a,b)=>(a.year||9999)-(b.year||9999))
function shuffle<T,>(items:T[]){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function table(all:Question[]){
 return new Map(all.flatMap(q=>q.originalBlocks.map(b=>[b.paragraph,{q:q.id,text:b.text}] as const)))
}
type Table=ReturnType<typeof table>
function cut(e:Entry,t:Table){
 const a=Array.from(t.get(e.p)!.text)
 const part=(x:number,y:number)=>a.slice(x,y).join('')
 const before=(e.left?'…':'')+part(e.left,e.start)
 const after=part(e.end,e.right)+(e.right<a.length?'…':'')
 const hidden=(before+'[ … ]'+after).replace(/\d{4}(?:\s*[-–—]\s*\d{2,4})?/g,'••••')
 return {before,after,original:part(e.start,e.end),hidden:e.p===1921?e.work:hidden}
}
function hint(e:Entry){
 const parts=e.date.match(/\d+/g)||[]
 return parts.map(n=>n.length===4?n.slice(0,2)+' · '+n.slice(2):n).join(' → ')
}
function readErrors():string[]{try{return JSON.parse(localStorage.dateErrors||'[]')}catch{return []}}
function useSearch(){
 const [s,S]=useState('')
 return {s,field:<label className="search"><Search/><input type="search" placeholder="Жыл, есім немесе мәтін бойынша іздеу" value={s} onChange={ev=>S(ev.target.value)}/></label>}
}
export function Dates({all,source,record}:Props){
 const t=useMemo(()=>table(all),[all])
 const [mode,M]=useState(0),[category,C]=useState(-1),[author,A]=useState(''),[wrong,W]=useState(readErrors),[limit,L]=useState(12),[onlyWarn,O]=useState(false),[error,E]=useState(false)
 const {s,field}=useSearch()
 const pool=useMemo(()=>sorted.filter(e=>(!author||e.authors.includes(author))&&(category<0||category===e.category)&&(!onlyWarn||e.warning)&&(!s||[e.date,e.person,e.work,e.authors.join(' '),cut(e,t).before+cut(e,t).original+cut(e,t).after,'№ '+e.q].join(' ').toLowerCase().includes(s.trim().toLowerCase()))),[s,author,category,onlyWarn,t])
 const deck=pool.filter(e=>mode===3?e.person:mode===4?e.work&&[1,2].includes(e.category)&&(![850,1940,1948,2802,1937].includes(e.p)||e.year<=1909):mode===5||mode===6?e.year:mode===7?wrong.includes(e.id):true)
 function grade(correct:Entry[],bad:Entry[]){
 const ids=[...new Set([...wrong.filter(id=>!correct.some(e=>e.id===id)),...bad.map(e=>e.id)])]
 for(const x of correct)record?.(x.q,true,true,'date:'+x.id)
 for(const x of bad)record?.(x.q,false,true,'date:'+x.id)
 W(ids);try{localStorage.dateErrors=JSON.stringify(ids)}catch{E(true)}
 }
 function origin(e:Entry){return <button className="origin" onClick={()=>source(e.q,e.p,e.start,e.end)}><BookOpen/>Қай сұрақтан алынды? · № {e.q} · {e.p}-абзац</button>}
 function card(e:Entry){
 const {before,original,after}=cut(e,t)
 return <article className="panel datecard" key={e.id}>
 <div className="bar"><strong>{e.date}</strong><small>{cats[e.category]}{e.topic?' · '+e.topic:''}</small></div>
 {e.authors.length>0&&<div className="bar">{e.authors.map(a=><button key={a} className="by" onClick={()=>{A(a);M(0);window.scrollTo(0,0)}}>{a}</button>)}</div>}
 {e.work&&<b>{e.work}</b>}
 <p>{before}<mark>{original}</mark>{after}</p>
 {e.warning&&<div className="caution"><TriangleAlert/>Құжатта әртүрлі берілген дерек · {e.warning}</div>}
 {!e.year&&<p>Жыл қысқаша берілген. Ғасыр қосылмады.</p>}
 <details><summary><Lightbulb/>Есте сақтау амалы</summary><b>{hint(e)}</b> · {e.person||e.work||e.authors[0]||cats[e.category]}<p>Санды жұптап айтып, соңғы екі цифрды осы үзіндімен байланыстырыңыз. {e.year>0&&<>Соңғы цифрдың бейнесі — {['сақина','қалам','аққу','қос доға','орындық','ілмек','құлып','орақ','көзілдірік','шар'][e.year%10]}. Оны осы оқиғамен бірге елестетіңіз.</>} Бұл жаттау тәсілі, тарихи дерек емес.</p></details>
 {origin(e)}</article>
 }
 return <div className="atlas">
 <div className="bar mb-4"><CalendarDays/><h3>90 жауаптан алынған жылдар</h3><small>{deck.length} дерек</small></div>
 <div className="modegrid">{modes.map((m,i)=><button key={m} className={mode===i?'selected':''} onClick={()=>{M(i);L(12)}}>{m}{i===7?' · '+wrong.length:''}</button>)}</div>
 <div className="datefilters">{field}<select aria-label="Автор" value={author} onChange={x=>A(x.target.value)}><option value="">Барлық автор</option>{authors.map(a=><option key={a}>{a}</option>)}</select>
 <select aria-label="Санат" value={category} onChange={x=>C(+x.target.value)}><option value={-1}>Барлық санат</option>{cats.map((c,i)=><option key={i} value={i}>{c}</option>)}</select></div>
 <label className="mb-4"><input type="checkbox" checked={onlyWarn} onChange={()=>O(!onlyWarn)}/> Тек қайшы деректер</label>
 {error&&<p>Браузер қателер тізімін сақтай алмады.</p>}
 {mode===0?<><div className="dategrid">{deck.slice(0,limit).map(card)}</div>{!deck.length&&<p>Сәйкес дата табылмады.</p>}{limit<deck.length&&<button className="primary mt-4" onClick={()=>L(limit+12)}>Тағы көрсету</button>}</>:
 <Session key={JSON.stringify([mode,s,author,category,onlyWarn])} {...{mode,deck,grade,card,origin,t}}/>}
 </div>
}
type SessionProps={mode:number,deck:Entry[],t:Table,grade:(yes:Entry[],no:Entry[])=>void,card:(e:Entry)=>React.ReactNode,origin:(e:Entry)=>React.ReactNode}
function Session({mode,deck,t,grade,card,origin}:SessionProps){
 const [round,R]=useState(0),[at,N]=useState(0),[picked,B]=useState(''),[score,S]=useState(0)
 // Freeze each review round so removing a corrected error cannot skip its neighbour.
 const seq=useMemo(()=>shuffle(deck),[round])
 const [order,U]=useState<Entry[]|null>(null)
 const e=seq[at]
 const byEvent=mode===1
 const caption=(x:Entry)=>byEvent?cut(x,t).hidden:x.date
 const options=useMemo(()=>{
 if(!e)return []
 const candidates=shuffle(dates.filter(x=>x.category===e.category&&!!x.person===!!e.person&&x.date!==e.date&&x.p!==e.p&&(!byEvent||(!cut(x,t).original.includes(e.date)&&!t.get(x.p)!.text.slice(x.left,x.right).includes(String(e.year))))))
 const values=new Set<string>([caption(e)])
 for(const a of candidates){if(values.size>=4)break;values.add(caption(a))}
 return shuffle([...values])
 },[e])
 function advance(){N(at+1);B('');U(null)}
 function restart(){R(round+1);N(0);S(0);B('');U(null)}
 if(!seq.length)return <div className="panel">{mode===7?'Қайталауға қате жауап жоқ.':'Бұл сүзгіге сәйкес дерек жоқ. Басқа санатты таңдаңыз.'}</div>
 if(!e)return <div className="panel"><h3>Дұрыс жауаптар · {score} / {seq.length}</h3><button className="selected mt-4" onClick={restart}>Қайта бастау</button></div>
 const next=<button className="primary mt-4" onClick={advance}>{at+1===seq.length?'Аяқтау':'Келесі'}<ArrowRight/></button>
 if(mode===6){
 const second=seq.filter(a=>a.year!==e.year).sort((a,b)=>Math.abs(a.year-e.year)-Math.abs(b.year-e.year))[0]
 if(!second)return <p>Салыстыру үшін кемінде екі түрлі жыл қажет.</p>
 return <><h3 className="mb-3">Басталу жылдарының айырмасы · {Math.abs(e.year-second.year)} жыл</h3><div className="dategrid">{card(e)}{card(second)}</div>{next}</>
 }
 if(mode===5){
 const choices=[...new Map(seq.slice(at).concat(seq.slice(0,at)).map(x=>[x.year,x])).values()].slice(0,4)
 if(choices.length<2)return <p>Кемінде екі түрлі жыл қажет.</p>
 const list=order||choices
 const correct=list.slice().sort((a,b)=>a.year-b.year)
 const good=list.filter((x,i)=>x===correct[i])
 function move(i:number,j:number){const a=list.slice();[a[i],a[j]]=[a[j],a[i]];U(a)}
 return <div className="panel"><h3>Ерте жылдан кеш жылға қарай орналастырыңыз</h3><p>Аралықтың бірінші жылын салыстырыңыз.</p>
 {list.map((x,i)=><div className="bar sorting" key={x.id}><b>{i+1}. {x.date}</b><button aria-label="Жоғары" disabled={!!picked||!i} onClick={()=>move(i,i-1)}><ArrowUp/></button><button aria-label="Төмен" disabled={!!picked||i===list.length-1} onClick={()=>move(i,i+1)}><ArrowDown/></button>{origin(x)}</div>)}
 {picked?<><p>{good.length===list.length?'Дұрыс!':'Дұрыс рет'} · {correct.map(x=>x.date).join(' → ')}</p>{next}</>:<button className="primary mt-4" onClick={()=>{B('done');grade(good,list.filter(x=>!good.includes(x)));S(score+Number(good.length===list.length))}}>Тексеру</button>}</div>
 }
 const prompt=byEvent?'Осы дата қай үзіндіге сәйкес келеді?':mode===3?'Қай жылдары өмір сүрген?':mode===4?(e.p===545?'Қай жылы жырланған?':e.category===1?'Қай жылы жазылған?':'Басылымы қай жылы шыққан?'):'Үзіндідегі [ … ] орнына қай дата келеді?'
 return <div className="panel session"><small>№ {e.q} сұрақ бойынша · {at+1} / {seq.length}</small>
 <h2>{byEvent?e.date:mode===3?e.person:mode===4?e.work:prompt}</h2>
 {byEvent||mode===3||mode===4?<p>{prompt}</p>:<p>{cut(e,t).hidden}</p>}
 {e.warning&&!picked&&<p className="caution">Құжатта әртүрлі берілген дерек. № {e.q} жауабына сүйеніңіз.</p>}
 {mode===3&&e.warning&&<p>{cut(e,t).hidden}</p>}
 <div className="bar my-4">{options.map(opt=><button key={opt} disabled={!!picked} className={picked&&opt===caption(e)?'right':picked===opt?'miss':''} onClick={()=>{B(opt);const ok=opt===caption(e);S(score+Number(ok));grade(ok?[e]:[],ok?[]:[e])}}>{opt}</button>)}</div>
 {picked?<><h3>{picked===caption(e)?'Дұрыс!':'Қате жауап. Дата қайталау тізіміне қосылды.'}</h3>{next}{card(e)}</>:origin(e)}</div>
}
export function Relations({all,source}:Props){
 const t=useMemo(()=>table(all),[all])
 const {s,field}=useSearch()
 const [name,A]=useState('Абай'),[kind,K]=useState(0)
 const matches=profiles.filter(a=>JSON.stringify([a.name,a.works.map(w=>w[0]),a.research.map(r=>r.slice(0,2)),a.terms.map(x=>x[0])]).toLowerCase().includes(s.trim().toLowerCase()))
 const a=matches.find(x=>x.name===name)||matches[0]
 function link(label:string,p:number){
 if(p<0)return <button key={label} className='linkchip' onClick={()=>source(-p,all[-p-1].originalBlocks[0].paragraph,0,0)}>{label}<small>№ {-p}</small></button>
 const ref=t.get(p)!,start=Math.max(0,ref.text.toLowerCase().indexOf(label.toLowerCase()))
 return <button key={label+p} className="linkchip" onClick={()=>source(ref.q,p,start,start+label.length)}>{label}<small>№ {ref.q}</small></button>
 }
 function section(title:string,items:React.ReactNode[]){
 return <div className="rel"><h3>{title}</h3><div className="bar">{items.length?items:<p>Бұл авторға қатысты бөлек дерек белгіленбеген.</p>}</div></div>
 }
 return <div className="atlas">{field}<div className="bar mb-4">{matches.map(x=><button key={x.name} className={a===x?'selected':''} onClick={()=>{A(x.name);K(0)}}>{x.name}</button>)}</div>
 {!a?<p>Сәйкес байланыс табылмады.</p>:<div className="panel">
 <h3><BookOpen/>{a.name}</h3><p>Атауын таңдасаңыз, құжаттағы үзінді ашылады. Бағыттар мен көркемдік тәсілдер авторға арналған жауаптардан алынған.</p>
 {section('Шығармалар мен мәтіндер',a.works.map(([x,p])=>link(x,p)))}
 {section('Зерттеуші мен еңбегі',a.research.map(([who,x,p])=><div key={x} className="bar research"><b>{who}</b><ArrowRight/>{link(x,p)}</div>))}
 {section('Әдеби бағыттар мен жанрлар',a.terms.filter(([x])=>!features.has(x)).map(([x,p])=>link(x,p)))}
 {section('Көркемдік ерекшеліктер',a.terms.filter(([x])=>features.has(x)).map(([x,p])=>link(x,p)))}
 <h2>Сұрақтардағы байланыстар</h2>
 <div className="bar">{a.ids.map(n=><button className={kind===n?'selected':''} key={n} onClick={()=>K(n)}>№ {n}</button>)}</div>
 {kind&&a.ids.includes(kind)?<><p>{all[kind-1].question}</p><button className="primary mt-3" onClick={()=>source(kind,all[kind-1].originalBlocks[0].paragraph,0,0)}>Жауапқа өту</button></>:null}
 </div>}
 <details><summary>Барлық 90 сұрақтың атау көрсеткіші</summary><p>Әр жауапта кездесетін есімдер мен тырнақшадағы атаулар. Бірге аталу авторлықты білдірмейді.</p>{all.filter(q=>[q.question,...q.people,...q.researchers,...q.works].join(' ').toLowerCase().includes(s.toLowerCase())).map(q=><details key={q.id}><summary>№ {q.id} · {q.question}</summary><p>{[...q.people,...q.researchers,...q.works].join(' · ')}</p><button onClick={()=>source(q.id,q.originalBlocks[0].paragraph,0,0)}>Оқу бөлмесін ашу</button></details>)}</details></div>
}
const features=new Set('теңеу эпитет метафора кейіптеу қайталау аллитерация ассонанс ұйқас портрет символ гипербола әсірелеу буын шумақ тармақ'.split(' ').concat('риторикалық сұрақ'))



