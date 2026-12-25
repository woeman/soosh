# Cuts the generated sheets (kept in the project files, art-prototypes/originals) into the pictures in art/. Needs Pillow, numpy and scipy.
import sys
from PIL import Image,ImageOps,ImageEnhance
import numpy as np
from scipy import ndimage as nd
NAMES=['lantern','felt','print','giant']
i=int(sys.argv[1]);nm=NAMES[i-1]
def key(im,soft=None):
    a=np.asarray(im.convert('RGB')).astype(np.int16);r,g,b=a[...,0],a[...,1],a[...,2]
    bl=b-np.maximum(r,g);bg=bl>150
    near=nd.binary_dilation(bg,iterations=3)
    if soft is not None: near|=soft
    al=np.where(near,np.clip(1.06-np.clip(bl-12,0,255)/215,0,1),1.0)
    al[bg&(bl>205)]=0
    f=a.astype(np.float32);A=np.maximum(al,.08)[...,None]
    un=(f-(1-al[...,None])*np.array([0,0,255]))/A
    f=np.where(near[...,None],np.clip(un,0,255),f)
    lim=np.maximum(f[...,0],f[...,1])+(18 if i>2 else 0)
    f[...,2]=np.where(near,np.minimum(f[...,2],lim),f[...,2])
    return Image.fromarray(np.dstack([f,al*255]).astype(np.uint8),'RGBA')
def objs(rgba):
    m=np.asarray(rgba)[...,3]>90;lab,n=nd.label(nd.binary_dilation(m,iterations=3))
    bs=[(s,(lab[s]==i+1).sum()) for i,s in enumerate(nd.find_objects(lab))]
    bs=[(s[1].start+3,s[0].start+3,s[1].stop-3,s[0].stop-3) for s,ar in bs if ar>3000]
    rows=[[],[],[]]
    H=rgba.height
    for b in bs: rows[min(2,int((b[1]+b[3])/2/H*3))].append(b)
    return [b for r in rows for b in sorted(r)]
# how tall each veg stands, so the bodies look equal although some have leaves
FIT=[(200,236),(214,246),(214,232),(214,246),(236,224),(234,222),(214,238)]

atlas=Image.new('RGBA',(1792,1024))
ref=None
for row,mood in enumerate(['sheet','happy','shut']):
    im=Image.open(f'out/{mood}{i}.png').convert('RGB').resize((1536,1152),Image.LANCZOS)
    sf=np.zeros((1152,1536),bool);sf[384:768,1130:]=True
    k=key(im,sf);bx=objs(k);assert len(bx)==11,(mood,len(bx),bx)
    if row==0: ref=bx
    for t in range(7):
        b=bx[t];R=ref[t];w,h=R[2]-R[0],R[3]-R[1];s=min(FIT[t][0]/w,FIT[t][1]/h)
        o=k.crop(b).resize((round(w*s),round(h*s)),Image.LANCZOS)
        atlas.alpha_composite(o,(t*256+128-o.width//2,row*256+250-o.height))
    if row==0:
        for j,(x,W,Hh) in enumerate([(0,240,200),(256,250,130),(512,200,200),(768,1000,240)]):
            o=k.crop(bx[7+j]);s=min(W/o.width,Hh/o.height);o=o.resize((round(o.width*s),round(o.height*s)),Image.LANCZOS)
            atlas.alpha_composite(o,(x+(256 if j<3 else 1024)//2-o.width//2,768+128-o.height//2))
atlas.save(f'proto/art/{nm}-veg.webp',quality=88,method=4)
bd=key(Image.open(f'out/board{i}.png'));m=np.asarray(bd)[...,3]>128;ys,xs=np.where(m)
x0,x1=np.percentile(xs,[.05,99.95]).astype(int);y0,y1=np.percentile(ys,[.05,99.95]).astype(int)
bd=bd.crop((x0,y0,x1+1,y1+1)).resize((900,900),Image.LANCZOS);bd.save(f'proto/art/{nm}-board.webp',quality=86)
Image.open(f'out/bg{i}.png').convert('RGB').save(f'proto/art/{nm}-tall.webp',quality=84)
if i==3: # a folding screen: the chef on the left panel, quiet water on the right
    p=Image.open('out/bg3.png').convert('RGB');W=Image.new('RGB',(1600,900),(24,30,44))
    W.paste(p.resize((796,1415),Image.LANCZOS).crop((0,0,796,900)),(0,0))
    q=p.crop((0,860,864,1536)).resize((1151,900),Image.LANCZOS).crop((170,0,966,900));W.paste(q,(804,0))
    W.save('proto/art/print-wide.webp',quality=84)
else:
    w=Image.open(f'out/wide{i}.png').convert('RGB')
    if i==2: w=ImageOps.mirror(w)
    if i in(2,4): w=w.crop((int(w.width*.13),0,w.width,int(w.height*.87))) # so the board doesn't hide his face
    if i==2: w=ImageEnhance.Brightness(w).enhance(1.4)
    w.resize((1600,893),Image.LANCZOS).save(f'proto/art/{nm}-wide.webp',quality=84)
Image.open(f'out/key{i}.png').convert('RGB').save(f'proto/art/{nm}-key.webp',quality=86)
