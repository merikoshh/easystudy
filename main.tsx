import {Progress,Rewards,emptyDay,gameNames,type DayStats} from './Progress'
import {Exam,inExam} from './Exam'
import {Learning} from './Learning'
import {Dates,Relations} from './Dates'
import {Room,Catalog,type Mark,type Place} from './Room'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {MotionConfig,motion} from 'framer-motion'
import {House,BookOpen,Layers,CalendarDays,Feather,Brain,Gamepad2,Mic,GraduationCap,ChartNoAxesColumn,Heart,Settings,ChevronRight,ArrowRight,Menu,X,Search,Target,Clock3,Leaf,Flower2,Sprout,Check,Flag,RotateCcw,Star,LibraryBig,ArrowLeft} from 'lucide-react'
import '@fontsource-variable/noto-sans'


import './style.css'
import {Art} from './Art'
import raw from './data/questions.json?raw'
import image from './data/image1.jpeg'
export type Block={paragraph:number,text:string,marker?:string,indent?:number,image?:string,rule?:boolean,symbol?:string}
export type Question={keywords:string[],dates:string[],literaryTerms:string[],studyChunks:{start:number}[],id:number,level:string,question:string,originalAnswer:string,originalBlocks:Block[],people:string[],researchers:string[],works:string[],answerReferences:number[],relatedQuestions:number[],flashcards:{front:string,back:string}[],timelineEvents:{year:string,text:string}[],fillInTheBlanks:{prompt:string,answer:string}[],warnings:{message:string,topic:string,evidence:{id:number,years:string[]}[]}[],recallQuestions:string[],mnemonicHints:string[]}
const all:Question[]=JSON.parse(raw)
const pages=['Басты бет','Барлық сұрақтар','Флеш-карталар','Даталар әлемі','Қаламгерлер мен шығармалар','Жаттау тренажері','Интерактивті ойындар','Ауызша дайындық','Емтихан режимі','Менің прогресім','Таңдаулылар','Баптаулар']
const icons=[House,LibraryBig,Layers,CalendarDays,Feather,Brain,Gamepad2,Mic,GraduationCap,ChartNoAxesColumn,Heart,Settings]
const levels=['Жеңіл','Орташа','Қиын']
const tools=[2,5,6,7]

const unique=(a:string[])=>[...new Set(a.map(x=>x.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'kk'))

function today(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const defaults={activity:{} as Record<string,DayStats>,started:[] as number[],practice:{} as Record<string,number>,dateKnown:[] as string[],earned:[] as number[],read:[] as number[],marks:{} as Record<number,Mark[]>,notes:{} as Record<number,string>,spacing:1.8,colors:[true,true,true,true,true],known:[] as number[],hard:[] as number[],fav:[] as number[],last:0,goal:5,font:18,log:{} as Record<string,number[]>,due:{} as Record<number,number>,reduce:false}
export type Data=typeof defaults
function load():Data{
 try{
 const raw=JSON.parse(localStorage.lit2||'{}')
 const d:Data={...defaults,known:JSON.parse(localStorage.easyStudy||'[]'),...raw}
 const ids=(a:number[])=>[...new Set(a.filter(n=>Number.isInteger(n)&&n>=1&&n<=90))]
 d.known=ids(d.known);d.read=ids(d.read);d.hard=ids(d.hard)
 if(!raw.started)d.started=ids([d.last,...Object.values(d.log).flat(),...d.read,...d.known,...d.hard])
 return d
 }catch{return defaults}
}
function Meter({n,total}:{n:number,total:number}){return <div className="meter"><div style={{width:Math.min(100,n/total*100)+'%'}}/></div>}
export function Text({q}:{q:Question}){return <div className="answer">{q.originalBlocks.map(b=><div key={b.paragraph} style={{paddingLeft:(b.indent||0)*20}}>{b.rule&&<hr/>}{b.marker?(b.marker===''?'❖ ':b.marker==='o'?'○ ':'• '):b.symbol?'− ':''}{b.text}{b.image&&<img src={image} alt="Құжаттағы сурет"/>}</div>)}</div>}
export function shuffle<T,>(a:T[]){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function App(){
const positions=React.useRef<Record<number,Place>>({})
function restore(n:number){
 try{return positions.current[n]||JSON.parse(localStorage.getItem('room:'+n)||'null')}catch{return positions.current[n]}
}
function savePlace(n:number,pos:Place){
 positions.current[n]=pos
 try{localStorage.setItem('room:'+n,JSON.stringify(pos))}catch{loss(true)}
}
function rate(s:number){
 if(s===3||s===2){record(id,s===3);return}
 const without=(a:number[])=>a.filter(x=>x!==id)
 const due={...d.due};delete due[id]
 if(s===1)due[id]=Date.now()+86400000
 const key=today(),log=s===1?{...d.log,[key]:[...new Set([...(d.log[key]||[]),id])]}:d.log
 patch({started:s===1?[...without(d.started),id]:without(d.started),practice:Object.fromEntries(Object.entries(d.practice).filter(([,n])=>n!==id)),read:s===1?[...without(d.read),id]:without(d.read),known:without(d.known),hard:without(d.hard),due,log})
}

const [d,set]=state(load),[lost,loss]=state(false),[menu,drawer]=state(false),[page,P]=state<number>(()=>inExam()?8:0),[id,I]=state(0),[lev,L]=state(''),[query,S]=state(''),[filter,F]=state(''),[tab,T]=state(0),[day,D]=state(today)
useEffect(()=>{try{localStorage.lit2=JSON.stringify(d)}catch{loss(true)}},[d])
useEffect(()=>{const timer=setInterval(()=>D(today()),30000);return()=>clearInterval(timer)},[])
const patch=(x:Partial<Data>)=>set(v=>({...v,...x}))
const studied=d.log[day]||[], count=d.known.length
const due=all.filter(q=>Object.values(d.practice).includes(q.id)||d.due[q.id]<=Date.now()||d.hard.includes(q.id)).map(q=>q.id)
const toggle=(a:number[],n:number)=>a.includes(n)?a.filter(x=>x!==n):[...a,n]
function record(n:number,ok:boolean,partial=false,task=''){
 set(v=>{
  const key=today(),add=(a:number[])=>[...new Set([...a,n])],remove=(a:number[])=>a.filter(x=>x!==n)
  const day=v.activity[key]||emptyDay(),next={...day}
  let dateKnown=v.dateKnown
  const practice={...v.practice}
  if(!partial){
   for(const k of Object.keys(practice))if(practice[k]===n)delete practice[k]
  }else if(task){
   if(ok)delete practice[task]
   else practice[task]=n
   if(task.startsWith('date:')){
    const entry=task.slice(5)
    dateKnown=ok?[...new Set([...dateKnown,entry])]:dateKnown.filter(x=>x!==entry)
    next.dates=[day.dates[0]+Number(ok),day.dates[1]+1]
   }else if(task.startsWith('play:'))next.games=[...day.games,[Number(task.split(':')[1]),n,Number(ok)]]
   else if(task.startsWith('f'))next.cards++
   else if(task.startsWith('g'))next.blanks++
  }
  return {...v,practice,dateKnown,activity:{...v.activity,[key]:next},started:add(v.started),read:partial?v.read:add(v.read),
   known:partial?v.known:ok?add(v.known):remove(v.known),hard:partial?v.hard:ok?remove(v.hard):add(v.hard),
   due:partial?v.due:{...v.due,[n]:Date.now()+(ok?86400000*3:0)},log:{...v.log,[key]:add(v.log[key]||[])}}
 })
}
function go(p:number,l='',f=''){P(p);L(l);F(f);S('');I(0);T(0);drawer(false);window.scrollTo(0,0)}
const [anchor,anchorSet]=state<{p:number,start:number,end:number}|null>(null)
const prevY=React.useRef(0)
function fromSource(n:number,p:number,start:number,end:number){
 prevY.current=scrollY
 open(n);anchorSet({p,start,end})
}
function open(n:number){anchorSet(null);I(n);const key=today(),day=d.activity[key]||emptyDay()
patch({last:n,started:[...new Set([...d.started,n])],activity:{...d.activity,[key]:{...day,opened:[...new Set([...day.opened,n])]}}});drawer(false)}
const q=all[id-1],last=all[d.last-1]||all.find(x=>!d.known.includes(x.id))||all[0]
const match=(v:string)=>v.toLowerCase().includes(query.trim().toLowerCase())
const pool=all.filter(x=>(!lev||x.level===lev)&&(page!==10||d.fav.includes(x.id))&&(!filter||(filter==='Қайталау'?due:filter==='Қиындық туғызған'?d.hard:d.known).includes(x.id)))
const search=<label className="search"><Search/><input type="search" placeholder={page===3?'Жыл немесе оқиға':page===4?'Аты немесе атауы':'Сұрақ пен жауаптан іздеу'} value={query} onChange={e=>S(e.target.value)}/></label>
const level=<div className="flex gap-2 flex-wrap">{['',...levels].map(x=><button key={x} className={lev===x?'selected':''} onClick={()=>L(x)}>{x||'Барлығы'}</button>)}</div>
function fav(n:number){return <button aria-label="Таңдаулы" aria-pressed={d.fav.includes(n)} onClick={()=>patch({fav:toggle(d.fav,n)})}><Heart fill={d.fav.includes(n)?'#D96C9F':'none'}/></button>}
function rows(items:Question[]){return <Catalog items={items} d={d} due={due} open={open} fav={fav}/>}
function progress(){return <div className="levels">{levels.map((name,i)=>{let n=d.known.filter(k=>all[k-1]?.level===name).length,Icon=[Sprout,Leaf,Flower2][i];return <button className={'panel level l'+i} key={name} onClick={()=>go(1,name)}><div className="flex items-center gap-3"><Icon/><b>{name} деңгей</b><ChevronRight className="ml-auto"/></div><div className="flex justify-between mt-5 mb-2"><span>{i*30+1}–{i*30+30} сұрақтар</span><b>{n} / 30</b></div><Meter n={n} total={30}/></button>})}</div>}
function home(){return <>
<div className="hero panel"><Art/><div className="relative"><div className="eyebrow">XIX ҒАСЫРДАҒЫ ҚАЗАҚ ӘДЕБИЕТІ</div><h1>Қош келдіңіз!</h1><p>Бүгін де бір қадам алға жылжиық.</p><button className="primary mt-5" onClick={()=>open(last.id)}><BookOpen/>Оқуды жалғастыру <ArrowRight/></button></div></div>
<div className="stats"><div className="panel flex gap-5 items-center"><div className="progressCircle" style={{background:'conic-gradient(#D96C9F '+count/90*360+'deg,#fce4ec 0)'}}><b>{Math.round(count/90*100)}%</b></div><div><h3>Жалпы прогресс</h3><p><b>{count} / 90</b> сұрақ меңгерілді</p></div></div>
<button className="panel block text-left" onClick={()=>go(11)}><div className="flex items-center gap-2"><Target/><h3>Күндік мақсат</h3><b className="ml-auto">{studied.length} / {d.goal}</b></div><div className="mt-4"><Meter n={studied.length} total={d.goal}/></div></button></div>
<h2>Деңгейлер</h2>{progress()}
<h2>Бүгінгі оқу</h2><div className="stats"><button className="panel block text-left" onClick={()=>open(last.id)}><h3><Clock3/>{d.last?'Соңғы оқылған сұрақ':'Алғашқы сұрақ'} · № {last.id}</h3><p className="line-clamp-2">{last.question}</p></button>
<div className="panel small">{['Қайталау','Қиындық туғызған'].map((t,i)=><button key={t} onClick={()=>go(1,'',t)}>{i?<Flag/>:<RotateCcw/>}{i?t:'Бүгін қайталау'}<b className="ml-auto">{i?d.hard.length:due.length}</b><ChevronRight/></button>)}</div></div>
<h2>Жылдам жаттау</h2><div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{tools.map(i=>{const Icon=icons[i];return <button className="panel flex-col" key={i} onClick={()=>go(i)}><Icon/>{pages[i]}</button>})}</div></>}
function view(){if(q)return <Room key={id} d={d} q={q} patch={patch} back={()=>{I(0);anchorSet(null);requestAnimationFrame(()=>scrollTo(0,page===3||page===4?prevY.current:0))}} open={open} fav={fav} rate={rate} anchor={anchor} place={anchor?{mode:0,chunk:0,y:0,shown:false}:restore(id)} save={p=>savePlace(id,p)}/>
switch(page){
case 0:return home()
case 1:case 10:return <>{search}{level}{filter&&<button className="selected mt-3" onClick={()=>F('')}>{filter}<X/></button>}{rows(pool.filter(x=>match("№ "+x.id+' '+x.question+' '+x.originalAnswer)))}</>
case 8:return <Exam all={all} d={d} record={record}/>
case 3:case 4:return null
case 2:case 5:return <>{level}<Learning key={page+lev} pool={pool} all={all} start={page===2?0:1} rate={record} reduce={d.reduce}/></>

case 9:return <Progress all={all} d={d} due={due} progress={progress()} open={open} go={go}/>
case 11:return <div className="panel space-y-6"><label>Күндік мақсат · {d.goal} сұрақ<input type="range" min="1" max="90" value={d.goal} onChange={e=>patch({goal:+e.target.value})}/></label><p>Күндік мақсатқа бүгін бағаланған әр сұрақ бір рет кіреді. Меңгерілген сұрақ үш күннен кейін қайталауға шығады.</p><label>Жауап мәтінінің өлшемі · {d.font} px<input type="range" min="15" max="28" value={d.font} onChange={e=>patch({font:+e.target.value})}/></label><div className="answer">Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І</div><label><input type="checkbox" checked={d.reduce} onChange={()=>patch({reduce:!d.reduce})}/> Анимацияны азайту</label><p>Оқу тарихы осы браузерде сақталады.</p></div>
default:return <>{level}<Practice key={page+lev} pool={pool} mode={page} record={record}/></>
}}
return <MotionConfig reducedMotion={d.reduce?'always':'user'}><div style={{'--font':d.font+'px'} as React.CSSProperties}>
{menu&&<button className="veil" aria-label="Жабу" onClick={()=>drawer(false)}/>}
<aside className={menu?'show':''}><div className="logo"><span><BookOpen/></span><div>Әдебиет<small>Easy Study</small></div><button className="mobile ml-auto" onClick={()=>drawer(false)} aria-label="Жабу"><X/></button></div>
{pages.map((s,i)=>{const Icon=icons[i];return <button key={s} className={(q?1:page)===i?'active':''} onClick={()=>go(i)}><Icon/>{s}</button>})}</aside>
<Rewards d={d} earn={earned=>patch({earned})}/><main><header><button className="mobile" onClick={()=>drawer(true)} aria-label="Мәзір"><Menu/></button><h3>{q?'Оқу бөлмесі':pages[page]}</h3><button className="ml-auto" onClick={()=>{go(1);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>("input[type=search]")?.focus())}} aria-label="Іздеу"><Search/></button><button onClick={()=>go(10)} aria-label="Таңдаулылар"><Heart/></button></header>
{lost&&<p>Браузер деректерді сақтай алмады.</p>}
<div hidden={!!id}>{page===3?<Dates record={record} all={all} source={fromSource}/>:page===4?<Relations all={all} source={fromSource}/>:null}</div>
<motion.div key={page+'-'+id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:d.reduce?0:.22}}>{view()}</motion.div></main></div></MotionConfig>
}
function Practice({pool,mode,record}:{pool:Question[],mode:number,record:(n:number,ok:boolean,partial?:boolean,task?:string)=>void}){
const [attempts,tryCount]=state(0),[game,G]=state(0),[round,R]=state(0),[i,N]=state(0),[score,A]=state(0),[show,V]=state(false),[input,B]=state(''),[seconds,H]=state(0),[running,U]=state(false)
useEffect(()=>{if(!running)return;let t=setInterval(()=>H(s=>s+1),1000);return()=>clearInterval(t)},[running])
const deck=React.useMemo(()=>{
const answers=mode===6?unique(all.flatMap(x=>x.fillInTheBlanks.map(y=>y.answer))):[]
const qs=mode===6?shuffle(pool).slice(0,10):pool
return qs.flatMap(q=>Array.from({length:mode===2?q.flashcards.length:mode===5?q.fillInTheBlanks.length:1},(_,j)=>{
let b=q.fillInTheBlanks[j%q.fillInTheBlanks.length],answer=b.answer
return {q,b,card:q.flashcards[j],options:shuffle([answer,...shuffle(answers.filter(x=>x.toLowerCase()!==answer.toLowerCase()&&(!/^\d+$/.test(answer)||/^\d+$/.test(x)))).slice(0,3)]),mixed:shuffle([...answer]).join(' ')}}))
},[round,mode,game])
function jump(n:number){N(n);V(false);B('');H(0);U(false)}
function restart(){jump(0);R(round+1);A(0);tryCount(0)}
if(i>=deck.length)return <div className="panel mt-4"><h2>Нәтиже · {score} / {attempts}</h2><button className="primary" onClick={restart}>Қайта бастау</button></div>
const {q,b,card,options,mixed}=deck[i],quiz=mode===5||mode===6,correct=input.toLowerCase().trim()===b.answer.trim().toLowerCase()
function submit(value:string){
 if(show||!value.trim())return
 const right=value.toLowerCase().trim()===b.answer.toLowerCase()
 record(q.id,right,true,'play:'+game+':'+q.id)
 B(value);V(true)
}
function next(ok:boolean){if(mode!==6)record(q.id,ok);tryCount(attempts+1);A(score+Number(ok));jump(i+1)}
return <div className="panel practice mt-5">
{mode===6&&<div className="flex flex-wrap mb-4">{gameNames.map((x,k)=><button key={x} className={game===k?'selected':''} onClick={()=>{G(k);restart()}}>{x}</button>)}</div>}

<div className="flex justify-between gap-3 mb-3"><small>№ {q.id} · {q.level}</small><b>{i+1} / {deck.length}</b></div><Meter n={i+1} total={deck.length}/>
{mode!==6&&pool.length>1&&<select aria-label="Сұраққа өту" value={q.id} onChange={e=>{jump(deck.findIndex(x=>x.q.id===+e.target.value));A(0);tryCount(0)}}>{pool.map(x=><option key={x.id} value={x.id}>№ {x.id} · {x.question.slice(0,55)}</option>)}</select>}
<h2>{quiz?b.prompt:q.question}</h2>
{mode===2&&<p>{card.front}</p>}
{mode===7&&<><p>Жауапты дауыстап айтып, түпнұсқамен салыстырыңыз.</p><button onClick={()=>U(!running)}>{running?'Кідірту':'Уақытты бастау'} · {seconds} с</button></>}
{quiz?(mode===6&&!game?<div className="flex gap-2 flex-wrap">{options.map(x=><button key={x} className={input===x?'selected':''} disabled={show} onClick={()=>submit(x)}>{x}</button>)}</div>:<form onSubmit={e=>{e.preventDefault();submit(input)}}>{game===1&&<h3>{mixed}</h3>}<input className="search" required disabled={show} placeholder="Жауабыңыз" value={input} onChange={e=>B(e.target.value)}/>{!show&&<button className="primary">Тексеру</button>}</form>):!show&&<button className="primary" onClick={()=>{U(false);V(true)}}>Жауапты ашу</button>}
{show&&<motion.div initial={{opacity:0}} animate={{opacity:1}} className="mt-5">{quiz?<><p>{correct?'Дұрыс!':'Дұрыс жауап — '+b.answer}</p><button className="primary mt-3" onClick={()=>next(correct)}>Келесі <ArrowRight/></button></>:<>{mode===2?<div className="answer">{card.back}</div>:<Text q={q}/>}<div className="flex flex-wrap mt-4 gap-3"><button className="selected" onClick={()=>next(false)}>Қайталау керек</button><button className="primary" onClick={()=>next(true)}>Есімде</button></div></>}</motion.div>}
</div>}
createRoot(document.getElementById('root')!).render(<App/>)







