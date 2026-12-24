"""Writes the jobs that carry pictures, as { task, images } for hire.ts.
  survey.py <house> <address> <width in m> <description> <photo id>...   surveyor, job <house>-survey
  survey.py --foreman <job> <street, order, widths, lots to do> <photo id>...
  survey.py --inspect <job> <what to look for> <house>...
"""
import json,os,sys
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE=os.environ['STREET_VIEW_STORE']
F=STORE+'/factory/'
for d in ('jobs','img'): os.makedirs(F+d,exist_ok=True)

def write(job,task,images):
    json.dump({'task':task,'images':images},open(f'{F}jobs/{job}.json','w'))
    print(f'{F}jobs/{job}.json',len(images),'pictures')

def resized(ids,w,h):
    out=[]
    for i in ids:
        out.append(f'{F}img/{w}-{i}.jpg')
        Image.open(f'{STORE}/photos/full/{i}.jpg').convert('L').resize((w,h),Image.LANCZOS).save(out[-1],quality=88)
    return out

def library():
    """The examples' pictures on one sheet, and what each is."""
    kept=json.load(open(ROOT+'/factory/library.json'))
    sheet=Image.new('L',(270*len(kept),370));draw=ImageDraw.Draw(sheet)
    for n,e in enumerate(kept):
        file=f"{STORE}/library/{e['name']}.jpg"
        if not os.path.exists(file):
            # The model is the middle panel of look.sh's picture from the camera.
            seen=Image.open(f"{os.environ['STREET_VIEW_VIEWS']}/{e['name']}-photo0.jpg")
            os.makedirs(STORE+'/library',exist_ok=True)
            seen.crop((seen.width//3,0,2*seen.width//3,seen.height)).save(file)
        sheet.paste(Image.open(file).convert('L').resize((270,350)),(270*n,20))
        draw.text((270*n+4,4),e['name'],fill=255)
    sheet.save(F+'img/library.jpg',quality=85)
    return F+'img/library.jpg','\n'.join(f"{e['name']}: {e['is']}" for e in kept)

mode,*args=sys.argv[1:]
if mode=='--foreman':
    job,about,*ids=args
    sheet,list_=library()
    write(job,f"Photos, in this order: {', '.join(ids)}. The last picture is the sheet of examples:\n{list_}\n{about}",resized(ids,560,840)+[sheet])
elif mode=='--inspect':
    job,note,*houses=args
    views=os.environ['STREET_VIEW_VIEWS'];images=[];names=[]
    for h in houses:
        three=[f'{F}flat/{h}.jpg',f'{views}/{h}.jpg',f'{views}/{h}-street.jpg']
        there=[x for x in three if os.path.exists(x)]
        names.append(f'{h}: {len(there)} pictures');images+=there
    write(job,f"Houses, with their pictures in this order. {'; '.join(names)}. Of three: the photo with the front outlined beside the front straightened (the truth), the sheet, the model from the sidewalk. Of two: the sheet and the sidewalk. {note}",images)
else:
    name,address,width,what,*ids=[mode,*args]
    write(f'{name}-survey',f"Building {name}: {address}: {what}. Its front is {width} m wide. The {len(ids)} pictures are, in this order, photo ids {', '.join(ids)}. Use {name} as the name.",resized(ids,1000,1500))
