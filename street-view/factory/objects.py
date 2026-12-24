"""Writes the checker's job: a crop of every object placed from a photo.
Usage: objects.py <block>"""
import json,os,sys
from PIL import Image,ImageDraw
block=sys.argv[1]
STORE=os.environ['STREET_VIEW_STORE'];OUT=STORE+'/factory/'
DATA=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+f'/data/block-{block}/'
rows=lambda n:[json.loads(l) for l in open(DATA+n) if l.strip()]
seen={}
for s in rows('sightings.jsonl'):
    if s['placement'] and s['placement'] not in seen: seen[s['placement']]=s
todo=[(p,seen[p['id']]) for p in rows('placements.jsonl') if p['basis']=='photo' and p['decision']=='place' and p['id'] in seen]
images=[];lines=[];keys=[]
CELL=300;ACROSS,DOWN=5,4
for at in range(0,len(todo),ACROSS*DOWN):
    sheet=Image.new('L',(ACROSS*CELL,DOWN*CELL));draw=ImageDraw.Draw(sheet)
    for i,(p,s) in enumerate(todo[at:at+ACROSS*DOWN]):
        photo=Image.open(f"{STORE}/photos/full/{s['identifier']}.jpg").convert('L');k=photo.width/1000
        l,t,r,b=s['box'];half=max(r-l,b-t,30)*.75;cx,cy=(l+r)/2,(t+b)/2
        crop=photo.crop([int(v*k) for v in (cx-half,cy-half,cx+half,cy+half)]).resize((CELL-6,CELL-6),Image.LANCZOS)
        x,y=i%ACROSS*CELL,i//ACROSS*CELL;sheet.paste(crop,(x,y));z=(CELL-6)/(2*half)
        draw.rectangle([x+(l-cx+half)*z,y+(t-cy+half)*z,x+(r-cx+half)*z,y+(b-cy+half)*z],outline=255)
        draw.rectangle([x,y,x+34,y+22],fill=0);draw.text((x+4,y+2),str(at+i+1),fill=255,font_size=18)
        lines.append(f"{at+i+1}: {p['type']}, \"{p['what']}\"");keys.append(p['id'])
    f=f'{OUT}img/objects-{block}-{at}.jpg';sheet.save(f,quality=88);images.append(f)
json.dump({'images':images,'task':'The labels:\n'+'\n'.join(lines)},open(f'{OUT}jobs/objects-{block}.json','w'))
json.dump(keys,open(f'{OUT}jobs/objects-{block}.keys.json','w'))
print(block,len(todo))
