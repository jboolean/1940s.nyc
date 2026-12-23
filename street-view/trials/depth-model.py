import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
ST='/root/street-view-store/1940s-street-view/photos/full/nynyma_rec0040_1_'
F=ImageFont.load_default(28);rows=[]
def J(f):
    r=json.load(open(f))[0]['result'];return json.loads(r[r.index('{'):r.rindex('}')+1])
Y,X=np.mgrid[:1500,:1000]
for id in('00059_0008','00621_0008','00621_0004'):
    d=np.load(f'd-{id}.npy');im=Image.open(ST+id+'.jpg').convert('RGB').resize((1000,1500));g=np.asarray(im).astype(float)
    n=(d-np.percentile(d,1))/(np.percentile(d,97)-np.percentile(d,1));c=[Image.fromarray((n.clip(0,1)*255).astype('uint8')).convert('RGB')]
    near=np.zeros(d.shape,bool);allw=near.copy()
    for w in J(f'../exp/sonnet-{id}.json')['walls']:
        m=Image.new('L',(1000,1500));ImageDraw.Draw(m).polygon([tuple(p) for p in w['outline']],fill=1);m=np.asarray(m)>0
        if m.sum()<15000:continue
        A=np.stack([X[m]/1000,Y[m]/1000,np.ones(m.sum())],1);v=d[m];k=np.ones(len(v),bool)
        rng=np.random.default_rng(1);best=(0,None);S=.03*np.ptp(v)+1e-6
        for _ in range(300):
            i=rng.choice(len(v),3,False)
            try:q=np.linalg.solve(A[i],v[i])
            except:continue
            s=rng.choice(len(v),3000);a=(abs(A[s]@q-v[s])<S).sum()
            if a>best[0]:best=(a,q)
        q=best[1]
        for _ in range(5):
            k=abs(A@q-v)<S;q=np.linalg.lstsq(A[k],v[k],rcond=None)[0]
        res=v-A@q;base=np.median(abs(A@q));z=np.zeros(d.shape,bool);z[m]=res>.12*base+S
        print(id,w['name'][:40],'flat part %.2f'%k.mean(),'nearer %.2f'%z[m].mean());near|=z;allw|=m
    s=np.zeros(d.shape,bool);
    for o in J(f'sonnet-{id}.json')['objects']:
        m=Image.new('L',(1000,1500));ImageDraw.Draw(m).polygon([tuple(p) for p in o['outline']],fill=1);s|=np.asarray(m)>0
    print('  overlap of depth and Sonnet within walls: %.2f'%((near&s).sum()/((near|(s&allw)).sum())),'of Sonnet objects found by depth %.2f'%((near&s).sum()/(s&allw).sum()))
    for m in(near,s&allw):
        a=g.copy();a[~allw]*=.45;a[m]=a[m]*.4+np.array([255,40,40])*.6;c.append(Image.fromarray(a.astype('uint8')))
    R=Image.new('RGB',(3020,1080))
    for i,(e,t) in enumerate(zip(c,('depth map: lighter is nearer','nearer than its wall, by depth alone','in front of a wall, by Sonnet'))):
        e=e.crop((0,80,1000,1160));D=ImageDraw.Draw(e);D.rectangle((0,0,560,40),fill='black');D.text((8,4),t,fill='white',font=F);R.paste(e,(i*1010,0))
    rows.append(R.resize((1510,540)))
W=Image.new('RGB',(1510,1640))
for i,r in enumerate(rows):W.paste(r,(0,i*546))
W.save('depth-vs-instructions.jpg',quality=90)
