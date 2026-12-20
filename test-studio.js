(async()=>{
 const mode=location.hash.slice(1), checks=[];
 const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 
 const sleep=()=>new Promise(r=>setTimeout(r,35));
 const clickAt=(b,x=b.x+8,y=b.y)=>{
    const [u,v]=Photo.camera(o).to(x,y),r=$('sheet').getBoundingClientRect();
    $('sheet').dispatchEvent(new MouseEvent('click',{clientX:r.left+u*r.width/W,clientY:r.top+v*r.height/H}));
 };
 const set=(id,val)=>{const node=$(id);node.value=val;node.dispatchEvent(new Event('input',{bubbles:true}))};
 try{
   await Promise.all(latinFaces.map(f=>document.fonts.load('42px '+f)));
   check(valid&&pages.length===3,'startup');
   check(latinFaces.every(f=>document.fonts.check('42px '+f)),'embedded fonts');
   document.querySelector('[data-tool=camera]').click();
   document.querySelector('[data-scene=blinds]').click();update();
   for(const f of latinFaces){set('face',f);update();check(valid,'Latin '+f);}
   set('face','pen');update();
   const orig=src.value;
   clickAt(pages[0].blocks.filter(b=>b.kind==='math').at(-1));
   check($('inlineDialog').open&&$('draft').value.startsWith('N ='),'math selected with perspective');
   let nums=Array.from(all('#quickFields input'));
   const forty=nums.find(n=>n.value==='40');forty.value='120';forty.oninput();
   const five=nums.find(n=>n.value==='5');five.value='15';five.oninput();
   $('commitLine').click();await sleep();
   check(src.value.includes('\\frac{120}{15}')&&src.value.includes('? = N'),'quick fields');
   $('undoText').click();check(src.value===orig,'undo');$('redoText').click();check(src.value.includes('{120}'),'redo');
   clickAt(pages[0].blocks.find(b=>b.kind==='math'));
   set('draft','\\frac{4');$('commitLine').click();
   check($('inlineDialog').open&&$('commitLine').disabled,'reject malformed math');
   $('inlineDialog').close();await sleep();
   const note='# A | Test\n'+'换行练习'.repeat(12)+' $x_1$ 第二个 $a+b$ 测试\n? $$\\frac{1}{2}\n+ \\sqrt[3]{8}$$\n正文';
   loadText(note,'test',{...defaults});
   let line=pages[0].blocks.filter(p=>p.regions?.length).at(-1);
   const reg=line.regions.at(-1);clickAt(line,line.x+reg.x+4);check($('draft').value==='a+b','second inline formula');
   set('draft','a+c');$('commitLine').click();await sleep();check(src.value===note.replace('a+b','a+c'),'preserve wrapped prose');
   clickAt(pages[0].blocks.find(b=>b.kind==='math'));
   set('draft','\\frac{3}{4}');$('commitLine').click();await sleep();
   check(src.value.includes('? $$\\frac{3}{4}$$\n正文'),'multiline math');
   clickAt({x:99,y:148});set('draft','中文标题');$('commitLine').click();await sleep();
   check(src.value.startsWith('# A | 中文标题'),'title preserves id');
   clickAt(pages[0].blocks.at(-1));set('draft','修改正文');$('commitLine').click();await sleep();
   check(src.value.endsWith('修改正文'),'edit Chinese text');
   clickAt({x:150,y:1250});set('draft','新行');$('commitLine').click();await sleep();
   check(src.value.endsWith('\n新行'),'append');
   setMode(true);const b=pages[0].blocks.find(b=>b.answer);clickAt(b);check(!$('inlineDialog').open,'hidden answer');setMode(false);
   const back=document.createElement('canvas');back.width=770;back.height=870;
   const bc=back.getContext('2d');bc.fillStyle='#ffe2a2';bc.fillRect(0,0,770,870);bc.fillStyle='#0c6a5a';bc.fillRect(20,40,180,60);
   const blob=await new Promise(resolve=>back.toBlob(resolve));
   await setPaper(new File([blob],'sample.png',{type:'image/png'}));
   set('photoZoom','123');$('rotatePaper').click();update();check(o.usePhoto&&o.photoData&&o.turn===1,'PNG input');
   if(mode==='paper')return;
   const before=$('sheet').toDataURL(),json=serialize(src.value,o);
   check(!json.includes('paperImage')&&json.includes('data:image/jpeg'),'embedded paper');
   await importDocument(new File([json],'demo.quill.json'));check(o.turn===1&&o.photoZoom===123&&before===$('sheet').toDataURL(),'open project image matches');
   $('removePaper').click();update();check(!o.photoData&&!o.paperImage,'remove paper');
   for(const han of ['print','round','slim','flow','swift']){
     set('han',han);update();check(valid&&decodeProject(JSON.parse(serialize(src.value,o))).options.han===han,'pen '+han);
   }
   const pics=new Set();
   for (const [i,key] of Object.keys(scenes).entries()){
     set('face',latinFaces[i%3]);document.querySelector('[data-scene='+key+']').click();update();
     pics.add($('sheet').toDataURL().slice(-200));
     const cam=Photo.camera(o),xy=cam.from(...cam.to(267,412));check(Math.abs(xy[0]-267)+Math.abs(xy[1]-412)<1e-5,key);
   }
   check(pics.size===6,'all scenes differ');
   for(const [format,edition] of [['png','notes'],['pdf','notes'],['pdf','pair']]){
     const f=await produce(pages,o,[1],format,format==='png'?2:1,edition);
     const sig=Array.from(new Uint8Array(await f.blob.slice(0,4).arrayBuffer())).join(',');
     check(sig===({pdf:'37,80,68,70',png:'137,80,78,71',zip:'80,75,3,4'})[f.ext],'export '+f.ext);
   }
   $('lang').click();check($('importPhoto').textContent.includes('Choose')||$('importPhoto').textContent.includes('导入'),'localization');
   document.body.textContent='PASS '+checks.length+'   '+checks.join('   /   ');
 }catch(err){document.body.textContent='FAILED '+err.stack+'  '+checks.join(' ');}
 
})();
