"""Writes the jobs that carry photos, as { task, images } for hire.ts.
  survey.py foreman|surveyor <job> <text> <photo id>...
"""
import json,os,sys
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE=os.environ['STREET_VIEW_STORE']
F=STORE+'/factory/'
for d in ('jobs','img'): os.makedirs(F+d,exist_ok=True)

def save(picture,file):
    """In one step, since the other version may be reading the same file."""
    part=f'{file}.{os.getpid()}.part'
    picture.save(part,'JPEG',quality=88);os.replace(part,file)

def write(job,task,images):
    json.dump({'task':task,'images':images},open(f'{F}jobs/{job}.json','w'))
    print(f'{F}jobs/{job}.json',len(images),'pictures')

def resized(ids,w,h):
    out=[]
    for i in ids:
        out.append(f'{F}img/{w}-{i}.jpg')
        save(Image.open(f'{STORE}/photos/full/{i}.jpg').convert('L').resize((w,h),Image.LANCZOS),out[-1])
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
            save(seen.crop((seen.width//3,0,2*seen.width//3,seen.height)),file)
        sheet.paste(Image.open(file).convert('L').resize((270,350)),(270*n,20))
        draw.text((270*n+4,4),e['name'],fill=255)
    save(sheet,F+'img/library.jpg')
    return F+'img/library.jpg','\n'.join(f"{e['name']}: {e['is']}" for e in kept)

kind,job,about,*ids=sys.argv[1:]
if kind=='foreman':
    sheet,list_=library()
    write(job,f"Photos, in this order: {', '.join(ids)}. The last picture is the sheet of examples:\n{list_}\n{about}",resized(ids,560,840)+[sheet])
else:
    write(job,f"{about}\nThe {len(ids)} pictures are, in this order, photo ids {', '.join(ids)}.",resized(ids,1000,1500))
