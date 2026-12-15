// Rhino metre coordinates shared by the building and the enlarged joint.
const inBuilding=(()=>{
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,250)
 cam.up.set(0,0,1)
 const objects={},stone=0xd6cfa1,blue=0x8995b4
 let renderer
 function add(name,geom){
  const face=new T.Mesh(geom,new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1}))
  const wire=new T.LineSegments(new T.EdgesGeometry(geom,19),new T.LineBasicMaterial({transparent:true,depthWrite:false}))
  face.add(wire);scene.add(face);objects[name]=face
  return face
 }
 function init(){
  renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(1320,1080,false)
  scene.add(new T.AmbientLight(0xffffff,1.42))
  const light=new T.DirectionalLight(0xffffff,2.1)
  light.position.set(-6,3,9);scene.add(light)
  for(const [name,[vertices,faces]] of Object.entries(inSituData)){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices.map(v=>v/100000),3))
   geo.setIndex(faces);geo.computeVertexNormals();add(name,geo)
  }
  add("shaft",new T.BoxGeometry(.36,.4,9.09)).position.set(-8.155,2.1902,1.005)
  for(const s of [-1,1])for(const screen of [false,true]){
   const r=screen?1.15:1.33
   const g=new T.BoxGeometry(.045,r,5.475).translate(0,-s*r/2,0)
   const leaf=add((screen?'screen':'glass')+s,g)
   leaf.position.set(-8.977+(screen?0:.794),-3.0602+s*r,1.092+5.475/2)
  }
  for(let j=0;j<12;j++)add('display'+j,new T.BoxGeometry(1,.085,1))
 }
 function show(name,color,edge,alpha){
  const m=objects[name],wire=m.children[0]
  m.visible=true;m.material.color.setHex(color)
  wire.material.color.setHex(edge);wire.material.opacity=alpha
  return m
 }
 function view(x,y,z,span,angle,tilt){
  const target=new T.Vector3(x,y,z)
  cam.left=-span/2;cam.right=span/2;cam.top=span*9/22;cam.bottom=-cam.top
  cam.position.copy(target).add(new T.Vector3(-Math.cos(angle)*Math.cos(tilt),-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt)).multiplyScalar(100))
  cam.lookAt(target);cam.updateProjectionMatrix()
 }
 function draw(canvas,i,pos,detail=false){
  if(!renderer)init()
  const g=canvas.getContext('2d')
  if(canvas.width!==1320){canvas.width=1320;canvas.height=1080}
  for(const obj of Object.values(objects))obj.visible=false
  const surrounding=name=>show(name,0x393638,0xd6cca1,.42)
  if(!detail){
   if(i===2){
    surrounding('anc');surrounding('ancRoof').material.visible=false
    objects.ancRoof.children[0].material.opacity=.19
    show('rail',stone,stone,.86)
    const t=Math.max(0,pos-2),a=layouts[Math.min(2,Math.floor(t))][3],b=layouts[Math.min(3,Math.floor(t)+1)][3],u=t===3?1:t%1
    if(pos>0)for(let j=0;j<b.length;j++){
     const q=b[j],p=a[j]||[...q.slice(0,3),...q.slice(0,3),q[6]]
     const flip=(q[3]-q[0])*(p[3]-p[0])+(q[4]-q[1])*(p[4]-p[1])<0
     const [x,y,z,X,Y,Z,h]=p.map((v,k)=>mix(v,q[flip&&k<6?(k+3)%6:k],u))
     const panel=show('display'+j,stone,0xfff9db,.95)
     const H=((Z+z)/2-h)*smooth(pos)
     panel.scale.set(Math.hypot(X-x,Y-y),1,H)
     panel.position.set((x+X)/2,(y+Y)/2,(Z+z)/2-H/2)
     panel.rotation.z=Math.atan2(Y-y,X-x)
    }
    view(-16,20.8,-1.3,55,1.09,.38)
   }else{
    surrounding('west');surrounding('wFrame')
    if(i===0)show('shaft',stone,0xfff9db,.95)
    const top=surrounding('wRoof')
    top.material.visible=i===1
    top.children[0].material.opacity=i===1?.48:.18
    if(i===1){
     const angles=[0,32,65,97,130,130],v=mix(angles[Math.floor(pos)],angles[Math.ceil(pos)],pos%1)
     for(const s of [-1,1]){
      show('glass'+s,blue,0xfff9db,1).rotation.z=-s*Math.min(v,65)*Math.PI/180
      show('screen'+s,stone,0xfff9db,1).rotation.z=-s*Math.max(0,v-65)*Math.PI/180
     }
    }
    view(-.6,2.2,1.8,35,i===0?.6:.46,i===0?.44:.23)
   }
  }
  if(i===0){
   const stages=['core','beam','edges','panels','stone']
   stages.forEach((name,j)=>{
    if(j&&pos<=j-1)return
    const obj=show(name,[stone,0x858fa8,0x989aa2,0x737888,stone][j],0xfff9db,.92)
    const amount=smooth(pos-j+1)
    obj.position.z=[0,.82,.42,.79,.72][j]*(1-amount)
    obj.renderOrder=detail?0:2
    obj.material.depthTest=detail||j>0
    obj.children[0].material.depthTest=detail
    // Keep the full beam length and axis fixed through its vertical travel.

   })
   if(detail){
    const tilt=mix(.454,-.61,smooth(pos-4))
    const rise=smooth(pos*3)
    view(-8.155,2.1902,6.47+.51*rise-.36*smooth(pos-.33)+.29*smooth(pos-1),2.785+1.15*rise+1.1*smooth(pos-1),.995,tilt)
   }
  }
  const width=Number.isInteger(pos)?1320:792
  if(renderer.domElement.width!==width)renderer.setSize(width,width*9/11,false)
  renderer.render(scene,cam)
  g.clearRect(0,0,1320,1080);g.drawImage(renderer.domElement,0,0,1320,1080)
 }
 return draw
})()
