"""Writes a builder's job from the surveyor's straightened fronts, for one house or for neighbours.
Usage: job.py <job> <parts.md> <plain|levels> '[{"name","example" or null,"what"}, ...]'"""
import json,os,sys
from PIL import Image,ImageDraw
job,parts,isLevelled,orders=sys.argv[1],sys.argv[2],sys.argv[3]=='levels',json.loads(sys.argv[4])
STORE=os.environ['STREET_VIEW_STORE']+'/factory/'
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORM='b621-56' # shows the form of the file where no house is like it
def levelsOf(photo,corners):
    """The darkest and lightest grey of the front itself; sky and film edge set those of the whole photo."""
    small=photo.resize((1000,1500));mask=Image.new('L',small.size);ImageDraw.Draw(mask).polygon([tuple(c) for c in corners],fill=255)
    count=small.histogram(mask);total=sum(count);seen=0;low=None
    for grey,n in enumerate(count):
        seen+=n
        if low is None and seen>=total*.005: low=grey
        if seen>=total*.995: return [low,max(grey,low+60)]

def sideText(side,n,H):
    s,reach=side['scale'],side['reach'];left=side['which']=='left'
    return f"""
Picture {n}: the {side['which']} side wall of the same building straightened, with its own ruler: x = px / {s}{f' - {reach}' if left else ''}, y = {H+1:.2f} - py / {s}; x = 0 is the corner it shares with the front, {'at the right end' if left else 'at the left end'}. It ends where the next building begins, or at the picture's edge. Build it too, with `corner(h, '{side['which']}', W, (wall) => …)`."""

images=[];texts=[];examples=[]
for order in orders:
    name,what,example=order['name'],order['what'],order['example'] or FORM
    n=len(images)+1
    if example not in examples: examples.append(example)
    f=json.load(open(f'{STORE}flat/{name}.json'))
    W,H,S=f['width'],f['height'],f['scale']
    photo=Image.open(f"{os.environ['STREET_VIEW_STORE']}/photos/full/{f['id']}.jpg").convert('L');k=photo.width/1000
    levels=levelsOf(photo,f['corners']) if isLevelled else None
    level=(lambda im:im.convert('L').point([max(0,min(255,round((v-levels[0])*255/(levels[1]-levels[0])))) for v in range(256)])) if levels else (lambda im:im)
    us=[c[0] for c in f['corners']];vs=[c[1] for c in f['corners']]
    l,r=max(0,min(us)-60),min(1000,max(us)+60);t,b=max(0,min(vs)-70),min(1500,max(vs)+80)
    side=order.get('side') and f.get('sideWall')
    if side: l,r=(0,r) if side['which']=='left' else (l,1000)
    z=min(1100/(r-l),1500/(b-t));crop=f'{STORE}img/{name}-crop.jpg'
    level(photo).crop([int(v*k) for v in (l,t,r,b)]).resize((int((r-l)*z),int((b-t)*z)),Image.LANCZOS).save(crop,quality=88)
    places=[(0,0),(0,H),(W,H),(W,0)]
    pairs='\n'.join(f"      at({x}, {y}, 0, {u}, {v})," for (x,y),(u,v) in zip(places,f['corners']))
    steep=f['aslant']>50
    second,more='',None
    if os.path.exists(f'{STORE}flat/{name}+2.json'):
        g=json.load(open(f'{STORE}flat/{name}+2.json'));other=Image.open(f"{os.environ['STREET_VIEW_STORE']}/photos/full/{g['id']}.jpg").convert('L')
        greys=levelsOf(other,g['corners']) if isLevelled else None
        pairs2='\n'.join(f"      at({x}, {y}, 0, {u}, {v})," for (x,y),(u,v) in zip([(0,0),(0,g['height']),(W,g['height']),(W,0)],g['corners']))
        second=f"""
  {{
    // The second photo: what the first does not see is taken from here. Its masks are in its own grid, 1000 by 1500.
    id: '{g['id']}',
    start: {g['stands']},
    pairs: [
{pairs2}
    ],
    masks: [],{chr(10)+'    levels: '+str(greys)+',' if greys else ''}
  }},"""
        more=f'{STORE}img/{name}-second.jpg';other.resize((1000,1500),Image.LANCZOS).save(more,quality=88)
    how=f'Adjust the finished house {example}' if order['example'] else f'No finished house is like it: build it from scratch, as well as you can ({example} only shows the form of the file)'
    texts.append(f"""## House {name}: {W} m wide; its wall is {H} m high to the yellow top line. Write trial/{name}/model.ts.

Picture {n} and {n+1}: the front straightened, upper and lower half, with a ruler in metres (a line each metre, yellow at the wall's edges). In picture {n}, x = px / {S} - {f['side']} and y = {H+f['over']:.2f} - py / {S}; in picture {n+1}, y = {H+f['over']-f['half']/S:.2f} - py / {S}. This holds for the wall itself; what sticks out or lies back is shifted. Picture {n+2}: the same front as photographed, from {f['aslant']} degrees aslant, {'the left' if f['stands'][0]<W/2 else 'the right'}.

Copy this; the camera is already solved, so add no pairs:
```ts
const seen = (px: number, py: number): [number, number] => [{l} + px / {z:.4f}, {t} + py / {z:.4f}]; // from picture {n+2}, for masks
export const photos: Photo[] = [
  {{
    id: '{f['id']}',
    start: {f['stands']},
    pairs: [
{pairs}
    ],
    masks: [],{chr(10)+'    levels: '+str(levels)+',' if levels else ''}
  }},{second}
];
```
{'The photo is steep: give every window `sash(…)` for its glass, not a face the photo falls on.' if steep else 'The photo is not steep: the photo may give the glass.'}
The foreman says: {what}
{how}.{sideText(side,len(images)+4,H) if side else ''}{f'''
Picture {len(images)+4+bool(side)}: the second photo, whole, 1000 wide and 1500 high: a pixel is a unit of its masks.''' if more else ''}""")
    for half in ('upper','lower'):
        images.append(f'{STORE}img/{name}-{half}.jpg')
        level(Image.open(f'{STORE}flat/{name}-{half}.jpg')).save(images[-1],quality=88)
    images.append(crop)
    if side:
        images.append(f'{STORE}img/{name}-side.jpg')
        level(Image.open(f'{STORE}flat/{name}-side.jpg')).save(images[-1],quality=88)
    if more: images.append(more)
    os.makedirs(f'{ROOT}/trial/{name}',exist_ok=True)
if len(orders)>1:
    texts.insert(0,f'{len(orders)} neighbours in one row, in order of house number. Where two are alike, build one, look at it, and start the next from it. Each model.ts stands by itself and never imports from another of these houses.')
for e in examples: texts.append(f"## Finished house {e} (trial/{e}/model.ts)\n```ts\n{open(f'{ROOT}/trial/{e}/model.ts').read()}```")
texts.append(open(parts).read())
json.dump({'task':'\n\n'.join(texts),'images':images},open(f'{STORE}jobs/{job}.json','w'))
