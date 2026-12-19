const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict'),all=require('./data/questions.json')
const src=fs.readFileSync('Room.tsx','utf8')
const fn=src.slice(src.indexOf('export function splitAnswer'),src.indexOf('function paint')).replace('export ','')
const split=new Function(ts.transpile(fn,{target:ts.ScriptTarget.ES2022})+';return splitAnswer')()
const results=all.map(q=>{
 const parts=split(q)
 assert.equal(parts.flat().map(b=>b.text).join('\n'),q.originalAnswer)
 assert.deepEqual(parts.flat(),q.originalBlocks)
 assert(parts.every(x=>x.length))
 return {id:q.id,chunks:parts.length,paragraphs:parts.flat().length,match:true}
})
assert.equal(results.length,90)
console.log(results.length,results.reduce((n,x)=>n+x.chunks,0),results.reduce((n,x)=>n+x.paragraphs,0))
fs.writeFileSync('room-validation.json',JSON.stringify(results,null,2))
