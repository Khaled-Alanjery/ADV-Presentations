// Coordinates in metres. West I uses the paired pivot option in the storyboard.
// West II follows the stone-centred library and south travel schedules.
function gardenWindows(westOnly=false){
 const T=THREE,group=new T.Group(),parts=[],matrix=new T.Object3D()
 const rows=[
  [-6.5291,1.489],[-3.0602,1.52],[.44,1.5202],[3.9402,1.52],[7.4402,1.52],[10.9431,1.5229]
 ]
 if(!westOnly)rows.push([-25.3345,1.815],[-21.888833,1.503],[-18.443167,1.503],[-14.9975,1.935],[-41.4064,1.266],[-36.4034,1.266],[-31.4039,1.2625])
 const materials=[
  new T.MeshBasicMaterial({color:0x515e79,transparent:true,opacity:.76,depthWrite:false}),
  new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 lattice;
    void main(){
     lattice=uv*vec2(length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))/.06;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec2 lattice;
    void main(){
     vec2 fw=max(fwidth(lattice),vec2(.001));
     vec2 thread=1.-smoothstep(vec2(.05)-.5*fw,vec2(.05)+.5*fw,abs(fract(lattice)-.5));
     thread=mix(thread,vec2(.125),smoothstep(vec2(.25),vec2(1.),fw));
     gl_FragColor=vec4(.78,.735,.54,.13+.86*max(thread.x,thread.y));
    }`}),
  new T.MeshBasicMaterial({color:0xc4bd9f}),
  new T.MeshBasicMaterial({color:0x8c907e})
 ]
 // All faces share the YZ plane and pivot about their own outer stile.
 const batches=materials.map((mat,i)=>{
  const geometry=i<2?new T.PlaneGeometry(1,1).rotateZ(Math.PI/2).rotateY(Math.PI/2):new T.BoxGeometry()
  const mesh=new T.InstancedMesh(geometry,mat,rows.length*40)
  mesh.frustumCulled=false;mesh.renderOrder=i===1?5:i===0?3:1
  mat.side=T.DoubleSide;group.add(mesh);return mesh
 })
 rows.forEach(([center,half],bay)=>{
  const first=bay<6,south=bay>=10
  for(const screen of [0,1])for(const side of [-1,1]){
   const x=first?(screen?-8.977:-8.183):south?(screen?-10.516:-10.26):(screen?-18.514:-18.294)
   const r=first?(screen?1.15:1.33):south?half:.7215
   const stroke=first?0:south?half+.012:.7015
   parts.push({center,side,x,r,screen,stroke,w:r-.006})
   if(half-r>.02)parts.push({center,side,x:x-.05,r:half,screen,stroke:0,w:half-r,fixed:true})
  }
 })
 let last=''
 group.setOpening=(glass,screen)=>{
  const key=glass+','+screen
  if(key===last)return
  last=key
  batches.forEach(m=>m.count=0)
  for(const p of parts){
   const v=p.fixed?0:p.screen?screen:glass
   const a=p.stroke?0:p.side*v*65*Math.PI/180
   const y=p.center+p.side*(p.r+v*p.stroke)
   function put(type,u,z,w,h,d){
    const m=batches[type]
    matrix.position.set(p.x-u*Math.sin(a),y+u*Math.cos(a),z)
    matrix.rotation.z=a;matrix.scale.set(d,w,h);matrix.updateMatrix()
    m.setMatrixAt(m.count++,matrix.matrix)
   }
   const mid=-p.side*p.w/2,h=5.475,z=3.8295
   put(p.screen,mid,z,p.w,h,1)
   for(const side of [-1,1]){
    put(p.screen?2:3,mid+side*(p.w-.036)/2,z,.036,h,.045)
    put(p.screen?2:3,mid,z+side*(h-.044)/2,p.w,.044,.045)
   }
  }
  batches.forEach(m=>m.instanceMatrix.needsUpdate=true)
 }
 group.setOpening(0,0)
 return group
}
