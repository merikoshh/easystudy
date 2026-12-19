const assert=require('node:assert/strict'),fs=require('fs')
const {chromium}=require(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const kit=require('./data/learning.json')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage({viewport:{width:1360,height:950}})
const errors=[]
p.setDefaultTimeout(60000)
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
const click=async name=>p.getByRole('button',{name,exact:true}).first().click()
const nav=async i=>p.locator('aside>button').nth(i).click()
const type=p.locator('.filters select').first(),qs=p.locator('.filters select').last()
const tab=async i=>p.locator('.practiceTabs button').nth(i).click()
async function size(width,name){
 await p.setViewportSize({width,height:950});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(450)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 if(name)await p.screenshot({path:name+'.png'})
}
await nav(2)
await p.waitForSelector('.flip')
await size(1360,'learning-desktop')
await size(375,'learning-mobile')
for(let i=0;i<8;i++){
 await type.selectOption(String(i))
 await p.locator('.flip').click()
 assert(await p.locator('.turned .reverse b').innerText())
}
await type.selectOption('0')
await p.locator('.flip').click()
await click('Қиналдым')
await size(1360)
await p.reload()
await nav(2)
await p.locator('.learn .bar button').filter({hasText:'Қиындарын'}).click()
assert((await p.locator('.learnbox').innerText()).includes('1 / 1'))
await p.locator('.flip').click();await click('Оңай')
await tab(1)
await type.selectOption('0')
await qs.selectOption('3')
const input=p.locator('.learn form input')
await input.fill('1804');await click('Тексеру')
assert.equal(await p.locator('.feedback.no mark').innerText(),'1803')
await click('Қайта көру')
await input.fill('1,803');await click('Тексеру')
await p.waitForSelector('.feedback.no')
await click('Қайта көру');await input.fill('1803');await click('Тексеру')
await p.waitForSelector('.feedback.yes')
await qs.selectOption('0');await type.selectOption('2')
const w=kit.blanks.find(x=>x.kind===2).answer
await input.fill(' «'+w.toUpperCase().replace(/ /g,'   ')+'!»  ')
await click('Тексеру');await p.waitForSelector('.feedback.yes')
await tab(2);await qs.selectOption('3')
for(const s of ['Бірінші тірек сөз','Келесі тірек сөз','Маңызды дата','Бастапқы сөз','Толық абзац','Толық жауап'])await click(s)
assert((await p.locator('.learnbox>.answer>div').count())>50)
await tab(3)
for(let i=0;i<7;i++){
 await type.selectOption(String(i))
 await p.waitForSelector('.slots button')
 assert(await p.locator('.pieces button').count()>=3)
}
await type.selectOption('0')
for(let i=0;i<4;i++){
 const t=kit.tasks[0].items[i].text
 await p.locator('.pieces button').filter({hasText:t.slice(0,20)}).click()
 await p.locator('.slots button').nth(i).click()
}
await click('Тексеру');assert.equal(await p.locator('.slots .yes').count(),4)
await type.selectOption('2');await qs.selectOption('88')
for(let i=0;i<4;i++){
 await p.locator('.pieces button').first().click();await p.locator('.slots button').nth(i).click()
}
await click('Жіктеуді сақтап, жаттығу')
assert.equal(await p.locator('.pieces button').count(),4)
await size(375,'learning-insert')
await size(768)
await p.locator('.original summary').click()
assert(await p.locator('.original .answer').isVisible())
assert.deepEqual(errors,[])
console.log('Learning checks passed')
}finally{await b.close()}
})()

