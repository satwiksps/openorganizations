import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
const report=JSON.parse(await readFile('.reference/logo-audit/report.json','utf8'))
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const pageSize=96,columns=8,width=200,height=110
for(let start=0;start<report.length;start+=pageSize){
  const rows=report.slice(start,start+pageSize),composite=[]
  for(let i=0;i<rows.length;i++){
    const entry=rows[i],left=(i%columns)*width,top=Math.floor(i/columns)*height
    if(entry.path){const input=await sharp(`static${entry.path}`).resize(180,72,{fit:'contain',background:'#ffffff'}).png().toBuffer();composite.push({input,left:left+10,top:top+3})}
    const text=entry.fallback?`${entry.name.split(/\s+/)[0]} (wordmark)`:''
    const label=`<svg width="200" height="110"><rect width="200" height="110" fill="none" stroke="#ddd"/><text x="100" y="40" text-anchor="middle" font-size="16" fill="#245d76">${escape(text)}</text><text x="6" y="90" font-size="11" fill="#233">${start+i}: ${escape(entry.name.slice(0,27))}</text></svg>`
    composite.push({input:Buffer.from(label),left,top})
  }
  await sharp({create:{width:columns*width,height:Math.ceil(rows.length/columns)*height,channels:3,background:'#fff'}}).composite(composite).png().toFile(`.reference/logo-audit/sheet-${Math.floor(start/pageSize)+1}.png`)
}
await writeFile('.reference/logo-audit/index.html',`<!doctype html><html><title>Logo audit</title><body>${report.map((r,i)=>`<div style="display:inline-block;width:190px;height:130px;border:1px solid #ddd;vertical-align:top;text-align:center"><img style="width:170px;height:85px;object-fit:contain" src="../../..${r.path?'/static'+r.path:''}"/><small>${i} ${escape(r.name)}</small></div>`).join('')}</body></html>`)
console.log(`Created ${Math.ceil(report.length/pageSize)} contact sheets.`)
