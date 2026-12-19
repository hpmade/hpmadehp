"""Download the two CC0 kits and bake normalized OBJ triangles into game data."""
import io, json, math, urllib.request, zipfile, pathlib, re, sys
root=pathlib.Path(__file__).resolve().parent
urls=['https://kenney.nl/media/pages/assets/car-kit/1a312ec241-1775131960/kenney_car-kit.zip',
      'https://kenney.nl/media/pages/assets/city-kit-commercial/a742d900eb-1753115042/kenney_city-kit-commercial_2.1.zip']

def obtain(url):
    name=url.split('/')[-1]
    path=root/name
    if not path.exists():
        print('Downloading',name,flush=True)
        with urllib.request.urlopen(url,timeout=45) as r:
            raw=r.read()
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            if z.testzip(): raise ValueError('Invalid ZIP')
        path.write_bytes(raw)
    return zipfile.ZipFile(path)

def convert(z,name,car):
    from PIL import Image
    images=[n for n in z.namelist() if n.lower().endswith('.png') and 'colormap' in n.lower()]
    images.sort(key=lambda n:('obj' not in n.lower(),len(n)))
    tex=Image.open(io.BytesIO(z.read(images[0]))).convert('RGB')
    v=[];uv=[];faces=[]
    for line in z.read(name).decode('utf-8-sig').splitlines():
        p=line.split()
        if not p:continue
        if p[0]=='v':v.append(tuple(map(float,p[1:4])))
        if p[0]=='vt':uv.append(tuple(map(float,p[1:3])))
        if p[0]=='f':
            ids=[i.split('/') for i in p[1:]]
            for j in range(1,len(ids)-1):faces.append((ids[0],ids[j],ids[j+1]))
    lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)))
    span=[h-l for h,l in zip(hi,lo)]
    out=[]
    for face in faces:
        points=[v[int(i[0])-1] for i in face]
        a,b,c=points
        u,w=[sum(vals)/3 for vals in zip(*(uv[int(i[1])-1] for i in face))]
        rgb=tex.getpixel((max(0,min(tex.width-1,int(u*tex.width))),max(0,min(tex.height-1,int((1-w)*tex.height)))))
        ab=[y-x for x,y in zip(a,b)];ac=[y-x for x,y in zip(a,c)]
        n=[ab[i-2]*ac[i-1]-ab[i-1]*ac[i-2] for i in range(3)]
        light=.77+.22*(n[1]+.45*n[0]-.25*n[2])/(math.hypot(*n) or 1)
        color=sum(min(255,int(val*light))<<shift for val,shift in zip(rgb,(16,8,0)))
        for pt in points:
            x,y,zp=[round((p-l)/s,4) for p,l,s in zip(pt,lo,span)]
            if car and span[0]>span[2]:x,zp=zp,1-x
            out.extend((round(.5-x,4),y,round(.5-zp,4),color))
    if not out:raise ValueError(name)
    print(name,len(faces),'triangles')
    return out

def main():
    with obtain(urls[0]) as cars,obtain(urls[1]) as city:
        def names(z,pattern):
            return sorted(n for n in z.namelist() if re.fullmatch(pattern,pathlib.PurePosixPath(n).name,re.I))
        car=names(cars,r'sedan[.]obj') or names(cars,r'(sedan|suv|hatchback|taxi).*?[.]obj')
        buildings=names(city,r'building[-_][a-z][.]obj') or names(city,r'(building|skyscraper).*?[.]obj')
        if not car or not buildings:raise ValueError('OBJ models missing from kit')
        result=dict(car=convert(cars,car[0],True),city=[convert(city,n,False) for n in buildings[:4]])
        path=root/'drive/models.js'
        tmp=path.with_suffix('.tmp')
        tmp.write_text('window.models='+json.dumps(result,separators=(',',':'))+';')
        tmp.replace(path)
        print('Installed:',path)
if __name__=='__main__':main()
