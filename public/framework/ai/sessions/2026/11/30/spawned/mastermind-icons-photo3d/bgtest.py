from PIL import Image
import numpy as np, json, colorsys
I='C:/Users/mike/AppData/Local/Temp/icons-photo3d/handoff/2026-11-30/icons/bg/'
O='C:/Users/mike/AppData/Local/Temp/icons-photo3d/out/'
S=['castle','dragon','knight','tree'];B=['gray','green','plain','contrast'];M=['gpt','flux']
def load(p): return np.array(Image.open(p).convert('RGBA')).astype(np.float32)
def chroma(s,m):
    a=np.array(Image.open(f'{I}raw/bg-{s}-green-{m}.png').convert('RGB')).astype(np.float32)
    border=np.concatenate([a[:8].reshape(-1,3),a[-8:].reshape(-1,3),a[:,:8].reshape(-1,3),a[:,-8:].reshape(-1,3)])
    bg=np.median(border,0)
    r,g,b=a[...,0],a[...,1],a[...,2]
    key=g-np.maximum(r,b)                         # green dominance
    kb=bg[1]-max(bg[0],bg[2])
    alpha=1-np.clip((key-0.25*kb)/(0.6*kb),0,1)   # full green -> 0, neutral -> 1
    g2=np.minimum(g,np.maximum(r,b)+0.1*(g-np.maximum(r,b)).clip(0))  # despill
    out=np.dstack([r,g2,b,alpha*255]).clip(0,255).astype(np.uint8)
    Image.fromarray(out).save(f'{O}chroma/bg-{s}-green-{m}-chroma.png')
    return bg
def stats(rgba):
    al=rgba[...,3]/255; rgb=rgba[...,:3]
    solid=al>0.98; ring=(al>0.04)&(al<0.96)
    # perimeter: solid pixels with a non-solid 4-neighbour
    sp=np.pad(solid,1); edge=solid&~(sp[:-2,1:-1]&sp[2:,1:-1]&sp[1:-1,:-2]&sp[1:-1,2:])
    width=ring.sum()/max(edge.sum(),1)
    def spill(mask): px=rgb[mask]; return float((px[:,1]-np.maximum(px[:,0],px[:,2])).clip(0).mean()) if len(px) else 0
    px=rgb[solid]/255; hsv=np.array([colorsys.rgb_to_hsv(*p) for p in px[::max(1,len(px)//4000)]])
    return dict(ring_px=int(ring.sum()), ring_width=round(float(width),2), ring_green=round(spill(ring),1), body_green=round(spill(solid),1),
                body_sat=round(float(hsv[:,1].mean()),3), body_val=round(float(hsv[:,2].mean()),3), area=int(solid.sum()))
res={}
for s in S:
    for m in M:
        chroma(s,m)
        for b in B:
            res[f'{s}-{b}-{m}']=stats(load(f'{I}cut/bg-{s}-{b}-{m}.png'))
        res[f'{s}-green-{m}-chroma']=stats(load(f'{O}chroma/bg-{s}-green-{m}-chroma.png'))
json.dump(res,open(O+'bgstats.json','w'),indent=1)
# zoom: topmost edge of each gpt cut, 120 px region x3, on dark | on white
def zoom(rgba,name,cx=None,cy=None):
    al=rgba[...,3]; ys,xs=np.where(al>128); i=ys.argmin(); cy,cx=ys[i]+30,xs[i]
    R=60; y0=max(0,cy-R); x0=max(0,cx-R); reg=rgba[y0:y0+2*R,x0:x0+2*R]
    tiles=[]
    for bgc in [(30,30,30),(245,245,245)]:
        base=np.ones_like(reg[...,:3])*np.array(bgc); a=reg[...,3:]/255
        comp=(reg[...,:3]*a+base*(1-a)).astype(np.uint8)
        tiles.append(Image.fromarray(comp).resize((360,360),Image.NEAREST))
    im=Image.new('RGB',(720,360)); im.paste(tiles[0],(0,0)); im.paste(tiles[1],(360,0)); im.save(f'{O}zoom/{name}.png')
for s in S:
    for b in B: zoom(load(f'{I}cut/bg-{s}-{b}-gpt.png'),f'{s}-{b}-gpt')
    zoom(load(f'{O}chroma/bg-{s}-green-gpt-chroma.png'),f'{s}-green-gpt-chroma')
for k,v in res.items(): print(k,v)
