const root=document.querySelector('#app'),$=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const parts=['Anc 1','West 1','West 2']
const sheets=['Site Plan','West Elevation','North Elevation','Level One','Level One RCP','Level Two','Level Two RCP','Section Perspective']
const systems=['1. Roof Joint','2. Balcony','3. Gallery']
const headings=['Explore','Narrate','History','Preservation Diplomacy','','One Roof','The Column','The Balcony','The Screen','Drawings','Casa Americana','Systems','Renders']
const word=i=>`<h1 class="word w${i}" aria-label="${headings[i]}"></h1>`
const link=(to,t)=>`<a href="#${to}">${t}</a>`
const btn=(id,t)=>`<button id="${id}">${t}</button>`
const nav=(a,b)=>`<nav>${a}</nav><div class="area">${b}</div>`
const modelLink=link('explore','Back to model')
const tabs=(items,path,i)=>items.map((x,j)=>`<a href="#${path}/${j}" ${j===i?'aria-current="page"':''}>${x}</a>`).join('')
const zoomTools=btn('minus','−')+btn('fit','Fit')+btn('plus','+')
const drawingURL=file=>'art/'+file+(/^(?:[0-7]|(?:detail-)?f[0-9]+)\.(?:svg|pdf)$/.test(file)?'?v=figures1':'')
const pic=(file,alt)=>`<img draggable="false" class="fitted" alt="${alt}" src="${drawingURL(file)}">`

const cv=(step=5,options={})=>`<canvas data-options='${JSON.stringify({step,...options})}' aria-label="Casa Americana, Rhino axonometric"></canvas>`
const load=src=>new Promise((yes,no)=>{const e=document.createElement('script');e.src=src;e.onload=yes;e.onerror=no;document.head.append(e)})
let renderReady,timer,turn,refresh=()=>{},onkey=()=>{}
function ready(){return renderReady??=Promise.all([load('art/model.js?v=review3')]).then(()=>load('art/moves.js')).then(()=>load('projection.js?v=garden2')).then(()=>geometryReady)}
const pending=new WeakMap()
function draw(c,o={}){if(!c)return;const opts=Object.assign(JSON.parse(c.dataset.options||'{}'),o);pending.set(c,opts);ready().then(()=>{if(c.isConnected&&pending.get(c)===opts)project(c,opts)})}
let dispose=()=>{}
function viewer(node,img,id,focus){
 const width=1920,height=id===7?571.8324:1080
 const preview=document.createElement('canvas')
 preview.className='pdf';node.append(preview)
 let page,doc,job,wait,serial=0,zoom=1,x=.5,y=.5,scale,anim,edge=0
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 const bounds=(v,len)=>len>=1?.5:clamp(v,len/2,1-len/2)
 function update(){
  const w=node.clientWidth,h=node.clientHeight
  scale=zoom*Math.min(w/width,h/height)
  const a=width*scale,b=height*scale
  x=bounds(x,w/a);y=bounds(y,h/b)
  const left=w/2-x*a,top=h/2-y*b
  Object.assign(img.style,{width:a+'px',height:b+'px',left:left+'px',top:top+'px'})
  node.dataset.zoom=zoom.toFixed(2)
  preview.hidden=true
  clearTimeout(wait);job?.cancel();const token=++serial
  if(!page)return
  wait=setTimeout(async()=>{
   const d=Math.min(devicePixelRatio||1,Math.sqrt(14000000/(w*h)))
   preview.width=Math.ceil(w*d);preview.height=Math.ceil(h*d)
   job=page.render({canvasContext:preview.getContext('2d'),viewport:page.getViewport({scale:scale*d}),transform:[1,0,0,1,left*d,top*d],background:'rgba(0,0,0,0)'})
   try{await job.promise;if(serial===token)preview.hidden=false}catch(e){if(e.name!=='RenderingCancelledException')console.warn(e)}
  },100)
 }
 function fly(point){
  const [cx,cy,z]=point,from=[x,y,zoom],start=performance.now()
  cancelAnimationFrame(anim)
  function tick(t){
   const u=reduce?1:clamp((t-start)/950,0,1),k=u*u*(3-2*u)
   zoom=from[2]*Math.pow(z/from[2],k);x=from[0]+(cx-from[0])*k;y=from[1]+(cy-from[1])*k
   update();if(u<1)anim=requestAnimationFrame(tick)
  }
  tick(start)
 }
 function magnify(k,px=innerWidth/2,py=innerHeight/2){
  cancelAnimationFrame(anim)
  const next=clamp(zoom*k,1,32),delta=(1-zoom/next)/scale
  x+=(px-node.clientWidth/2)*delta/width;y+=(py-node.clientHeight/2)*delta/height
  zoom=next;update()
 }
 node.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*(e.ctrlKey?.009:.002)),e.clientX,e.clientY)}
 const pointers=new Map()
 const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 function halt(){cancelAnimationFrame(edge);edge=0}
 node.onpointerdown=e=>{halt();cancelAnimationFrame(anim);node.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
 node.onpointerup=node.onpointercancel=e=>pointers.delete(e.pointerId)
 node.onpointerleave=halt
 node.onpointermove=e=>{
  halt()
  const prev=pointers.get(e.pointerId)
  if(prev){
   const old=pointers.size===2?distance():0;pointers.set(e.pointerId,e)
   if(old){const [a,b]=pointers.values();magnify(distance()/old,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}
   else{x-=(e.clientX-prev.clientX)/(width*scale);y-=(e.clientY-prev.clientY)/(height*scale);update()}
  }else if(zoom>1&&e.pointerType==='mouse'){
   const speed=v=>Math.sign(v-.5)*Math.max(0,Math.abs(v-.5)*8-3)**2*14
   const dx=speed(e.clientX/innerWidth),dy=speed(e.clientY/innerHeight)
   function drift(){
    const ox=x,oy=y
    x+=dx/(scale*width);y+=dy/(scale*height);update()
    if(x!==ox||y!==oy)edge=requestAnimationFrame(drift)
   }
   if(dx||dy)drift()
  }
 }
 node.ondblclick=e=>zoom>=16?fly([.5,.5,1]):magnify(2,e.clientX,e.clientY)
 $('#plus').onclick=()=>magnify(1.45);$('#minus').onclick=()=>magnify(1/1.45);$('#fit').onclick=()=>fly([.5,.5,1])
 refresh=update;update()
 if(focus){$('#locate').onclick=()=>fly(focus);if(img.complete)fly(focus);else img.onload=()=>fly(focus)}
 dispose=()=>{halt();clearTimeout(wait);cancelAnimationFrame(anim);job?.cancel();doc?.destroy()}
 if(location.protocol!=='file:')import('./lib/pdf.min.mjs').then(async lib=>{
  if(!node.isConnected)return
  lib.GlobalWorkerOptions.workerSrc='./lib/pdf.worker.min.mjs'
  doc=lib.getDocument({url:drawingURL(id+'.pdf'),isEvalSupported:false})
  page=await (await doc.promise).getPage(1)
  if(node.isConnected)update()
 }).catch(e=>{if(node.isConnected)console.warn(e)})
}
// Every page change leaves through a short transition. The Scroll rolls shut; other pages fade.
function leave(old){
 if(!old||reduce||old.classList.contains('story'))return
 old.classList.add('prior');old.inert=true
 old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))
 document.body.append(old)
 const rolled=old.classList.contains('explore')
 const frames=rolled?[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(50% 0 50% 0)'}]:[{opacity:1},{opacity:0}]
 old.animate(frames,{duration:rolled?520:380,easing:'cubic-bezier(.65,0,.35,1)'}).onfinish=()=>old.remove()
}
function page(html,c='',keep=false){
 const old=keep?null:root.firstElementChild
 root.innerHTML='<div class="page '+c+'">'+html+'</div>'
 leave(old)
}
function explore(){
 const spots=[[25,40],[46,40],[68,44]]
 const hits=spots.map(([x,y],i)=>`<a aria-label="${parts[i]}" href="#part/${i}" style="left:${x}%;top:${y}%"></a>`).join('')
 const layers=['Default','Skeletal','Design Moves']
 page(nav(link('','Home')+link('renders','Renders')+link('drawings','Drawings')+link('systems/0','Systems')+link('narrate','Narrate'),
 `<div class="roll"><div class="folio">${pic('scroll.svg?v=review3','Southwest isometric of Casa Americana')}<div class="targets">${hits}</div></div></div>
`)+
 '<footer><div class="modes">'+layers.map((x,i)=>btn('mode'+i,x)).join('')+'</div><div class="tools">'+zoomTools+'<a id="originalPDF" target="_blank" rel="noopener">PDF</a></div><div class="places">'+tabs(parts,'part')+'</div></footer>','explore')
 const roll=$('.roll'),folio=$('.folio')
 let img=$('.folio img'),selected=0,gliding
 // The whole Scroll fits the screen at the smallest zoom.
 const fit=()=>Math.min(1,roll.clientHeight*1920/(3350*roll.clientWidth))
 let z=fit()
 function focus(zoom,center=false){
  const x=(roll.scrollLeft+roll.clientWidth/2)/folio.offsetWidth,y=(roll.scrollTop+roll.clientHeight/2)/folio.offsetHeight
  z=Math.min(6,Math.max(fit(),zoom));folio.style.width=z*100+'%'
  roll.scrollLeft=(center?.5:x)*folio.offsetWidth-roll.clientWidth/2
  roll.scrollTop=(center?.455:y)*folio.offsetHeight-roll.clientHeight/2
 }
 function mode(i){
  if(i===2){location.hash='moves';return}
  selected=i
  all('.modes button').forEach((b,n)=>b.setAttribute('aria-pressed',i===n))
  {
   $('#originalPDF').href='art/'+[10,9][i]+'.pdf?v=review3'
   swap('art/'+['scroll','skeletal'][i]+'.svg?v=review3')
   focus(z)
  }
 }
 // One drawing fades into the next instead of cutting.
 function swap(file){
  if(img.getAttribute('src')===file)return
  const prev=img,next=img.cloneNode()
  next.src=file;next.style.opacity=0;prev.after(next);img=next
  const show=()=>{
   next.style.opacity=''
   if(reduce||!prev.isConnected){prev.remove();return}
   next.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease'}).onfinish=()=>prev.remove()
  }
  next.decode().then(show,show)
 }
 function glide(to,center=false){
  cancelAnimationFrame(gliding)
  const from=z,start=performance.now();to=Math.min(6,Math.max(fit(),to))
  function tick(t){
   const u=reduce?1:Math.min(1,(t-start)/420),k=u*u*(3-2*u)
   focus(from*Math.pow(to/from,k),center&&u===1)
   if(u<1)gliding=requestAnimationFrame(tick)
  }
  tick(start)
 }
 all('.modes button').forEach((b,i)=>b.onclick=()=>mode(i))
 $('#fit').onclick=()=>glide(fit(),true);$('#plus').onclick=()=>glide(z*1.4);$('#minus').onclick=()=>glide(z/1.4)
 let drag
 roll.onpointerdown=e=>{if(e.pointerType==='mouse')drag=[roll.scrollLeft+e.clientX,roll.scrollTop+e.clientY,e.clientX,e.clientY]}
 roll.onpointermove=e=>{if(drag&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])>4){roll.setPointerCapture(e.pointerId);roll.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)}}
 roll.onpointerup=roll.onpointercancel=()=>drag=null
 refresh=()=>mode(selected);mode(0);roll.scrollTop=0
 // The Scroll unrolls from its middle on arrival.
 if(!reduce)folio.animate([{clipPath:'inset(50% 0 50% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:760,easing:'cubic-bezier(.65,0,.35,1)'})
 dispose=()=>cancelAnimationFrame(gliding)
 onkey=k=>{if(k==='Home'||k==='End')roll.scrollTo({top:k==='Home'?0:roll.scrollHeight,behavior:reduce?'instant':'smooth'});if(k==='ArrowDown'||k==='ArrowUp')roll.scrollBy({top:roll.clientHeight*(k==='ArrowUp'?-.55:.55),behavior:'smooth'})}
}
let openFraction=0
function windowControl(){
 const button=$('#operate')
 let frame
 const label=()=>{button.textContent=openFraction>=.5?'Close windows':'Open windows'}
 label()
 button.onclick=()=>{
  cancelAnimationFrame(frame)
  const from=openFraction,to=from>=.5?0:1,start=performance.now()
  function tick(t){
   const u=reduce?1:Math.min(1,(t-start)/2450)
   openFraction=mix(from,to,smooth(u));label();refresh()
   if(u<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 const exit=dispose;dispose=()=>{cancelAnimationFrame(frame);exit()}
}
function drawings(){
 page(nav(modelLink+word(9)+btn("operate","Open windows"),'<div class="stage">'+cv(5,{paper:true})+'</div>')+'<footer>'+tabs(sheets,'sheet')+'</footer>')
 const canvas=$('canvas');canvas.className='wide'
 let angle=0,start,zoom=1
 windowControl();refresh=()=>draw(canvas,{angle,zoom,opening:openFraction,moving:start!=null||openFraction%1!==0});canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(5,Math.max(.6,zoom*Math.exp(-e.deltaY*.002)));refresh()};canvas.ondblclick=()=>{angle=0;zoom=1;refresh()}
 canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start==null)return;angle+=(e.clientX-start)*.008;start=e.clientX;refresh()}
 canvas.onpointerup=canvas.onpointercancel=()=>{start=null;refresh()}
 let time=performance.now()
 function rotate(t){if(start!=null)return;const u=Math.min(1,(t-time)/1700);angle=-.22*(1-u)**2;draw(canvas,{angle,zoom,opening:openFraction,moving:u<1});if(u<1)turn=requestAnimationFrame(rotate)}
 let leaving=false
 all('footer a').forEach((a,i)=>a.onclick=e=>{
  if(reduce||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  if(leaving)return
  leaving=true;cancelAnimationFrame(turn)
  const begin=performance.now(),plan=i===0||i>=3&&i<7
  const dest=plan?Math.PI/4:i===2?-Math.PI/2:0
  const target=dest-Math.PI/4
  const arc=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
  const preview=new Image();preview.src=drawingURL(i+'.svg');preview.className='fitted landing'
  preview.style.background=i===0?'#8593c1':i===7?'#0e1122':'#0b2487'
  preview.style.clipPath='inset(100% 0 0)';$('.area').append(preview)
  function into(t){
   const time=Math.min(1,(t-begin)/1350),u=time*time*(3-2*time)
   if(time<.97)draw(canvas,{angle:angle+arc*u,top:(plan?.953:-.609)*u,zoom:zoom+(i===0?1:1.65)*u-zoom*u,moving:true,cut:i===3||i===5?36-(i===3?38.24:33.72)*u:null})
   preview.style.clipPath='inset('+Math.min(100,100*(1-time)/.33)+'% 0 0)'
   if(time<1)turn=requestAnimationFrame(into)
   else location.href=a.href
  }
  turn=requestAnimationFrame(into)
 })
 ready().then(()=>{if(!canvas.isConnected||leaving)return;time=performance.now();if(reduce)refresh();else turn=requestAnimationFrame(rotate)})
}
function sheet(i,part=-1,view=0){
 const names=['Section Perspective','Plan','Elevation'],isPart=part>=0
 const which=isPart?[7,3,part===3?2:1][view]:i
 const next=isPart?'part/'+part+'/'+((view+1)%3):'sheet/'+((i+1)%8)
 page(nav(modelLink+(isPart?parts[part]+' '+names.map((n,v)=>link('part/'+part+'/'+v,n)).join(''):link('drawings','Drawings')+sheets[i]),'<div class="stage">'+pic(which+'.svg',sheets[which])+'</div>')+'<footer>'+zoomTools+(isPart?btn('locate','Locate'):'')+'<a target="_blank" rel="noopener" href="'+drawingURL(which+'.pdf')+'">PDF</a>'+link(next,isPart?'Next view':'Next drawing')+'</footer>')
 const img=$('.stage img'),stage=$('.stage')
 stage.closest('.page').style.background=['#8593c1','#0b2487','#0b2487','#0b2487','#0b2487','#0b2487','#0b2487','#0e1122'][which];stage.closest('.page').classList.add('drawing');stage.classList.add('sheet');if(!which)stage.closest('.page').style.color='#0e1122'
 const points=[[[.85,.51],[.375,.22],[.278,.682]],[[.57,.48],[.46,.42],[.44,.68]],[[.27,.45],[.412,.714],[.65,.68]],[[.72,.52],[.51,.575],[.52,.69]],[[.49,.49],[.365,.477],[.53,.68]]]
 viewer(stage,img,which,isPart?[...points[part][view],[3,3.25,3.4][view]]:null)
 onkey=k=>{if(k==='ArrowRight')location.hash=next;else if(k==='+'||k==='=')$('#plus').click();else if(k==='-')$('#minus').click();else if(k==='0')$('#fit').click()}
}
function locateSystem(host,i){
 const parent=host.querySelector('a')||host
 const [base,over]=parent.querySelectorAll('img')
 const plate=document.createElement('div')
 plate.className='inPlace group'+i
 const border=base.cloneNode()
 border.alt=''
 plate.append(border)
 plate.insertAdjacentHTML('beforeend','<div class="field"><button class="locator" aria-label="Expand building context" aria-expanded="false"><canvas></canvas></button><div class="detail"></div><canvas class="joint"></canvas></div>')
 const detail=plate.querySelector('.detail')
 detail.append(base,over)
 const key=plate.querySelector('button')
 key.onclick=e=>{
  e.preventDefault()
  key.setAttribute('aria-expanded',String(plate.classList.toggle('expanded')))
 }
 parent.append(plate)
 base.insitu={border,key,plate,detail,joint:plate.querySelector('.joint')}
 return [base,over]
}
function systemView(base,over,i,pos){
 const {border,key,plate,detail,joint}=base.insitu
 const frame=6*i+Math.floor(pos+0.0001)
 if(border.dataset.i!=frame){border.dataset.i=frame;border.src=drawingURL('f'+frame+'.svg')}
 if(i)animateSystem(base,over,i,pos)
 else if(base.dataset.i!=frame){base.dataset.i=frame;base.src=border.src}
 if(plate.position===pos)return
 plate.position=pos
 try{
  inBuilding(key.firstChild,i,pos)
  if(!i)inBuilding(joint,i,pos,true)
 }catch(error){
  console.error(error)
  plate.classList.add('fallback')
  animateSystem(base,over,i,pos)
 }
}
function timeline(i){
 return Array.from({length:systemCounts[i]},(_,n)=>'<button aria-label="Step '+(n+1)+'">'+(n+1)+'.</button>').join('')
}
function assembly(i,initial=0,direction=0){
 clearTimeout(timer);cancelAnimationFrame(turn)
 const old=direction?$('.page'):null
 const dots=timeline(i),last=systemCounts[i]-1
 page(nav(modelLink+tabs(systems,'systems',i),'<div class="system">'+pic('f'+(i*6)+'.svg',systems[i])+'<img class="fitted motion" alt="" hidden></div>')+'<footer class="steps">'+btn('prev','Previous')+btn('play','Play')+'<div class="timeline" role="group" aria-label="Assembly steps">'+dots+'</div>'+btn('next','Next')+'</footer>','',!!old)
 const [base,over]=locateSystem($('.system'),i),steps=all('.timeline button'),play=$('#play')
 let pos=initial,target=initial,running=false
 function paint(){
  systemView(base,over,i,pos)
  $('.timeline').style.setProperty('--pos',pos*100/last+'%')
  steps.forEach((b,n)=>b.setAttribute('aria-pressed',Math.round(pos)===n))
  play.textContent=running?'Pause':pos===last?'Replay':'Play'
 }
 function travel(to,auto=false){
  busy=true
  clearTimeout(timer);cancelAnimationFrame(turn)
  running=auto;target=Math.min(last,Math.max(0,to))
  function advance(){
   const from=pos,end=target>pos?Math.floor(pos)+1:target<pos?Math.ceil(pos)-1:pos
   const start=performance.now(),duration=1450*Math.sqrt(Math.abs(end-pos))
   function tick(t){
    const u=reduce||!duration?1:Math.min(1,Math.max(0,(t-start)/duration))
    pos=u===1?end:mix(from,end,smooth(u))
    if(u<1)turn=requestAnimationFrame(tick)
    else if(pos!==target)timer=setTimeout(advance,reduce?0:120)
    else if(running&&pos<last)timer=setTimeout(()=>travel(pos+1,true),1250)
    else running=false
    if(pos===target){busy=false;delta=0}
    paint()
   }
   tick(start)
  }
  advance()
 }
 play.onclick=()=>{
  if(running){clearTimeout(timer);cancelAnimationFrame(turn);running=false;busy=false;target=pos;paint();return}
  if(pos===last){pos=0;travel(0,true);return}
  travel(Math.floor(pos)+1,true)
 }
 let busy=false,lastWheel=-Infinity,delta=0,touch=null
 function step(dir){
  if(busy)return
  if((dir>0&&pos===last&&i<2)||(dir<0&&pos===0&&i>0)){
   const next=i+dir
   history.replaceState(null,'','#systems/'+next)
   assembly(next,dir>0?0:systemCounts[next]-1,dir)
   return
  }
  travel(dir>0?Math.floor(pos)+1:Math.ceil(pos)-1)
 }
 const area=$('.page')
 area.onwheel=e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  e.preventDefault()
  const now=performance.now()
  if(now-lastWheel>160)delta=0
  lastWheel=now
  if(busy||!Number.isFinite(delta))return
  delta+=e.deltaY*(e.deltaMode===0?1:40)
  if(Math.abs(delta)>=18){const dir=Math.sign(delta);delta=NaN;step(dir)}
 }
 area.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0].clientY:null}
 area.ontouchend=e=>{
  if(touch===null)return
  const d=touch-e.changedTouches[0].clientY
  if(Math.abs(d)>36)step(Math.sign(d))
  touch=null
 }
 $('#prev').onclick=()=>step(-1)
 $('#next').onclick=()=>step(1)
 steps.forEach((b,n)=>b.onclick=()=>travel(n))
 onkey=k=>{if(['ArrowRight','ArrowDown','PageDown'].includes(k))step(1);if(['ArrowLeft','ArrowUp','PageUp'].includes(k))step(-1);if(k===' ')play.click()}
 paint()
 if(old&&!reduce){
  old.classList.add('prior')
  old.inert=true
  old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))
  root.append(old)
  busy=true
  const end=direction>0?'inset(0 0 100% 0)':'inset(100% 0 0 0)'
  const anim=old.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:end}],{duration:780,easing:'cubic-bezier(.65,0,.35,1)'})
  anim.onfinish=()=>{old.remove();busy=false}
 }
}
const sources=['Mariano Garrigues legacy<br>COAM','Mariano Garrigues legacy<br>COAM','Øyvind Holmstad<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>','M a n u e l<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>','Mosque-Cathedral of Córdoba']
const descriptions=['Chancery entrance court and seal','Chancery tower façade','Alhambra celosía','Madrid balconies','The crossing ribs at Córdoba']
function photo(i,other){
 const block=`<figure class="photo">${pic('p'+i+'.jpg',descriptions[i])}<figcaption class="credit">${sources[i]}</figcaption></figure>`
 return other?'<div class="photoPair">'+block+'<div class="other">'+other+'</div></div>':'<div class="media single">'+block+'</div>'
}
const sceneStop=(h,body,caption)=>'<section>'+(h===4?'':word(h))+body+'<p>'+caption+'</p></section>'
const board=(file,alt,tone='')=>'<div class="big"'+(tone?' style="background:'+tone+'"':'')+'>'+pic(file,alt)+'</div>'
function narrate(moves=false){
 const sert=kind=>'<div class="media single"><figure class="photo">'+pic('sert-'+kind+'.png','Baghdad embassy, '+kind)+'<figcaption class="credit">Josep Lluís Sert · U.S. Embassy, Baghdad</figcaption></figure></div>'
 function sequence(i){
  return Array.from({length:systemCounts[i]},(_,k)=>k?'<section></section>':sceneStop(4,board('f'+i*6+'.svg',systems[i]),i?'':'Three systems carry the project. The keyed column: one 400 by 400 column across all three buildings. Outside, the stone reads as one continuous lay. Inside, the column shows itself. In the library the columns extend inward and become the bookshelves.'))
 }
 const stops=[
 '<section class="initial"></section>',
 sceneStop(2,photo(0),'This is the U.S. Embassy in Madrid, finished in 1955. Beside the chancery, the embassy once ran the Casa Americana: a library, an exhibition room and a screening room, open to the city.'),
 sceneStop(2,photo(1),'Then the public rooms closed, and the embassy turned inward. My project, Reviving Casa Americana, gives those rooms back to Madrid, with a name, a date and an archive behind them.'),
 sceneStop(3,sert('drawing'),'My preservation claim is this. In the 1950s the United States built embassies as cultural diplomacy. In 1955 it commissioned Josep Lluís Sert, a Catalan in exile from Franco’s Spain, to design its embassy in Baghdad: folded roofs, screens, shade.'),
 sceneStop(3,sert('photo'),'Spain got a flat-roofed slab. Baghdad got the architecture Spain’s own architect could not build at home. So I am not preserving a style. I am preserving a diplomatic intention the building once had, and finishing a conversation that was cut short. I call that preservation diplomacy.'),
 ...['This is the site as one long drawing, and the project builds along it. First, I keep the two west buildings and their historic facades.',
 'Second, two cuts through the west buildings mark where the new work meets the old.',
 'Third, one new building, the ancillary, stands on stone stilts over a sunken court.',
 'Fourth, the ground comes up to meet them, so the historic garden and the buildings sit at their original levels.',
 'Fifth, stairs and bridges tie the three into one public house: a hall, a library and a gallery.',
 'Sixth, one roof system lands on all three.'].map(text=>sceneStop(4,'',text)),
 sceneStop(5,'','The critique I received was fair: a triangulated roof does not talk to a stone tower. My answer is in the stone. Every roof panel is laid in the tower’s own stone, with the same module and joint, and its bond lines continue the wall directly below. The roof is the facade, folded.'),
 sceneStop(5,'','Underneath: ribs bear on beams, beams on struts, struts on columns.'),
 sceneStop(5,photo(4,cv(5,{paper:true,under:true})),'The crossing ribs come from Córdoba, and the folded roof from Sert. Each stone panel lifts out and can be replaced. A building that can be repaired piece by piece is one that survives.'),
 ...sequence(0),
 sceneStop(7,photo(3,pic('detail-f8.svg','Glass pivot open')),'The pivot leaf: glass at door height that opens like a Madrid balcony.'),
 sceneStop(8,photo(2,pic('detail-f10.svg','Mesh and glass open')),'The mesh: a steel lattice that pivots with the glass. It is the celosía, the Hispano-Islamic screen, doing its old job of shade, privacy and air, on an American building.'),
 ...sequence(1),...sequence(2),
 sceneStop(10,'','The embassy today is a building you look at through a fence. This is a building you walk into, read in, and sit in a lecture. It uses the tower’s stone, a Spanish screen and a roof that an exile drew for another country.'),
 '<section class="card"><p></p></section>',
 sceneStop(9,board('0.svg','Site Plan','#8593c1'),'The site plan shows the order. Three roofs sit along the garden, west of the tower: the ancillary to the north, the two west wings stepping south. The court and the terrace lie between them and the chancery.'),
 sceneStop(9,board('3.svg','Level One'),'Level One is the garden level. The hall and the library open straight onto the garden through the kept facades, and the bridges join the three buildings into one public floor.'),
 sceneStop(9,board('5.svg','Level Two'),'Level Two is the roof level. The gallery runs the length of the ancillary, and the upper floors of the hall and the library look down into the rooms below.'),
 sceneStop(9,board('1.svg','West Elevation'),'From the west, the two historic facades keep their openings, and the roof folds along them at one height, below the tower.'),
 sceneStop(9,board('2.svg','North Elevation'),'From the north, the ancillary stands on its stilts over the court: a glass room under the same roof.'),
 sceneStop(9,board('7.svg','Section Perspective','#0e1122'),'The section shows the sunken court, the stilts and the roof bearing on its columns.'),
 sceneStop(12,board('renders/00.jpg','Hall, West 1',renderTones[0]),'Inside, the roof is the room. This is the hall in West 1.'),
 sceneStop(12,board('renders/01.jpg','Main hall',renderTones[1]),'The main hall, with the upper floor looking in.'),
 sceneStop(12,board('renders/03.jpg','Library',renderTones[3]),'The library.'),
 sceneStop(12,board('renders/04.jpg','Café',renderTones[4]),'The café.'),
 sceneStop(12,board('renders/07.jpg','Gallery',renderTones[7]),'The gallery, under its rail of movable walls.'),
 sceneStop(12,board('renders/02.jpg','Main hall from level two',renderTones[2]),'That is the project: a public house, returned.<a class="end" href="#explore">Explore project further</a>')]
 root.innerHTML='<article class="story"><div class="run"><div class="pin"><div class="paper"><div class="window">'+pic('iso.svg?v=review3','Casa Americana')+'<div class="inside">'+cv(5)+'</div></div></div>'+stops.join('')+'<a class="storyNav" href="#">Home</a></div></div></article>'
 const container=$('.story'),pages=all('section'),live=$('.inside canvas'),paper=$('.paper'),iso=$('.window img')
 const starts=[0,10,28,45,68,90,100,110,120,130,140,150,170,190,
  210,213,216,219,222,225,229,233,236,239,242,245,248,251,254,257,260,263,266,281,
  290,303,316,329,342,355,368,378,388,398,408,418]
 const lastStop=stops.length-1
 // The opening Scroll holds for part of a screen before History begins.
 const hold=.6,seek=v=>{container.scrollTop=container.clientHeight*(v>0?v+hold:0)}
 $('.run').style.height=(stops.length+hold)*100+'dvh'
 const series=[14,21,26]
 for(const [i,n] of [[14,'systems/0'],[21,'systems/1'],[26,'systems/2'],[34,'sheet/0'],[35,'sheet/3'],[36,'sheet/5'],[37,'sheet/1'],[38,'sheet/2'],[39,'sheet/7'],[40,'renders/0'],[41,'renders/1'],[42,'renders/3'],[43,'renders/4'],[44,'renders/7']]){
  const big=pages[i].querySelector('.big')
  big.innerHTML=link(n,big.innerHTML)
  if(n.startsWith('systems')){
   big.classList.add('technical')
   big.querySelector('a').insertAdjacentHTML('beforeend','<img class="fitted motion" alt="" hidden>')
   locateSystem(big,Number(n.slice(-1)))
   big.insertAdjacentHTML('beforeend','<div class="timeline" role="group" aria-label="Assembly steps">'+timeline(Number(n.slice(-1)))+'</div>')
   big.querySelectorAll('.timeline button').forEach((b,j)=>b.onclick=()=>{
    cancel()
    if(reduce)seek(i+j)
    else flight={from:cur,to:i+j,start:performance.now(),duration:1450*Math.max(1,Math.abs(i+j-cur))}
    refresh()
   })
  }
 }
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 let lastPaint,lastMotion
 let cur=0,raf=0,last=0,auto=null,flight=null
 function paint(s,moving){
  const wave=(a,b)=>ease((s-a)/(b-a))
  function show(el,amount){
   el.style.visibility=amount>0?'visible':'hidden'
   el.inert=amount<.5
  }
  const start=1-wave(0,.68),end=wave(32.15,33)
  const edge=start+end
  const w=container.clientWidth,h=container.clientHeight
  const pw=w+(Math.min(w,h*1920/3350)-w)*edge
  const ph=pw*3350/1920
  paper.style.width=pw+'px'
  paper.style.left=(w-pw)/2+'px'
  paper.style.top=((h/2-.455*ph)*(1-edge)+(h-ph)*end)+'px'
  const pull=wave(13,13.79)*(1-wave(31,32))
  const inner=live.parentElement
  inner.style.width='100%';inner.style.left='0';inner.style.height=h+'px'
  inner.style.transform='translateY(-50%) scale('+(.8+.2*pull)+')'
  const boundary=45.5+50*h/ph*(1-2*pull)
  iso.parentElement.style.background=pull?'linear-gradient(#0a2386 '+boundary+'%,#231f20 '+boundary+'%)':'#0a2386'
  if(s>=12&&s<14)preload(0)
  if(s>=18&&s<21)preload(1)
  if(s>=24&&s<26)preload(2)
  const opening=wave(.53,1),closing=wave(32,32.55)
  show(iso,1-opening+closing)
  iso.style.clipPath='inset('+100*(closing?1-closing:0)+'% 0 '+100*(closing?0:opening)+'% 0)'
  const enter=wave(4,5),column=wave(13.79,14),returning=wave(31,32)
  show(live,enter-column+returning-closing)
  inner.style.clipPath='inset('+(100*(1-enter))+'% 0 '+100*closing+'% 0)'
  if(live.style.visibility==='visible')draw(live,{progress:s>=31?s-13:s,moving})
  pages.forEach((p,i)=>{
   const group=series.findIndex((n,j)=>i>=n&&i<n+systemCounts[j])
   if(group>=0&&i!==series[group]){show(p,0);return}
   const incoming=i===14?column:i===1?wave(.53,1):wave(i-1,i)
   const outgoing=group>=0?wave(i+systemCounts[group]-1,i+systemCounts[group]):i===13?wave(13,13.24):i===0?opening:wave(i,i+1)
   const val=incoming-outgoing
   show(p,val)
   if(val<=0)return
   p.style.clipPath='inset('+(100*(1-incoming))+'% 0 '+(100*outgoing)+'% 0)'
   if(i===14&&s<14)p.style.clipPath='circle('+(column*82)+'vmax at 68% 50%)'
   if(group>=0){
    const [base,over]=p.querySelectorAll('.detail img')
    const pos=Math.min(systemCounts[group]-1,Math.max(0,s-i))
    systemView(base,over,group,pos)
    const track=p.querySelector('.timeline')
    track.style.setProperty('--pos',pos*100/(systemCounts[group]-1)+'%')
    Array.from(track.children).forEach((b,j)=>b.setAttribute('aria-pressed',Math.round(pos)===j))
   }
   const photo=p.querySelector('.photo img')
   if(photo&&!reduce)photo.style.transform='scale('+(1+.05*(s-i))+')'
   const c=p.querySelector('.other canvas');if(c?.dataset.options&&!c.dataset.painted){draw(c);c.dataset.painted=1}
  })
  if(s>=18&&s<=21){
   for(const j of [19,20]){
    const img=pages[j].querySelector('.other img')
    if(Math.abs(s-j)<1)balcony(surface(img,true),Math.min(130,(s-18)*65),true)
   }
  }
 }
 function frame(t){
  raf=0;if(!container.isConnected)return
  const h=container.clientHeight
  if(auto!==null){
   const sec=(t-auto)/1000,i=starts.filter(n=>n<=sec).length-1
   if(i>=lastStop){auto=null;seek(lastStop)}
   else{
    const duration=Math.min(3,(starts[i+1]-starts[i])*.58)
    seek(i+ease((sec-starts[i+1]+duration)/duration))
   }
  }else if(flight){
   const u=(t-flight.start)/flight.duration
   seek(flight.from+(flight.to-flight.from)*ease(u));if(u>=1)flight=null
  }
  const goal=Math.min(lastStop,Math.max(0,container.scrollTop/h-hold))
  cur+= (goal-cur)*(reduce?1:1-Math.exp(-Math.min(80,t-last)*.011));last=t
  const moving=Math.abs(goal-cur)>.001
  if(!moving)cur=goal
  if(cur!==lastPaint||moving!==lastMotion)paint(cur,moving)
  lastPaint=cur;lastMotion=moving
  if(moving||flight||auto!==null)refresh()
 }
 refresh=()=>{if(!raf)raf=requestAnimationFrame(frame)}
 container.onscroll=refresh
 const resize=new ResizeObserver(()=>{lastPaint=null;refresh()});resize.observe(container);dispose=()=>resize.disconnect()
 let pausedAt=null
 function cancel(){flight=null;auto=null;pausedAt=null}
 container.onwheel=container.onpointerdown=cancel
 onkey=k=>{
  if(k.toLowerCase()==='t'){
   if(auto===null)auto=performance.now()-(pausedAt??starts[Math.round(cur)]*1000)
   else{pausedAt=performance.now()-auto;auto=null}
   flight=null;refresh();return
  }
  const dir=['ArrowDown','ArrowRight','PageDown',' '].includes(k)?1:['ArrowUp','ArrowLeft','PageUp'].includes(k)?-1:0
  const to=k==='End'?lastStop:k==='Home'?0:Math.max(0,Math.min(lastStop,(flight?.to??Math.round(cur))+dir))
  if(!dir&&!['Home','End'].includes(k))return
  cancel()
  if(reduce||!dir)seek(to)
  else flight={from:cur,to,start:performance.now(),duration:Math.min(cur,to)>=12&&Math.min(cur,to)<14?3200:Math.min(cur,to)>=5&&Math.min(cur,to)<13?1900:1350}
  refresh()
 }
 if(moves){cur=5;seek(5);$('.storyNav').href='#explore';$('.storyNav').textContent='Back to model'}
 paint(cur,false);ready()
}
const renderNames=['Hall, West 1','Main hall','Main hall from level two','Library','Café','Café, counter','Gallery, planar','Gallery, enclave','Gallery, grid','Gallery, mix','Windows closed','Windows open']
const renderTones=['#525c8f','#636d9d','#646f9f','#5b6598','#556196','#5c6799','#606895','#606895','#606895','#606895','#757c9e','#757c9e']
const renderURL=i=>'art/renders/'+String(i).padStart(2,'0')+'.jpg?v=1'
function renders(i){
 const count=renderNames.length
 page(nav(modelLink+word(12)+link('views/0','Model views'),'<div class="stage">'+`<img draggable="false" class="fitted" alt="${renderNames[i]}" src="${renderURL(i)}">`+'</div>')+'<footer class="renderTabs">'+tabs(renderNames,'renders',i)+'<small>Scale figures: Entourage Library, Syracuse University School of Architecture</small></footer>','drawing')
 $('.page').style.background=renderTones[i]
 new Image().src=renderURL((i+1)%count)
 onkey=k=>{
  const dir=['ArrowRight','ArrowDown','PageDown',' '].includes(k)?1:['ArrowLeft','ArrowUp','PageUp'].includes(k)?-1:0
  if(dir)location.hash='renders/'+((i+dir+count)%count)
 }
}
function views(i){
 // Index 2 is kept empty so that older links to the other cameras still open the same view.
 const names=['West','Southwest',,'Roof','Underside']
 if(!names[i])i=0
 page(nav(modelLink+link('renders','Renders')+btn("operate","Open windows"),'<div class="stage">'+cv(5,{paper:true,zoom:[1.22,1.04,,1,1][i],angle:[-.78,0,,.1,.23][i],top:[-.54,0,,.89,0][i],under:i===4})+'</div>')+'<footer>'+tabs(names,'views',i)+'</footer>')
 const c=$('canvas');c.className='wide';windowControl();refresh=()=>draw(c,{opening:openFraction,moving:openFraction%1!==0});refresh()
}
function route(){
 dispose();dispose=()=>{}
 clearTimeout(timer);cancelAnimationFrame(turn)
 refresh=()=>{};onkey=()=>{}
 let [name,s,v]=location.hash.slice(1).split('/'),i=Number(s)||0
 if(name==='narrate'||name==='moves')narrate(name==='moves')
 else if(name==='explore')explore()
 else if(name==='drawings')drawings()
 else if(name==='systems')assembly(systems[i]?i:0)
 else if(name==='renders')renders(renderNames[i]?i:0)
 else if(name==='views')views(i)
 else if(name==='part'&&parts[i])sheet(0,i,[0,1,2].includes(+v)?+v:0)
 else if(name==='part')explore()
 else if(name==='sheet')sheet(sheets[i]?i:0)
 else{
  const old=root.firstElementChild
  root.innerHTML='<div class="choice">'+link('explore',word(0))+link('narrate',word(1))+'</div>'
  leave(old)
 }
}
window.onresize=()=>refresh()
window.onhashchange=route
document.onkeydown=e=>{
 if(e.key==='Escape'){location.hash=['','#','#explore','#narrate'].includes(location.hash)?'':'explore';return}
 if(e.target.tagName==='INPUT'&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.key===' '&&e.target.tagName==='BUTTON')return
 if($('.story')&&['ArrowUp','ArrowDown','PageDown','PageUp',' '].includes(e.key))e.preventDefault()
 onkey(e.shiftKey&&e.key===' '?'PageUp':e.key)
}
route()
let idle
function wake(){
 document.body.classList.remove('idle')
 clearTimeout(idle);idle=setTimeout(()=>document.body.classList.add('idle'),2200)
}
for(const event of ['pointermove','pointerdown','keydown','hashchange'])window.addEventListener(event,wake)
wake()

