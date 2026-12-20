function joinBytes(parts){
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let at=0;
  for(const x of parts){out.set(x,at);at+=x.length;}
  return out;
}
const lookup=Uint32Array.from({length:256},(_,i)=>{
  let x=i;
  for(let j=0;j<8;j++)x=(x&1)?0xedb88320^(x>>>1):x>>>1;
  return x;
});
function crc32(bytes){
  let n=-1;
  for(const b of bytes)n=lookup[(n^b)&255]^(n>>>8);
  return (n^-1)>>>0;
}
function pngDensity(bytes,dpi){
  const patch=new Uint8Array(21), view=new DataView(patch.buffer);
  view.setUint32(0,9); patch.set(utf8('pHYs'),4);
  view.setUint32(8,Math.round(dpi/.0254));
  view.setUint32(12,Math.round(dpi/.0254));
  patch[16]=1;view.setUint32(17,crc32(patch.subarray(4,17)));
  const parts=[bytes.subarray(0,33),patch];
  for(let i=33;i<bytes.length;){
    const len=new DataView(bytes.buffer,bytes.byteOffset+i,4).getUint32(0)+12;
    if(String.fromCharCode(...bytes.subarray(i+4,i+8))!=='pHYs')parts.push(bytes.subarray(i,i+len));
    i+=len;
  }
  return joinBytes(parts);
}
function zip(files){
  const data=[],dir=[];
  let offset=0;
  function record(n,fields){
    const a=new Uint8Array(n), v=new DataView(a.buffer);
    for(const [i,value,size] of fields) {
      if(size===4)v.setUint32(i,value,true);else v.setUint16(i,value,true);
    }
    return a;
  }
  for(const file of files){
    const name=utf8(file.name), bytes=file.bytes;
    const local=record(30,[[0,0x04034b50,4],[4,20],[6,2048],[12,33],
      [14,crc32(bytes),4],[18,bytes.length,4],[22,bytes.length,4],[26,name.length]]);
    data.push(local,name,bytes);
    const central=record(46,[[0,0x02014b50,4],[4,20],[42,offset,4]]);
    central.set(local.subarray(4),6);
    dir.push(central,name);
    offset+=local.length+name.length+bytes.length;
  }
  const n=files.length, len=dir.reduce((a,b)=>a+b.length,0);
  const end=record(22,[[0,0x06054b50,4],[8,n],[10,n],[12,len,4],[16,offset,4]]);
  return new Blob([...data,...dir,end],{type:'application/zip'});
}
function pdfString(text){
  let s='feff';
  for(let i=0;i<text.length;i++)s+=text.charCodeAt(i).toString(16).padStart(4,'0');
  return '<'+s+'>';
}
function pdf(images){
  const data=[],offsets=[0];
  let offset=0;
  function append(piece){
    const a=typeof piece==='string'?utf8(piece):piece;
    data.push(a);offset+=a.length;
  }
  function object(id,...body){
    offsets[id]=offset;
    append(id+' 0 obj\n');body.forEach(append);append('\nendobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  const n=images.length;
  object(1,'<< /Type /Catalog /Pages 2 0 R /Outlines 3 0 R >>');
  object(2,'<< /Type /Pages /Count '+n+' /Kids ['+images.map((_,i)=>(4+4*i)+' 0 R').join(' ')+'] >>');
  object(3,'<< /Type /Outlines /First 7 0 R /Last '+(4*n+3)+' 0 R /Count '+n+' >>');
  images.forEach(({bytes,width,height,title},i)=>{
    const p=4+i*4;
    object(p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << /Im '+(p+1)+' 0 R >> >> /Contents '+(p+2)+' 0 R >>');
    object(p+1,'<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n',bytes,'\nendstream');
    const cmd='q 595.276 0 0 841.89 0 0 cm /Im Do Q';
    object(p+2,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream');
    object(p+3,'<< /Title '+pdfString(title)+' /Parent 3 0 R /Dest ['+p+' 0 R /Fit] '+
      (i?' /Prev '+(p-1)+' 0 R':'')+(i+1<n?' /Next '+(p+7)+' 0 R':'')+' >>');
  });
  const table=offset;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const x of offsets.slice(1))append(String(x).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+table+'\n%%EOF\n');
  return new Blob(data,{type:'application/pdf'});
}

async function pageBytes(canvas,format,scale){
  const png=format==='png';
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(
    b=>b?resolve(b):reject(Error('Encoding failed')),png?'image/png':'image/jpeg',scale===1?.88:.94));
  const bytes=new Uint8Array(await blob.arrayBuffer());
  return png?pngDensity(bytes,scale*150):bytes;
}
function pageRange(input,count){
  if(!input.trim())return Array.from({length:count},(_,i)=>i+1);
  const nums=new Set();
  for(const part of input.split(',')){
    const m=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if(!m||+m[1]<1||+m[1]>count||(m[2]&&(+m[2]<+m[1]||+m[2]>count)))
      throw Error('Invalid page range · 1–'+count);
    for(let i=+m[1];i<=+(m[2]||m[1]);i++)nums.add(i);
  }
  return [...nums].sort((a,b)=>a-b);
}
async function produce(pages,opts,nums,format,scale,mode,progress=()=>{}){
  const canvas=document.createElement('canvas'),files=[];
  const png=format==='png';
  const modes=mode==='pair'?['practice','notes']:[mode];
  let used=0;
  for(const part of modes) {
    const batch=[];
    for(const i of nums) {
      progress(part,i);
      const p=pages[i-1];
      drawPage(canvas,p,i,opts,part==='practice',scale);
      const bytes=await pageBytes(canvas,format,scale);
      used+=bytes.length;
      if(used>320*1024*1024)throw Error('Export smaller page ranges (320 MB limit)');
      const name=part+'_'+String(i).padStart(3,'0')+'_'+p.key+'.png';
      if(png)files.push({name,bytes});
      else batch.push({bytes,width:canvas.width,height:canvas.height,title:p.key+'  '+p.title});
    }
    if(!png){
      const result=pdf(batch);
      if(modes.length===1)return {blob:result,ext:'pdf'};
      files.push({name:part+'.pdf',bytes:new Uint8Array(await result.arrayBuffer())});
    }
  }
  if(files.length===1)return {blob:new Blob([files[0].bytes],{type:'image/png'}),ext:'png'};
  return {blob:zip(files),ext:'zip'};
}

