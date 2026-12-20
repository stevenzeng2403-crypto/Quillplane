// Summary statistics only. No raw calibration points leave the dialog.
const ScriptProfile=(()=>{
  const prompts=Array.from('木田大中林永');
  const bounds={width:[.76,1.16],lean:[-.24,.31],rise:[-.14,.2],weight:[.78,1.27],
    across:[-.095,.095],down:[-.095,.095],left:[-.15,.15],right:[-.15,.15]};
  const median=a=>{
    const n=a.length;
    if(!n)return 0;
    const m=[...a].sort((a,b)=>a-b);
    return (m[n>>1]+m[(n-1)>>1])*.5;
  };
  const clean=x=>Math.round(x*10000)/10000;
  function decode(p){
    if(p==null)return null;
    if(!Number.isInteger(p.count)||p.count<1||p.count>prompts.length)throw Error('Invalid profile');
    const result={count:p.count};
    for(const [key,[lo,hi]] of Object.entries(bounds)){
      if(!Number.isFinite(p[key])||p[key]<lo||p[key]>hi)throw Error('Invalid profile · '+key);
      result[key]=p[key];
    }
    return result;
  }
  function boxOf(lines){
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(const line of lines)for(const [x,y] of line){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    return {w:r-l,h:b-t};
  }
  // Ignore compound strokes with hard turns and very short marks.
  function shape(line,span){
    const [x,y]=line[0],[u,v]=line.at(-1);
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy);
    if(d<span*.21)return null;
    const kind=dx>0&&Math.abs(dy)<.42*dx?'across':dy>0&&Math.abs(dx)<.42*dy?'down':
      dy>0?(dx<0?'left':'right'):null;
    if(!kind)return null;
    let len=0,sum=0,w=0;
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[m,n]=line[i],ds=Math.hypot(m-a,n-b);
      const px=(a+m)*.5-x,py=(b+n)*.5-y,t=(px*dx+py*dy)/(d*d);
      const arch=4*t*(1-t);
      len+=ds;
      if(arch>0){
        sum+=ds*arch*(py*dx-px*dy)/(d*d);
        w+=ds*arch*arch;
      }
    }
    if(len>d*1.18)return null;
    return {kind,slope:kind==='across'?-dy/dx:kind==='down'?-dx/dy:0,arch:w?sum/w:0};
  }
  function measure(ch,strokes){
    const paths=HanInk.paths(ch),actual=boxOf(strokes),ref=boxOf(paths);
    if(actual.w<100||actual.h<100 || Math.min(actual.w/actual.h,actual.h/actual.w)<.24 ||
       strokes.length<2 || strokes.length>paths.length*2+2)return null;
    const traits={width:[(actual.w/actual.h)/(ref.w/ref.h)],lean:[],rise:[],weight:[],
      across:[],down:[],right:[],left:[]};
    const actualSpan=Math.max(actual.w,actual.h),refSpan=Math.max(ref.w,ref.h);
    const refShapes=paths.map(l=>shape(l,refSpan));
    let meaningful=0;
    strokes.forEach((l,i)=>{
      const h=shape(l,actualSpan);
      if(!h)return;
      meaningful++;
      const kind=h.kind;
      const pressure=median(l.map(p=>p[2]));
      if(pressure>0)traits.weight.push(1+(pressure-.5)*.72);
      if(kind==='across')traits.rise.push(h.slope);
      if(kind==='down')traits.lean.push(h.slope);
      const same=refShapes[i];
      const group=refShapes.filter(m=>m?.kind===kind);
      if(group.length){
        const base=strokes.length===paths.length&&same?.kind===kind?same.arch:median(group.map(m=>m.arch));
        traits[kind].push(h.arch-base);
      }
    });
    return meaningful?traits:null;
  }
  function combine(records){
    const entries=records.filter(Boolean);
    if(!entries.length)return null;
    const p={count:entries.length};
    for(const [key,[lo,hi]] of Object.entries(bounds)){
      const vals=entries.flatMap(e=>e[key]);
      const fallback=key==='weight'||key==='width'?1:key==='rise'?.08:0;
      p[key]=clean(clamp(vals.length?median(vals):fallback,lo,hi));
    }
    return p;
  }
  return {measure,combine,decode,shape,prompts};
})();

// Locate two spatially separated groups in stroke order. Do not split nested
// frames or cuts with insufficient white space. Cache the analysis per glyph.
const HanStructure=(()=>{
  const cache=new Map();
  function analyze(ch,lines){
    if(cache.has(ch))return cache.get(ch);
    const shapes=lines.map(l=>ScriptProfile.shape(l,950)?.kind);
    let best=null;
    if(lines.length>=4){
      for(let axis=0;axis<2;axis++){
        const boxes=lines.map(l=>{
          const v=l.map(p=>p[axis]);return [Math.min(...v),Math.max(...v)];
        });
        let a=Infinity,b=-Infinity;
        const right=Array(lines.length);
        for(let i=lines.length-1;i>=0;i--){
          a=Math.min(a,boxes[i][0]);b=Math.max(b,boxes[i][1]);right[i]=[a,b];
        }
        a=Infinity;b=-Infinity;
        for(let k=1;k<lines.length;k++){
          a=Math.min(a,boxes[k-1][0]);b=Math.max(b,boxes[k-1][1]);
          const [c,d]=right[k], split=(b+c)/2;
          if(split<225||split>795||c-b< -90||b-a<105||d-c<105||d-a<500)continue;
          const score=c-b-Math.abs(split-512)*.12+Math.min(k,lines.length-k,3)*14;
          if(!best||score>best.score)best={axis,split,k,score,lo:a,hi:d};
        }
      }
    }
    const result={best,shapes};cache.set(ch,result);return result;
  }
  return {analyze};
})();

// Both endpoints are in canvas pixels including the caller's scale. Only
// adjacent Chinese glyphs in the same typographic row can supply endpoints.
function joinHan(c,prev,now,k){
  if(!prev||!now||prev.em!==now.em)return false;
  const f=now.em, pen=now.pen;
  const a=prev.last,b=now.first,dx=(b.x-a.x)/f,dy=(b.y-a.y)/f;
  const strength=pen.links/100, speed=pen.tempo/100;
  if(dx<.045||dx>.46+.30*strength||dy<-.62||dy>.28||
     Math.hypot(dx,dy)>.54+strength*.26||a.x<now.edge-.36*f||b.x>now.edge+.46*f)return false;
  const rnd=random(hash(k+'|'+pen.seed+'|bridge'));
  if(rnd()>=strength*(.43+.66*speed))return false;
  c.save();c.resetTransform();
  c.globalAlpha*=.38+.28*strength;
  c.lineWidth=f*(.007+.004*strength)*(pen.pressure/100);
  c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);
  const reach=f*Math.min(.21,dx*.39),rise=f*(.03+rnd()*.065);
  c.bezierCurveTo(a.x+reach,a.y+rise,b.x-reach,b.y-rise*.8,b.x,b.y);
  c.stroke();c.restore();return true;
}
