const HanInk=(()=>{
  const data=atob('@@han.b64@@'), at=i=>data.charCodeAt(i);
  const offsets=new Map(), cache=new Map();
  for(let i=0;i<data.length;){
    const code=at(i)*256+at(i+1);i+=2;
    offsets.set(String.fromCharCode(code),i);
    const count=at(i++);
    for(let j=0;j<count;j++)i+=1+at(i)*2;
    if(i>data.length)throw Error('Incomplete pen data');
  }
  function paths(ch){
    if(cache.has(ch))return cache.get(ch);
    let i=offsets.get(ch);
    if(i===undefined)return null;
    const count=at(i++), lines=[];
    for(let j=0;j<count;j++){
      const line=[],len=at(i++);
      for(let m=0;m<len;m++)line.push([at(i++)*4,at(i++)*4]);
      lines.push(line);
    }
    cache.set(ch,lines);
    return lines;
  }
  const lerp=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

  // Smooth the median at its bends, without rounding off the entire corner.
  function centerline(points,fast,bow,rate){
    const out=[points[0]];
    if(points.length===2){
      const [a,b]=points;
      points=[a,[(a[0]+b[0])/2-bow*(b[1]-a[1]),(a[1]+b[1])/2+bow*(b[0]-a[0])],b];
    }
    for(let i=1;i<points.length-1;i++){
      const v=points[i], a=points[i-1], b=points[i+1];
      const soft=fast?40+rate*139:21+rate*33;
      const from=lerp(v,a,Math.min(.48,soft/(dist(a,v)||1)));
      const to=lerp(v,b,Math.min(.48,soft/(dist(v,b)||1)));
      out.push(from);
      for(let j=1;j<=4;j++){
        const t=j/4;
        out.push(lerp(lerp(from,v,t),lerp(v,to,t),t));
      }
    }
    out.push(points.at(-1));
    return out;
  }

  // Lay out a variable-width ribbon along the direction of travel. The nib
  // slows down around turns, and lifts more quickly on a left-falling stroke.
  function ink(c,line,weight,fast){
    let len=0; const samples=[[...line[0],0]];
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],d=dist(a,b);
      if(d<.35)continue;
      const count=Math.ceil(d/39);
      for(let j=1;j<=count;j++)samples.push([...lerp(a,b,j/count),len+d*j/count]);
      len+=d;
    }
    if(!len)return;
    const first=line[0],last=line.at(-1),dx=last[0]-first[0],dy=last[1]-first[1];
    const dot=len<208&&dx>10&&dy>30;
    const flick=last[1]<line.at(-2)[1]-28 || (dx<-42&&dy>25);
    const taper=flick?.12:dot?.72:fast?.39:.65;
    const right=[];
    c.beginPath();
    for(let j=0;j<samples.length;j++){
      const [x,y,s]=samples[j];
      const a=samples[Math.max(j-1,0)],b=samples[Math.min(j+1,samples.length-1)];
      const ux=b[0]-a[0],uy=b[1]-a[1],norm=Math.hypot(ux,uy)||1;
      const t=s/len, start=Math.min(1,s/Math.min(52,.35*len));
      const end=Math.min(1,(len-s)/Math.min(flick?146:68,.52*len));
      const turn=1-norm/Math.max(.01,b[2]-a[2]);
      const radius=.5*weight*(.9+.15*Math.abs(uy/norm)+Math.min(.16,turn*.4))
        *(.67+.33*start)*(taper+(1-taper)*end)
        *(dot?.52+.95*t:1+.085*Math.sin(6.28*t+.45));
      const nx=-uy/norm*radius,ny=ux/norm*radius;
      if(!j)c.moveTo(x+nx,y+ny);
      else c.lineTo(x+nx,y+ny);
      if(j===samples.length-1)c.quadraticCurveTo(x+ux/norm*radius*1.6,y+uy/norm*radius*1.6,x-nx,y-ny);
      right.push([x-nx,y-ny]);
    }
    for(let i=right.length-1;i>=0;i--)c.lineTo(...right[i]);
    c.quadraticCurveTo(first[0]-(samples[1][0]-first[0])*.48,first[1]-(samples[1][1]-first[1])*.48,
      first[0]*2-right[0][0],first[1]*2-right[0][1]);
    c.closePath();c.fill();
  }
  function draw(c,ch,f,w,o,rnd,v,progress=Infinity){
    const lines=paths(ch), fast=o.han==='flow'||o.han==='swift', round=o.han==='round', slim=o.han==='slim';
    const rand=()=>rnd()*2-1;
    const rate=o.han==='swift'?.64+.36*o.tempo/100:o.tempo/100, speed=fast?.57+rate*.77:.28+rate*.36;
    const profile=o.useProfile&&o.profile?o.profile:null;
    const blend=profile?o.influence/100:0;
    const scale=(round?.825:.88)*f/1024;
    const pressure=(o.pressure/100)**.83*(1+blend*((profile?.weight||1)-1));
    const base=(round?1.33:slim?.74:o.han==='swift'?.92:1)*Math.max(35,53-lines.length*.84)*pressure*(fast?1.065-rate*.21:1.04-rate*.071);
    const shear=o.han==='swift'?.32:round?-.065:slim?.075:fast?.039+.203*rate:.005+.037*rate, lift=fast?.009+.057*rate:0;
    const lean=shear*(1-blend)+(profile?.lean||0)*blend;
    const uphill=lift*(1-blend)+((profile?.rise||0)-.088)*blend;
    const ratio=(round?1.08:slim?.78:o.han==='swift'?.93:1)+blend*((profile?.width||1)-1);
    const {best,shapes}=HanStructure.analyze(ch,lines);
    const drift=v*o.structure/100*speed;
    const pivot=rand()*57*drift,shift=rand()*49*drift,stretch=rand()*.102*drift;
    c.save();c.translate(w/2,-.293*f);c.scale(scale,scale*(round?.90:slim?1.075:1));
    const qx=rand()*3.14,qy=rand()*3.14;
    let tail,origin;
    let number=0;
    for(const stroke of lines){
      if(progress<=number)break;
      const sx=rand()*16*speed*v,sy=rand()*17*speed*v;
      const bend=rand()*.023*v*speed;
      const pts=stroke.map(([a,b])=>{
        let x=a-512,y=b-512;
        if(best&&drift){
          const {axis,k,split,lo,hi}=best, first=number<k;
          const dir=first?1:-1, t=axis?b:a;
          const delta=pivot*clamp(first?(t-lo)/(split-lo):(hi-t)/(hi-split),0,1);
          if(axis){y+=delta;x+=(shift+x*stretch)*dir*.65;}
          else{x+=delta;y+=(shift+y*stretch)*dir*.65;}
        }
        return [x*ratio-lean*y+sx+speed*v*(14*Math.sin(y*.009+qx)+rand()*7),
          y-uphill*x+sy+bend*x+speed*v*(13*Math.sin(x*.008+qy)+rand()*7)];
      });
      const head=pts[0],distance=tail?dist(tail,head):0;
      if(!origin)origin=head;
      if(fast&&distance>45&&distance<161+rate*191&&head[1]>tail[1]-73-rate*120&&rand()<.29+rate*.61){
        c.save();c.globalAlpha*=.55+rate*.23;
        c.lineWidth=base*.34;c.beginPath();c.moveTo(...tail);
        const reach=Math.min(65,distance*.37);
        c.bezierCurveTo(tail[0]+reach,tail[1]+reach,head[0]-reach,head[1]-reach*.38,...head);
        c.stroke();c.restore();
      }
      const curve=centerline(pts,fast||round,(rand()*.048*v-.011)*speed,round?1:rate);
      const bow=(profile?.[shapes[number]]||0)*blend;
      if(bow){
        const dx=curve.at(-1)[0]-head[0],dy=curve.at(-1)[1]-head[1];
        for(let i=1;i+1<curve.length;i++){
          const p=curve[i],t=clamp(((p[0]-head[0])*dx+(p[1]-head[1])*dy)/(dx*dx+dy*dy||1),0,1);
          const arc=4*t*(1-t)*bow;
          curve[i]=[p[0]-arc*dy,p[1]+arc*dx];
        }
      }
      const weight=base*(1+rand()*.12*v);
      if(progress<number+1){
        const lengths=curve.slice(1).map((p,i)=>dist(curve[i],p));
        let left=(progress-number)*lengths.reduce((a,b)=>a+b,0);
        const partial=[curve[0]];
        for(let j=0;j<lengths.length;j++){
          if(left<=lengths[j]){
            partial.push(lerp(curve[j],curve[j+1],left/(lengths[j]||1)));break;
          }
          partial.push(curve[j+1]);left-=lengths[j];
        }
        ink(c,partial,weight,fast);
        c.fillStyle='#ce4c38';c.beginPath();c.arc(...partial.at(-1),25,0,Math.PI*2);c.fill();
      }else if(round){
        c.lineCap=c.lineJoin='round';c.lineWidth=weight*.88;c.beginPath();c.moveTo(...head);
        for(const point of curve.slice(1))c.lineTo(...point);
        c.stroke();
      }else ink(c,curve,weight,fast);
      number++;
      tail=pts.at(-1);
    }
    let endpoints;
    if(fast&&o.links&&progress===Infinity&&origin&&tail){
      const matrix=c.getTransform(),point=([x,y])=>matrix.transformPoint({x,y});
      endpoints={first:point(origin),last:point(tail),pen:o};
    }
    c.restore();
    return endpoints;
  }

  return {has:ch=>offsets.has(ch),draw,paths,count:offsets.size};
})();

