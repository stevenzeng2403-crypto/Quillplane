function updateChineseControls(){
  const off=o.han==='system'||(o.face==='upload'&&!!o.fontFamily);
  for(const id of ['tempo','structure','links','useProfile']){
    $(id).disabled=off||(id==='links'&&!['flow','swift'].includes(o.han));
  }
  $('useRow').hidden=!o.profile;
  $('profileLabel').textContent=off?t('profileOff'):o.profile?
    (o.useProfile?t('myPen')+' · '+o.profile.count+t('sampleUnit')+' · '+o.influence+'%':t('pausedProfile')):t('profileHint');
  for(const id of ['tempo','structure','links']){
    const text=id==='tempo'?(o.tempo<32?t('slow'):(o.tempo>70?t('swift'):t('normal')))+' · '+o[id]:o[id]+'%';
    $(id+'Out').textContent=text;
  }
}
function setupStudio(){
  const {prompts,measure,combine,decode}=ScriptProfile;
  const modal=$('studio'),pad=$('trainPad'),ctx=pad.getContext('2d');
  let index=0,records=[],samples=[],lines=[],active=null,imported=null,buttons=[];
  function notify(text='',warn=false){
    $('padMessage').textContent=text||t('naturalHint');
    $('padMessage').classList.toggle('warn',warn);
  }
  function paint(){
    ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,720,720);
    ctx.save();ctx.strokeStyle='#e2cfb8';ctx.lineWidth=2;ctx.setLineDash([11,10]);
    ctx.beginPath();
    for(const [x,y] of [[0,0],[360,0],[720,0],[0,360]]){
      ctx.moveTo(x,y);ctx.lineTo(720-x,720-y);
    }
    ctx.stroke();ctx.restore();
    ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#214395';
    for(const line of lines){
      for(let i=0;i<line.length;i++){
        const [x,y,p]=line[i],[a,b]=line[Math.max(0,i-1)];
        ctx.lineWidth=9+14*p;
        ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x+.05,y);ctx.stroke();
      }
    }
    $('undoLine').disabled=$('clearLines').disabled=$('keepChar').disabled=!lines.length;
  }
  function current(){
    const r=records.slice();
    if(lines.length)r[index]=measure(prompts[index],lines);
    return combine(r)||imported;
  }
  function preview(){
    const profile=current(),mix=Number($('trialMix').value);
    const line='清风徐来山水之间';
    const opts={...o,ink:'#214395',face:'pen',samples:{},han:o.han==='system'?'flow':o.han,
      profile,influence:mix};
    for(const id of ['tryBase','tryNew']){
      const target=$(id),c=target.getContext('2d');
      c.clearRect(0,0,target.width,target.height);c.lineCap=c.lineJoin='round';
      c.strokeStyle=c.fillStyle=opts.ink;
      new Pen({...opts,useProfile:id==='tryNew'}).text(line,106).paint(c,20,93,911);
    }
    $('mixMark').textContent=mix+'%';
    $('saveProfile').disabled=$('applyProfile').disabled=!profile;
    $('eraseProfile').hidden=!o.profile&&!profile&&!records.some(Boolean);
    const angle=a=>(Math.atan(a)*180/Math.PI).toFixed(1)+'°';
    $('traits').textContent=profile?
      [profile.count+t('sampleUnit'),t('widthMeasure')+Math.round(profile.width*100)+'%',
       t('leanMeasure')+angle(profile.lean),t('riseMeasure')+angle(profile.rise)].join('  ·  '):t('noProfile');
    $('progressMark').textContent=records.filter(Boolean).length+' / '+prompts.length;
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===index));b.classList.toggle('complete',!!records[i]);
    });
  }
  function select(i,tip=''){
    active=null;index=i;lines=samples[i]?.slice()||[];$('padWater').textContent=prompts[i];
    $('profileMsg').textContent='';notify(tip);paint();preview();
  }
  prompts.forEach((ch,i)=>{
    const b=el('button',null,ch);
    b.onclick=()=>select(i);$('targets').append(b);buttons.push(b);
  });
  function trace(e){
    const r=pad.getBoundingClientRect(),line=lines.at(-1);
    const x=clamp((e.clientX-r.left)*720/r.width,0,720),y=clamp((e.clientY-r.top)*720/r.height,0,720);
    if(line.length>=1200 || (line.length&&Math.hypot(x-line.at(-1)[0],y-line.at(-1)[1])<2))return;
    line.push([x,y,e.pressure||.5]);
  }
  pad.onpointerdown=e=>{
    if(active!=null||e.button!==0||lines.length>20)return;
    active=e.pointerId;pad.setPointerCapture(active);lines.push([]);trace(e);paint();notify();
  };
  pad.onpointermove=e=>{
    if(active!==e.pointerId)return;
    const moves=e.getCoalescedEvents?.()||[];
    if(moves.length)for(const evt of moves)trace(evt);
    else trace(e);
    paint();
  };
  pad.onpointerup=e=>{
    if(active!==e.pointerId)return;
    trace(e);active=null;paint();preview();
  };
  pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(active===e.pointerId){active=null;lines.pop();paint();preview();}
  };
  $('undoLine').onclick=()=>{active=null;lines.pop();paint();notify();preview();};
  $('clearLines').onclick=()=>{active=null;lines=[];samples[index]=records[index]=null;paint();notify();preview();};
  $('keepChar').onclick=()=>{
    const value=measure(prompts[index],lines);
    if(!value){notify(t('moreInk'),true);return;}
    records[index]=value;samples[index]=lines.slice();imported=null;
    const next=prompts.findIndex((_,i)=>!records[i]);
    if(next<0){select(index,t('finishedSamples'));$('applyProfile').focus();}
    else select(next,t('continueSamples'));
  };
  $('trialMix').oninput=preview;
  $('openStudio').onclick=()=>{
    imported=o.profile;records=[];samples=[];$('trialMix').value=o.influence;
    select(0);modal.showModal();modal.scrollTop=0;
  };
  modal.onclose=()=>{records=[];samples=[];lines=[];active=null;imported=null;paint();};
  function ready(){
    if(lines.length&&!measure(prompts[index],lines)){
      notify(t('moreInk'),true);$('profileMsg').textContent=t('moreInk');return null;
    }
    return current();
  }
  $('applyProfile').onclick=()=>{
    const p=ready();if(!p)return;
    o.profile=p;o.influence=Number($('trialMix').value);o.useProfile=true;
    if(o.han==='system')o.han='flow';
    if(o.face==='upload')o.face='pen';
    modal.close();sync();change();toast(t('appliedProfile'));
  };
  $('eraseProfile').onclick=()=>{
    if(!confirm(t('eraseConfirm')))return;
    o.profile=null;o.useProfile=false;modal.close();sync();change();
  };
  $('saveProfile').onclick=()=>{
    const profile=ready();if(!profile)return;
    const str=JSON.stringify({app:'Quillplane.Hand',version:1,profile,influence:Number($('trialMix').value)},null,2);
    saveBlob(new Blob([str],{type:'application/json'}),'Quillplane.hand.json');
  };
  $('loadProfile').onclick=()=>$('profileFile').click();
  $('profileFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>8192)throw Error();
      const data=JSON.parse(await file.text());
      if(data.app!=='Quillplane.Hand'||data.version!==1||!data.profile||
        !Number.isInteger(data.influence)||data.influence<0||data.influence>100)throw Error();
      const p=decode(data.profile);records=[];samples=[];imported=p;
      $('trialMix').value=data.influence;select(0,t('loadedProfile'));
    }catch{$('profileMsg').textContent=t('badProfile');}
  };
}
