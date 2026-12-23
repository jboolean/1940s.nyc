import json,glob,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D='/root/street-view-store/1940s-street-view/photos/full/nynyma_rec0040_1_';F=1400.
def P(r):return json.loads(r[r.index('{'):r.rindex('}')+1])
hp=lambda p:np.array([p[0]-500,p[1]-750,F])
def vp(ls):
    A=[]
    for a,b in ls:
        n=np.cross(hp(a),hp(b));A.append(n/np.linalg.norm(n)*np.hypot(a[0]-b[0],a[1]-b[1]))
    v=np.linalg.svd(np.array(A))[2][-1];return v/np.linalg.norm(v)
C=[(60,160,255),(255,190,40),(70,220,120),(220,100,255),(80,230,230),(255,130,60),(200,220,60),(255,120,180)]
import sys
ids=['01049_0029','01049_0042','01049_0059','01049_0005','01049_0062','01049_0060','00621_0004','00621_0008','00059_0008'];cells=[];flats=[]
for i in ids:
    j=json.load(open(f'sonnet-{i}.json'));a,b=P(j[0]['result']),P(j[1]['result'])
    im=Image.open(D+i+'.jpg').convert('RGB');sm=im.resize((1000,1500)).convert('RGBA');o=Image.new('RGBA',sm.size);d=ImageDraw.Draw(o)
    print('\n'+i,a['road'],a['roadSure'],a['tracks'])
    occ=Image.new('L',(1000,1500));od=ImageDraw.Draw(occ)
    for x in b['free']:
        p=[tuple(q) for q in x['outline']]
        if len(p)>2:d.polygon(p,fill=(255,40,40,130));od.polygon(p,fill=255)
    for w in a['walls']:
        c=C[(w['id']-1)%8];p=[tuple(q) for q in w['outline']];d.polygon(p,fill=c+(50,));d.line(p+p[:1],fill=c+(255,),width=5)
        for k,col in(('level',(255,255,0,255)),('upright',(0,255,255,255)),('folds',(255,0,255,255)),('splits',(255,255,255,255))):
            for l in w[k] or []:d.line([tuple(q) for q in l],fill=col,width=5)
        print('  ',w['id'],w['building'],w['kind'],w['shape'],'folds',len(w['folds']),'splits',len(w['splits']),w['cut'])
    print('   attached:','; '.join(f"{x['type']}@{x['wall']} {x['out']}m {x['facing'] or ''} {(x['text'] or '')[:20]}" for x in b['attached']))
    print('   free:','; '.join(x['type'] for x in b['free']))
    for x in b['attached']:
        p=[tuple(q) for q in x['outline']]
        if len(p)>2:d.line(p+p[:1],fill=(255,150,0,255),width=6)
        if len(p)>2 and x['type'] not in('fire escape','cornice','flat sign','stoop','railing'):od.polygon(p,fill=255)
    for w in a['walls']:
        p=w['outline'];d.text((sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p)),str(w['id']),fill='white',font=ImageFont.load_default(56),stroke_width=4,stroke_fill='black')
    cells.append(Image.alpha_composite(sm,o).convert('RGB').resize((620,930)))
    UP=[l for w in a['walls'] for l in w['upright']]
    VV=vp(UP)
    for _ in range(3):
        g_=[l for l in UP if abs(np.cross(hp(l[0]),hp(l[1]))@VV)/np.linalg.norm(np.cross(hp(l[0]),hp(l[1])))<.03]
        VV=vp(g_) if len(g_)>1 else VV
    print('   uprights kept',len(g_),'of',len(UP))
    occf=np.asarray(occ.filter(ImageFilter.MaxFilter(5)))
    for w in a['walls']:
        p=np.array(w['outline'],float);ar=abs(np.dot(p[:,0],np.roll(p[:,1],1))-np.dot(p[:,1],np.roll(p[:,0],1)))/2
        if ar<60000 or len(w['level'])<2:continue
        dg=lambda h,v:np.degrees(np.arccos(min(1,abs(h@v))))
        def best(z):
            if len(z['level'])<2:return None
            h=vp(z['level']);c=[VV]+([vp(z['upright'])] if len(z['upright'])>1 else [])
            v=max(c,key=lambda v:dg(h,v));return dg(h,v),h,v
        ang,h,v=best(w);how=''
        if ang<84:
            o_=[best(z) for z in a['walls'] if z is not w and z['building']==w['building'] and z['kind']!=w['kind']]
            o_=[q for q in o_ if q and q[0]>=84]
            if o_:v=o_[0][2];h=np.cross(v,o_[0][1]);h/=np.linalg.norm(h);how='R'
            else:how='BAD'
        if h[0]<0:h=-h
        if v[1]<0:v=-v
        v=v-(v@h)*h;v/=np.linalg.norm(v);n=np.cross(h,v);R=np.array([h,v,n])
        q=(R@np.array([hp(z) for z in w['outline']]).T).T
        if (q[:,2]<=.05*np.linalg.norm(q,axis=1)).any():print('   wall',w['id'],'cannot flatten, angle %.0f'%ang);continue
        q=q[:,:2]/q[:,2:];mn,mx=q.min(0),q.max(0);s=420/max(mx[1]-mn[1],(mx[0]-mn[0])/1.6);W,H=((mx-mn)*s).astype(int)+1
        U,V=np.meshgrid(np.arange(W)/s+mn[0],np.arange(H)/s+mn[1]);r=np.stack([U,V,np.ones_like(U)],-1)@R;X=r[...,0]/r[...,2]*F+500;Y=r[...,1]/r[...,2]*F+750
        ok=(X>=0)&(X<999)&(Y>=0)&(Y<1499);src=np.asarray(im.resize((2000,3000)).convert('L'));g=src[(Y*2).clip(0,2999).astype(int),(X*2).clip(0,1999).astype(int)]
        m=Image.new('L',(1000,1500));ImageDraw.Draw(m).polygon([tuple(z) for z in w['outline']],fill=255);m=np.asarray(m)
        xi,yi=X.clip(0,999).astype(int),Y.clip(0,1499).astype(int);out=np.repeat(g[...,None],3,2);out[~(ok&(m[yi,xi]>0))]=225;out[(occf[yi,xi]>0)&(m[yi,xi]>0)&ok]=(225,120,110)
        f=Image.new('RGB',(max(W,150),450),'white');f.paste(Image.fromarray(out.astype('uint8')),(0,28));ImageDraw.Draw(f).text((2,2),f"{i[-9:]} w{w['id']} {ang:.0f} {how}",fill='black',font=ImageFont.load_default(20));flats.append(f);print('W',i,w['id'],round(ang),how)
S=Image.new('RGB',(5*630,2*940),'white')
for k,c in enumerate(cells):S.paste(c,((k%5)*630,(k//5)*940))
S.save('sheet.jpg',quality=88)
rows=[[]];x=0
for f in flats:
    if x+f.width>2500:rows.append([]);x=0
    rows[-1].append(f);x+=f.width+12
T=Image.new('RGB',(2500,455*len(rows)),'white')
for y,r in enumerate(rows):
    x=0
    for f in r:T.paste(f,(x,y*455));x+=f.width+12
T.save('flats.jpg',quality=88);print(len(flats),T.size)
