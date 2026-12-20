class Pen {
  constructor(options) {
    this.o = options;
    this.metrics = new Map();
  }
  glyph(ch,f,math=false) {
    const o=this.o, variants=outlines[ch], samples=o.samples[ch];
    const v=o.variation/100*(math?.38:1);
    const userFont=o.face==='upload' && o.fontFamily;
    const han=!userFont && o.han!=='system' && HanInk.has(ch);
    const usePath=variants && !userFont && o.face==='pen';
    const special=latinFaces.includes(o.face)&&!east.test(ch);
    const size=east.test(ch)?f*.78:(usePath?f:special?f*.825:f*.77);
    const family=userFont?o.fontFamily+', '+systemCJK:
      (east.test(ch)?systemCJK:special?'"'+o.face+'", "Segoe Print", sans-serif':'"Segoe Print","Bradley Hand","DejaVu Sans",sans-serif');
    const font=size+'px '+family;
    let w;
    if (ch===' ') return box(f*(math?.26:.31),0,0);
    if(han)w=f*.798;
    else if (usePath) w=variants[0][0]*f/1000;
    else {
      const key=font+':'+ch;
      if (!this.metrics.has(key)) {
        measure.font=font;
        this.metrics.set(key,measure.measureText(ch).width);
      }
      w=this.metrics.get(key);
    }
    const gap=f*(math?.067:.029+o.tracking/100);
    return box(w+gap, f*(math?.76:.84), f*(math?.24:.285), (c,x,y,k)=>{
      const rnd=random(k ^ hash(ch)), noise=()=>rnd()*2-1;
      let endpoints;
      const parent=han && !math && o.links && ['flow','swift'].includes(o.han) && !samples?.length?c.getTransform():null;
      c.save();
      c.translate(x+w*.5+noise()*f*.018*v,y+noise()*f*.037*v*o.bounce/100);
      c.rotate(noise()*.066*v*o.twist/100);
      c.transform(1+noise()*.052*v,0,-(o.slant/100+noise()*.06*v),1+noise()*.06*v,0,0);
      c.translate(-w*.5,0);
      c.globalAlpha*=(.98-Math.abs(noise())*.15*v)*o.opacity/100;
      if (samples?.length) {
        const s=samples[(k>>>0)%samples.length];
        const scale=Math.min(1.12,Math.max(.17,(w/f*1000+36)/s.width));
        c.scale(f/1000,f/1000);
        c.translate((w/f*1000-s.width*scale)/2,0);
        c.scale(scale,1);
        samplePath(c,s.lines,v,o.pressure/100,rnd);
       } else if(han){
        endpoints=HanInk.draw(c,ch,f,w,o,rnd,v);
        if(parent&&endpoints){
          endpoints.em=f*Math.hypot(parent.a,parent.b);
          endpoints.edge=parent.a*x+parent.c*y+parent.e;
        }
      } else if (usePath) {
        const [advance,ops]=variants[(k>>>0)%variants.length];
        c.scale(w/advance,f/1000);
        outlinePath(c,ops,v,rnd);
        const weight=6+(o.pressure-100)*.42+noise()*7*v;
        if (weight>0) {c.lineWidth=weight;c.stroke();}
      } else {
        c.font=font;
        c.fillText(ch,0,0);
        if(o.pressure>100) {
          c.lineWidth=f*(o.pressure-100)/2500;
          c.strokeText(ch,0,0);
        }
      }
      c.restore();
      if(parent)return endpoints;
    });
  }
  text(s,f,math=false) {
    return row(letters(s).map(ch=>this.glyph(ch,f,math)));
  }
}
function highlighted(b, color) {
  return box(b.w,b.a,b.d,(c,x,y,k)=>{
    c.save(); c.strokeStyle=color; c.lineCap='butt'; c.globalAlpha=.58;
    stroke(c,[[x-4,y-b.a*.27],[x+b.w+6,y-b.a*.30]],b.a*.76,k,1.8);
    c.restore(); b.paint(c,x,y,k);
  });
}

// A restricted, non-executing TeX reader. No macros, files, HTML or network.
const symbols=Object.freeze({
  cdotp:'·',because:'∵',gets:'←',nrightarrow:'↛',parallel:'∥',sim:'∼',degree:'°',
  arcsin:'arcsin',arccos:'arccos',sinh:'sinh',cosh:'cosh',arg:'arg',gcd:'gcd',cot:'cot',lg:'lg',
  lceil:'⌈',rceil:'⌉',lfloor:'⌊',rfloor:'⌋',iff:'⇔',otimes:'⊗',oplus:'⊕',
  alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',zeta:'ζ',eta:'η',
  theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',
  rho:'ρ',sigma:'σ',tau:'τ',upsilon:'υ',phi:'ϕ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',
  Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Psi:'Ψ',Omega:'Ω',
  times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',approx:'≈',ne:'≠',neq:'≠',le:'≤',leq:'≤',
  ge:'≥',geq:'≥',ll:'≪',gg:'≫',infty:'∞',partial:'∂',nabla:'∇',propto:'∝',
  in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',equiv:'≡',cup:'∪',cap:'∩',forall:'∀',exists:'∃',
  emptyset:'∅',therefore:'∴',angle:'∠',circ:'°',to:'→',rightarrow:'→',Rightarrow:'⇒',
  leftarrow:'←',leftrightarrow:'↔',implies:'⇒',ldots:'…',cdots:'⋯',vdots:'⋮',ddots:'⋱',
  langle:'〈',rangle:'〉',lVert:'‖',rVert:'‖',vert:'|',Vert:'‖',perp:'⊥',
  sin:'sin',cos:'cos',tan:'tan',arctan:'arctan',log:'log',ln:'ln',exp:'exp',lim:'lim',
  min:'min',max:'max',det:'det',quad:'   ',qquad:'      ',dots:'…',ell:'ℓ',
  '%':'%',',':' ',':':' ',';':'  ',' ':' ','{':'{','}':'}','|':'‖','!':'','_':'_','$':'$'
});
function fraction(a,b,f) {
  const w=Math.max(a.w,b.w)+f*.34, g=f*.15, mid=-.24*f;
  return box(w,a.a+a.d+g-mid,b.a+b.d+g+mid,(c,x,y,k)=>{
    stroke(c,[[x,y+mid],[x+w,y+mid-1]],.047*f,k);
    a.paint(c,x+(w-a.w)/2,y+mid-g-a.d,k+1);
    b.paint(c,x+(w-b.w)/2,y+mid+g+b.a,k+2);
  });
}
function radical(b,f) {
  const w=b.w+.8*f;
  return box(w,b.a+.12*f,b.d,(c,x,y,k)=>{
    const top=y-b.a-.06*f;
    stroke(c,[[x,y-.25*f],[x+.16*f,y-.32*f],[x+.3*f,y+b.d*.5],
      [x+.56*f,top],[x+w,top]],f*.052,k);
    b.paint(c,x+.65*f,y,k+1);
  });
}
function framed(b,f) {
  const p=f*.24;
  return box(b.w+p*2,b.a+p,b.d+p,(c,x,y,k)=>{
    const t=y-b.a-p, r=x+b.w+p*2, u=y+b.d+p;
    stroke(c,[[x,t+1],[r,t],[r-1,u],[x+1,u+1],[x,t-2]],f*.046,k,1.1);
    b.paint(c,x+p,y,k+7);
  });
}
function scripted(b,hi,lo,f,limits) {
  if (!hi && !lo) return b;
  const w=Math.max(hi?.w||0,lo?.w||0,limits?b.w:0);
  const up=limits?b.a+f*.04:Math.max(.40*f,b.a*.54);
  const down=limits?b.d+f*.04:Math.max(-f*.17,b.d-f*.44);
  const a=hi?Math.max(b.a,up+hi.a+hi.d):b.a;
  const d=lo?Math.max(b.d,down+lo.a+lo.d):b.d;
  return box(limits?w+.12*f:b.w+w,a,d,(c,x,y,k)=>{
    b.paint(c,limits?x+(w-b.w)/2:x,y,k);
    if (hi) hi.paint(c,limits?x+(w-hi.w)/2:x+b.w,y-up-hi.d,k+9);
    if (lo) lo.paint(c,limits?x+(w-lo.w)/2:x+b.w,y+down+lo.a,k+13);
  });
}
function matrix(cells,f,kind) {
  const cols=cells[0].length;
  if(!cols || cells.some(r=>r.length!==cols)) throw Error('Uneven matrix rows');
  const widths=cells[0].map((_,i)=>Math.max(...cells.map(r=>r[i].w)));
  const asc=cells.map(r=>Math.max(...r.map(p=>p.a)));
  const heights=cells.map((r,i)=>asc[i]+Math.max(...r.map(p=>p.d))+.16*f);
  const h=heights.reduce((a,b)=>a+b,0)+.16*f;
  const w=widths.reduce((a,b)=>a+b,0)+f*(.44*(cols-1)+.85);
  const a=h/2+f*.24;
  return box(w,a,h-a,(c,x,y,k)=>{
    let top=y-a+.16*f;
    cells.forEach((r,i)=>{
      let left=x+f*.425;
      r.forEach((cell,j)=>{
        cell.paint(c,left+(widths[j]-cell.w)/2,top+asc[i],k+37*i+443*j);
        left+=widths[j]+.44*f;
      });
      top+=heights[i];
    });
    if(kind==='matrix') return;
    for(const sign of [1,-1]){
      const l=sign===1?x:x+w, t=y-a, p=sign*f*.25;
      if(kind==='pmatrix'){
        c.save(); c.lineWidth=f*.049; c.beginPath(); c.moveTo(l+p,t);
        c.bezierCurveTo(l-p*.5,t+h*.23,l-p*.5,t+h*.77,l+p,t+h); c.stroke(); c.restore();
      } else stroke(c,[[l+p,t],[l,t],[l,t+h],[l+p,t+h]],.05*f,k+sign);
    }
  });
}

function formula(pen,source,size) {
  if(source.length>4000) throw Error('Split this formula into shorter lines');
  let s=source.replace(/\\begin\{(bmatrix|pmatrix|matrix)\}([\s\S]*?)\\end\{\1\}/g,
    (_,kind,body)=>'\\'+kind+'{'+body.replace(/\\\\/g,';')+'}')
    .replace(/\\(left|right|limits)\b/g,'').trim();
  let i=0;
  function skip(){while(i<s.length && /\s/.test(s[i])) i++;}
  function group(f,d,required=false){
    skip();
    if(s[i]!=='{'){
      if(required || i>=s.length || /[}\^_]/.test(s[i])) throw Error('Expected a group near '+s.slice(i,i+20));
      return atom(f,d).b;
    }
    i++;
    const b=list(f,d+1,'}');
    if(s[i++]!=='}') throw Error('Unclosed { in formula');
    return b;
  }
  function atom(f,d){
    if(d>18) throw Error('Too many nested groups');
    const txt=(t,size=f)=>pen.text(t,size,true);
    if(s[i]==='{') return {b:group(f,d)};
    if(s[i]!=='\\'){
      const ch=String.fromCodePoint(s.codePointAt(i)); i+=ch.length;
      if ('}_^'.includes(ch)) throw Error('Unexpected '+ch+' in formula');
      return {b:txt(ch)};
    }
    i++;
    const cmd=/^[A-Za-z]+/.exec(s.slice(i))?.[0]||s[i];
    if(!cmd) throw Error('Trailing backslash');
    i+=cmd.length;
    if (cmd.length>1) skip();
    const small=Math.max(10,.83*f);
    if(cmd==='frac'||cmd==='dfrac'||cmd==='tfrac')
      return {b:fraction(group(small,d+1),group(small,d+1),f)};
    if(cmd==='sqrt'&&s[i]==='['){
      i++;const degree=list(f*.52,d+1,']');
      if(s[i++]!==']')throw Error('Missing ]');
      const root=radical(group(f,d+1,true),f);
      return {b:box(root.w+degree.w*.65,Math.max(root.a,degree.a+.36*f),root.d,(c,x,y,k)=>{
        degree.paint(c,x,y-.36*f,k);root.paint(c,x+degree.w*.65,y,k+1);
      })};
    }
    if(cmd==='sqrt') return {b:radical(group(f,d+1,true),f)};
    if(cmd==='box'||cmd==='boxed') return {b:framed(group(f,d+1,true),f)};
    if(['mathrm','mathit','text','operatorname','mathbf','mathsf'].includes(cmd)) return {b:group(f,d+1,true)};
    if(['sum','int','prod'].includes(cmd)){
      const b=txt({sum:'∑',int:'∫',prod:'∏'}[cmd],f*1.33);
      // The original templates used \sum{lower}{upper}.
      if(s[i]==='{'){
        const lo=group(f*.58,d+1,true),hi=group(f*.58,d+1,true);
        return {b:scripted(b,hi,lo,f,true)};
      }
      return {b,limits:true};
    }
    if(['mat','bmatrix','matrix','pmatrix'].includes(cmd)){
      if(s[i++]!=='{') throw Error('Expected matrix body');
      const cells=[[]];
      for(;;) {
        skip(); const entry=list(f*.92,d+1,';&}');
        if(!entry.w) throw Error('Empty matrix cell');
        cells.at(-1).push(entry);
        const next=s[i++];
        if(next==='}') break;
        if(!next) throw Error('Unclosed matrix');
        if(next===';') cells.push([]);
      }
      return {b:matrix(cells,f,cmd)};
    }
    if(['bar','overline','hat','vec','dot'].includes(cmd)) {
      const a=group(f,d+1);
      return {b:box(a.w,a.a+.22*f,a.d,(c,x,y,k)=>{
        a.paint(c,x,y,k);
        const mid=x+a.w/2, h=y-a.a, end=x+a.w;
        const pts=cmd==='hat'?[[x,h],[mid,h-.14*f],[end,h]]:
          cmd==='dot'?[[mid,h],[mid+1,h]]:cmd==='vec'?[[x,h],[end,h],[end-.15*f,h-.12*f]]:
          [[x,h],[end,h]];
        stroke(c,pts,cmd==='dot'?.11*f:.046*f,k);
      })};
    }
    if(Object.hasOwn(symbols,cmd)) return {b:txt(symbols[cmd]),limits:cmd==='lim'};
    throw Error('Unknown command: \\'+cmd);
  }
  function list(f,d,stop){
    const parts=[];
    while(i<s.length && !stop.includes(s[i])){
      const {b,limits}=atom(f,d);
      let hi,lo;
      while(i<s.length && (s[i]==='^'||s[i]==='_')){
        const key=s[i++];
        if(key==='^'?hi:lo) throw Error('Duplicate script');
        const t=group(Math.max(10,f*(limits?.58:.66)),d+1);
        if(key==='^') hi=t; else lo=t;
      }
      parts.push(scripted(b,hi,lo,f,limits));
    }
    return row(parts,.013*f);
  }
  const result=list(size,0,'');
  if(!result.w) throw Error('Empty formula');
  return result;
}

// The plots are polylines through the supplied samples, never arbitrary code.
function figure(pen,source,width) {
  const [name,...args]=source.split(/\s+/);
  let values;
  if(name==='plot'){
    values=args.join(' ').split(/[,\s]+/).filter(Boolean).map(Number);
    if(values.length<2 || values.length>512 || values.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9))
      throw Error('! plot expects 2–512 finite values (±10⁹)');
  }else if(!['queue','sensor'].includes(name)) throw Error('Unknown figure: '+name);
  const h=values?246:200;
  const b=box(1000,h,0,(c,x,y,k)=>{
    c.save(); c.translate(x,y-h);
    const line=(pts,w=2)=>stroke(c,pts,w,k++,.85);
    function arrow(x1,y1,x2,y2) {
      line([[x1,y1],[x2,y2]]);
      const a=Math.atan2(y2-y1,x2-x1);
      for(const s of [-.42,.42]) line([[x2,y2],[x2-12*Math.cos(a+s),y2-12*Math.sin(a+s)]]);
    }
    function label(t,x,y,f=29){
      const a=pen.text(String(t),f,true);
      a.paint(c,x-a.w/2,y+(a.a-a.d)/2,k++);
    }
    function oval(x,y,r){
      line(Array.from({length:41},(_,i)=>[x+r*Math.cos(i*Math.PI/20),y+.94*r*Math.sin(i*Math.PI/20)]));
    }
    if(name==='queue'){
      const nodes=['0','1','2','…','m−1','m','m+1','…'];
      const rates=['μ','2μ','3μ','(m−1)μ','mμ','mμ','mμ'];
      nodes.forEach((n,i)=>{
        const x=53+i*126;
        if(n!=='…') oval(x,95,39);
        label(n,x,95,n.length>1?21:28);
        if(i===7)return;
        arrow(x+40,83,x+86,83); arrow(x+86,107,x+40,107);
        label('λ',x+63,54,25); label(rates[i],x+63,155,22);
      });
    }else if(name==='sensor'){
      for(const [x,y] of [[35,47],[35,145],[150,100],[255,100]]) oval(x,y,17);
      arrow(54,53,131,94);arrow(54,139,131,106);arrow(171,100,235,100);arrow(275,100,375,100);
      label('Sensors',75,182); label('Relays',210,51);
      for(const [x,w,txt] of [[436,52,['Sink']],[644,97,['Internet','or satellite']],[893,85,['Task','manager']]]){
        line([[x-w,44],[x+w,44],[x+w,156],[x-w,156],[x-w,44]]);
        txt.forEach((t,i)=>label(t,x,100+35*(i-(txt.length-1)/2)));
      }
      arrow(495,100,542,100);arrow(748,100,803,100);
    }else{
      const max=Math.max(0,...values),min=Math.min(0,...values);
      const Y=v=>202-161*(v-min)/(max-min||1);
      const X=i=>94+824*i/(values.length-1);
      const zero=Y(0);
      const pts=values.map((v,i)=>[X(i),Y(v)]);
      c.save(); c.globalAlpha=.36; c.setLineDash([7,7]);
      for(const [x,y] of pts)line([[x,y],[x,zero]],1.6);
      c.restore();
      arrow(74,zero,950,zero);arrow(94,216,94,14);
      label('n',972,zero); label('x[n]',52,18,25);
      const tick=v=>String(+v.toPrecision(3));
      for(const v of new Set([min,0,max])){
        const t=pen.text(tick(v),25,true);
        const q=scaled(t,Math.min(1,74/t.w));
        q.paint(c,80-q.w,Y(v)+7,k++);
      }
      const step=Math.max(1,Math.ceil((values.length-1)/8));
      for(let i=step;i<values.length;i+=step) label(i,X(i),zero+25,24);
      line(pts,3.25);
      if(pts.length<85)for(const [x,y] of pts) {
        c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fill();
      }
    }
    c.restore();
  });
  return scaled(b,width/1000);
}

