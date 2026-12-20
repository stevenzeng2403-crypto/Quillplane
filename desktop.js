const latinFaces=['patrickhand','indieflower','kalam'];
const extraRanges={
  tracking:[-2,24,0,'字距','Tracking','%'],bounce:[0,200,100,'基线上下浮动','Baseline jitter','%'],
  twist:[0,220,100,'单字旋转幅度','Rotation jitter','%'],opacity:[30,100,100,'墨水浓度','Ink density','%'],
  mathScale:[65,140,100,'公式比例','Equation size','%'],margin:[-50,100,0,'左右留白增量','Side margin adjustment'],
  startY:[-16,240,0,'正文下移','Body offset'],ruleY:[-80,80,0,'横线偏移','Ruling offset'],
  ruleOpacity:[0,100,100,'格线浓度','Line opacity','%'],gridSize:[18,72,33,'网格间距','Grid step'],
  photoZoom:[50,240,100,'纸图缩放','Paper zoom','%'],photoOpacity:[0,100,100,'纸图浓度','Photo opacity','%'],
  photoX:[-80,80,0,'水平位置','Horizontal','%'],photoY:[-80,80,0,'垂直位置','Vertical','%'],
  light:[0,100,0,'光影强度','Lighting','%'],warmth:[-100,100,0,'色温','Warmth'],
  vignette:[0,100,0,'镜头暗角','Vignette','%'],grain:[0,100,0,'胶片颗粒','Film grain','%'],
  angle:[-80,80,0,'拍摄旋转','Rotation','°'],perspective:[-90,90,0,'近大远小','Perspective'],
  border:[0,15,0,'桌面留边','Frame','%']
};
const desktopDefaults={...Object.fromEntries(Object.entries(extraRanges).map(([k,v])=>[k,v[2]])),
  usePhoto:false,paperImage:null,photoData:'',turn:0,photoFit:'cover',scene:'clean',deskTone:'oak',furniture:true};
const desktopWords={
  stylePen:['笔迹','Ink'],styleType:['排版','Type'],camera:['光影','Light'],cameraTitle:['拍摄预设','Camera presets'],
  customStock:['照片作纸张','Photo paper'],photoImport:['导入纸张照片','Choose paper photo'],
  photoHint:['JPG、PNG、WebP · 可拖入照片或粘贴','JPG, PNG, WebP · Drop or paste a photo'],
  photoOn:['显示底图','Use photo'],quarter:['旋转 90°','Turn 90°'],removePaper:['移除','Remove'],cover:['铺满并裁切','Fill & crop'],
  contain:['保留整张','Fit inside'],stretch:['拉伸到纸张','Stretch to page'],projectImage:['保存项目会嵌入压缩后的底图。分享前请检查照片内容。','Saved projects include the resized photo. Check it before sharing.'],
  paperError:['请选用可读取的 JPG、PNG 或 WebP 图片','Choose a readable JPG, PNG or WebP.'],
  surface:['桌面材质','Surface'],oak:['浅橡木','Oak'],walnut:['胡桃木','Walnut'],slate:['石墨灰','Graphite'],
  restoreShot:['还原此预设','Reset preset'],shotTip:['旋转和透视会应用于整张纸，导出文件保留当前光影。','The whole page rotates. Exports include all effects.'],
  furniture:['页眉、页脚与页码','Header, footer & number'],round:['圆头签字笔','Round nib'],slim:['清瘦细笔','Fine pen'],swift:['疾书行笔','Rapid script'],
  focus:['收起或展开文稿','Toggle source'],rightPanel:['收起或展开设置','Toggle inspector'],
  editLine:['点击纸面修改','Click text to edit'],locate:['定位原文','View source'],confirmEdit:['应用','Apply'],
  editKey:['Enter 应用 · Esc 取消','Enter saves · Esc cancels'],undoEdit:['撤销文字修改','Undo text edit'],redoEdit:['重做文字修改','Redo text edit'],
  addLine:['追加一行','Add line'],titleEdit:['标题','Title'],directText:['编辑文字','Edit text'],formulaFields:['直接替换数值与变量','Edit numbers and variables'],
  sourceJump:['单击编辑文字或公式，点击下方空白追加一行','Click text or math to edit. Click below to append a line.'],
  brightness:['纸张与网格','Page & rules'],latin:['英文字体','Latin typeface'],fontReady:['正在准备字体…','Loading typefaces…'],
  photoWait:['正在处理照片…','Preparing photo…'],photoDone:['已导入纸张照片','Photo paper loaded'],autoFit:['适合宽度','Fit width'],
  showInks:['选择字体','Choose a pen'],textPrefs:['文字外观','Lettering'],
  paperLine:['标记为练习留空','Practice blank'],inlineMath:['行内公式','Inline equation'],addFormula:['插入公式','Add equation']
};
function buildPanel(){
  const dest=document.querySelector('#style .controls');
  const [hand,ranges,paper,meta]=dest.children;
  dest.append($('deskPanels').content);
  dest.before($('toolTabs'));
  function panel(id,...parts){
    const block=el('div','toolBody');block.dataset.panel=id;block.append(...parts);dest.append(block);
  }
  const advanced=el('div','group'),rules=el('div');
  const head=el('h3');head.dataset.t='textPrefs';ranges.prepend(head);
  const cap=el('h3');cap.dataset.t='brightness';advanced.append(cap);
  const f=el('label','check');f.innerHTML='<input type="checkbox" id="furniture"><span data-t="furniture"></span>';advanced.append(f);
  $('papers').after(rules);
  panel('hand',hand);panel('type',ranges,advanced,meta);panel('paper',$('imagePanel'),paper);panel('camera',$('capturePanel'));
  for(const [key,[min,max,,cn,en]] of Object.entries(extraRanges)){
    const target=key.startsWith('photo')?$('photoSliders'):sceneKeys.includes(key)?$('cameraSliders'):
      ['ruleY','ruleOpacity','gridSize'].includes(key)?rules:['margin','startY'].includes(key)?advanced:ranges;
    const label=el('label','parameter'),name=el('span'),out=el('output'),input=el('input');
    words[key]=[cn,en];name.dataset.t=key;out.id=key+'Out';label.htmlFor=key;label.append(name,out);
    Object.assign(input,{type:'range',id:key,min,max});
    input.ondblclick=()=>{o[key]=extraRanges[key][2];sync();change();};
    target.append(label,input);
  }
  $('face').closest('.flex').before(Object.assign(el('label'),{htmlFor:'face'}));
  document.querySelector('label[for=face]').dataset.t='latin';
  const sample=el('canvas');sample.id='penSample';sample.width=560;sample.height=144;
  hand.firstElementChild.after(sample);
  for(const [key,scene] of Object.entries(scenes)){
    const b=el('button'),thumb=el('canvas'),label=el('span');
    b.dataset.scene=key;label.dataset.t='scene_'+key;words[label.dataset.t]=scene;
    thumb.width=182;thumb.height=88;
    b.append(thumb,label);$('sceneList').append(b);
    b.onclick=()=>{applyScene(o,key);sync();change();};
  }
  $('restoreShot').onclick=()=>{applyScene(o,o.scene);sync();change();};
  for(const b of all('[data-tool]'))b.onclick=()=>{
    for(const a of all('[data-tool]'))a.setAttribute('aria-selected',String(a===b));
    for(const block of all('[data-panel]'))block.hidden=block.dataset.panel!==b.dataset.tool;
    dest.scrollTop=0;
    if(b.dataset.tool==='camera')paintCards();
  };
  document.querySelector('[data-tool="hand"]').click();
}
function applyScene(opt,key){
  opt.scene=key;sceneKeys.forEach((k,i)=>opt[k]=scenes[key][2+i]);
  opt.deskTone=key==='lamp'?'walnut':key==='blue'||key==='soft'?'slate':'oak';
}
let cardsReady=false;
function paintCards(){
  if(cardsReady)return;
  cardsReady=true;
  const paper=document.createElement('canvas');paper.width=W;paper.height=H;
  const c=paper.getContext('2d');c.lineCap=c.lineJoin='round';
  stationery(c,defaults,1);c.fillStyle=c.strokeStyle='#214395';
  new Pen(defaults).text('纸上时光',150).paint(c,125,564,11);
  new Pen(defaults).text('Study notes',130).paint(c,128,745,24);
  const target=document.createElement('canvas');target.width=W;target.height=H;
  for(const b of all('[data-scene]')){
    const opt={...defaults};applyScene(opt,b.dataset.scene);
    capturePage(target,paper,opt,1,1);
    b.firstChild.getContext('2d').drawImage(target,0,0,W,1080,0,0,182,88);
  }
}
function refreshPanel(){
  for(const [key,range] of Object.entries(extraRanges)){
    $(key+'Out').textContent=(key==='angle'?(o.angle/10).toFixed(1):o[key])+(range[5]||'');
  }
  $('imageOptions').hidden=!o.paperImage;
  if(o.paperImage&&$('paperThumb').getAttribute('src')!==o.photoData)$('paperThumb').src=o.photoData;
  if(!o.paperImage)$('paperThumb').removeAttribute('src');
  $('sceneOptions').hidden=o.scene==='clean';
  for(const b of all('[data-scene]'))b.setAttribute('aria-pressed',String(b.dataset.scene===o.scene));
  const sample=$('penSample'),c=sample.getContext('2d');
  c.clearRect(0,0,560,144);c.fillStyle=c.strokeStyle=o.ink;c.lineCap=c.lineJoin='round';
  const pen=new Pen({...o,tracking:0});
  for(const [line,y,f] of [['山水之间，清风徐来',62,60],['Quillplane   01   23   45',121,56]]){
    let b=pen.text(line,f);if(b.w>518)b=scaled(b,518/b.w);b.paint(c,(560-b.w)/2,y,81);
  }
}
async function setPaper(file){
  if(!file)return;
  const previous=o;
  try{
    toast(t('photoWait'));
    const {image,data}=await Photo.read(file);
    if(o!==previous)return;
    Object.assign(o,{paperImage:image,photoData:data,paper:'plain',usePhoto:true,photoZoom:100,
      photoX:0,photoY:0,photoOpacity:100,turn:0,photoFit:'cover'});
    document.querySelector('[data-tool=paper]').click();
    document.body.classList.remove('hideInspector');
    sync();change();toast(t('photoDone'));
  }catch(err){toast(err.message===t('tooBig')?err.message:t('paperError'));}
}
function desktopSetup(){
  buildPanel();
  $('importPhoto').onclick=()=>$('pickPhoto').click();
  $('pickPhoto').onchange=e=>{const f=e.target.files[0];e.target.value='';setPaper(f);};
  $('removePaper').onclick=()=>{o.paperImage=null;o.photoData='';o.usePhoto=false;sync();change();};
  $('rotatePaper').onclick=()=>{o.turn=(o.turn+1)%4;change();};
  const canDrop=e=>e.dataTransfer?.types.includes('Files');
  window.addEventListener('dragover',e=>{if(canDrop(e))e.preventDefault();});
  window.addEventListener('drop',e=>{
    if(!canDrop(e))return;e.preventDefault();if(!document.querySelector('dialog[open]'))setPaper(e.dataTransfer.files[0]);
  });
  window.addEventListener('paste',e=>{
    if(document.querySelector('dialog[open]'))return;
    const image=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
    if(image){e.preventDefault();setPaper(image);}
  });
  $('focus').onclick=()=>document.body.classList.toggle('hideSource');
  $('rightPanel').onclick=()=>document.body.classList.toggle('hideInspector');
  $('autoFit').onclick=()=>{
    const d=$('desk');
    zoom=1;fitPreview();zoom=clamp((d.clientWidth-(innerWidth<=650?23:50))/$('sheet').clientWidth,1,4);fitPreview();
  };
  $('desk').addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();
    const d=$('desk'),before=$('sheet').getBoundingClientRect();
    zoom=clamp(zoom*Math.exp(-.002*e.deltaY),.5,4);fitPreview();
    const after=$('sheet').getBoundingClientRect(),z=after.width/before.width;
    d.scrollBy(after.left-e.clientX+(e.clientX-before.left)*z,after.top-e.clientY+(e.clientY-before.top)*z);
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.target.matches('input,textarea,select'))return;
    if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();move(clamp(current+(e.key==='PageDown'?1:-1),0,pages.length-1));}
  });
  const fontsReady=Promise.allSettled(latinFaces.map(f=>document.fonts.load('42px '+f)));
  fontsReady.then(()=>{refreshPanel();if(latinFaces.includes(o.face)&&!$('inlineDialog').open)update();});
  setupDirect();
}
