import React,{useState,useLayoutEffect,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,Maximize,Minimize,Highlighter,Focus,Type,BookOpen,Layers,Palette,KeyRound,Brain,NotebookPen,Check,ChevronRight} from 'lucide-react'
import type {Question,Data,Block} from './main'
import image from './data/image1.jpeg'
import './room.css'

const states=['Әлі оқымадым','Оқып шықтым','Қайталау керек','Жақсы білемін']
const labels=['Толық жауап','Бөліктермен оқу','Маңызды деректер','Тірек сөздер','Еске түсіру','Жеке жазбалар']
const icons=[BookOpen,Layers,Palette,KeyRound,Brain,NotebookPen]
const colors=['Даталар','Қаламгерлер','Шығармалар','Зерттеушілер','Әдеби терминдер']
export type Mark={p:number,a:number,b:number}
export type Place={mode:number,chunk:number,y:number,shown:boolean}
const initial:Place={mode:0,chunk:0,y:0,shown:false}
function status(d:Data,n:number){return d.hard.includes(n)?2:d.known.includes(n)?3:d.read.includes(n)?1:0}
type Shared={d:Data,open:(id:number)=>void,fav:(id:number)=>React.ReactNode}
export function Catalog({items,d,open,fav,due}:Shared&{items:Question[],due:number[]}){
 if(!items.length)return <p>Бұл тізімде сұрақ жоқ.</p>
 return <>{['Жеңіл','Орташа','Қиын'].map((l,i)=>{
 const list=items.filter(q=>q.level===l)
 return list.length?<section key={l} className="groupRoom"><h2><span className={'tag l'+i}>{l} деңгей</span> {list.length} сұрақ</h2>
 {list.map(q=>{const s=status(d,q.id),stars=[0,2,1,3][s]
 return <div key={q.id} className="panel row entry"><button className="grow text-left" onClick={()=>open(q.id)}>
 <span className={'tag l'+i}>№ {q.id}</span><div className="grow">{q.question}
 <div className="badges"><span>{!s&&d.started.includes(q.id)?'Оқылып жатыр':states[s]}</span><span>{due.includes(q.id)?'Қайталау қажет':'Қайталау қажет емес'}</span>
 <span>Меңгеру · {['Басталмады','Бастапқы','Орташа','Жоғары'][stars]} {['○○○','●○○','●●○','●●●'][stars]}</span></div></div></button>{fav(q.id)}</div>})}</section>:null
 })}</>
}
// Partition at paragraph boundaries, keeping the spaces between adjacent chunks.
export function splitAnswer(q:Question){
 const blocks=q.originalBlocks,starts=new Set(q.studyChunks.slice(1).map(x=>x.start))
 const parts:Block[][]=[[]]
 for(const b of blocks){
 if(starts.has(b.paragraph))parts.push([])
 parts.at(-1)!.push(b)
 }
 return parts
}
function paint(text:string,q:Question,on:boolean[],marks:Mark[]){
 const tint=new Int8Array(text.length).fill(-1)
 const groups=[q.dates,q.people,q.works,q.researchers,q.literaryTerms]
 const lower=text.toLowerCase()
 for(const i of [4,1,3,2,0]){
 if(!on[i])continue
 for(const val of groups[i]){
 const k=val.trim().toLowerCase()
 if(!k||i===0&&(+k<1500||+k>2026))continue
 let at=lower.indexOf(k)
 while(at>=0){
 const end=at+k.length
 if(i===2||!/[\p{L}\d]/u.test(lower[at-1]||'')){
 if(i!==0||!/^\s*(жол|ән|дана|бет|адам|теңге|шумақ|тармақ|км)/i.test(lower.slice(end)))tint.fill(i,at,end)
 }
 at=lower.indexOf(k,end)
 }
 }
 }
 const result:React.ReactNode[]=[]
 const marked=new Uint8Array(text.length)
 marks.forEach(m=>marked.fill(1,m.a,m.b))
 for(let a=0;a<text.length;){
 let b=a+1
 while(b<text.length&&tint[b]===tint[a]&&marked[b]===marked[a])b++
 result.push(<span key={a} className={'tint'+tint[a]+(marked[a]?' own':'')}>{text.slice(a,b)}</span>)
 a=b
 }
 return result
}
type Props=Shared&{anchor:{p:number,start:number,end:number}|null,q:Question,patch:(x:Partial<Data>)=>void,back:()=>void,rate:(s:number)=>void,place:Place,save:(x:Place)=>void}
export function Room({anchor,q,d,open,patch,back,fav,rate,place,save}:Props){
 const id=q.id,parts=React.useMemo(()=>splitAnswer(q),[q])
 const [pos,setPos]=useState(place||initial)
 const {mode,chunk,shown}=pos
 const [focus,setFocus]=useState(false),[full,setFull]=useState(!!document.fullscreenElement),[msg,tell]=useState(''),[target,jump]=useState(anchor?.p||0)
 const article=useRef<HTMLDivElement>(null)
 const marks=d.marks[id]||[]
 const keywords=React.useMemo(()=>{
 const options=[...q.keywords,...q.people,...q.works,...q.researchers,...q.literaryTerms,...q.dates]
 return [...new Set(options)].map(k=>({k,b:q.originalBlocks.find(b=>b.text.toLowerCase().includes(k.toLowerCase()))})).filter(x=>x.b&&x.k.trim()).slice(0,18)
 },[q])
 useLayoutEffect(()=>{
 const put=()=>save({...pos,y:window.scrollY})
 if(target)(document.getElementById('source-hit')||document.getElementById('para'+target))?.scrollIntoView({block:'center'})
 else window.scrollTo(0,pos.y)
 window.addEventListener('scroll',put)
 window.addEventListener('pagehide',put)
 put()
 return ()=>{window.removeEventListener('scroll',put);window.removeEventListener('pagehide',put)}
 },[pos,target])
 useEffect(()=>{
 function sync(){setFull(!!document.fullscreenElement)}
 function esc(e:KeyboardEvent){if(e.key==='Escape')setFocus(false)}
 document.addEventListener('fullscreenchange',sync);document.addEventListener('keydown',esc)
 return ()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('keydown',esc)}
 },[])
 function change(m:number,c=chunk,p=0){
 tell('');jump(p);setPos({mode:m,chunk:c,shown:false,y:0})
 }
 async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{setFocus(true);tell('Браузер толық экранды қолдамайды. Зейін режимі қосылды.')}
 }
 function highlight(){
 const selection=window.getSelection()
 if(!selection?.rangeCount||selection.isCollapsed){tell('Алдымен жауаптан мәтінді таңдаңыз.');return}
 const range=selection.getRangeAt(0),add:Mark[]=[]
 article.current?.querySelectorAll<HTMLElement>('[data-p]').forEach(el=>{
 if(!range.intersectsNode(el))return
 const sub=document.createRange();sub.selectNodeContents(el)
 if(el.contains(range.startContainer))sub.setStart(range.startContainer,range.startOffset)
 if(el.contains(range.endContainer))sub.setEnd(range.endContainer,range.endOffset)
 const prefix=document.createRange();prefix.selectNodeContents(el);prefix.setEnd(sub.startContainer,sub.startOffset)
 const a=prefix.toString().length,b=a+sub.toString().length
 if(a<b)add.push({p:Number(el.dataset.p),a,b})
 })
 if(!add.length){tell('Жауап ішіндегі мәтінді таңдаңыз.');return}
 patch({marks:{...d.marks,[id]:[...marks,...add]}});selection.removeAllRanges();tell('Белгі сақталды.')
 }
 const textVisible=mode<=2||mode===4&&shown
 const nav=<div className="bar chunks"><button disabled={!chunk} onClick={()=>change(1,chunk-1)}>Алдыңғы бөлік</button><b>{chunk+1} / {parts.length}</b><button disabled={chunk===parts.length-1} onClick={()=>change(1,chunk+1)}>Келесі бөлік</button><button onClick={()=>change(0)}>Толық мәтінді ашу</button></div>
 return <div className={'study '+(focus?'focused':'')} style={{'--spacing':d.spacing} as React.CSSProperties}>
 <div className="bar tools">
 <button onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();back()}}><ArrowLeft/>Артқа</button><b>№ {id} · {q.level}</b>{fav(id)}
 <button className="ml-auto" title="Зейін режимі" onClick={()=>setFocus(!focus)}><Focus/>{focus?'Шығу':'Зейін'}</button>
 <button aria-label="Толық экран" onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
 </div>
 <h2>{q.question}</h2>
 <div className="tabs">{labels.map((x,i)=>{const Icon=icons[i];return <button key={x} aria-pressed={mode===i} className={mode===i?'selected':''} onClick={()=>change(i)}><Icon/>{x}</button>})}</div>
 <div className="panel reading">
 {mode===1&&nav}
 {mode===2&&<div className="bar mb-3">{colors.map((x,i)=><button key={x} className={d.colors[i]?'tint'+i:''} aria-pressed={d.colors[i]} onClick={()=>patch({colors:d.colors.map((v,k)=>i===k?!v:v)})}>{d.colors[i]&&<Check/>}{x}</button>)}</div>}
 {(mode===3||mode===4)&&<><p>{mode===3?'Түпнұсқа абзацын ашу үшін тірек сөзді таңдаңыз.':'Тірек сөздерге сүйеніп, сұраққа жауап беріңіз.'}</p><div className="bar my-5">{keywords.map(({k,b})=>mode===3?<button key={k} className="keycard" onClick={()=>change(0,chunk,b!.paragraph)}>{k}<ChevronRight/></button>:<span key={k} className="keycard">{k}</span>)}</div>
 {mode===4&&<button className="primary" onClick={()=>setPos({...pos,shown:!shown,y:scrollY})}>{shown?'Жауапты жасыру':'Түпнұсқаны ашу'}</button>}</>}
 {mode===5&&<><h3>Конспект және жеке жазбалар</h3><textarea aria-label="Жеке жазба" placeholder="Осы сұрақ бойынша ойыңызды жазыңыз…" value={d.notes[id]||''} onChange={e=>patch({notes:{...d.notes,[id]:e.target.value}})}/><small>Жазба осы браузерде автоматты түрде сақталады.</small></>}
 {textVisible&&<div className="bar format">
 <label><Type/> {d.font} px<input aria-label="Мәтін өлшемі" type="range" min="15" max="28" value={d.font} onChange={e=>patch({font:+e.target.value})}/></label>
 <label>Жол арасы · {d.spacing}<input aria-label="Жол арасы" type="range" min="1.3" max="2.5" step=".1" value={d.spacing} onChange={e=>patch({spacing:+e.target.value})}/></label>
 <button onMouseDown={e=>e.preventDefault()} onClick={highlight}><Highlighter/>Белгілеу</button>
 {marks.length>0&&<button onClick={()=>{patch({marks:{...d.marks,[id]:marks.slice(0,-1)}});tell('')}}>Соңғы белгіні өшіру</button>}
 </div>}
 <small role="status">{msg}</small>
 {textVisible&&<>
 {q.warnings.map(w=><details key={w.topic}><summary>{w.message} · {w.topic}</summary>{w.evidence.map((e,i)=><button key={i} onClick={()=>open(e.id)}>№ {e.id} · {e.years.join(', ')}</button>)}</details>)}
 {q.answerReferences.map(n=><button className="selected" key={n} onClick={()=>open(n)}>Сілтеме → № {n}</button>)}
 <div className="answer" ref={article}>{(mode===1?parts[chunk]:q.originalBlocks).map(b=><div key={b.paragraph} id={'para'+b.paragraph} className={target===b.paragraph?'target':''} style={{paddingLeft:(b.indent||0)*20}}>
 {b.rule&&<hr/>}{b.marker?(b.marker===''?'❖ ':b.marker==='o'?'○ ':'• '):b.symbol?'− ':''}<span data-p={b.paragraph}>{mode===0&&target===b.paragraph&&anchor?.p===target&&anchor.end>anchor.start?<>{Array.from(b.text).slice(0,anchor.start).join('')}<mark id="source-hit">{Array.from(b.text).slice(anchor.start,anchor.end).join('')}</mark>{Array.from(b.text).slice(anchor.end).join('')}</>:mode===2||marks.length?paint(b.text,q,mode===2?d.colors:[],marks.filter(m=>m.p===b.paragraph)):b.text}</span>{b.image&&<img src={image} width="650" alt="Құжаттағы сурет"/>}</div>)}</div>
 {mode===1&&nav}</>}
 </div>
 <h3 className="mt-5">Оқу күйі</h3>
 <div className="bar my-3 ratings">{states.map((s,i)=><button key={s} className={status(d,id)===i&&!(i===0&&d.started.includes(id))?'selected':''} aria-pressed={status(d,id)===i&&!(i===0&&d.started.includes(id))} onClick={()=>rate(i)}>{status(d,id)===i&&!(i===0&&d.started.includes(id))&&<Check/>}{s}</button>)}</div>
 <div className="bar my-5"><b>Байланысты сұрақтар</b>{q.relatedQuestions.map(n=><button key={n} onClick={()=>open(n)}>№ {n}</button>)}</div>
 <div className="bar justify-between"><button disabled={id===1} onClick={()=>open(id-1)}><ArrowLeft/>Алдыңғы сұрақ</button><button className="primary" disabled={id===90} onClick={()=>open(id+1)}>Келесі сұрақ<ArrowRight/></button></div>
 </div>
}



