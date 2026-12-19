import React,{useEffect,useState} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,Check,ChevronRight,Clock3,GraduationCap,History,PenLine,Shuffle,Target,Timer,TimerOff} from 'lucide-react'
import {Text,type Data,type Question} from './main'
import dateSource from './data/dates.json?raw'
import './exam.css'

type Part={id:number,plan:string,answer:string,grade:number}
export type Ticket={started:number,finished:number,minutes:number,hard:boolean,parts:Part[]}
type Props={all:Question[],d:Data,record:(id:number,ok:boolean)=>void}
type Fact={id:string,q:number,p:number,date:string,warning:string,start:number,end:number}
const facts:Fact[]=JSON.parse(dateSource)
export const storage='literature.exams.v1'
function read<T,>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
export function inExam(){return read<Ticket[]>(storage,[])[0]?.finished===0}
function date(ms:number){return new Date(ms).toLocaleString('kk-KZ',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}
function time(seconds:number){return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}
export function gradeLabel(t:Ticket){
 const grades=t.parts.map(x=>x.grade).filter(Boolean)
 return grades.length===3?'Орташа баға · '+(grades.reduce((a,b)=>a+b,0)/3).toFixed(1)+' / 5':'Бағаланды · '+grades.length+' / 3'
}
function selectIds(hard:boolean,d:Data,history:Ticket[]){
 const ratings=read<Record<string,number>>('learning-ratings',{})
 const errors=new Set(read<string[]>('dateErrors',[]))
 const penalties=new Set(facts.filter(f=>errors.has(f.id)).map(f=>f.q))
 function priority(id:number){
  if(!hard)return 0
  const latest=history.map(t=>t.parts.find(p=>p.id===id)).find(p=>p?.grade)
  const answers=Object.entries(ratings).filter(([k])=>k.startsWith('f'+id+'-')||k.startsWith('g'+id+'-')).map(([,r])=>r)
  const avg=answers.length?answers.reduce((a,b)=>a+b,0)/answers.length:1.5
  let points=d.hard.includes(id)?10:d.known.includes(id)?0:d.read.includes(id)?3:5
  if(latest)points+=3-latest.grade
  if(penalties.has(id))points+=2
  if(d.due[id]&&d.due[id]<=Date.now())points+=1
  return points+2*(1.5-avg)
 }
 return [1,31,61].map(first=>{
  const range=Array.from({length:30},(_,k)=>({id:first+k,weight:priority(first+k)}))
  const max=Math.max(...range.map(r=>r.weight))
  const candidates=range.filter(r=>r.weight===max)
  return candidates[Math.floor(Math.random()*candidates.length)].id
 })
}
function Countdown({ticket}:{ticket:Ticket}){
 const end=ticket.started+ticket.minutes*60000
 const get=()=>Math.max(0,Math.ceil((end-Date.now())/1000))
 const [remaining,set]=useState(get)
 useEffect(()=>{
  if(!ticket.minutes)return
  const tick=()=>{set(get());if(Date.now()>=end)clearInterval(timer)}
  const timer=setInterval(tick,500)
  document.addEventListener('visibilitychange',tick)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
 },[end])
 if(!ticket.minutes)return <b className="bar"><TimerOff/>Таймерсіз</b>
 return remaining?<b className="bar" role="timer"><Timer/>Дайындық · {time(remaining)}</b>:<small role="status">Дайындық уақыты бітті. Жауапты аяқтай аласыз.</small>
}
function jump(id:number){document.getElementById('exam-'+id)?.scrollIntoView({block:'start'})}
function Evidence({q}:{q:Question}){
 const terms=[...q.keywords,...q.literaryTerms,...q.people]
 const keywords=terms.filter((x,i)=>terms.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i&&q.originalAnswer.toLowerCase().includes(x.toLowerCase())).slice(0,9)
 const years=facts.filter(e=>e.q===q.id)
 const distinct=[...new Set(years.map(e=>e.date))]
 return <>
 <h3>Негізгі тірек сөздер</h3>
 <div className="bar my-3">{keywords.map(x=><span key={x} className="tag l0">{x}</span>)}</div>
 <h3>Маңызды даталар</h3>
 {!distinct.length?<p>Жауапта нақты жыл белгіленбеген.</p>:<div className="bar my-3">{distinct.map(year=><span key={year} className="tag l1">{year}</span>)}</div>}
 {[...new Set(years.map(x=>x.warning).filter(Boolean))].map(w=><p key={w} className="caution">Құжатта әртүрлі берілген дерек · {w}</p>)}
 <details className="solution"><summary><BookOpen/>Түпнұсқа жауап · № {q.id}</summary><Text q={q}/></details>
 </>
}
const hardTitle='Ең қиын сұрақтардан билет құрастыру'
function label(t:Ticket){return t.hard?'Қиын сұрақтар':'Кездейсоқ билет'}
export function Exam({all,d,record}:Props){
 const [tickets,update]=useState(()=>read<Ticket[]>(storage,[]))
 const [view,show]=useState<number|null>(()=>tickets[0]?.finished===0?0:null)
 const [timed,setTimed]=useState(false),[minutes,setMinutes]=useState('15'),[hard,setHard]=useState(false)
 const [lost,warn]=useState(false),[confirm,ask]=useState(false)
 const ticket=view===null?undefined:tickets[view]
 const valid=!timed||Number.isSafeInteger(+minutes)&&+minutes>0&&Number.isSafeInteger(Date.now()+Number(minutes)*60000)
 function save(next:Ticket[]){
  update(next)
  try{localStorage.setItem(storage,JSON.stringify(next));warn(false)}catch{warn(true)}
 }
 function replace(t:Ticket){save(tickets.map((other,i)=>i===view?t:other))}
 function edit(id:number,changes:Partial<Part>){
  if(ticket)replace({...ticket,parts:ticket.parts.map(p=>p.id===id?{...p,...changes}:p)})
 }
 function switchView(index:number|null){show(index);ask(false);window.scrollTo(0,0)}
 function begin(){
  if(!valid)return
  const parts=selectIds(hard,d,tickets).map(id=>({id,plan:'',answer:'',grade:0}))
  save([{started:Date.now(),finished:0,minutes:timed?Number(minutes):0,hard,parts},...tickets])
  switchView(0)
 }
 function finish(){
  if(!ticket)return
  replace({...ticket,finished:Date.now()});switchView(0)
 }
 const notice=lost?<p className="caution" role="alert">Браузерге сақтау мүмкін болмады. Бетті жаппай тұрып жазбаңызды көшіріп алыңыз.</p>:null
 if(!ticket)return <div className="exam">
 {notice}
 <div className="panel ticketHero">
 <div className="bar"><GraduationCap/><small>ХІХ ҒАСЫРДАҒЫ ҚАЗАҚ ӘДЕБИЕТІ</small></div>
 <h1>Емтихан билеті</h1>
 <p>Әр деңгейден бір сұрақ. Үш жауапты да жазып болған соң түпнұсқамен салыстырыңыз.</p>
 <div className="examLevels">{['Жеңіл','Орташа','Қиын'].map((text,i)=><div className={'l'+i} key={text}><b>{text}</b><span>№ {i*30+1}–{i*30+30}</span></div>)}</div></div>
 <section className="panel">
 <h3>Билетті таңдау</h3>
 <div className="examChoices">{[false,true].map(x=><button key={String(x)} aria-pressed={hard===x} className={hard===x?'selected':''} onClick={()=>setHard(x)}>{x?<Target/>:<Shuffle/>}{x?hardTitle:'Кездейсоқ билет'}</button>)}</div>
 <p>{hard?'Әр деңгейдегі қиын деп белгілеген сұрақтар, төмен бағалар мен жаттығудағы қателер ескеріледі. Көрсеткіштері тең болса, сұрақ кездейсоқ таңдалады.':'№ 1–30, № 31–60 және № 61–90 аралығынан бір-бір сұрақ кездейсоқ таңдалады.'}</p>
 <h3 className="mt-6">Дайындық уақыты</h3>
 <div className="bar my-3">{[false,true].map(x=><button key={String(x)} aria-pressed={timed===x} onClick={()=>setTimed(x)} className={timed===x?'selected':''}>{x?<Timer/>:<TimerOff/>}{x?'Таймермен':'Таймерсіз'}</button>)}
 {timed&&<label className="bar"><input aria-label="Минут саны" type="number" min="1" step="1" value={minutes} onChange={e=>setMinutes(e.target.value)}/> минут</label>}</div>
 {timed&&<p>{valid?'Уақыт біткенде ескерту шығады. Емтиханды өзіңіз аяқтайсыз.':'Минут санын оң бүтін санмен енгізіңіз.'}</p>}
 <button className="primary mt-5" disabled={!valid} onClick={begin}>Емтиханды бастау<ArrowRight/></button>
 </section>
 <section className="panel"><h3><History/>Билеттер тарихы · {tickets.length}</h3>
 {tickets.length===0&&<p>Аяқталған билеттер мен бағаларыңыз осы браузерде сақталады.</p>}
 {tickets.map((t,i)=><button className="historyRow" key={t.started} onClick={()=>switchView(i)}>
 <div><small>{date(t.started)} · {label(t)}</small><div className="bar mt-2">{t.parts.map((part,k)=><span key={part.id} className={'tag l'+k}>№ {part.id}</span>)}</div></div>
 <span className="ml-auto">{gradeLabel(t)}</span><ChevronRight/></button>)}</section>
 </div>
 const complete=!!ticket.finished
 const written=ticket.parts.filter(p=>p.answer.trim()).length
 const review=ticket.parts.filter(p=>p.grade>0&&p.grade<4||!p.answer.trim()&&!p.grade)
 const pending=ticket.parts.filter(p=>!p.grade)
 return <div className="exam">
 {notice}
 {complete?<section className="panel">
 <button onClick={()=>switchView(null)}><ArrowLeft/>Билеттер тарихы</button>
 <h2>Билет нәтижесі</h2>
 <small>{date(ticket.started)} · {label(ticket)} · {ticket.minutes?ticket.minutes+' минут':'Таймерсіз'}</small>
 <div className="bar my-3"><Clock3/>Жалпы уақыт · {time(Math.floor((ticket.finished-ticket.started)/1000))}<b>{gradeLabel(ticket)}</b></div>
 <p>Түпнұсқамен салыстырып, әр жауапты 1–5 аралығында бағалаңыз. 1–3 балл алған сұрақтар қайталауға қосылады.</p>
 <h3 className="mt-5">Қайта қарауды қажет ететін тақырыптар</h3>
 {review.map(p=><button key={p.id} className="reviewRow" onClick={()=>jump(p.id)}>№ {p.id} · {all[p.id-1].question}<ChevronRight/></button>)}
 {!review.length&&<p>{pending.length?'Өзіндік бағалаудан кейін тізім жаңарады.':'Қайталауға белгіленген сұрақ жоқ.'}</p>}
 {!!pending.length&&<div className="bar mt-3">Баға қойылмаған {pending.map(p=><button key={p.id} onClick={()=>jump(p.id)}>№ {p.id}</button>)}</div>}
 </section>:<>
 <section className="panel examBar"><Countdown ticket={ticket}/><div className="bar">{ticket.parts.map(p=><button key={p.id} className={p.answer.trim()?'l0':'selected'} onClick={()=>jump(p.id)}>№ {p.id}{!!p.answer.trim()&&<Check/>}</button>)}</div></section>
 <div className="bar justify-between"><h3>{label(ticket)}</h3><small>{lost?'Сақталмады':'Жазбалар автоматты сақталады'} · {written} / 3</small></div>
 </>}
 {ticket.parts.map((part,i)=>{
 const q=all[part.id-1]
 return <section key={q.id} id={'exam-'+q.id} className="panel examPart">
 <div className="bar justify-between"><span className={'tag l'+i}>{i+1}-сұрақ · {q.level}</span><small>№ {part.id}</small></div>
 <h2>{q.question}</h2>
 {complete?<><div className="written"><b>Жеке жоспарым</b><p>{part.plan||'Жоспар жазылмаған.'}</p><b>Жауабым</b><p>{part.answer||'Жауап жазылмаған.'}</p></div>
 <Evidence q={q}/>
 <div className="bar grading"><b>Өзіндік бағам</b>{[1,2,3,4,5].map(n=><button key={n} aria-label={n+' балл'} aria-pressed={part.grade===n} className={part.grade===n?'selected':''} onClick={()=>{
 edit(q.id,{grade:n})
 if(!tickets.slice(0,view!).some(t=>t.parts.some(x=>x.id===q.id&&x.grade)))record(q.id,n>=4)
 }}>{n}</button>)}</div>
 {part.grade>0&&<p>{part.grade<4?'Қайталау керек':'Жақсы білемін'}</p>}</>:
 <><label><span className="bar"><PenLine/>Жеке жоспарым</span><textarea rows={3} value={part.plan} onChange={e=>edit(q.id,{plan:e.target.value})} placeholder="Негізгі ойлар, дәлелдер, мысалдар…"/></label>
 <label>Жауабым<textarea rows={7} value={part.answer} onChange={e=>edit(q.id,{answer:e.target.value})} placeholder="Ойыңызды өз сөзіңізбен жазыңыз…"/></label></>}
 </section>})}
 {complete?<button className="primary" onClick={()=>switchView(null)}>Жаңа билетке өту<ArrowRight/></button>:
 confirm?<section className="panel" role="group"><h3>Емтиханды аяқтайсыз ба?</h3><p>{written<3?(3-written)+' сұраққа жауап жазылмаған. ':''}Аяқтаған соң жазбаларды өзгерте алмайсыз.</p><div className="bar mt-3"><button onClick={()=>ask(false)}>Жалғастыру</button><button className="primary" onClick={finish}>Аяқтап, нәтижені көру</button></div></section>:
 <button className="primary" onClick={()=>ask(true)}>Емтиханды аяқтау<Check/></button>}
 </div>
}

