function parseSource(source) {
  if(source.length>100000) throw Error('Maximum 100,000 characters');
  const lines=source.replace(/\r\n?/g,'\n').split('\n');
  const sections=[], keys=new Set();
  function start(key,title,n){
    if(!key||key.length>45||keys.has(key.toLowerCase())||!title)
      throw Error('#'+n+' · Invalid or duplicate ID: '+key);
    sections.push({key,title,titleN:lines[n-1]?.trim().startsWith('# ')?n:0,lines:[]}); keys.add(key.toLowerCase());
  }
  for(let i=0;i<lines.length;i++){
    const n=i+1;
    let s=lines[i].trim();
    if(!s || s.startsWith('//'))continue;
    if(s.startsWith('# ')){
      const m=/^#\s+([\w-]+)\s*\|\s*(.+)$/.exec(s);
      start(m?m[1]:'N'+(sections.length+1),m?m[2]:s.slice(2),n);
      continue;
    }
    if(!sections.length)start('N1','Notes',n);
    const answer=s.startsWith('? ');
    if(answer)s=s.slice(2).trim();
    let kind='text';
    if(s.startsWith('$$')||s.startsWith('\\[')){
      const end=s.startsWith('$$')?'$$':'\\]';
      s=s.slice(2);
      while(!s.endsWith(end)&&i+1<lines.length)s+=' '+lines[++i].trim();
      if(!s.endsWith(end))throw Error('#'+n+' · Missing '+end);
      s=s.slice(0,-2).trim();kind='math';
    }else if(s==='---')kind='page';
    else if(s.startsWith('## ')){s=s.slice(3);kind='heading';}
    else if(s.startsWith('= ')){s=s.slice(2);kind='math';}
    else if(s.startsWith('! ')){s=s.slice(2);kind='figure';}
    if(!s)throw Error('#'+n+' · Empty line');
    sections.at(-1).lines.push({kind,s,answer,n,endN:i+1});
  }
  if(!sections.length)start('N1','Notes',1);
  return sections;
}

function fit(b,w) {
  if(b.w>w*1.68) throw Error('Line too wide. Split it into two expressions.');
  return b.w>w?scaled(b,w/b.w):b;
}
function prose(pen,s,size,width) {
  const lines=[];
  let parts=[], w=0, gap=false, regions=[],offset=0;
  const space=pen.glyph(' ',size);
  function flush(){ if(parts.length)lines.push({...row(parts),regions});regions=[];parts=[];w=0;gap=false; }
  function add(b,math=null){
    if(w+b.w+(gap?space.w:0)>width)flush();
    if(gap&&parts.length){parts.push(space);w+=space.w;}
    gap=false; const item=fit(b,width);
    if(math)regions.push({...math,x:w,width:item.w});
    parts.push(item);w+=item.w;
  }
  const tokens=s.match(/\$[^$]+\$|\\\(.+?\\\)|==.+?==|\*\*.+?\*\*|\s+|[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|[^\s$=*\\\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]+|./gu)||[];
  for(const t of tokens){
    const pos=offset;offset+=t.length;
    if(!t.trim()){gap=true;continue;}
    if(t.length>2&&t.startsWith('$'))add(formula(pen,t.slice(1,-1),size*.94*pen.o.mathScale/100),{pos,length:t.length,delim:1});
    else if(t.startsWith('\\('))add(formula(pen,t.slice(2,-2),size*.94*pen.o.mathScale/100),{pos,length:t.length,delim:2});
    else if(t.startsWith('==')||t.startsWith('**'))add(highlighted(pen.text(t.slice(2,-2),size),'#ffe16c'));
    else{
      const b=pen.text(t,size);
      if(b.w>width) for(const ch of letters(t)) add(pen.glyph(ch,size));
      else add(b);
    }
  }
  flush();return lines;
}

function compose(source,o) {
  const pen=new Pen(o),pages=[];
  let total=0;
  for(const sec of parseSource(source)){
    const {key,title}=sec, seed=hash(o.seed+'|'+key);
    const titleBox=fit(pen.text(title,Math.min(68,o.size*1.34)),1045);
    const header=fit(pen.text(o.header,35),756),footer=fit(pen.text(o.footer,29),824);
    const label=fit(pen.text(key,37),235);
    const seen=new Map(), blocks=[];
    for(const {kind,s,n,endN,answer} of sec.lines){
      if(kind==='page'){blocks.push(null);continue;}
      try{
        const size=kind==='heading'?o.size*1.09:o.size;
        const x=(kind==='heading'?93:kind==='math'?145:113)+o.margin;
        const width=1143-o.margin-x;
        const list=kind==='math'?[fit(formula(pen,s,size*o.mathScale/100),width)]:
          kind==='figure'?[figure(pen,s,width-8)]:prose(pen,s,size,width);
        const id=kind+'|'+s;
        const occurrence=seen.get(id)||0;
        seen.set(id,occurrence+1);
        list.forEach((b,i)=>{
          if(b.a+b.d>1340)throw Error('Block exceeds a page');
          blocks.push({b,x,kind,n,endN,regions:b.regions,initialWidth:b.w,answer,seed:hash(seed+'|'+id+'|'+occurrence+'|'+i)});
          if(++total>3000)throw Error('Too many lines');
        });
      }catch(e){throw Error('#'+n+' · '+e.message);}
    }
    // Avoid nearly-empty continuation pages. Try tighter leading first, then
    // reduce the ink by at most 18%. Never compact across explicit page breaks.
    let leading=o.spacing, pad=9;
    if(o.compact && !blocks.includes(null) && blocks.length<32){
      function height(gap,ratio,step){
        let end=195+o.startY, last=250+o.startY;
        for(const p of blocks){
          const y=Math.max(last+(p.kind==='heading'&&end>195+o.startY?step*.22:0),end+p.b.a*ratio+gap);
          end=y+p.b.d*ratio;last=y+step;
        }
        return end;
      }
      if(height(pad,1,leading)>1630){
        for(let i=0;i<=18;i++){
          const r=1-i*.01, step=o.spacing*.92*r;
          if(height(7,r,step)<=1630){
            leading=step;pad=7;
            if(i)for(const p of blocks)p.b=scaled(p.b,r);
            break;
          }
        }
      }
    }
    let index=0, page, floor, base;
    function fresh(){
      if(pages.length>=150)throw Error('Maximum 150 pages');
      page={key,title,titleN:sec.titleN,titleBox,header,footer,label,seed:seed+index,index:index++,blocks:[]};
      pages.push(page); floor=195+o.startY; base=250+o.startY;
    }
    fresh();
    function pos(p,last,end){
      const gap=p.kind==='heading'&&end>195+o.startY?leading*.22:0;
      return Math.max(last+gap,end+p.b.a+pad);
    }
    for(let i=0;i<blocks.length;i++){
      const p=blocks[i], next=blocks[i+1];
      if(!p){if(page.blocks.length&&blocks.slice(i+1).some(Boolean))fresh();continue;}
      let y=pos(p,base,floor),bottom=y+p.b.d;
      if(p.kind==='heading'&&next)
        bottom=pos(next,y+leading,bottom)+next.b.d;
      if(bottom>1630 && page.blocks.length){fresh(); y=pos(p,base,floor);}
      if(y+p.b.d>1630)throw Error('#'+p.n+' · Block is too tall');
      page.blocks.push({...p,y});
      base=y+leading; floor=y+p.b.d;
    }
  }
  return pages;
}

function stationery(c,o,seed) {
  c.fillStyle=o.paper==='plain'?'#ffffff':'#fffef9';c.fillRect(0,0,W,H);
  Photo.paper(c,o);
  const rnd=random(seed);
  if(o.texture){
    // Deterministic paper grain without loading large textures or external images.
    const tex=document.createElement('canvas');
    tex.width=310; tex.height=439;
    const tc=tex.getContext('2d'),pixels=tc.createImageData(310,439);
    for(let i=0;i<pixels.data.length;i+=4){
      pixels.data[i]=113; pixels.data[i+1]=85; pixels.data[i+2]=58;
      pixels.data[i+3]=rnd()*8;
    }
    tc.putImageData(pixels,0,0);
    c.drawImage(tex,0,0,W,H);
  }
  c.save();c.globalAlpha=o.ruleOpacity/100;
  c.strokeStyle='#cddce9'; c.lineWidth=1.2;
  if(o.paper==='ruled'){
    for(let y=258+o.ruleY-o.spacing;y<1654;y+=o.spacing){
      c.beginPath(); c.moveTo(45,y); c.lineTo(1195,y); c.stroke();
    }
  }else if(o.paper==='grid'||o.paper==='dots'){
    c.fillStyle='#b9ccdd';
    for(let i=58;i<1190;i+=o.gridSize){
      if(o.paper==='dots')for(let j=74;j<1685;j+=o.gridSize)c.fillRect(i,j,3,3);
      else {c.beginPath(); c.moveTo(i,74); c.lineTo(i,1658); c.stroke();}
    }
    if(o.paper==='grid')for(let j=74;j<=1658;j+=o.gridSize){
      c.beginPath(); c.moveTo(58,j); c.lineTo(1180,j); c.stroke();
    }
  }
  c.restore();
}

function drawPage(canvas,page,num,o,practice,scale=1){
  canvas.width=W*scale;canvas.height=H*scale;
  const raw=o.scene==='clean'?canvas:document.createElement('canvas');
  if(raw!==canvas){raw.width=canvas.width;raw.height=canvas.height;}
  const c=raw.getContext('2d',{alpha:false});
  c.scale(scale,scale);
  c.lineCap='round'; c.lineJoin='round';
  const k=page.seed, {titleBox,footer,label,header}=page;
  stationery(c,o,k);
  c.strokeStyle=c.fillStyle=o.ink;
  if(o.furniture){
  header.paint(c,89,76,k+13);
  label.paint(c,1140-label.w,76,k+20);
  c.save();c.globalAlpha=.32;
  stroke(c,[[88,96],[1149,96]],1.5,k+5);c.restore();
  }
  highlighted(titleBox,'#ffe27d').paint(c,88,164,k+6);
  for(const p of page.blocks){
    if(practice&&p.answer){
      c.save(); c.strokeStyle='#7c93ad'; c.setLineDash([6,10]);
      stroke(c,[[p.x,p.y+5],[1138,p.y+5]],1.65,p.seed,.25);
      c.restore();
    }else p.b.paint(c,p.x,p.y,p.seed);
  }
  if(o.furniture){
  footer.paint(c,90,1700,k+11);
  const numBox=new Pen(o).text((practice?'Practice  /  ':'')+String(num).padStart(2,'0'),32);
  numBox.paint(c,1143-numBox.w,1700,k+8);
  }
  if(raw!==canvas){capturePage(canvas,raw,o,k,scale);raw.width=1;}
  return canvas;
}

// Small purpose-built writers for our RGB page images. All offsets are byte offsets.
const utf8=s=>new TextEncoder().encode(s);
