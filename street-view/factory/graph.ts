/**
 * Draws the climb as a web page, from the records in rounds/.
 * Usage: node factory/graph.ts <file.html>
 */
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readJson } from '../src/block.ts';

type Score = { quality: number; dollars: number; score: number };
type Round = {
  round: string;
  street: string;
  change: { why: string; by: string };
  scores?: { champion: Score; challenger: Score };
  outcome?: 'champion' | 'challenger' | 'again' | 'void';
};

const file = process.argv[2];
if (!file) throw new Error('Usage: node factory/graph.ts <file.html>');
const folder = path.join(import.meta.dirname, 'rounds');
const names = (await readdir(folder)).filter((name) => name.endsWith('.json'));
const rounds = await Promise.all(
  names
    .toSorted((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10))
    .map((name) => readJson<Round>(path.join(folder, name)))
);
const RESULT = {
  champion: 'Champion kept',
  challenger: 'Challenger took over',
  again: 'Too close, they meet again',
  void: 'Void, a program failed',
};
// The streets differ from round to round, so only the lead within a round
// says how far the factory has climbed: the leads of all that took over.
let gained = 0;
const rows = rounds.map(({ round, street, change, scores, outcome }) => {
  const fair = outcome && outcome !== 'void' ? scores : undefined;
  if (fair && outcome === 'challenger')
    gained += fair.challenger.score - fair.champion.score;
  return {
    round: round.slice(1),
    street,
    change: change.why.split(/(?<=\.)\s/)[0],
    by: change.by,
    champion: fair?.champion,
    challenger: fair?.challenger,
    gained: fair ? Math.round(gained * 10) / 10 : undefined,
    result: outcome ? RESULT[outcome] : 'Under way',
  };
});
const count = rows.filter(({ champion }) => champion).length;
const data = JSON.stringify(rows).replaceAll('<', '\\u003c');

await writeFile(
  file,
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>The climb</title>
<meta name="claude:search" content="Line charts of the hill climb of the 1940 street view factory: the score of the champion and the challenger in each round, the gain over the first version, and a table of what was tried and what won.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#191919);--ink:light-dark(#191919,#efefef);--soft:light-dark(#666,#9c9c9c);--grid:light-dark(#e6e6e6,#333);--a:light-dark(#257de0,#338ced);--b:light-dark(#f47230,#e76624)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;overflow-x:clip}
main{max-width:1000px;margin:auto;padding:32px 16px 48px}
h1{font-size:36px;line-height:1.1;margin:0 0 8px}h2{font-size:20px;margin:36px 0 2px}
p{margin:0 0 12px;max-width:68ch}.soft,figcaption{color:var(--soft);font-size:14px}
figure{margin:0;position:relative}svg{display:block;width:100%;height:300px}#gain{height:200px}
text{fill:var(--soft);font-size:13px}.value{fill:var(--ink);font-weight:600}
.key{display:flex;gap:20px;font-size:14px}.key i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px}
#tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--bg);font-size:13px;padding:8px 10px;border-radius:6px;max-width:260px;white-space:pre-line}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;vertical-align:top;padding:8px 12px 8px 0;border-top:1px solid var(--grid)}th{border:0;color:var(--soft);font-weight:500}td:nth-child(3),td:nth-child(4){white-space:nowrap}td:last-child{min-width:240px}
</style></head><body><main>
<h1>The climb</h1>
<p>${count} fair ${count === 1 ? 'round' : 'rounds'} so far, of ${rows.length} started. Score = the inspector's grade (0 to 100), less 20 points for each dollar a building costs.</p>
<h2>Score in each round</h2>
<p class="soft">Compare the two dots within a round. Each round is another street, and some streets are harder than others. From round 24 on, the houses are seen from the road instead of the sidewalk. That view is kinder, so higher scores there are not progress by themselves.</p>
<div class="key"><span><i style="background:var(--a)"></i>Champion</span><span><i style="background:var(--b)"></i>Challenger</span></div>
<figure><svg id="scores" role="img" aria-label="Score of champion and challenger by round; the table below has all values"></svg><div id="tip" hidden></div></figure>
<h2>Points gained since the first version</h2>
<p class="soft">Each time a challenger takes over, its lead in that contest is added. Luck counts in the winner's favor, so this line climbs too steeply: the scores above have risen much less.</p>
<figure><svg id="gain" role="img" aria-label="Points gained by round"></svg></figure>
<h2>What was tried</h2>
<div class="scroll"><table><thead><tr><th>Round</th><th>Street</th><th>Champion</th><th>Challenger</th><th>Result</th><th>What the challenger changed</th></tr></thead><tbody></tbody></table></div>
</main><script>{
const rows=${data};
const NS='http://www.w3.org/2000/svg',$=(s)=>document.querySelector(s);
const add=(to,tag,at,text)=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(text!==undefined)e.textContent=text;to.append(e);return e};
const draw=(svg,lines,top,labels)=>{
  svg.replaceChildren();const W=svg.clientWidth,H=svg.clientHeight,L=34,R=16,T=16,B=30;
  const x=(i)=>L+(W-L-R)*(i+.5)/rows.length,y=(v)=>H-B-(H-T-B)*v/top;
  for(let i=0;i<=4;i++){const v=top*i/4;add(svg,'line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'var(--grid)'});add(svg,'text',{x:L-8,y:y(v)+4,'text-anchor':'end'},v)}
  rows.forEach((r,i)=>{add(svg,'text',{x:x(i),y:H-8,'text-anchor':'middle'},W<600&&i%3?'':(rows.length<9?'Round ':'')+r.round);
    if(labels&&!r.champion)add(svg,'text',{x:x(i),y:y(top/2)-10,'text-anchor':'middle'},r.result==='Under way'?'under way':'void')});
  const road=rows.findIndex((r)=>+r.round===24);if(labels&&road>0){const at=x(road)-(W-L-R)/rows.length/2;add(svg,'line',{x1:at,x2:at,y1:T,y2:H-B,stroke:'var(--soft)','stroke-dasharray':'4 4'});add(svg,'text',{x:at-6,y:T+10,'text-anchor':'end'},'Seen from the road')}
  for(const {of,color,joined,aside=0} of lines){
    const dots=rows.map((r,i)=>[i,of(r)]).filter(([,v])=>v!==undefined);
    if(joined)add(svg,'polyline',{points:dots.map(([i,v])=>x(i)+aside+','+y(Math.max(0,v))).join(' '),fill:'none',stroke:color,'stroke-width':2});
    for(const [i,v] of dots)add(svg,'circle',{cx:x(i)+aside,cy:y(Math.max(0,v)),r:rows.length>20?4:6,fill:color,stroke:'var(--bg)','stroke-width':2});
    if(!labels)for(const [n,[i,v]] of dots.entries())if(!n||v!==dots[n-1][1])add(svg,'text',{x:x(i),y:y(v)-12,'text-anchor':'middle',class:'value'},'+'+v)}
  if(labels)rows.forEach((r,i)=>{const hit=add(svg,'rect',{x:x(i)-(W-L-R)/rows.length/2,y:0,width:(W-L-R)/rows.length,height:H,fill:'transparent',tabindex:0});
    const show=()=>{const t=$('#tip');t.textContent='Round '+r.round+', '+r.street+'\\n'+(r.champion?'Champion '+r.champion.score+'\\nChallenger '+r.challenger.score+'\\n':'')+r.result;t.hidden=false;t.style.left=Math.max(0,Math.min(W-t.offsetWidth,x(i)-t.offsetWidth/2))+'px';t.style.top='0px'};
    for(const e of ['pointerenter','focus','click'])hit.addEventListener(e,show);for(const e of ['pointerleave','blur'])hit.addEventListener(e,()=>{$('#tip').hidden=true})})
};
const all=()=>{
  draw($('#scores'),[{of:(r)=>r.champion?.score,color:'var(--a)',joined:true,aside:-4},{of:(r)=>r.challenger?.score,color:'var(--b)',aside:4}],100,true);
  draw($('#gain'),[{of:(r)=>r.gained,color:'var(--a)',joined:true}],Math.max(20,Math.ceil(${gained}/20)*20),false)};
const watcher=new ResizeObserver(all);watcher.observe($('#scores'));
const cell=(s)=>s?s.score+' (grade '+s.quality+', $'+s.dollars.toFixed(2)+')':'';
for(const r of rows){const tr=document.createElement('tr');for(const t of [r.round,r.street,cell(r.champion),cell(r.challenger),r.result,r.change+' ('+r.by+')']){const td=document.createElement('td');td.textContent=t;tr.append(td)}$('tbody').append(tr)}
}</script></body></html>
`
);
