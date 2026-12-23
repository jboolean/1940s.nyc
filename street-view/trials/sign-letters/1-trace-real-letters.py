import cv2,json,numpy as np
T='/root/.claude/projects/-home-user-1940s-nyc/b1628204-7276-5e9f-96a9-79b8909f7192/tool-results/image-402f858eff060b084a01ce6c9ae453f4faa9ccbc53f5e4b27f545381314e2ef8.jpg'
im=cv2.imread(T);g=im[:,:,2].astype(np.uint8) # red: blue enamel is dark, white bright
# text line boxes: x0,y0,x1,y1,text
L=[(330,60,660,150,'BROOMEST.'),(140,220,815,360,'WESTBROADWAY'),(1310,80,1610,160,'CHURCHST.'),(1175,215,1745,290,'AVENUEOFTHE'),(1165,290,1750,405,'AMERICAS'),
(335,550,650,612,'SPUYTENDUYVIL'),(390,610,590,660,'PARKWAY'),(200,725,785,850,'DASHPL.'),(1320,560,1580,620,'GREENWICH'),(1145,735,1765,865,'EDGARST.'),
(340,1040,600,1140,'E.71'),(180,1220,785,1345,'PARKAVE.'),(1300,1035,1585,1100,'ASSERLEVY'),(1365,1095,1515,1145,'PLACE'),(1140,1195,1765,1375,'E.24ST.'),
(360,1530,640,1635,'E.79'),(205,1715,810,1835,'PARKAVE.'),(1300,1540,1600,1600,'GOUVERNEUR'),(1380,1600,1490,1650,'SLIP'),(1130,1715,1780,1835,'WATERST.')]
out=[];K=4
for x0,y0,x1,y1,t in L:
    c=cv2.resize(g[y0:y1,x0:x1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC)
    c=cv2.GaussianBlur(c,(0,0),2.0)
    b=(c>140).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(b)
    ids=[i for i in range(1,n) if st[i][4]>200 and st[i][3]>12*K*0.6 or (i and st[i][4]>300)]
    # drop those touching edge
    ids=[i for i in ids if st[i][0]>1 and st[i][1]>1 and st[i][0]+st[i][2]<c.shape[1]-1 and st[i][1]+st[i][3]<c.shape[0]-1]
    ids.sort(key=lambda i:st[i][0])
    ok=len(ids)==len(t);print(t,len(ids),'ok' if ok else [tuple(st[i][:5]) for i in ids])
    if not ok:continue
    base=np.median([st[i][1]+st[i][3] for i in ids]);cap=np.median([st[i][3] for i,ch in zip(ids,t) if ch!='.'])
    for i,ch in zip(ids,t):
        m=(lab==i).astype(np.uint8)
        cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
        X=st[i][0]
        paths=[]
        for k in cs:
            if cv2.contourArea(k)<60:continue
            p=cv2.approxPolyDP(k,1.3,True)[:,0].astype(float)
            paths.append([[round((a-X)/cap,3),round((base-b_)/cap,3)] for a,b_ in p])
        out.append(dict(ch=ch,line=t,px=cap/K,w=round(st[i][2]/cap,3),paths=paths))
json.dump(out,open(C:='/tmp/claude-0/s/182427073442/scratchpad/glyphs.json','w'))
# sheet
W=np.zeros((2200,2000),np.uint8);x,y=20,20
for o in sorted(out,key=lambda o:(o['ch'],-o['px'])):
    s=130
    if x+o['w']*s>1980:x=20;y+=185
    for P in o['paths']:pass
    pts=[np.array([[x+a*s,y+s-b*s] for a,b in P],np.int32) for P in o['paths']]
    cv2.fillPoly(W,pts,255);cv2.putText(W,f"{o['line'][:5]}{o['px']:.0f}",(x,y+s+22),0,.4,160,1);x+=int(o['w']*s)+32
cv2.imwrite('/tmp/claude-0/s/182427073442/scratchpad/glyphs.png',W[:y+190])
