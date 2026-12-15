// Rhino metre coordinates shared by the building and the enlarged joint.
const inBuilding=(()=>{
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,250)
 cam.up.set(0,0,1)
 const objects={},stone=0xd6cfa1,blue=0x8995b4
 let renderer,windows
 function add(name,geom){
  const face=new T.Mesh(geom,new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1}))
  const wire=new T.LineSegments(new T.EdgesGeometry(geom,19),new T.LineBasicMaterial({transparent:true,depthWrite:false}))
  face.add(wire);scene.add(face);objects[name]=face
  return face
 }
 function init(){
  renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(1320,1080,false)
  scene.add(new T.HemisphereLight(0xfffbee,0xc5cbe2,1.62))
  const light=new T.DirectionalLight(0xffffff,2.1)
  light.position.set(-6,5,10);scene.add(light)
  const bounce=new T.DirectionalLight(0xcedaff,.53);bounce.position.set(4,-6,2);scene.add(bounce)
  for(const [name,[vertices,faces]] of Object.entries(inSituData)){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices.map(v=>v/100000),3))
   geo.setIndex(faces);geo.computeVertexNormals();add(name,geo)
  }
  add("shaft",new T.BoxGeometry(.36,.4,9.09)).position.set(-8.155,2.1902,1.005)
  windows=gardenWindows(true);scene.add(windows)
  for(const name of ['ancGlass','glazing']){
   const m=objects[name].material
   m.transparent=true;m.opacity=name==='ancGlass'?.09:.75;m.depthWrite=false
  }
  const roof=objects.ancRoof.material
  roof.transparent=true;roof.opacity=.09;roof.depthWrite=false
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
  windows.visible=!detail&&i!==2
  const surrounding=name=>show(name,0xada483,0xe4dbb5,.31)
  renderer.clippingPlanes=i===2?[]:[new T.Plane(new T.Vector3(0,0,1),3.55)]
  if(!detail){
   if(i===2){
    surrounding('anc')
    show('ancFloor',0x837e6c,0xbcb99f,.15)
    show('ancGlass',0x7187aa,0xbbc8d6,.16)
    show('ancFrame',0x858374,0xc2bd9e,.22)
    show('ancRoof',0xaca480,0xc9c09d,.22)
    show('rail',stone,stone,.92)
    const t=Math.max(0,pos-2),a=layouts[Math.min(2,Math.floor(t))][3],b=layouts[Math.min(3,Math.floor(t)+1)][3],u=t===3?1:t%1
    if(pos>0)for(let j=0;j<b.length;j++){
     const q=b[j],p=a[j]||[...q.slice(0,3),...q.slice(0,3),q[6]]
     const flip=(q[3]-q[0])*(p[3]-p[0])+(q[4]-q[1])*(p[4]-p[1])<0
     const [x,y,z,X,Y,Z,h]=p.map((v,k)=>mix(v,q[flip&&k<6?(k+3)%6:k],u))
     const panel=show('display'+j,0xffedb2,0xfff9db,1)
     const H=((Z+z)/2-h)*smooth(pos)
     panel.scale.set(Math.hypot(X-x,Y-y),1,H)
     panel.position.set((x+X)/2,(y+Y)/2,(Z+z)/2-H/2)
     panel.rotation.z=Math.atan2(Y-y,X-x)
    }
    view(-16.7,20.8,-1.3,54,1.05,.23)
   }else{
    surrounding('west')
    show('masonry',0xb9b18e,0xe7dfbf,.32)
    show('glazing',0x637491,0xcbd2de,.5)
    show('mullions',0x999680,0xe7dfbf,.48)
    show('wFrame',0x797769,0xf7edcc,i===0?.29:.14)
    show('shaft',i===0?stone:0xada483,0xfff9db,.61)
    if(i===1){
     for(const name of ['panels','beam','edges','core']){
      const member=show(name,name==='panels'?0xc5bd99:0xada483,0xf5efdb,.46)
      member.position.z=0;member.renderOrder=0
      member.material.depthTest=true;member.children[0].material.depthTest=true
     }
    }
    const top=show('wRoof',0xc5bd99,0xf5efdb,i===0?.075:.46)
    top.material.visible=i===1
    const angles=[0,32,65,97,130,130],v=i===1?mix(angles[Math.floor(pos)],angles[Math.ceil(pos)],pos%1):0
    windows.setOpening(Math.min(1,v/65),Math.max(0,v/65-1))
    view(-.6,2.2,1.8,i===0?34:32,i===0?.6:.365,i===0?.44:.235)
   }
  }
  if(i===0){
   const stages=['core','beam','edges','panels','stone']
   stages.forEach((name,j)=>{
    if(j&&pos<=j-1)return
    // Only the vertical offset changes during insertion.
    const obj=show(name,[stone,0x858fa8,0x989aa2,0x737888,stone][j],0xfff9db,.92)
    const amount=smooth(pos-j+1)
    obj.position.z=[0,.82,.42,.79,.72][j]*(1-amount)
    obj.renderOrder=detail?0:2+j
    obj.material.depthTest=detail||j>0
    obj.children[0].material.depthTest=detail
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
