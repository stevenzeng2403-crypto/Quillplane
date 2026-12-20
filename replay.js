function setupHanReplay(){
  const modal=$('strokeDialog'), canvas=$('strokeView'),ctx=canvas.getContext('2d');
  let frame;
  function paint(ch,progress){
    ctx.fillStyle='#fffef8';ctx.fillRect(0,0,640,640);
    ctx.save();ctx.strokeStyle='#d5b5ac';ctx.lineWidth=1.6;ctx.setLineDash([10,9]);
    ctx.beginPath();
    for(let [a,b] of [[0,0],[320,0],[640,0],[0,320]]){ctx.moveTo(a,b);ctx.lineTo(640-a,640-b);}
    ctx.stroke();ctx.restore();
    if(!HanInk.has(ch))return;
    const style={...o,han:o.han==='system'?'print':o.han};
    ctx.save();ctx.translate(320-700*.399,320+700*.293);
    ctx.fillStyle=ctx.strokeStyle=style.ink;ctx.lineCap=ctx.lineJoin='round';
    HanInk.draw(ctx,ch,700,700*.798,style,random(hash(ch)^style.seed),style.variation/100,progress);
    ctx.restore();
  }
  function play(){
    cancelAnimationFrame(frame);
    const ch=Array.from($('strokeChar').value.trim())[0];
    const n=HanInk.paths(ch)?.length;
    if(!n){paint('',0);$('strokeStatus').textContent=lang?'Enter a supported character':'请输入收录的汉字';return;}
    const start=performance.now();
    function tick(now){
      const progress=Math.max(0,Math.min(n,(now-start)/(780-5.5*o.tempo)));
      paint(ch,progress);
      $('strokeStatus').textContent=(lang?'Stroke ':'第 ')+Math.min(n,Math.floor(progress)+1)+' / '+n+(lang?'':' 笔');
      if(progress<n)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  $('replay').onclick=()=>{modal.showModal();play();};
  $('strokePlay').onclick=play;
  $('strokeChar').oninput=play;
  $('strokeChar').onfocus=()=>$('strokeChar').select();
  modal.onclose=()=>cancelAnimationFrame(frame);
}

