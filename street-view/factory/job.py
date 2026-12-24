"""Writes a builder's job: the enlarged photo with its grid, and the example.
Usage: job.py <foreman's answer.json> <table.md> <block> <lot> [...lots]"""
import json,os,sys
sys.path.insert(0,os.path.dirname(__file__))
from PIL import Image
answer,table,block,*lots=sys.argv[1:]
STORE=os.environ['STREET_VIEW_STORE']+'/factory/'
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text=open(answer).read()
plan={str(h['lot']):h for h in json.loads(text[text.index('{'):text.rindex('}')+1])['houses']}
rows={}
for line in open(table):
    if f'{block}-' in line:
        c=[x.strip() for x in line.split('|')[1:]]
        rows[c[0].split('-')[1]]=c
parts=open(ROOT+'/factory/parts.md').read()
for lot in lots:
    # The foreman sees each photo 560 pixels wide; a photo's units are 1000.
    h=plan[lot];l,t,r,b=(v/0.56 for v in h['box']);w,ht=r-l,b-t
    l,r=max(0,int(l-w*.25)),min(1000,int(r+w*.25));t,b=max(0,int(t-ht*.05)),min(1500,int(b+ht*.08))
    name=f'b{block}-{lot}';images=[]
    m=(t+b)//2;helpers=''
    file=f"nynyma_rec0040_1_{int(block):05d}_{h['photo']}"
    photo=Image.open(f"{os.environ['STREET_VIEW_STORE']}/photos/full/{file}.jpg").convert('L');k=photo.width/1000
    for half,(top,low) in (('upper',(t,m+20)),('lower',(m-20,b))):
        s=min(1300/(r-l),1500/(low-top));f=f'{STORE}img/{name}-{half}.jpg'
        photo.crop([int(v*k) for v in (l,top,r,low)]).resize((int((r-l)*s),int((low-top)*s)),Image.LANCZOS).save(f,quality=88)
        images.append(f)
        helpers+=f"const {half} = (px: number, py: number): [number, number] => [{l} + px / {s:.4f}, {top} + py / {s:.4f}];\n"
    example=h['example'] or 'b289-7'
    code=open(f'{ROOT}/trial/{example}/model.ts').read()
    task=f"""House {name}: {rows[lot][1]}, {rows[lot][2]} m wide, {h['floors']} floors. Write trial/{name}/model.ts. The first picture is the upper half of the house, the second the lower half, both from photo id {file}; parts of its neighbours show left and right. Copy these into the file:
```ts
{helpers}```
The foreman says: {h['what']}

"""+("Adjust this finished house" if h['example'] else "No finished house is like it: build it from scratch, as well as you can. Only for the form of the file, here is another")+f" (trial/{example}/model.ts):\n```ts\n{code}```\n\n{parts}"
    json.dump({'task':task,'images':images},open(f'{STORE}jobs/{name}.json','w'))
    print(name,[l,t,r,b],h['photo'],h['example'],h['box'],h['what'])
