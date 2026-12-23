import cv2,json,numpy as np
D='/tmp/claude-0/s/182427073442/scratchpad/font/'
g=cv2.imread(D+'mai.png',0);K=6
b=cv2.GaussianBlur(cv2.resize(g,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC),(0,0),K*.55);m=cv2.erode((b<128).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
n,lab,st,_=cv2.connectedComponentsWithStats(m)
ids=[i for i in range(1,n) if st[i][4]>3000]
rows=['ABCDEFG','HIJKLMN','OPQRSTU','VWXYZ&.','1234567890']
ids.sort(key=lambda i:st[i][1]+st[i][3]);out={};k=0
for r in rows:
    row=sorted(ids[k:k+len(r)],key=lambda i:st[i][0]);k+=len(r)
    flat=[i for i,c in zip(row,r) if c not in 'CGOQSJU&.0235689A']
    base=np.median([st[i][1]+st[i][3] for i in flat]);cap=np.median([st[i][3] for i in flat]);print(r,len(row),cap/K)
    for i,c in zip(row,r):
        cs,_=cv2.findContours((lab==i).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);x=st[i][0]
        out[c]={'width':round(st[i][2]/cap,3),'outlines':[[[round((a-x)/cap,3),round((base-y)/cap,3)] for a,y in cv2.approxPolyDP(p,cap*.0016,True)[:,0].tolist()] for p in cs if cv2.contourArea(p)>400]}
assert k==len(ids),(k,len(ids))
f='/home/user/1940s.nyc/street-view/data/sign-letters.json'
o={c:{'width':v['width'],'outlines':[' '.join(f'{x:g},{y:g}' for x,y in p) for p in v['outlines']]} for c,v in sorted(out.items())}
json.dump(o,open(f,'w'),indent=2)
