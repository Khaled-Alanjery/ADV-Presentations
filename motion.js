const mix=(a,b,u)=>a+(b-a)*u
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Preserve the original six-file offsets in the Illustrator export.
const systemCounts=[5,5,6]
const boards=new Map()
function preload(i){
 for(let n=0;n<systemCounts[i];n++){
  const f=6*i+n
  if(boards.has(f))continue
  const img=new Image()
  img.src=drawingURL('f'+f+'.svg')
  boards.set(f,img)
  img.decode().catch(()=>{})
 }
}
const rails=new Image()
rails.src='art/rails.svg'
function surface(base,detail=false){
 if(!base.layer){
  const c=document.createElement('canvas')
  c.width=detail?880:1920;c.height=detail?550:1080
  c.className='fitted';base.after(c);base.layer=c
 }
 const c=base.layer,g=c.getContext('2d')
 c.hidden=false
 g.resetTransform();g.clearRect(0,0,c.width,c.height)
 g.lineJoin='round'
 return g
}
function roof(g,f,u,entry=1){
 const t=15*u,frames=roofPaths[f],a=frames[Math.floor(t)],b=frames[Math.ceil(t)]
 const v=t%1
 for(let i=0;i<a.length;i++){
  const [ops,fill,edge,w,down,p]=a[i],next=b[i]
  const q=next&&next[0]===ops&&next[1]===fill&&next[5].every((x,j)=>Math.abs(x-p[j])<40)?next[5]:p
  let j=0
  const n=()=>mix(p[j],q[j++],v)
  g.setTransform(1,0,0,down?1:-1,0,down?0:1080)
  if(entry<1){
   if(down){
    const k=1+.623*(1-entry)
    g.translate(934,807);g.scale(k,k);g.translate(-934,-807)
   }else if(i>0){
    if(entry<.35)continue
    g.translate(0,200*(1-entry)/.65)
   }
  }
  g.beginPath()
  for(const op of ops){
   if(op==='M')g.moveTo(n(),n())
   else if(op==='L')g.lineTo(n(),n())
   else if(op==='C')g.bezierCurveTo(n(),n(),n(),n(),n(),n())
   else g.closePath()
  }
  if(fill!=='none'){g.fillStyle=fill;g.fill('evenodd')}
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
 }
}
function trace(g,pts,color,width,fill){
 g.beginPath()
 pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y))
 if(fill){g.closePath();g.fillStyle=fill;g.fill()}
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function balcony(g,v,detail=false){
 g.setTransform(1,0,0,-1,detail?-520:0,detail?820:1080)
 g.fillStyle='#231f20';g.fillRect(540,270,380,550);g.fillRect(1015,380,370,265)
 const ax=([y,x],z)=>[718+83*(.97*y+.24*x),313+79*z+24*(.97*x-.24*y)]
 const plan=([y,x])=>[1200+110*y,402+110*x]
 const pale='#c8c6ba',mid='#938c77'
 function panel(F,l,r,fill,edge,mesh,h=5.495){
  const p=(y,z)=>ax(F(y),z)
  for(const e of [0,mesh?.03:.044])
   trace(g,[p(l+e,e),p(r-e,e),p(r-e,h-e),p(l+e,h-e),p(l+e,e)],edge,e?.42:.77,e?null:fill)
  if(!mesh)return
  for(let y=l+.05;y<r;y+=.056)trace(g,[p(y,0),p(y,h)],'#c9b98b',.273)
  for(let z=.05;z<h;z+=.056)trace(g,[p(l,z),p(r,z)],'#c9b98b',.273)
 }
 for(const s of [-1,1]){
  for(const z of [0,5.495])trace(g,[ax([s*1.54,0],z),ax([s*1.54,.794],z)],mid,.49)
  panel(y=>[y,.794],...[s*1.54,s*1.54*1.13].sort((a,b)=>a-b),'#474448',pale,false)
 }
 for(const [r,x,d,edge,mesh] of [[1.33,.794,Math.min(v,65),'#f5f2df',false],[1.15,0,Math.max(v-65,0),'#d6cd9d',true]]){
  for(const s of [-1,1]){
   const a=s*r,F=(y,t=d)=>[a+(y-a)*Math.cos(t*Math.PI/180),x-s*(y-a)*Math.sin(t*Math.PI/180)]
   const pivot=plan(F(a))
   panel(y=>[y,x],...[a,s*1.52].sort((a,b)=>a-b),'#343337',pale,mesh)
   trace(g,Array.from({length:66},(_,t)=>plan(F(0,t))),mid,.37)
   g.setLineDash([2,4])
   for(let t=0;t<d;t+=10)trace(g,[pivot,plan(F(0,t))],mid,.455)
   g.setLineDash([])
   trace(g,[plan([s*1.52,x]),pivot,plan(F(0))],edge,1.68)
   const h=mesh?5.475:5.495
   g.globalAlpha=mesh?.48:.78
   panel(F,Math.min(0,a),Math.max(0,a),mesh?'#343337':'#555f63',edge,mesh,h)
   g.globalAlpha=1
   for(const [p,radius] of [[pivot,3.4],[ax(F(a),0),2.25],[ax(F(a),h),2.25]]){
    g.beginPath();g.arc(...p,radius,0,Math.PI*2);g.fillStyle=edge;g.fill()
   }
  }
 }
}
function gallery(g,f,u){
 const [k,ox,y,a]=layouts[f-14],[,,y1,b]=layouts[f-13],oy=mix(y,y1,u)
 if(!rails.naturalWidth)return
 g.save();g.beginPath();g.rect(443,245,1034,470);g.rect(487,733,950,112);g.clip()
 g.drawImage(rails,0,0);g.restore()
 if(oy!==layouts[0][2]){
  g.save();g.beginPath();g.rect(443,245,1034,470);g.clip()
  g.drawImage(rails,0,layouts[0][2]-oy);g.restore()
 }
 g.setTransform(1,0,0,-1,0,1080)
 const ax=(x,y,z)=>[ox+k*(.920505*x-.390731*y),oy+k*((.390731*x+.920505*y)*.45399+z*.891007)]
 const plan=(x,y)=>[960+(x+20.83)*23,298+(y-20.8)*23]
 for(let j=b.length-1;j>=0;j--){
  const q=b[j],p=a[j]||[...q.slice(0,3),...q.slice(0,3),q[6]]
  const reverse=(q[3]-q[0])*(p[3]-p[0])+(q[4]-q[1])*(p[4]-p[1])<0
  const [x,y,z,X,Y,Z,h]=p.map((v,i)=>mix(v,q[reverse&&i<6?(i+3)%6:i],u))
  const angle=Math.atan2(Y-y,X-x),dx=-.05*Math.sin(angle),dy=.05*Math.cos(angle)
  const pts=[ax(x-dx,y-dy,z),ax(X-dx,Y-dy,Z),ax(X+dx,Y+dy,Z),ax(x+dx,y+dy,z)]
  const low=[ax(x-dx,y-dy,h),ax(X-dx,Y-dy,h),ax(X+dx,Y+dy,h),ax(x+dx,y+dy,h)]
  for(let i=0;i<4;i++){
   const n=(i+1)%4
   if(pts[n][0]>pts[i][0])trace(g,[pts[i],pts[n],low[n],low[i]],'#f5f2df',.504,i%2?'#48494c':'#35363b')
  }
  trace(g,pts,'#f5f2df',.504,'#646568')
  trace(g,[plan(x,y),plan(X,Y)],'#d6cd9d',2.24)
 }
}
function animateSystem(base,over,i,pos){
 preload(i)
 const f=i*6+Math.floor(pos),u=pos%1
 if(base.dataset.i!=f){base.src=boards.get(f).src;base.dataset.i=f}
 if(base.layer)base.layer.hidden=true
 over.hidden=!u
 if(!u)return
 if(over.dataset.i!=f+1){over.src=boards.get(f+1).src;over.dataset.i=f+1}
 let reveal=u
 if(f===0){
  const g=surface(base)
  g.fillStyle='#231f20';g.fillRect(565,238,877,614)
  g.save();g.beginPath();g.rect(565,238,877,614);g.clip()
  roof(g,1,0,smooth(u/.94));g.restore()
  reveal=smooth((u-.83)/.17)
 }else if(roofPaths[f]){
  roof(surface(base),f,Math.min(1,u/.76))
  reveal=smooth((u-.69)/.31)
 }else if(f>=6&&f<=9){
  const angles=[0,32,65,97,130]
  balcony(surface(base),mix(angles[f-6],angles[f-5],u))
  reveal=smooth((u-.81)/.19)
 }else if(f>=14){
  gallery(surface(base),f,u)
  reveal=smooth((u-.81)/.19)
 }
 if([10,12,13].includes(f)){
  const next=boards.get(f+1)
  if(next.naturalWidth){
   const g=surface(base)
   const x=f===10?378:445,y=235,w=1920-2*x,h=615
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   g.fillStyle='#231f20';g.fillRect(x,y,w,h)
   const zoom=f===12?1+.55*u:1-.35*u
   g.translate(960,540);g.scale(zoom,zoom);g.drawImage(base,x,y,w,h,x-960,y-540,w,h)
   g.restore()
   const radius=700*smooth(u)
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   g.beginPath();g.arc(960,540,radius,0,2*Math.PI);g.clip()
   const scale=f===12?.55+.45*u:1.55-.55*u
   g.translate(960,540);g.scale(scale,scale);g.drawImage(next,x,y,w,h,x-960,y-540,w,h);g.restore()
   reveal=smooth((u-.78)/.22)
  }
 }
 over.style.clipPath='inset('+(1-reveal)*50+'% 0)'
}
