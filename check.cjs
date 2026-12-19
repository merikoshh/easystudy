const {chromium}=require(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage()
p.setDefaultTimeout(30000)
p.on('pageerror',e=>console.error(e))
p.on('console',m=>console.log(m.text().slice(0,300)));await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
console.log(await p.evaluate(()=>[location.href,document.title,document.body?.innerHTML.slice(0,300),document.scripts.length]));await p.waitForSelector('.hero')
for(const width of [1440,768,375]){
await p.setViewportSize({width,height:930})
await p.waitForTimeout(450)
console.log(width,await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelectorAll('aside>button').length]))
await p.screenshot({path:'screen'+width+'.png'})
}
await p.setViewportSize({width:1366,height:880})
for(let i=1;i<12;i++){
await p.locator('aside>button').nth(i).click()
console.log(i,await p.locator('main').innerText().then(t=>t.slice(0,55)))
}
await p.locator('aside>button').nth(1).click()
await p.locator('.row button').first().click()
await p.getByRole('button',{name:'Жақсы білемін'}).click()
await p.reload()
await p.waitForSelector('.progressCircle')
console.log(await p.locator('.stats').first().innerText())
}finally{await b.close()}
})()



