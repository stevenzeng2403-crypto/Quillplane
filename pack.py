"""Rebuild Quillplane Han medians from Make Me a Hanzi graphics.txt (JSONL)."""
import base64, math, json, sys
from pathlib import Path

def simplify(points, eps=16):
    if len(points)<3:
        return points
    (x,y),(u,v)=points[0],points[-1]
    dx,dy=u-x,v-y
    def distance(pt):
        a,b=pt[0]-x,pt[1]-y
        t=max(0,min(1,(a*dx+b*dy)/(dx*dx+dy*dy or 1)))
        return math.hypot(a-t*dx,b-t*dy)
    j=max(range(1,len(points)-1),key=lambda i:distance(points[i]))
    if distance(points[j])<eps:
        return [points[0],points[-1]]
    return simplify(points[:j+1],eps)[:-1]+simplify(points[j:],eps)

def encode(lines):
    data=bytearray()
    seen=set()
    for line in lines:
        obj=json.loads(line)
        ch,paths=(obj["character"],obj["medians"]) if isinstance(obj,dict) else obj
        assert ch not in seen and len(ch)==1 and paths
        seen.add(ch)
        data.extend(ord(ch).to_bytes(2,"big"))
        data.append(len(paths))
        for path in paths:
            pts=simplify(path)
            assert len(pts)>=2
            data.append(len(pts))
            for x,y in pts:
                data.extend((round(x/4),round((900-y)/4)))
    print(len(seen),"records",len(data),"bytes")
    return base64.b64encode(data).decode()

if __name__=="__main__":
    result=encode(line for file in sys.argv[1:] for line in Path(file).read_text(encoding="utf8").splitlines() if line.strip())
    Path("han.b64").write_text(result,encoding="ascii")
