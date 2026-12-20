const sliders={size:[31,64,1],spacing:[45,96,1],variation:[0,100,1],pressure:[65,170,1],slant:[-20,20,1]};
const stocks=['ruled','grid','dots','plain'];

function validateSamples(input){
  const result={};
  if(!input || typeof input!=='object'||Array.isArray(input)) throw Error('Invalid samples');
  let count=0;
  for (const [ch,list] of Object.entries(input)){
    if(letters(ch).length!==1 || ch.length>6 || !Array.isArray(list) || list.length<1 || list.length>8)
      throw Error('Invalid sample key');
    result[ch]=list.map(s=>{
      if(!Number.isFinite(s.width)||s.width<=0||s.width>2500||!Array.isArray(s.lines)||!s.lines.length)
        throw Error('Invalid sample');
      const lines=s.lines.map(line=>{
        if(!Array.isArray(line)||!line.length)throw Error('Empty stroke');
        return line.map(pt=>{
          if(++count>120000 || !Array.isArray(pt)||pt.length!==3||
            !pt.every(n=>Number.isFinite(n)&&Math.abs(n)<=2500)||pt[2]<0||pt[2]>1)
            throw Error('Invalid stroke');
          return pt;
        });
      });
      return {width:s.width,lines};
    });
  }
  return result;
}
function decodeProject(obj){
  if(obj.app!=='Quillplane'||obj.version!==2||typeof obj.source!=='string'||obj.source.length>100000)
    throw Error('Expected a Quillplane v2 project');
  const z=obj.options, o={...defaults};
  for(const [id,[a,b]] of Object.entries({...sliders,seed:[0,999999999]})){
    if(!Number.isInteger(z[id])||z[id]<a||z[id]>b)throw Error('Invalid '+id);
    o[id]=z[id];
  }
  for(const id of ['texture','compact'])o[id]=!!z[id];
  for(const id of ['header','footer']){
    if(typeof z[id]!=='string'||z[id].length>90)throw Error('Invalid '+id);
    o[id]=z[id];
  }
  if(!stocks.includes(z.paper)||!/^#[a-f0-9]{6}$/i.test(z.ink))throw Error('Invalid paper or ink');
  o.paper=z.paper; o.ink=z.ink;
  o.han=['flow','print','system','swift','round','slim'].includes(z.han)?z.han:'flow';
  for(const key of ['tempo','links','structure','influence']){
    if(z[key]===undefined)continue;
    if(!Number.isInteger(z[key])||z[key]<0||z[key]>100)throw Error('Invalid '+key);
    o[key]=z[key];
  }
  o.profile=ScriptProfile.decode(z.profile);
  o.useProfile=!!o.profile&&z.useProfile===true;
  o.face=latinFaces.includes(z.face)||z.face==='system'?z.face:'pen';
  for(const [id,[min,max]] of Object.entries(extraRanges)){
    if(z[id]===undefined)continue;
    if(!Number.isInteger(z[id])||z[id]<min||z[id]>max)throw Error('Invalid '+id);
    o[id]=z[id];
  }
  for(const id of ['usePhoto','furniture'])if(typeof z[id]==='boolean')o[id]=z[id];
  if(Object.hasOwn(scenes,z.scene)&&typeof z.scene==='string')o.scene=z.scene;
  if(['slate','oak','walnut'].includes(z.deskTone))o.deskTone=z.deskTone;
  if(['cover','contain','stretch'].includes(z.photoFit))o.photoFit=z.photoFit;
  if([0,1,2,3].includes(z.turn))o.turn=z.turn;
  if(z.photoData){
    if(typeof z.photoData!=='string'||z.photoData.length>7e6||!z.photoData.startsWith('data:image/jpeg;base64,'))throw Error('Invalid paper');
    o.photoData=z.photoData;
  }else o.usePhoto=false;
  o.samples=validateSamples(z.samples);
  return {options:o,source:obj.source,needsFont:z.face==='upload'};
}
function serialize(source,o){
  const options={...o};delete options.fontFamily;delete options.paperImage;
  return JSON.stringify({app:'Quillplane',version:2,source,options});
}
function selectPages(pages,key,num){
  const matcher=/^Q\d+$/i.test(key)?new RegExp('^'+key+'(?:[a-z_-].*)?$','i'):null;
  const result=[];
  pages.forEach((page,i)=>{
    if(num!==null&&num!==i+1)return;
    if(!key||key.toLowerCase()===page.key.toLowerCase()||matcher?.test(page.key))result.push(i+1);
  });
  if(!result.length)throw Error('No matching pages');
  return result;
}

