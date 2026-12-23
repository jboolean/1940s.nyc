import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from ai_edge_litert.interpreter import Interpreter
import glob
ST='/root/street-view-store/1940s-street-view/photos/full/nynyma_rec0040_1_'
mt=Interpreter(glob.glob('*magic_touch*')[0],num_threads=2);mt.allocate_tensors();mi=mt.get_input_details()[0];mo=mt.get_output_details()[0]
dl=Interpreter(glob.glob('*deeplab*')[0],num_threads=2);dl.allocate_tensors();di=dl.get_input_details()[0];do=dl.get_output_details()[0]
print(mi['shape'],mo['shape'],di['shape'],do['shape'])
def polys(m,id):
    r=json.load(open(f'claude-{m}-5-6-{id}.json'))[0]['result'];return json.loads(r[r.index('{'):r.rindex('}')+1])['objects']
def touch(im,poly):
    xs=[p[0] for p in poly];ys=[p[1] for p in poly];x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    e=max(x1-x0,y1-y0)*.75+20;cx,cy=(x0+x1)/2,(y0+y1)/2;bx=(cx-e,cy-e,cx+e,cy+e)
    crop=im.crop([int(v) for v in bx]).resize((512,512))
    pm=Image.new('L',(1000,1500));ImageDraw.Draw(pm).polygon([tuple(p) for p in poly],fill=255)
    pc=np.asarray(pm.crop([int(v) for v in bx]).resize((512,512)))/255
    # point prompt: heart of the outline
    yy,xx=np.nonzero(pc>.5)
    if len(xx)==0:return None
    k=np.argmin((xx-xx.mean())**2+(yy-yy.mean())**2);px,py=xx[k],yy[k]
    h=np.zeros((512,512));Y,X=np.mgrid[:512,:512];h[(X-px)**2+(Y-py)**2<8**2]=1
    a=np.concatenate([np.asarray(crop.convert('RGB'))/255,h[...,None]],-1)[None].astype('float32')
    mt.set_tensor(mi['index'],a);mt.invoke();o=mt.get_tensor(mo['index']).squeeze()
    out=np.zeros((1500,1000),bool);w=int(bx[2])-int(bx[0])
    q=np.asarray(Image.fromarray((o*255).clip(0,255).astype('uint8')).resize((w,int(bx[3])-int(bx[1]))))>127
    X0,Y0=int(bx[0]),int(bx[1]);sy,sx=max(0,-Y0),max(0,-X0);ey,ex=min(q.shape[0],1500-Y0),min(q.shape[1],1000-X0)
    out[Y0+sy:Y0+ey,X0+sx:X0+ex]=q[sy:ey,sx:ex];return out,np.asarray(pm)>0
fnt=ImageFont.load_default(26)
for id in('00621_0004','00621_0008','00059_0008'):
    im=Image.open(ST+id+'.jpg').convert('RGB').resize((1000,1500));cells=[]
    def show(mask,t):
        a=np.asarray(im).copy().astype(float);a[mask]=a[mask]*.45+np.array([255,40,40])*.55
        c=Image.fromarray(a.astype('uint8')).crop((0,350,1000,1150));d=ImageDraw.Draw(c);d.rectangle((0,0,520,36),fill='black');d.text((8,4),t,fill='white',font=fnt);cells.append(c)
    for m in('sonnet','opus'):
        P=polys(m,id);u=np.zeros((1500,1000),bool);v=u.copy()
        for o in P:
            r=touch(im,o['outline'])
            if r is None:continue
            t,p=r;u|=p;iou=(t&p).sum()/max(1,(t|p).sum())
            v|=t if iou>.5 else p
            if m=='sonnet':print(id,o['type'],len(o['outline']),'agree %.2f'%iou)
        show(u,m+' outlines')
        if m=='sonnet':show(v,'sonnet + outlining model')
        np.save(f'{m}-{id}.npy',np.stack([u,v]))
    # deeplab on overlapping tiles
    v=np.zeros((1500,1000),bool);n=di['shape'][1]
    for s in(500,1000):
        for y in range(300,1150-s//2,s//2):
            for x in range(0,1001-s,s//2):
                a=np.asarray(im.crop((x,y,x+s,y+s)).resize((n,n))).astype('float32')[None]/127.5-1
                dl.set_tensor(di['index'],a);dl.invoke();k=dl.get_tensor(do['index'])[0].argmax(-1)
                q=np.asarray(Image.fromarray(np.isin(k,[2,6,7,14,15]).astype('uint8')*255).resize((s,s)))>127
                h=min(s,1500-y);v[y:y+h,x:x+s]|=q[:h]
    show(v,'object model alone')
    W=Image.new('RGB',(1010*4,800))
    for i,c in enumerate((cells[0],cells[2],cells[1],cells[3])):W.paste(c,(i*1010,0))
    W.resize((2020,400)).save(f'occ-{id}.jpg',quality=90)
