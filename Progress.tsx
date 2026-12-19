import React,{useEffect,useRef,useState} from 'react'
import {motion,AnimatePresence,useReducedMotion} from 'framer-motion'
import {Award,BookOpen,CalendarDays,Check,ChevronRight,Gamepad2,GraduationCap,History,Layers,RotateCcw,Sparkles,Star,X} from 'lucide-react'
import type {Data,Question} from './main'
import {bank,gaps} from './Learning'
import {dates} from './Dates'
import {type Ticket,storage,gradeLabel} from './Exam'
import './progress.css'

export type DayStats={opened:number[],games:[number,number,number][],dates:[number,number],cards:number,blanks:number}
export function emptyDay():DayStats{return {opened:[],games:[],dates:[0,0],cards:0,blanks:0}}
export const gameNames=['Дұрыс сөзді тап','Адасқан әріптер']
const levels=['Жеңіл','Орташа','Қиын']
const legend=['Оқылмаған','Оқылып жатыр','Қайталау қажет','Меңгерілген']
const awards=['Алғашқы 5 сұрақ','10 сұрақ',...levels.map(x=>x+' деңгей аяқталды'),'Барлық 90 сұрақ']
function milestones(ids:number[]){
 return [ids.length>=5,ids.length>=10,...levels.map((_,i)=>ids.filter(n=>n>i*30&&n<=i*30+30).length===30),ids.length===90]
}
export function Rewards({d,earn}:{d:Data,earn:(values:number[])=>void}){
 const previous=useRef(milestones(d.known))
 const [message,M]=useState('')
 const reduced=useReducedMotion()||d.reduce
 useEffect(()=>{
  const now=milestones(d.known)
  const unlocked=now.flatMap((v,i)=>v&&!d.earned.includes(i)?[i]:[])
  const fresh=unlocked.filter(i=>!previous.current[i])
  previous.current=now
  if(unlocked.length)earn([...d.earned,...unlocked])
  if(fresh.length)M(fresh.map(i=>awards[i]).join(' · '))
 },[d.known,d.earned])
 useEffect(()=>{
  if(!message)return
  const timer=setTimeout(()=>M(''),4800)
  return ()=>clearTimeout(timer)
 },[message])
 return <AnimatePresence>{message&&<motion.div role="status" className="reward" initial={{opacity:0,y:reduced?0:14}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reduced?0:.3}}>
 <motion.span animate={reduced?{}:{scale:[.85,1.15,1],rotate:[-8,5,0]}}><Award/></motion.span>
 <div><small>Жаңа жетістік</small><h3>{message}</h3></div>
 <button aria-label="Жетістікті жабу" onClick={()=>M('')}><X/></button></motion.div>}</AnimatePresence>
}
function read<T,>(key:string,base:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')??base}catch{return base}
}
function stamp(ms:number){
 const date=new Date(ms)
 return new Date(ms-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const percent=(n:number,total:number)=>total?Math.round(n/total*100)+'%':'—'
const summary=(n:number,total:number)=>total?n+' / '+total+' · '+percent(n,total):'Нәтиже жоқ'
type Props={all:Question[],d:Data,due:number[],open:(id:number)=>void,go:(page:number,l?:string,f?:string)=>void,progress:React.ReactNode}
export function Progress({all,d,due,open,go,progress}:Props){
 const [show,S]=useState('')
 const scores=read<Record<string,number>>('learning-ratings',{})
 const tests=read<Ticket[]>(storage,[]).filter(x=>x.finished)
 const finished=tests.filter(t=>t.parts.every(p=>p.grade))
 const avg=finished.length?(finished.reduce((sum,t)=>sum+t.parts.reduce((a,p)=>a+p.grade,0),0)/(finished.length*3)).toFixed(1):'—'
 const learned=dates.filter(e=>d.dateKnown.includes(e.id))
 const missed=new Set(read<string[]>('dateErrors',[]))
 const wrong=dates.filter(e=>missed.has(e.id))
 const done=bank.filter(x=>scores[x.key]>=2)
 const difficult=bank.filter(x=>scores[x.key]<2)
 const cloze=gaps.filter(x=>scores[x.key]>=2)
 const days=[...new Set([...Object.keys(d.log),...Object.keys(d.activity),...tests.map(t=>stamp(t.finished))])].sort().reverse()
 const rounds=Object.values(d.activity).flatMap(a=>a.games)
 const points=rounds.filter(x=>x[2]).length
 const readIds=[...new Set([...d.read,...d.known])]
 const current=(id:number)=>due.includes(id)?2:d.known.includes(id)?3:readIds.includes(id)||d.started.includes(id)?1:0
 const overall=d.known.length
 const summaries=[
  {name:'Меңгерілген',ids:d.known,Icon:Check},
  {name:'Оқылған',ids:readIds,Icon:BookOpen},
  {name:'Қайталау қажет',ids:due,Icon:RotateCcw}
 ]
 function links(ids:number[]){
  return ids.length?<div className="bar statlinks">{[...new Set(ids)].sort((a,b)=>a-b).map(n=><button key={n} title={all[n-1]?.question} onClick={()=>open(n)}>№ {n}</button>)}</div>:<p>Бұл тізім әзірге бос.</p>
 }
 return <div className="analytics">
 <section className="panel summaryTop">
 <div className="bar"><div className="progressCircle" style={{background:'conic-gradient(#d96c9f '+overall*4+'deg,#fff 0)'}}><b>{percent(overall,90)}</b></div><div><small>ЖАЛПЫ ПРОГРЕСС</small><h2>{overall} / 90 сұрақ меңгерілді</h2></div></div>
 <div className="stattiles">{summaries.map(({name,ids,Icon})=><button key={name} aria-expanded={show===name} className={show===name?'selected':''} onClick={()=>S(show===name?'':name)}><Icon/><span>{name}</span><b>{ids.length}</b></button>)}</div>
 {summaries.filter(x=>x.name===show).map(x=><div key={x.name}>{links(x.ids)}</div>)}
 </section>
 {progress}
 <section className="panel mapPanel">
 <div className="bar justify-between"><h3>90 сұрақтың картасы</h3><small>Сұрақты ашу үшін нөмірін таңдаңыз</small></div>
 <div className="bar legend">{legend.map((label,i)=><span key={label}><i className={'sq'+i}/>{label} · {all.filter(q=>current(q.id)===i).length}</span>)}</div>
 <div className="mapGrid">{levels.map((l,i)=><div key={l}><b>{l} деңгей</b><div className="numbers">{all.slice(i*30,i*30+30).map(q=>{
 const status=current(q.id)
 return <button key={q.id} title={q.question} className={'sq'+status} aria-label={'№ '+q.id+' · '+legend[status]} onClick={()=>open(q.id)}>{q.id}</button>
 })}</div></div>)}</div>
 <details><summary>Көрсеткіштер қалай есептеледі?</summary>
 <p>Сұрақты ашу оқуды бастайды. «Оқып шықтым» немесе толық жауапқа берілген баға оқылғандар тізіміне кіреді. «Жақсы білемін», толық жауапты еске түсіру немесе емтихандағы 4–5 балл меңгерілгендерге қосады.</p>
 <p>Жеке тапсырманы дұрыс орындау бүкіл сұрақты меңгерілген деп белгілемейді. Қате тапсырма түзетілгенше, төмен баға қойылғанда немесе қайталау мерзімі жеткенде ұяшық сары болады. Мерзімі жеткен меңгерілген сұрақ екі тізімге де кіреді.</p></details>
 </section>
 <h2>Жаттығу нәтижелері</h2>
 <div className="resultGrid">
 <section className="panel"><h3><CalendarDays/>Жатталған даталар</h3><strong>{learned.length} / {dates.length}</strong>
 <p>Соңғы тексерісте дұрыс табылған дата мен оқиға жұптары. Бір жыл әр үзіндіде бөлек есептеледі.</p>
 <details><summary>Қате жауаптар · {wrong.length}</summary>{wrong.map(e=><button key={e.id} onClick={()=>open(e.q)}>{e.date} · № {e.q}</button>)}</details>
 {learned.length>0&&<details><summary>Жатталған деректер</summary>{learned.map(e=><button key={e.id} onClick={()=>open(e.q)}>{e.date} · № {e.q} · {e.p}-абзац</button>)}</details>}
 <button onClick={()=>go(3)}>Даталар әлемі<ChevronRight/></button></section>
 <section className="panel"><h3><Layers/>Меңгерілген флеш-карталар</h3><strong>{done.length} / {bank.length}</strong>
 <p>Соңғы баға бойынша «Білемін» немесе «Оңай» деп белгіленген карточкалар.</p>
 <details><summary>Қиын карточкалар · {difficult.length}</summary>{links(difficult.map(x=>x.q))}</details>
 <p>Бос орындар · {cloze.length} / {gaps.length} дұрыс</p>
 <button onClick={()=>go(2)}>Флеш-карталар<ChevronRight/></button></section>
 <section className="panel"><h3><Gamepad2/>Ойын нәтижелері</h3><strong>{summary(points,rounds.length)}</strong>
 <p>Дұрыс жауаптар мен барлық әрекет саны</p>
 {gameNames.map((name,i)=>{const a=rounds.filter(r=>r[0]===i);return <div className="scoreline" key={name}><span>{name}</span><b>{summary(a.filter(x=>x[2]).length,a.length)}</b></div>})}
 <button onClick={()=>go(6)}>Ойындарға өту<ChevronRight/></button></section>
 <section className="panel"><h3><GraduationCap/>Емтихан нәтижелері</h3><strong>{tests.length} билет</strong>
 <p>Толық бағаланғаны · {finished.length} · Орташа баға {avg} / 5</p>
 {tests.map(t=><details key={t.started}><summary>{stamp(t.finished)} · {gradeLabel(t)}</summary><p>{t.hard?'Қиын сұрақтар':'Кездейсоқ билет'} · {t.minutes?t.minutes+' мин':'Таймерсіз'}</p>{t.parts.map(p=><button key={p.id} onClick={()=>open(p.id)}>№ {p.id} · {p.grade?p.grade+' / 5':'Бағаланбаған'}</button>)}</details>)}
 <button onClick={()=>go(8)}>Емтихан режимі<ChevronRight/></button></section>
 </div>
 <section className="panel">
 <h3><Sparkles/>Жетістіктер</h3>
 <div className="badgelist">{awards.map((title,i)=><span className={d.earned.includes(i)?'won':''} key={title}>{d.earned.includes(i)?<Award/>:<Star/>}{title}</span>)}</div>
 <p>Жетістіктер сақталады. Өз қарқыныңызбен оқыңыз.</p>
 </section>
 <section className="panel"><h3><History/>Оқу тарихы</h3>
 {!days.length&&<p>Сұрақты ашқанда немесе жаттығу орындағанда оқу тарихы осында көрінеді.</p>}
 {days.map(day=>{
 const act=d.activity[day]||emptyDay(),ids=d.log[day]||[],exam=tests.filter(t=>stamp(t.finished)===day)
 return <details key={day}><summary>{day} · {act.opened.length} ашылды · {ids.length} бағаланды</summary>
 {!!act.opened.length&&<><p>Ашылған сұрақтар</p>{links(act.opened)}</>}
 {!!ids.length&&<><p>Бағаланған сұрақтар мен жаттығулар</p>{links(ids)}</>}
 {!!act.cards&&<p>Карточка бағалары · {act.cards}</p>}{!!act.blanks&&<p>Бос орынға жауап беру · {act.blanks}</p>}
 {!!act.dates[1]&&<p>Даталар · {summary(...act.dates)}</p>}
 {!!act.games.length&&<><p>Ойындар · {summary(act.games.filter(x=>x[2]).length,act.games.length)}</p>
 {act.games.map(([g,n,right],i)=><button key={i} onClick={()=>open(n)}>{gameNames[g]} · № {n} · {right?'Дұрыс':'Қате'}</button>)}</>}
 {exam.map(t=><p key={t.started}>Емтихан · {gradeLabel(t)}</p>)}</details>
 })}
 </section></div>
}

