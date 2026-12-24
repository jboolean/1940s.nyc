"""Writes a builder's job from the surveyor's straightened front.
Usage: job.py <house> <example, or the house's own draft> <adjust|scratch|repair> <what the foreman says>"""
import json,os,sys
from PIL import Image
name,example,how,what=sys.argv[1:]
STORE=os.environ['STREET_VIEW_STORE']+'/factory/'
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f=json.load(open(f'{STORE}flat/{name}.json'))
W,H,S=f['width'],f['height'],f['scale']
photo=Image.open(f"{os.environ['STREET_VIEW_STORE']}/photos/full/{f['id']}.jpg").convert('L');k=photo.width/1000
us=[c[0] for c in f['corners']];vs=[c[1] for c in f['corners']]
l,r=max(0,min(us)-60),min(1000,max(us)+60);t,b=max(0,min(vs)-70),min(1500,max(vs)+80)
z=min(1100/(r-l),1500/(b-t));crop=f'{STORE}img/{name}-crop.jpg'
photo.crop([int(v*k) for v in (l,t,r,b)]).resize((int((r-l)*z),int((b-t)*z)),Image.LANCZOS).save(crop,quality=88)
places=[(0,0),(0,H),(W,H),(W,0)]
pairs='\n'.join(f"      at({x}, {y}, 0, {u}, {v})," for (x,y),(u,v) in zip(places,f['corners']))
steep=f['aslant']>50
code=open(f'{ROOT}/trial/{example}/model.ts').read()
does={'adjust':f'Adjust this finished house (trial/{example}/model.ts)','scratch':f'No finished house is like it: build it from scratch, as well as you can. Only for the form of the file, here is another (trial/{example}/model.ts)','repair':f'This is an earlier draft of the same house, placed by eye and out of line with the photo. Keep what is good, and set every position anew from the ruler (trial/{example}/model.ts)'}[how]
task=f"""House {name}: {W} m wide; its wall is {H} m high to the yellow top line. Write trial/{name}/model.ts.

Picture 1 and 2: the front straightened, upper and lower half, with a ruler in metres (a line each metre, yellow at the wall's edges). In picture 1, x = px / {S} - {f['side']} and y = {H+f['over']:.2f} - py / {S}; in picture 2, y = {H+f['over']-f['half']/S:.2f} - py / {S}. This holds for the wall itself; what sticks out or lies back is shifted. Picture 3: the same front as photographed, from {f['aslant']} degrees aslant, {'the left' if f['stands'][0]<W/2 else 'the right'}.

Copy this; the camera is already solved, so add no pairs:
```ts
const seen = (px: number, py: number): [number, number] => [{l} + px / {z:.4f}, {t} + py / {z:.4f}]; // from picture 3, for masks
export const photos: Photo[] = [
  {{
    id: '{f['id']}',
    start: {f['stands']},
    pairs: [
{pairs}
    ],
    masks: [],
  }},
];
```
{'The photo is steep: give every window `sash(…)` for its glass, not a face the photo falls on.' if steep else 'The photo is not steep: the photo may give the glass.'}
The foreman says: {what}

{does}:
```ts
{code}```

{open(ROOT+'/factory/parts.md').read()}"""
json.dump({'task':task,'images':[f'{STORE}flat/{name}-upper.jpg',f'{STORE}flat/{name}-lower.jpg',crop]},open(f'{STORE}jobs/{name}.json','w'))
print(name,f['id'],f['aslant'],'degrees',len(task))
