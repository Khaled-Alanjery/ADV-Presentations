// A single orthographic renderer for the live Scroll and all its stops.
// Rhino coordinates are in metres. Indexed buffers use 400 units per metre.
const T=THREE, scene=new T.Scene(),cam=new T.OrthographicCamera(-60,60,36,-36,.1,600)
cam.up.set(0,0,1)
let gl
try{gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{}
const decode=(str,C)=>new C(Uint8Array.from(atob(str),v=>v.charCodeAt(0)).buffer)
const pieces=data3d.map(([v,t,e])=>{
 const pos=new T.BufferAttribute(Float32Array.from(decode(v,Int16Array),n=>n/400),3)
 const geom=idx=>new T.BufferGeometry().setAttribute('position',pos).setIndex(new T.BufferAttribute(decode(idx,Uint32Array),1))
 const fill=new T.Mesh(geom(t),new T.MeshBasicMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}))
 const line=new T.LineSegments(geom(e),new T.LineBasicMaterial({transparent:true,depthWrite:false}))
 scene.add(fill,line)
 return {fill,line}
})
function project(canvas,{step=5,angle=0,lift=0,under=false,structure=false,paper=false,zoom=1,shift=0,arrive=0,top=0}={}){
 const ratio=canvas.clientWidth/(canvas.clientHeight||1)
 if(!ratio)return
 const w=Math.min(2300,Math.ceil(canvas.clientWidth*Math.max(2,devicePixelRatio)*zoom)),h=Math.round(w/ratio)
 const roof=lift>0||under,theta=Math.PI/4+angle,tilt=under?-.53:.615+top
 const target=new T.Vector3(roof?-15:0,roof?-8:-6,roof?4+lift*12:3)
 const width=Math.max(roof?102:131,(roof?78:82)*ratio)/zoom
 cam.left=-width/2+shift;cam.right=width/2+shift;cam.top=width/ratio/2;cam.bottom=-cam.top
 cam.position.copy(target).add(new T.Vector3(-Math.cos(theta)*Math.cos(tilt),-Math.sin(theta)*Math.cos(tilt),Math.sin(tilt)).multiplyScalar(240))
 cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const bg=paper?0x231f20:0x0a2386
 pieces.forEach(({fill,line},i)=>{
  const level=i===12?3:i===11?0:Math.min(i,5)
  let visible=i===11?step<2:i===0||level<=step&&(i!==1||step>=2)
  if(roof)visible=i>=5&&i<=10||i===12
  if(structure)visible=[0,1,3,4,5,6,7,8,12].includes(i)
  fill.visible=line.visible=visible
  fill.position.z=line.position.z=(i>=5&&i<=10?(i-5)*4.4*lift:0)+(level===step?arrive:0)
  const old=i===0||i===11
  const tint=old?.11:i===2?.16:structure?.08:i===10?.3:i===9?.23:.17
  fill.material.color.set(bg).lerp(new T.Color(paper?0xd3cca1:0x799dd4),old?.008:tint*.5)
  line.material.color.set(paper?0xd3cca1:0xdceaff)
  line.material.opacity=old?.16:i===2?.11:i===10?.23:structure?.76:.42
 })
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,w,h)
 if(gl){
  gl.setSize(w,h,false);gl.render(scene,cam);ctx.drawImage(gl.domElement,0,0)
 }else{
  const a=new T.Vector3()
  for(const {line} of pieces)if(line.visible){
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
