// All dimensions are expressed in 150 dpi page coordinates, including hit testing.
const scenes={
  clean:['原稿','Original',0,0,0,0,0,0,0],
  day:['窗边晨光','Daylight',68,12,26,13,-21,32,6],
  lamp:['暖灯夜读','Desk lamp',76,56,54,24,24,-26,7],
  blinds:['百叶午后','Afternoon',74,24,22,16,-13,21,5],
  blue:['冷调书桌','Cool desk',54,-37,34,22,17,36,6],
  soft:['阴天柔光','Overcast',36,-5,17,9,-7,-16,4]
};
const sceneKeys=['light','warmth','vignette','grain','angle','perspective','border'];
const Photo={
  camera(opt){
    const a=opt.angle*Math.PI/1800, sn=Math.sin(a),cs=Math.cos(a);
    const q=opt.perspective/1000;
    const scale=(1-opt.border*.02)/Math.max(cs+Math.abs(sn)*H/W,cs+Math.abs(sn)*W/H);
    const half=y=>W*.5*(1+q*(2*y/H-1))/(1+Math.abs(q));
    function to(x,y){
      const u=(x-W/2)*2*half(y)/W,v=y-H/2;
      return [W/2+scale*(u*cs-v*sn),H/2+scale*(u*sn+v*cs)];
    }
    function from(x,y){
      const u=(x-W/2)/scale,v=(y-H/2)/scale,py=H/2-u*sn+v*cs;
      return [W/2+(u*cs+v*sn)*W/(2*half(py)),py];
    }
    return {scale,a,half,to,from};
  },
  // The original file and EXIF metadata never enter a project.
  async read(file){
    if(file.size>32*1024*1024)throw Error(t('tooBig'));
    if(!/^image\/(png|jpeg|webp)$/i.test(file.type))throw Error(t('paperError'));
    const im=await createImageBitmap(file,{imageOrientation:'from-image'});
    const s=Math.min(1,2520/Math.max(im.width,im.height));
    const tmp=document.createElement('canvas');
    tmp.width=Math.max(1,Math.round(im.width*s));tmp.height=Math.max(1,Math.round(im.height*s));
    const c=tmp.getContext('2d');c.fillStyle='white';c.fillRect(0,0,tmp.width,tmp.height);
    c.imageSmoothingQuality='high';c.drawImage(im,0,0,tmp.width,tmp.height);im.close();
    let data=tmp.toDataURL('image/jpeg',.92);
    if(data.length>5500000)data=tmp.toDataURL('image/jpeg',.78);
    return {data,image:await Photo.decode(data)};
  },
  async decode(data){
    if(typeof data!=='string'||data.length>7e6||!data.startsWith('data:image/jpeg;base64,'))throw Error(t('paperError'));
    const im=new Image();im.src=data;await im.decode();
    if(im.naturalWidth>2550||im.naturalHeight>2550)throw Error(t('tooBig'));
    return im;
  },
  paper(c,opt){
    const im=opt.paperImage;if(!im||!opt.usePhoto)return;
    const swap=opt.turn%2!==0,w=swap?H:W,h=swap?W:H;
    const sx=w/im.width,sy=h/im.height,z=opt.photoZoom/100;
    const f=opt.photoFit==='cover'?Math.max(sx,sy):Math.min(sx,sy);
    const iw=(opt.photoFit==='stretch'?w:im.width*f)*z;
    const ih=(opt.photoFit==='stretch'?h:im.height*f)*z;
    c.save();c.globalAlpha=opt.photoOpacity/100;
    c.translate(W/2+W*opt.photoX/100,H/2+H*opt.photoY/100);
    c.rotate(opt.turn*Math.PI/2);c.imageSmoothingQuality='high';
    c.drawImage(im,-iw/2,-ih/2,iw,ih);c.restore();
  }
};
const surfaceCache=new Map();
function tablePattern(c,tone){
  if(!surfaceCache.has(tone)){
    const a=document.createElement('canvas');a.width=1240;a.height=1754;
    const k=a.getContext('2d'),r=random(98),wood=tone!=='slate';
    const rgb=tone==='oak'?[179,137,96]:tone==='walnut'?[100,66,49]:[68,77,88];
    k.fillStyle='rgb('+rgb+')';k.fillRect(0,0,W,H);
    if(wood){
      for(let j=0;j<5500;j++){
        const y=r()*H,d=r()*44,wide=r()<.05;
        k.strokeStyle=r()<.52?'#351806':'#fff4ce';
        k.globalAlpha=r()*(wide?.033:.125);
        k.lineWidth=wide?6+20*r():.35+1.8*r();
        k.beginPath();k.moveTo(-10,y);
        k.bezierCurveTo(390,y+Math.sin(y/125)*56+d,970,y+Math.cos(y/89)*46-d,1260,y+Math.sin(y/220)*24);
        k.stroke();
      }
      for(const y of [331,877,1437]){
        k.globalAlpha=.28;k.fillStyle='#331e13';k.fillRect(0,y,W,2);
        k.fillStyle='#fff6c6';k.fillRect(0,y+2,W,1);
      }
    }
    surfaceCache.set(tone,a);
  }
  c.drawImage(surfaceCache.get(tone),0,0,W,H);
}
function filmTexture(c,amount,seed){
  if(!amount)return;
  const key='noise'+seed%3;
  if(!surfaceCache.has(key)){
    const a=document.createElement('canvas');a.width=479;a.height=457;
    const k=a.getContext('2d'),pixels=k.createImageData(a.width,a.height),buf=pixels.data;
    const r=random(170+seed%3);
    for(let i=0;i<buf.length;i+=4){
      buf[i]=buf[i+1]=buf[i+2]=r()<.52?0:255;
      buf[i+3]=r()*77;
    }
    k.putImageData(pixels,0,0);surfaceCache.set(key,a);
  }
  c.save();c.globalAlpha=amount/145;c.fillStyle=c.createPattern(surfaceCache.get(key),'repeat');c.fillRect(0,0,W,H);c.restore();
}
function lightPage(c,opt,seed){
  const amt=opt.light/100,mode=opt.scene;
  c.save();
  function wash(g,alpha=1){
    c.fillStyle=g;c.globalAlpha=clamp(alpha,0,1);c.fillRect(0,0,W,H);
  }
  if(mode==='lamp'){
    const glow=c.createRadialGradient(328,270,150,328,270,1760);
    glow.addColorStop(0,'#ffe6a244');glow.addColorStop(.36,'#cd8c430c');
    glow.addColorStop(.81,'#3216088a');glow.addColorStop(1,'#140a0cc7');wash(glow,amt);
  }else if(mode==='blinds'){
    const g=c.createLinearGradient(0,-300,750,2010);
    for(let k=0;k<10;k++){
      const softness=.013+.001*k;
      for(const [s,col] of [[0,'#fff3bf11'],[.028-softness*.6,'#fff3bf1c'],[.03+softness,'#27304c52'],[.07-softness*.5,'#33375250'],[.074+softness,'#fff5c909']])
        g.addColorStop(k*.1+s,col);
    }
    wash(g,amt);
  }else if(mode==='day'){
    const g=c.createLinearGradient(0,0,1290,520);
    for(const [s,col] of [[0,'#edfaff44'],[.23,'#fff3c918'],[.34,'#21284428'],[.43,'#f5f3df0a'],[.69,'#f5f3df00'],[.9,'#1c264b44'],[1,'#1a244455']])g.addColorStop(s,col);
    wash(g,amt);
    const other=c.createLinearGradient(0,900,120,1660);
    other.addColorStop(0,'#3b465700');other.addColorStop(1,'#24314533');wash(other,amt);
  }else{
    const g=c.createLinearGradient(1030,200,120,1630);
    g.addColorStop(0,'#f8fcff20');g.addColorStop(1,'#1a2b4566');wash(g,amt);
  }
  if(opt.warmth)wash(opt.warmth>0?'#ffa534':'#4e98e7',Math.abs(opt.warmth)*.0029);
  const g=c.createRadialGradient(W/2,H*.47,340,W/2,H*.48,1140);
  g.addColorStop(0,'#17111700');g.addColorStop(1,'#171117b0');wash(g,opt.vignette/100);
  c.restore();filmTexture(c,opt.grain,seed);
}
function capturePage(canvas,raw,opt,seed,scale){
  const c=canvas.getContext('2d',{alpha:false}),{scale:z,a,half}=Photo.camera(opt);
  c.save();c.scale(scale,scale);
  if(z<.99999||opt.perspective){
    tablePattern(c,opt.deskTone);
    c.save();c.translate(W/2,H/2);c.rotate(a);c.scale(z,z);c.translate(0,-H/2);
    const top=half(0),base=half(H);
    c.beginPath();c.moveTo(-top,0);c.lineTo(top,0);c.lineTo(base,H);c.lineTo(-base,H);c.closePath();
    c.fillStyle='#d1c7b8';c.shadowColor='#130e0aa8';c.shadowBlur=26*scale;c.shadowOffsetX=14*scale;c.shadowOffsetY=20*scale;c.fill();
    c.shadowBlur=4*scale;c.shadowOffsetX=3*scale;c.shadowOffsetY=6*scale;c.fill();
    c.shadowColor='transparent';
    if(opt.perspective){
      const warp=document.createElement('canvas');warp.width=raw.width;warp.height=raw.height;
      const w=warp.getContext('2d');
      for(let y=0;y<warp.height;y++){
        const h=scale*half((y+.5)/scale);
        w.drawImage(raw,0,y,raw.width,1,raw.width/2-h,y,h*2,1);
      }
      c.drawImage(warp,-W/2,0,W,H);warp.width=1;
    }else c.drawImage(raw,-W/2,0,W,H);
    c.clip();
    const fold=c.createLinearGradient(-base,0,-base+80,0);
    fold.addColorStop(0,'#58433023');fold.addColorStop(.48,'#f6f0cf16');fold.addColorStop(1,'#fff0');
    c.fillStyle=fold;c.fillRect(-W/2,0,W,H);c.restore();
  }else c.drawImage(raw,0,0,W,H);
  lightPage(c,opt,seed);c.restore();
}
