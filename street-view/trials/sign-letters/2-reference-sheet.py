# Reference sheets: real letters of one weight, cut from the owner's photo as traced, on a grid
import json,cv2,numpy as np
D='/tmp/claude-0/s/182427073442/scratchpad/'
g=json.load(open(D+'glyphs.json'))
pick={'A':('PARKAVE.',98),'B':('BROOMEST.',51),'C':('AMERICAS',93),'D':('EDGARST.',101),'E':('PARKAVE.',98),'F':('AVENUEOFTHE',52),'G':('EDGARST.',101),'H':('DASHPL.',98),'I':('AMERICAS',93),'K':('PARKAVE.',100),'L':('DASHPL.',98),'M':('AMERICAS',93),'N':('AVENUEOFTHE',52),'O':('AVENUEOFTHE',52),'P':('PARKAVE.',98),'R':('PARKAVE.',98),'S':('DASHPL.',98),'T':('EDGARST.',101),'U':('AVENUEOFTHE',52),'V':('PARKAVE.',100),'W':('WATERST.',98),'Y':('PARKWAY',34),'1':('E.71',76),'2':('E.24ST.',153),'4':('E.24ST.',153),'7':('E.79',77),'9':('E.79',77)}
rows=['ABCDEFG','HIJKLMN','OPQRSTU','VWXYZ&.','1234567','890']
def sheet(rows,cell,cap,out,name):
    K=4;W=np.zeros((len(rows)*cell[1]*K,max(map(len,rows))*cell[0]*K),np.uint8)
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch not in pick: continue
            l,px=pick[ch];o=[o for o in g if o['ch']==ch and o['line']==l and round(o['px'])==px][0]
            a=np.array([p for P in o['paths'] for p in P]);lo,hi=a[:,1].min(),a[:,1].max();s=cap*K/(hi-lo);w=(a[:,0].max()-a[:,0].min())*s
            x=(i+.5)*cell[0]*K-w/2;y=(j*cell[1]+(cell[1]+cap)/2)*K
            cv2.fillPoly(W,[np.array([[x+p[0]*s,y-(p[1]-lo)*s] for p in P],np.int32) for P in o['paths']],255)
    W=cv2.resize(W,None,fx=1/K,fy=1/K,interpolation=cv2.INTER_AREA);a=W[...,None]/255.
    cv2.imwrite(D+name,(a*np.array([245,245,245])+(1-a)*np.array([92,30,22])).astype(np.uint8))
sheet(['ABCDEFGH','IKLMNOPR','STUVWY.1','2479'],(128,192),120,None,'ref-real.png')
