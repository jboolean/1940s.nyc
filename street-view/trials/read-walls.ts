import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const root='/home/user/1940s.nyc/street-view/';
import { createRequire } from 'node:module'; const sharp=createRequire(root+'package.json')('sharp');
const { gridOverlay }=await import(root+'src/gridOverlay.ts');
const ST='/root/street-view-store/1940s-street-view/photos/full/nynyma_rec0040_1_';
import { readFileSync } from 'node:fs';
const SYSTEM=readFileSync(root+'process/read-walls.prompt.md','utf8');const BIZ=readFileSync(root+'process/read-businesses.prompt.md','utf8');const CHECK=readFileSync(root+'process/read-things.prompt.md','utf8');
const closeups=async(id:string,text:string)=>{
  const walls=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1)).walls.filter((w:any)=>w.kind==='front');
  const pts=walls.flatMap((w:any)=>w.outline);const xs=pts.map((p:number[])=>p[0]);const bottom=Math.min(1500,Math.max(...pts.map((p:number[])=>p[1]))+10);
  const l=Math.max(0,Math.min(...xs)),r=Math.min(1000,Math.max(...xs)),top=Math.max(0,bottom-330);const meta=await sharp(ST+id+'.jpg').metadata();const kx=meta.width/1000,ky=meta.height/1500;
  const n=r-l>500?2:1,w=(r-l)/n;const res=[];
  for(let i=0;i<n;i++){const x=l+i*w,W=Math.round(w*kx),H=Math.round((bottom-top)*ky);
    let t='';for(let g=Math.ceil(x/100)*100;g<x+w;g+=100)t+=`<text x="${(g-x)*kx}" y="24" font-size="26" fill="yellow">${g}</text>`;
    for(let g=Math.ceil(top/100)*100;g<bottom;g+=100)t+=`<text x="2" y="${(g-top)*ky}" font-size="26" fill="yellow">${g}</text>`;
    const b=await sharp(ST+id+'.jpg').extract({left:Math.round(x*kx),top:Math.round(top*ky),width:Math.min(W,meta.width-Math.round(x*kx)),height:Math.min(H,meta.height-Math.round(top*ky))}).toColourspace('srgb').composite([{input:Buffer.from(`<svg width="${W-2}" height="${H-2}">${t}</svg>`),left:0,top:0}]).jpeg({quality:85}).toBuffer();
    writeFileSync(`close-${id}-${i}.jpg`,b);res.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:b.toString('base64')}});}
  return res;};
const run=async(model:string,id:string,turns:number)=>{
  const jpeg=await sharp(ST+id+'.jpg').resize({width:1000,height:1500,fit:'fill'}).composite([{input:gridOverlay(1000,1500)}]).jpeg().toBuffer();
  const c=spawn('claude',['--print','--verbose','--input-format=stream-json','--output-format=stream-json',`--model=${model}`,'--effort=low',`--system-prompt=${SYSTEM}`,'--tools=','--safe-mode','--strict-mcp-config','--disable-slash-commands','--no-session-persistence'],{stdio:['pipe','pipe','inherit']});
  const say=(content:unknown)=>c.stdin.write(JSON.stringify({type:'user',message:{role:'user',content}})+'\n');
  say([{type:'image',source:{type:'base64',media_type:'image/jpeg',data:jpeg.toString('base64')}},{type:'text',text:'Read this photo.'}]);
  let buf='',n=0;const out:any[]=[];
  for await(const d of c.stdout){buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i);buf=buf.slice(i+1);if(!l)continue;const m=JSON.parse(l);
    if(m.type==='result'){n++;out.push({turn:n,error:m.is_error,ms:m.duration_ms,cost:m.total_cost_usd,usage:m.usage,models:Object.keys(m.modelUsage??{}),result:m.result});
      if(n<turns&&!m.is_error)n===1?say(CHECK):say([...await closeups(id,out[0].result),{type:'text',text:BIZ}]);else c.stdin.end();}}}
  writeFileSync(`${model}-${id}.json`,JSON.stringify(out,null,1));
  console.log(model,id,out.map((o:any)=>`t${o.turn} ${o.error?'ERR '+o.result.slice(0,100):''} $${o.cost?.toFixed(4)} out${o.usage.output_tokens} cw${o.usage.cache_creation_input_tokens} cr${o.usage.cache_read_input_tokens} ${Math.round(o.ms/1000)}s ${o.models}`).join(' | '));
};
const ids=process.argv.slice(2);await Promise.all(ids.map(id=>run('sonnet',id,3).catch(e=>console.log(id,String(e).slice(0,200)))));
