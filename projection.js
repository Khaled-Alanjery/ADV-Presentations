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
function project(canvas,{step=5,angle=0,lift=0,under=false,structure=false,paper=false,zoom=1,shift=0,arrive=0,top=0,progress:s,moving=false,cut=null}={}){
 const ratio=canvas.clientWidth/(canvas.clientHeight||1)
 if(!ratio)return
 const w=Math.min(moving?1250:2400,Math.ceil(canvas.clientWidth*Math.max(2,devicePixelRatio)*zoom)),h=Math.round(w/ratio)
 const story=s!==undefined
 const W=(a,b)=>{const t=Math.max(0,Math.min(1,(s-a)/(b-a)));return t*t*(3-2*t)}
 const focus=story&&s<15?W(13,13.83):0
 if(story){
  step=s<5.2?0:s<6.2?2:s<7.2?3:s<8.2?4:5
  angle=s<10?-.34*(1-W(3,9)):s>17?-.58:.45*W(10,12.8)
  lift=s<15?(.25*W(10,11)+.75*W(11,12))*(1-W(12,13)):0
  top=s<15?-1.12*W(12,13):0
  arrive=s<9?(1-W(step+3.2,step+4))*(step===2?-3:4):0
 }
 const roof=lift>0||under||focus>0||s===13
 const blend=story&&s<15?W(10,11):roof?1:0
 const theta=(Math.PI/4+angle)*(1-focus)+focus*.99484,tilt=(under?-.53:.615+top)*(1-focus)+.45379*focus
 const target=new T.Vector3(-7-8*blend,-10+2*blend,1+blend*(3+lift*12))
 target.lerp(new T.Vector3(-8.14841204,2.20034449,6.46975039),focus)
 const wide=Math.max(172-70*blend,(111-33*blend)*ratio)/zoom
 const width=wide*Math.pow(7.14145*Math.max(1,ratio*9/16)/wide,focus)
 if(gl)gl.clippingPlanes=cut!==null?[new T.Plane(new T.Vector3(0,0,-1),cut)]:focus>.92?[new T.Plane(new T.Vector3(0,0,1),-5.55)]:[]
 cam.left=-width/2+shift;cam.right=width/2+shift;cam.top=width/ratio/2;cam.bottom=-cam.top
 cam.position.copy(target).add(new T.Vector3(-Math.cos(theta)*Math.cos(tilt),-Math.sin(theta)*Math.cos(tilt),Math.sin(tilt)).multiplyScalar(240))
 cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const bg=paper?0x231f20:0x0a2386
 pieces.forEach(({fill,line},i)=>{
  const level=i===13||i===1?2:i===12?3:i===11?0:Math.min(i,5)
  let visible=i===11?step<2:i===0||level<=step&&(i!==1||step>=2)
  if(i>=14)visible=true
  if(roof&&blend>.5)visible=(i>=5&&i<=10||i===12||i===13)
  if(focus>.48)visible=i===13
  if(structure)visible=[0,1,3,4,5,6,7,8,12].includes(i)
  fill.visible=line.visible=visible
  fill.position.z=line.position.z=(i>=5&&i<=10?(i-5)*4.4*lift:0)+(level===step&&i!==0&&i!==11&&i<14?arrive:0)
  const old=i===0||i===11||i>=14
  const tint=old?.11:i===2?.16:structure?.08:i===10?.3:i===9?.23:.17
  fill.material.color.set(bg).lerp(new T.Color(paper?0xd3cca1:0x799dd4),old?.008:tint*.5)
  line.material.color.set(paper?0xd3cca1:0xdceaff)
  if(i===10)fill.material.color.set(paper?0x8a8469:0x617dac)
  if(i===14||i===15)fill.material.color.set(paper?(i===14?0x454438:0x302e2a):(i===14?0x245384:0x193b92))
  if(i===13&&focus>.4)fill.material.color.set(0xaaa98d)
  line.material.opacity=i===14?.045:i===15?.075:old?.21:i===2?.08:i===10?.23:structure?.76:.42
 })
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,w,h)
 if(gl){
  if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);gl.render(scene,cam);ctx.drawImage(gl.domElement,0,0)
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
