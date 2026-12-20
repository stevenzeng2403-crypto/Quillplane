// Source ranges are taken from the same layout pass used for painting.
let undoStack=[],redoStack=[],lastTyping=0;
function historyUI(){
  $('undoText').disabled=!undoStack.length;$('redoText').disabled=!redoStack.length;
}
function resetEdits(){undoStack=[];redoStack=[];lastTyping=0;historyUI();}
function snapshotEdit(){return {text:src.value,header:o.header,footer:o.footer,page:current,caret:src.selectionStart};}
function saveEdit(typing=false){
  if(!typing||Date.now()-lastTyping>700){
    undoStack.push(snapshotEdit());if(undoStack.length>50)undoStack.shift();
  }
  lastTyping=typing?Date.now():0;redoStack=[];historyUI();
}
function rememberInput(){redoStack=[];historyUI();}
function recallEdit(back){
  const take=back?undoStack:redoStack,put=back?redoStack:undoStack;
  if(!take.length)return;
  lastTyping=0;put.push(snapshotEdit());const item=take.pop();
  src.value=item.text;src.setSelectionRange(item.caret,item.caret);current=item.page;
  o.header=item.header;o.footer=item.footer;sync();highlight();update();historyUI();dirty=true;
}
function clearHit(){$('hitShape').setAttribute('points','');}
function mapPaper(evt){
  const r=$('sheet').getBoundingClientRect(),x=(evt.clientX-r.left)*W/r.width,y=(evt.clientY-r.top)*H/r.height;
  return o.scene==='clean'?[x,y]:Photo.camera(o).from(x,y);
}
function pickBlock(x,y){
  if(!valid||!pages.length||x<0||x>W||y<0||y>H)return;
  const page=pages[current];
  if(y<98&&o.furniture&&x<925)return {field:'header',x:85,y:78,b:{a:38,d:12,w:Math.max(180,page.header.w)}};
  if(y>1652&&o.furniture&&x<920)return {field:'footer',x:85,y:1700,b:{a:32,d:14,w:Math.max(180,page.footer.w)}};
  if(y>=99&&y<=190)return {title:true,n:page.titleN,x:86,y:164,b:page.titleBox};
  const b=page.blocks.find(p=>y>=p.y-p.b.a-3&&y<=p.y+p.b.d+4);
  if(b){
    if(practice&&b.answer)return;
    for(const m of b.regions||[]){
      const scale=b.b.w/(b.initialWidth||1);
      const left=b.x+m.x*scale,w=m.width*scale;
      if(x>=left&&x<=left+w)return {...b,inline:m,x:left,b:{...b.b,w}};
    }
    return b;
  }
  const last=page.blocks.at(-1);
  if(y>(last?last.y+last.b.d+4:200)&&y<1630)
    return {append:true,n:last?.endN||page.titleN||0,x:113,y:Math.min(1590,(last?.y||189)+o.spacing),b:{w:490,a:39,d:12}};
}
function showHit(b){
  if(!b){clearHit();return;}
  const l=b.x-9,r=Math.min(W,b.x+b.b.w+11),a=b.y-b.b.a-3,d=b.y+b.b.d+4;
  const xy=[[l,a],[r,a],[r,d],[l,d]],cam=Photo.camera(o);
  $('hitShape').setAttribute('points',xy.map(p=>(o.scene==='clean'?p:cam.to(...p)).join(',')).join(' '));
}
function sourceRecord(b){
  if(b.field)return {value:o[b.field],field:b.field,label:b.field};
  const rows=src.value.split('\n');
  const start=b.n>0?rows.slice(0,b.n-1).reduce((n,s)=>n+s.length+1,0):0;
  if(b.append){
    const at=b.n?start+rows[b.n-1].length:src.value.length;
    return {start:at,end:at,value:'',prefix:at?'\n':'',label:'addLine'};
  }
  if(b.title&&!b.n)return {start:0,end:0,value:'Notes',prefix:'# ',suffix:'\n',label:'titleEdit'};
  const raw=rows.slice(b.n-1,b.endN||b.n).join('\n');
  let pre=raw.match(/^\s*(?:\? +)?/)[0],tail='';
  const group=raw.slice(pre.length);
  if(b.title)pre=raw.match(/^\s*#\s+(?:[\w-]+\s*\|\s*)?/)[0];
  else if(b.kind==='heading')pre+='## ';
  else if(b.kind==='figure')pre+='! ';
  else if(b.kind==='math'){
    if(group.startsWith('= '))pre+='= ';
    else{pre+=group.slice(0,2);tail=raw.slice(raw.trimEnd().length-2);}
  }
  if(b.inline){
    const m=b.inline,x=pre.length+m.pos+m.delim,end=x+m.length-2*m.delim;
    return {start:start+x,end:start+end,value:raw.slice(x,end),math:true,label:'inlineMath'};
  }
  return {start:start+pre.length,end:start+raw.length-tail.length,
    value:raw.slice(pre.length,raw.length-tail.length),math:b.kind==='math',
    label:b.title?'titleEdit':b.kind==='math'?'math':b.kind==='figure'?'plot':b.kind==='heading'?'heading':'directText'};
}
function setupDirect(){
  const sheet=$('sheet'),modal=$('inlineDialog'),draft=$('draft'),ok=$('commitLine'),msg=$('editMsg');
  let edit=null,block=null,savedPage=0,frameId,composing=false;
  const snippets=[
    ['a⁄b','\\frac{a}{b}'],['√x','\\sqrt{x}'],['ⁿ√x','\\sqrt[n]{x}'],['x²','^{2}'],['xᵢ','_{i}'],
    ['∑','\\sum_{i=1}^{N} x_i'],['∫','\\int_{0}^{1} x dx'],['[⋮]','\\mat{1&2;3&4}'],
    ['□','\\boxed{x}'],['π','\\pi '],['θ','\\theta '],['×','\\times '],['±','\\pm '],['∞','\\infty ']
  ];
  const fields=$('quickFields');
  function tokens(){
    fields.replaceChildren();
    if(!edit.math)return;
    const matches=[...draft.value.matchAll(/\\[a-zA-Z]+|\d+(?:\.\d+)?|[A-Za-zα-ωΑ-Ω]/gu)].filter(m=>!m[0].startsWith('\\')).slice(0,18);
    if(!matches.length)return;
    fields.append(el('small','',t('formulaFields')));
    for(const [i,m] of matches.entries()){
      const input=el('input');input.type='text';input.value=m[0];input.maxLength=45;
      input.setAttribute('aria-label',t('formulaFields')+' '+(i+1));input.style.width=clamp(m[0].length*9+26,42,128)+'px';
      input.oninput=()=>{
        const old=m[0],value=input.value;
        draft.setRangeText(value,m.index,m.index+old.length,'end');
        for(const next of matches.slice(i+1))next.index+=value.length-old.length;
        m[0]=value;input.style.width=clamp(value.length*9+26,42,128)+'px';
        schedule();
      };
      input.onfocus=()=>{input.select();draft.setSelectionRange(m.index,m.index+m[0].length);};
      fields.append(input);
    }
  }
  function tools(){
    $('editTools').replaceChildren();
    if(edit.field||block.title||block.kind==='figure')return;
    const items=edit.math?snippets:[['$ x $','$x$'],['a⁄b','$\\frac{a}{b}$'],['√x','$\\sqrt{x}$'],['x²','$x^{2}$'],['∑','$\\sum_{i=1}^{N} x_i$'],['π','$\\pi$'],['▰','==abc==']];
    for(const [label,template] of items){
      const b=el('button','',label);b.type='button';b.title=template;
      b.onclick=()=>{
        const a=draft.selectionStart,z=draft.selectionEnd,selected=draft.value.slice(a,z);
        const part=/==abc==/.test(template)?'abc':template.includes('{a}')?'a':template.includes('{x}')||template==='$x$'?'x':'';
        const at=part?template.indexOf(part==='a'?'{a}':part)+(part==='a'?1:0):0;
        const str=part&&selected?template.slice(0,at)+selected+template.slice(at+part.length):template;
        draft.setRangeText(str,a,z,'end');draft.focus();
        if(part&&!selected)draft.setSelectionRange(a+at,a+at+part.length);
        tokens();schedule();
      };
      $('editTools').append(b);
    }
  }
  function candidate(){
    const value=draft.value;
    if(edit.field)return {source:src.value,options:{...o,[edit.field]:value}};
    if(!value.trim()&&(edit.math||block.title||block.kind==='heading'||block.kind==='figure'||block.append))throw Error(t('empty'));
    const replacement=(edit.prefix||'')+value+(edit.suffix||'');
    return {source:src.value.slice(0,edit.start)+replacement+src.value.slice(edit.end),options:o};
  }
  function preview(){
    cancelAnimationFrame(frameId);
    if(!modal.open)return;
    try{
      const c=candidate();
      const ps=compose(c.source,c.options);
      const i=Math.min(savedPage,ps.length-1);
      drawPage(sheet,ps[i],i+1,c.options,practice);
      msg.textContent='';ok.disabled=false;return c;
    }catch(e){msg.textContent=e.message;ok.disabled=true;}
  }
  function schedule(){
    cancelAnimationFrame(frameId);frameId=requestAnimationFrame(preview);
  }
  function place(e){
    const d=modal.getBoundingClientRect(),r=sheet.getBoundingClientRect(),pad=12;
    const low=r.top+(block.y+block.b.d)*r.height/H,high=r.top+(block.y-block.b.a)*r.height/H;
    const y=Math.max(e.clientY,low)+13+d.height<=innerHeight-pad?Math.max(e.clientY,low)+13:
      Math.min(high,e.clientY)-d.height-15;
    modal.style.left=clamp(e.clientX-d.width*.34,pad,Math.max(pad,innerWidth-d.width-pad))+'px';
    modal.style.top=clamp(y,pad,Math.max(pad,innerHeight-d.height-pad))+'px';
  }
  function begin(b,e){
    if(!b)return;
    savedPage=current;block=b;edit=sourceRecord(b);
    $('editCaption').textContent=t(edit.label)+(block.n?'   ·   '+block.n:'');
    $('goLine').hidden=!!b.field;
    draft.maxLength=edit.field?(edit.field==='header'?80:90):100000;
    draft.value=edit.value;draft.rows=clamp(Math.ceil(edit.value.length/38),2,5);
    msg.textContent='';ok.disabled=false;
    tools();tokens();showHit(b);modal.showModal();place(e);draft.focus();
    draft.setSelectionRange(draft.value.length,draft.value.length);
  }
  function commit(){
    const next=preview();if(!next)return;
    saveEdit();
    src.value=next.source;o=next.options;
    if(!edit.field){
      const caret=edit.start+(edit.prefix?.length||0)+draft.value.length;
      src.setSelectionRange(caret,caret);
    }
    modal.close();dirty=true;sync();highlight();update();
    if(!edit.field){
      const n=src.value.slice(0,src.selectionStart).split('\n').length;
      if(block.append||!pages[current].blocks.some(p=>p.n===n)){
        const found=pages.findIndex(p=>p.blocks.some(b=>b.n===n));
        if(found>=0&&found!==current)move(found);
      }
    }
  }
  sheet.onpointermove=e=>{if(!modal.open)showHit(pickBlock(...mapPaper(e)));};
  sheet.onpointerleave=()=>{if(!modal.open)clearHit();};
  sheet.onclick=e=>{if(!update())return;begin(pickBlock(...mapPaper(e)),e);};
  draft.oncompositionstart=()=>composing=true;
  draft.oncompositionend=()=>{composing=false;tokens();schedule();};
  draft.oninput=()=>{if(!composing){tokens();schedule();}};
  modal.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&!composing&&!e.shiftKey&&e.target.tagName!=='BUTTON'){e.preventDefault();commit();}
    if(e.key==='Tab'&&e.target===draft&&edit.math&&!e.shiftKey){
      const m=/\{([^{}]+)\}/g;m.lastIndex=draft.selectionEnd;
      const g=m.exec(draft.value);if(g){e.preventDefault();draft.setSelectionRange(g.index+1,g.index+g[0].length-1);}
    }
  };
  modal.onclose=()=>{composing=false;cancelAnimationFrame(frameId);clearHit();show();};
  ok.onclick=commit;
  $('goLine').onclick=()=>{
    const {start,end}=edit;modal.close();
    document.body.classList.remove('hideSource');
    if(innerWidth<=1000)document.querySelector('[data-pane="edit"]').click();
    src.focus();src.setSelectionRange(start,end);
    const mirror=$('highlight').children[Math.max(0,(block.n||1)-1)];
    if(mirror)src.scrollTop=Math.max(0,mirror.offsetTop-src.clientHeight*.36);
  };
  src.addEventListener('compositionstart',()=>saveEdit());
  src.addEventListener('beforeinput',e=>{if(!e.isComposing)saveEdit(true);});
  $('undoText').onclick=()=>recallEdit(true);$('redoText').onclick=()=>recallEdit(false);
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.isComposing||!(e.ctrlKey||e.metaKey)||
      (e.target!==src&&e.target.matches('input,textarea,select')))return;
    const key=e.key.toLowerCase();
    if(key==='z'||key==='y'){e.preventDefault();recallEdit(key==='z'&&!e.shiftKey);}
  });
}
