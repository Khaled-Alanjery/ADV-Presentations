// A single orthographic renderer for the live Scroll and all its stops.
// Rhino coordinates are in metres. Indexed buffers use 10000 units per metre.
const T=THREE, scene=new T.Scene(),cam=new T.OrthographicCamera(-60,60,36,-36,.1,600)
cam.up.set(0,0,1)
let gl
try{gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{}
// Indexed Rhino meshes, delta encoded at 0.1 mm precision.
const pieces=[],details=new Map()
async function unpack(i){
 if(!meshBlocks[i])return
 const raw=atob(meshBlocks[i]),bytes=new Uint8Array(raw.length)
 for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n)
 meshBlocks[i]=null
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=new Int32Array(await new Response(stream).arrayBuffer())
 let start=0
 function take(){
  const length=data[start++],values=data.subarray(start,start+=length)
  for(let j=1;j<length;j++)values[j]+=values[j-1]
  return values
 }
 const pos=new T.BufferAttribute(Float32Array.from(take(),n=>n/10000),3)
 function geom(){
  const idx=take()
  return new T.BufferGeometry().setAttribute('position',pos).setIndex(new T.BufferAttribute(new Uint32Array(idx.buffer,idx.byteOffset,idx.length),1))
 }
 const fill=new T.Mesh(geom(),new T.MeshBasicMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}))
 fill.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 normalFace=normalize(cross(dFdx(vSitePoint),dFdy(vSitePoint)));
   outgoingLight*=0.48+0.57*max(0.,dot(normalFace,normalize(vec3(-.56,.81,.33))))+0.1*max(0.,normalFace.z);
   #include <opaque_fragment>`)
  shader.vertexShader='varying vec3 vSitePoint;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSitePoint=mvPosition.xyz;')
  shader.fragmentShader='varying vec3 vSitePoint;\n'+shader.fragmentShader
 }
 const line=new T.LineSegments(geom(),new T.LineBasicMaterial({transparent:true,depthWrite:false}))
 scene.add(fill,line);pieces[i]={fill,line}
}
const facadeWindows=gardenWindows();scene.add(facadeWindows)
const geometryReady=Promise.all(meshBlocks.map((_,i)=>unpack(i)))
function detail(i){
 if(!details.has(i))details.set(i,load('art/geometry'+i+'.js').then(()=>unpack(i)))
 return details.get(i)
}
// Section planes and extents from the original Design Moves drawing.
const cuts=[[-50,14.03],[-27,-9.8]].map(([x,y])=>{
 const geometry=new T.PlaneGeometry(13-x,21)
 geometry.rotateX(Math.PI/2);geometry.translate((13+x)/2,y,-1.5)
 const plane=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xd13100,side:T.DoubleSide,transparent:true,opacity:.35,depthWrite:false}))
 const edge=new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color:0xff6933}))
 plane.add(edge);scene.add(plane);return plane
})
if(gl)gl.localClippingEnabled=true
function project(canvas,{step=5,angle=0,lift=0,under=false,structure=false,paper=false,zoom=1,shift=0,top=0,progress:s,locator=-1,moving=false,cut=null,opening=0}={}){
 const ratio=canvas.clientWidth/(canvas.clientHeight||1)
 if(!ratio)return
 if(gl&&!moving&&zoom>=1&&s===undefined&&!under&&canvas.classList.contains('wide')&&!canvas.dataset.details){
  canvas.dataset.details='loading'
  Promise.all([16,17,18,19].map(detail)).then(()=>{canvas.dataset.details='ready';if(canvas.isConnected)refresh()})
 }
 const w=Math.min(moving?1280:3600,Math.ceil(canvas.clientWidth*Math.max(2,devicePixelRatio)*zoom)),h=Math.round(w/ratio)
 const story=s!==undefined
 const W=(a,b)=>{const t=Math.max(0,Math.min(1,(s-a)/(b-a)));return t*t*(3-2*t)}
 const focus=story&&s<15?W(13,13.79):0
 facadeWindows.visible=!story||s>=6.85&&s<=11.35||s>=35
 facadeWindows.setOpening(Math.min(1,opening*2),Math.max(0,opening*2-1))
 const moves=story&&s<14
 const elevation=moves?W(10.15,10.87)*(1-W(11.15,11.82)):0
 const slices=moves?W(5.15,5.5)*(1-W(6.15,6.45)):0
 for(const plane of cuts){
  plane.visible=slices>0;plane.position.z=23*(1-slices)
 }
 if(moves){
  angle=Math.atan2(.6,.78)-Math.PI/4
  top=.017-1.17*W(12.15,12.85)
  lift=W(11.35,11.85)*(1-W(12.15,12.85))
 }else if(story)angle=-.58
 const blend=moves?W(11.35,11.85):under?1:0
 const theta=(Math.PI/4+angle)*(1-focus)+focus*.99484,tilt=(under?-.53:.615+top)*(1-focus)+.45379*focus
 const target=new T.Vector3(-7-8*blend,-10+2*blend,1+blend*(3+lift*12))
 target.lerp(new T.Vector3(-8.14841204,2.20034449,6.46975039),1-(1-focus)**3)
 target.lerp(new T.Vector3(-15,20,0),elevation)
 const wide=Math.max(172-70*blend,(111-33*blend)*ratio)/zoom*(story&&s>=18?1.23:1)
 const width=(wide*(1-elevation)+Math.max(65,31*ratio)*elevation)*Math.pow(7.14145*Math.max(1,ratio*9/16)/wide,focus)
 if(gl)gl.clippingPlanes=elevation>0?[new T.Plane(new T.Vector3(0,1,0),65-78*elevation),new T.Plane(new T.Vector3(-1,0,0),60-49*elevation)]:cut!==null?[new T.Plane(new T.Vector3(0,0,-1),cut)]:focus>0?[new T.Plane(new T.Vector3(0,0,1),-(5.55-18*(1-W(13.23,13.77))))]:[]
 cam.left=-width/2+shift;cam.right=width/2+shift;cam.top=width/ratio/2;cam.bottom=-cam.top
 if(focus){
  const unit=width/Math.max(1920,1080*ratio)
  const x=unit*focus*(25.98-381.18*W(13.35,13.79)),y=12*unit*focus
  cam.left+=x;cam.right+=x;cam.top+=y;cam.bottom+=y
 }
 cam.position.copy(target).add(new T.Vector3(-Math.cos(theta)*Math.cos(tilt),-Math.sin(theta)*Math.cos(tilt),Math.sin(tilt)).multiplyScalar(240))
 if(elevation>0)cam.position.lerp(target.clone().add(new T.Vector3(0,240,0)),elevation)
 cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const bg=paper?0x231f20:0x0a2386
 pieces.forEach(({fill,line},i)=>{
  const roofPart=i>=6&&i<=10
  const context=i===0||i===14||i===15
  const fine=i>=16&&i<=19
  const assembly=roofPart||i===5||i===12||i===13
  const isolate=story&&s<15&&s>=13.59
  const archived=i>=20&&i<=22
  let visible=!archived&&(!isolate||i===13)&&(assembly||blend<.85)&&(!fine||!moving&&canvas.dataset.details==='ready')
  let clip=null,z=0
  if(moves){
   if(s>13&&i!==13)clip=[new T.Plane(new T.Vector3(0,0,-1),10-22*W(13.04,13.59))]
   if(i===20)visible=s<5.85
   if(i===21)visible=s>5.5&&s<6.85
   if(i===22){visible=s<8.45;z=14*W(8.15,8.45)}
   if(i===23)visible=s>8.5&&blend<.85
   const mass=[1,3,4,5,12,13,24].includes(i)
   if(mass&&s<=6.45)visible=false
   if(roofPart){visible=visible&&s>9.15;z=14*(1-W(9.15,9.85))+lift*[2.2,5,8.5,12.5,17][i-6]}
   if(visible&&s>5.5&&s<5.85&&(i===20||i===21)){
    const sign=i===20?1:-1
    clip=[new T.Plane(new T.Vector3(0,0,sign),sign*(12-22*W(5.5,5.85)))]
   }
   if(visible&&s>6.45&&s<6.85&&(mass||i===21)){
    const sign=i===21?1:-1
    clip=[new T.Plane(new T.Vector3(0,0,sign),sign*(12-22*W(6.45,6.85)))]
   }
   if(i===23&&s<8.85)clip=[new T.Plane(new T.Vector3(0,0,-1),-12+22*W(8.5,8.85))]
   if(roofPart&&s<9.85)clip=[new T.Plane(new T.Vector3(0,0,-1),4+22*W(9.15,9.45))]
  }
  if(!moves&&roofPart&&step!==5)visible=false
  fill.material.clippingPlanes=line.material.clippingPlanes=clip
  fill.visible=visible;line.visible=visible&&!fine
  if(!visible)return
  fill.position.z=line.position.z=z
  const palette=paper?[0x605f55,0xc3b993,0x5a574c,0x847e6a,0x96917b,0xd9cea1,0xc7bd95,0xc7bd95,0xd6cc9c,0xb7ad87,0xe1d6ac,0,0xbab38c,0xd6cca1,0x454638,0x3d3a33,0xb4ae91,0xb4ae91,0x666454,0x9d947a]:
  [0x264297,0x6681bd,0x2c4e9c,0x5275b9,0x607cb1,0xd6cca1,0xd6cca1,0xb6c4d9,0xb6c4d9,0x9aaadb,0xd6cca1,0,0xadbada,0xd6cca1,0x28578a,0x1b3f8c,0x809ccc,0x809ccc,0x44589b,0x8f99ae]
  if(archived)palette[i]=i===22?palette[15]:palette[1]
  if(i===23||i===24)palette[i]=palette[4]
  const selected=locator===0?assembly:locator===1?i===4||i===17:i===3||i===19
  fill.material.color.set(locator<0?palette[i]:selected?0xe4d9a7:context?0x363233:0x635e54)
  if(i===22)fill.material.color.lerp(new T.Color(0xd13100),W(7.15,7.85))
  line.material.color.set(paper?0xf8efd1:0xf2f5ff)
  line.material.opacity=locator>=0?(selected?.66:.12):(i===14?.038:i===15?.09:context?.12:i===2?.07:i===10?.23:i===13?.88:.41)
 })
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,w,h)
 if(gl){
  if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);gl.render(scene,cam);ctx.drawImage(gl.domElement,0,0)
 }else{
  const a=new T.Vector3()
  for(const {line} of pieces.filter(Boolean))if(line.visible){
   const {index,attributes}=line.geometry
   ctx.beginPath();ctx.strokeStyle=paper?'#d3cca1':'#dceaff';ctx.globalAlpha=line.material.opacity*.65
   for(let j=0;j<index.count;j++){
    a.fromBufferAttribute(attributes.position,index.array[j]).add(line.position).project(cam)
    ctx[j%2?'lineTo':'moveTo']((a.x+1)*w/2,(1-a.y)*h/2)
   }
   ctx.stroke()
  }
  ctx.globalAlpha=1
 }
}
