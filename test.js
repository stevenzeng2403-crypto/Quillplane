// Browser regression suite. Synthetic samples only, never shipped in the app.
(async()=>{
  const summary={};
  const check=(condition,desc)=>{if(!condition)throw Error(desc);summary[desc]=true;};
  try{
    check(valid&&pages.length===3&&HanInk.count===9574,'demo');
    check(HanStructure.analyze('林',HanInk.paths('林')).best?.axis===0,'horizontal');
    check(HanStructure.analyze('草',HanInk.paths('草')).best?.axis===1,'vertical');
    summary.coverage=$('coverage').textContent;
    const orig=JSON.parse(serialize(src.value,o));
    for(const name of ['tempo','links','structure','useProfile','profile','influence'])delete orig.options[name];
    check(decodeProject(orig).options.tempo===57,'v21 project');
    const form=$('studio'),pad=$('trainPad');
    $('openStudio').click();
    if(location.hash==='#ui')return;
    check(form.open,'dialog');
    // Inject straight, compact, right-slanting paths as if entered with a pen.
    const pts=ch=>HanInk.paths(ch).map(l=>l.map(([x,y])=>[
      360+.68*((x-512)*.81-.245*(y-512)),360+.68*(y-512-.07*(x-512)),.64
    ]));
    const enter=(ch)=>{
      const r=pad.getBoundingClientRect();
      const emit=(type,[x,y,p])=>pad.dispatchEvent(new PointerEvent(type,{pointerId:77,pointerType:'pen',pressure:p,
        clientX:r.left+r.width*x/720,clientY:r.top+r.height*y/720,button:0}));
      for(const line of pts(ch)){
        emit('pointerdown',line[0]);
        for(const p of line.slice(1))emit('pointermove',p);
        emit('pointerup',line.at(-1));
      }
    };
    pad.setPointerCapture=()=>{};
    for(const ch of ScriptProfile.prompts){
      if($('padWater').textContent!==ch)throw Error('Next prompt '+ch);
      enter(ch);$('keepChar').click();
    }
    check($('progressMark').textContent==='6 / 6','6 samples');
    if(location.hash==='#studio')return;
    check($('tryBase').toDataURL()!==$('tryNew').toDataURL(),'unseen changes');
    $('applyProfile').click();update();summary.profile=o.profile;
    check(o.profile?.count===6&&o.useProfile&&o.profile.lean>.11,'apply');
    const cfg=decodeProject(JSON.parse(serialize(src.value,o))).options;
    check(JSON.stringify(o.profile)===JSON.stringify(cfg.profile),'restore');
    let blocked=false;
    try{ScriptProfile.decode({...cfg.profile,width:32});}catch{blocked=true;}
    check(blocked,'reject bad profile');
    $('lang').click();check($('openStudio').textContent.includes('Personalize'),'English');
    $('lang').click();
    $('replay').click();check($('strokeDialog').open,'replay');$('strokeDialog').close();
    $('useProfile').click();check(!o.useProfile,'toggle off');
    $('useProfile').click();check(o.useProfile,'toggle on');
    const demo=src.value;
    const out=document.createElement('canvas');out.width=1420;out.height=1116;
    const c=out.getContext('2d');c.fillStyle='#fffef9';c.fillRect(0,0,out.width,out.height);
    c.lineCap=c.lineJoin='round';
    const test=['山水之间，自有清风。明月照在湖面上。','每一次落笔，都有自己的轻重和节奏。'];
    const opts=[
      {han:'print',tempo:10,structure:18,links:0,useProfile:false},
      {han:'flow',tempo:58,structure:65,links:42,useProfile:false},
      {han:'flow',tempo:97,structure:84,links:100,useProfile:false},
      {han:'flow',tempo:58,structure:65,links:42,useProfile:true}
    ];
    let count=0;const oldJoin=joinHan;
    joinHan=(...args)=>{const r=oldJoin(...args);if(r)count++;return r;};
    summary.joins=[];
    opts.forEach((opt,i)=>{
      count=0;
      const pen=new Pen({...cfg,...opt,variation:72});
      c.fillStyle='#edf1fa';c.fillRect(60,32+i*278,57,42);
      c.fillStyle='#35539a';c.font='bold 24px "Segoe UI"';c.fillText('0'+(i+1),74,61+i*278);
      c.fillStyle='#334463';c.font='bold 30px "Microsoft YaHei"';c.fillText(['工整硬笔','自然连写','快速书写','个人笔迹'][i],136,64+i*278);
      c.font='25px "Microsoft YaHei"';c.fillStyle='#71809a';c.fillText(['慢写，关闭跨字牵丝','日常速度','提高速度和跨字牵丝强度','与第二组同速，使用模拟样字校准'][i],292,63+i*278);
      test.forEach((line,j)=>{
        const y=154+i*278+84*j;
        c.strokeStyle='#c8d3e2';c.lineWidth=1;c.beginPath();c.moveTo(59,y+13);c.lineTo(1360,y+13);c.stroke();
        c.fillStyle=c.strokeStyle=o.ink;
        pen.text(line,77).paint(c,62,y,100+j);
      });
      summary.joins.push(count);
    });
    const render=(source,options)=>{
      const canvas=document.createElement('canvas');
      drawPage(canvas,compose(source,options)[0],1,options,false);
      return canvas.toDataURL();
    };
    count=0;
    const fast={...cfg,tempo:100,links:100};
    const joined=render(demo,fast);
    summary.demoJoins=count;
    check(count>0&&joined!==render(demo,{...fast,links:0}),'joined text');
    count=0;render('人，天。人 天\\n人，天'.replace('\\n','\n'),fast);
    check(count===0,'punctuation');
    check(joined===render(demo,fast),'repeatable');
    check(render(demo,{...cfg,influence:0})===render(demo,{...cfg,useProfile:false}),'zero mix');
    joinHan=oldJoin;
    if(location.hash!=='#fast'){
      
      await new Promise(r=>setTimeout(r,25));
      let styleFile;
      const oldSave=saveBlob;
      saveBlob=(blob,name)=>{styleFile=new File([blob],name);};
      $('openStudio').click();$('saveProfile').click();form.close();
      saveBlob=oldSave;
      check(styleFile&&styleFile.size<1024,'compact JSON');
      await new Promise(r=>setTimeout(r,35));
      const text=await styleFile.text();
      check(!text.includes('lines')&&!text.includes('source'),'parameters only');
      loadText('汉字测试','fresh',{...defaults,samples:{}});
      $('openStudio').click();
      await $('profileFile').onchange({target:{files:[styleFile]}});
      $('applyProfile').click();
      check(o.useProfile&&JSON.stringify(o.profile)===JSON.stringify(cfg.profile),'import to new text');
      loadText(demo,'test',cfg);
      for(const [format,mode] of [['png','notes'],['pdf','notes'],['pdf','pair']]){
        const f=await produce(pages,o,[1],format,1,mode);
        const magic=Array.from(new Uint8Array(await f.blob.slice(0,4).arrayBuffer())).join(',');
        check(magic===({pdf:'37,80,68,70',png:'137,80,78,71',zip:'80,75,3,4'})[f.ext],'export '+f.ext);
      }

    }
    document.body.replaceChildren();
    const info=document.createElement('pre');
    info.textContent=JSON.stringify(summary,null,2);
    info.style.cssText='padding:18px;margin:0;white-space:pre-wrap';
    document.body.style.cssText='display:block;height:auto;overflow:auto';
    out.style.cssText='width:100%;max-width:1420px;display:block';
    const save=el('button','primary','PNG');
    save.onclick=()=>out.toBlob(blob=>saveBlob(blob,'Quillplane-Han23-Compare.png'));
    document.body.append(save,out,info);
  }catch(err){document.body.textContent='FAILED '+err.stack+' '+JSON.stringify(summary);}
})();
