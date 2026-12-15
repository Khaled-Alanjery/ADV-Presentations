const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const root=$('#app'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const parts=['Anc 1','West 1','West 2','Courtyard South','Courtyard West']
const sheets=['Site Plan','West Elevation','North Elevation','Level One','Level One RCP','Level Two','Level Two RCP','Section Perspective']
const systems=['1. Roof Joint','2. Balcony','3. Gallery']
const headings=['Explore','Narrate','History','Preservation Diplomacy','','One Roof','The Column','The Balcony','The Screen','Drawings','Casa Americana','Systems','Renders']
const word=i=>`<h1 class="word w${i}" aria-label="${headings[i]}"></h1>`
const link=(to,t)=>`<a href="#${to}">${t}</a>`
const btn=(id,t)=>`<button id="${id}">${t}</button>`
const nav=(a,b)=>`<nav>${a}</nav><div class="area">${b}</div>`
const modelLink=link('explore','Back to model')
const tabs=(items,path,i)=>items.map((x,j)=>`<a href="#${path}/${j}" ${j===i?'aria-current="page"':''}>${x}</a>`).join('')
const compare='<label class="compare">Before <input aria-label="Before and after" type="range" min="0" max="100" value="50"> After</label>'
const zoomTools=btn('minus','−')+btn('fit','Fit')+btn('plus','+')
const drawingURL=file=>'art/'+file+(/^(?:[3-6]|(?:detail-)?f[0-9]+)\.(?:svg|pdf)$/.test(file)?'?v=clean4':'')
const pic=(file,alt)=>`<img draggable="false" class="fitted" alt="${alt}" src="${drawingURL(file)}">`

const cv=(step=5,options={})=>`<canvas data-options='${JSON.stringify({step,...options})}' aria-label="Casa Americana, Rhino axonometric"></canvas>`
const load=src=>new Promise((yes,no)=>{const e=document.createElement('script');e.src=src;e.onload=yes;e.onerror=no;document.head.append(e)})
let renderReady,version=0,io,timer,turn,refresh=()=>{},onkey=()=>{}
function ready(){return renderReady??=Promise.all([load('lib/three.classic.js'),load('art/model.js?v=review3')]).then(()=>load('projection.js?v=review3')).then(()=>geometryReady)}
const pending=new WeakMap()
function draw(c,o={}){if(!c)return;const opts=Object.assign(JSON.parse(c.dataset.options||'{}'),o);pending.set(c,opts);ready().then(()=>{if(c.isConnected&&pending.get(c)===opts)project(c,opts)})}
function split(node,c){node.oninput=()=>{c.style.clipPath='inset(0 '+(100-node.value)+'% 0 0)'};node.oninput()}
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
function page(html,c=''){root.innerHTML='<div class="page '+c+'">'+html+'</div>'}
function explore(){
 const spots=[[25,40],[46,40],[68,44],[61,51],[37,47]]
 const hits=spots.map(([x,y],i)=>`<a aria-label="${parts[i]}" href="#part/${i}" style="left:${x}%;top:${y}%"></a>`).join('')
 const layers=['Original','Weighted','Skeletal','Before and after','Pre-intervention']
 page(nav(link('','Home')+link('renders','Renders')+link('drawings','Drawings')+link('systems/0','Systems'),
 `<div class="roll"><div class="folio">${pic('scroll.svg?v=review3','Southwest isometric of Casa Americana')}<div class="targets">${hits}</div></div></div>
 <div class="pair" hidden>${cv(5)}${cv(0)}${compare}</div>`)+
 '<footer><div class="modes">'+layers.map((x,i)=>btn('mode'+i,x)).join('')+'</div><div class="tools">'+zoomTools+'<a id="originalPDF" target="_blank" rel="noopener">PDF</a></div><div class="places">'+tabs(parts,'part')+'</div></footer>','explore')
 const roll=$('.roll'),folio=$('.folio'),img=$('.folio img'),pair=$('.pair')
 let z=1,selected=0
 function focus(zoom,center=false){
  const x=(roll.scrollLeft+roll.clientWidth/2)/folio.offsetWidth,y=(roll.scrollTop+roll.clientHeight/2)/folio.offsetHeight
  z=Math.min(6,Math.max(1,zoom));folio.style.width=z*100+'%'
  roll.scrollLeft=(center?.5:x)*folio.offsetWidth-roll.clientWidth/2
  roll.scrollTop=(center?.455:y)*folio.offsetHeight-roll.clientHeight/2
 }
 function mode(i){
  selected=i;roll.hidden=i>=3;pair.hidden=i<3
  all('.modes button').forEach((b,n)=>b.setAttribute('aria-pressed',i===n))
  $('.tools').hidden=i>=3
  if(i>=3){const [a,b]=all('.pair canvas');a.hidden=$('.pair label').hidden=i===4;if(i===3){draw(a);split($('.pair input'),b)}else b.style.clipPath='none';draw(b)}
  else{
   $('#originalPDF').href='art/'+[10,8,9][i]+'.pdf?v=review3'
   const file='art/'+['scroll','weighted','skeletal'][i]+'.svg?v=review3'
   if(img.getAttribute('src')!==file){img.src=file}
   focus(z)
  }
 }
 all('.modes button').forEach((b,i)=>b.onclick=()=>mode(i))
 $('#fit').onclick=()=>focus(1,true);$('#plus').onclick=()=>focus(z*1.4);$('#minus').onclick=()=>focus(z/1.4)
 let drag
 roll.onpointerdown=e=>{if(e.pointerType==='mouse')drag=[roll.scrollLeft+e.clientX,roll.scrollTop+e.clientY,e.clientX,e.clientY]}
 roll.onpointermove=e=>{if(drag&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])>4){roll.setPointerCapture(e.pointerId);roll.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)}}
 roll.onpointerup=roll.onpointercancel=()=>drag=null
 refresh=()=>mode(selected);mode(0);roll.scrollTop=0
 onkey=k=>{if(k==='Home'||k==='End')roll.scrollTo({top:k==='Home'?0:roll.scrollHeight,behavior:reduce?'instant':'smooth'});if(k==='ArrowDown'||k==='ArrowUp')roll.scrollBy({top:roll.clientHeight*(k==='ArrowUp'?-.55:.55),behavior:'smooth'})}
}
function drawings(){
 page(nav(modelLink+word(9),'<div class="stage">'+cv(5,{paper:true})+'</div>')+'<footer>'+tabs(sheets,'sheet')+'</footer>')
 const canvas=$('canvas');canvas.className='wide'
 let angle=0,start,zoom=1
 refresh=()=>draw(canvas,{angle,zoom,moving:start!=null});canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(5,Math.max(.6,zoom*Math.exp(-e.deltaY*.002)));refresh()};canvas.ondblclick=()=>{angle=0;zoom=1;refresh()}
 canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start==null)return;angle+=(e.clientX-start)*.008;start=e.clientX;refresh()}
 canvas.onpointerup=canvas.onpointercancel=()=>{start=null;refresh()}
 let time=performance.now()
 function rotate(t){if(start!=null)return;const u=Math.min(1,(t-time)/1700);angle=-.22*(1-u)**2;draw(canvas,{angle,zoom,moving:u<1});if(u<1)turn=requestAnimationFrame(rotate)}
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
 const key=document.createElement('button')
 key.className='locator'
 key.setAttribute('aria-label','Show '+systems[i]+' in building')
 key.setAttribute('aria-expanded','false')
 key.innerHTML=cv(5,{paper:true,locator:i})
 host.append(key)
 const model=key.firstChild
 function toggle(){
  const open=key.classList.toggle('expanded')
  key.setAttribute('aria-expanded',String(open))
  draw(model)
 }
 key.onclick=toggle
 draw(model)
}
function assembly(i){
 page(nav(modelLink+tabs(systems,'systems',i),'<div class="system">'+pic('f'+(i*6)+'.svg',systems[i])+'<img class="fitted motion" alt="" hidden></div>')+'<footer>'+btn('prev','Previous')+btn('play','Explore assembly')+'<input type="range" aria-label="Assembly step" min="0" max="80" value="80"><output>6. of 6</output>'+btn('next','Next')+'</footer>')
 const [base,over]=all('.system img')
 locateSystem($('.system'),i)
 let pos=80,running=false
 function paint(){
  clearTimeout(timer)
  const f=i*6+Math.floor(pos/16),k=pos%16,animated=[1,2,3,4,6,7,8,9].includes(f)
  if(base.dataset.i!=f){base.src=drawingURL('f'+f+'.svg');base.dataset.i=f}
  over.hidden=!k
  if(k){over.src=drawingURL((animated?'m'+f+'-'+k:'f'+(f+1))+'.svg');over.style.clipPath=animated?'none':'inset('+(100-k*6.25)+'% 0 0)'}
  $('input').value=pos
  if(pos===80)running=false
  $('#play').textContent=running?'Pause':pos===80?'Explore assembly':'Play'
  $('output').textContent=(Math.floor(pos/16)+1)+'. of 6'
  if(running)timer=setTimeout(()=>{pos=reduce?Math.min(80,(Math.floor(pos/16)+1)*16):pos+1;paint()},k?86:1650)
 }
 function jump(p){running=false;pos=Math.max(0,Math.min(80,p));paint()}
 $('#play').onclick=()=>{if(pos===80)pos=0;running=!running;paint()}
 $('#prev').onclick=()=>jump(Math.ceil(pos/16)*16-16);$('#next').onclick=()=>jump(pos===80?0:Math.floor(pos/16)*16+16)
 $('input').oninput=e=>jump(+e.target.value);paint()
 onkey=k=>{if(k==='ArrowRight')$('#next').click();if(k==='ArrowLeft')$('#prev').click()}
}
const sources=['Mariano Garrigues legacy<br>COAM','Mariano Garrigues legacy<br>COAM','Øyvind Holmstad<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>','M a n u e l<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>','Córdoba<br>Project reference collection']
const descriptions=['Chancery entrance court and seal','Chancery tower façade','Alhambra celosía','Madrid balconies','The crossing ribs at Córdoba']
function photo(i,other){
 const block=`<figure class="photo">${pic('p'+i+'.jpg',descriptions[i])}<figcaption class="credit">${sources[i]}</figcaption></figure>`
 return other?'<div class="photoPair">'+block+'<div class="other">'+other+'</div></div>':'<div class="media single">'+block+'</div>'
}
const sceneStop=(h,body,caption)=>'<section>'+(h===4?'':word(h))+body+'<p>'+caption+'</p></section>'
const board=(file,alt)=>'<div class="big">'+pic(file,alt)+'</div>'
function narrate(){
 const local=window.archivePreview===true
 const sert=kind=>'<div class="media single"><figure class="photo">'+pic('sert-'+kind+'.png','Baghdad embassy, '+kind)+'<figcaption class="credit">Josep Lluís Sert · U.S. Embassy, Baghdad</figcaption></figure></div>'
 const stops=[
 '<section class="initial"></section>',
 sceneStop(2,photo(0),'This is the U.S. Embassy in Madrid, finished in 1955. Beside the chancery, the Casa Americana opened a library, an exhibition room and a screening room to the city.'),
 sceneStop(2,photo(1),'Then the public rooms closed, and the embassy turned inward. My project, Reviving Casa Americana, gives those rooms back to Madrid.'),
 sceneStop(3,sert('drawing'),'In the 1950s, the United States built embassies as cultural diplomacy. In 1955 it commissioned Josep Lluís Sert, a Catalan architect in exile, to design its embassy in Baghdad.'),
 sceneStop(3,sert('photo'),'Baghdad got folded roofs, screens and shade. Madrid got a flat-roofed slab. I want to recover the diplomatic intention behind those public rooms.'),
 ...['I keep the two west buildings and their historic façades.','The historic garden and the west buildings keep their original levels.','The gallery stands on stone stilts over a sunken court. Its bays follow the rhythm of the chancery tower.','Stairs and bridges connect the hall, the library and the gallery.','One roof system lands on all three.'].map((text,i)=>sceneStop(4,'',text)),
 sceneStop(4,compare,'The west façades keep their openings. The tower’s stone lay governs every new stone. Where I cut, I cut at a joint.'),
 sceneStop(5,'','The stone joints continue from the wall onto the roof. The roof is the façade, folded.'),
 sceneStop(5,'','The ribs bear on beams, the beams on struts, and the struts on columns.'),
 sceneStop(5,local?photo(4,cv(5,{paper:true,under:true})):'','I looked to the crossing ribs at Córdoba. Each stone panel above can be lifted out and replaced.'),
 sceneStop(6,board('f0.svg','Key the column'),'Outside, the stone reads as one continuous lay. Inside the library, the columns extend inward to become bookshelves.'),
 sceneStop(6,board('f5.svg','Roof joint in the west loggia'),''),
 sceneStop(7,photo(3,pic('detail-f8.svg','Glass pivot open')),'The glass opens at door height, like a Madrid balcony.'),
 sceneStop(8,photo(2,pic('detail-f10.svg','Mesh and glass open')),'The steel lattice pivots with the glass. I use the celosía for shade, privacy and air.'),
 sceneStop(8,board('f11.svg','Balcony in the west façade'),''),
 sceneStop(11,board('f17.svg','Gallery rail network in the ancillary building'),''),
 sceneStop(9,board('3.svg','Level One'),'The plan shows the three buildings as one public floor.'),
 sceneStop(9,board('7.svg','Section Perspective'),'The section shows the sunken court, the stilts and the roof bearing on its columns.'),
 sceneStop(10,'','The embassy today is a building you look at through a fence. This is a building you walk into, read in, and sit in a lecture.'),
 sceneStop(10,'','That is the project. A public house, returned.<a class="end" href="#explore">Explore project further</a>')]
 root.innerHTML='<article class="story"><div class="run"><div class="pin"><div class="paper"><div class="window">'+pic('iso.svg?v=review3','Casa Americana')+'<div class="inside">'+cv(5)+cv(0)+'</div></div></div>'+stops.join('')+'<a class="storyNav" href="#">Home</a></div></div></article>'
 const container=$('.story'),pages=all('section'),[live,before]=all('.inside canvas'),range=$('input'),paper=$('.paper'),iso=$('.window img')
 const starts=[0,10,28,45,68,90,99,108,117,126,135,170,184,198,210,218,224,233,240,245,250,263,275,290]
 const lastStop=stops.length-1
 $('.run').style.height=stops.length*100+'dvh'
 split(range,before)
 for(const [i,n] of [[14,'systems/0'],[15,'systems/0'],[18,'systems/1'],[19,'systems/2'],[20,'sheet/3'],[21,'sheet/7']]){
  const big=pages[i].querySelector('.big')
  big.innerHTML=link(n,big.innerHTML)
  if(n.startsWith('systems')){
   big.classList.add('technical')
   locateSystem(big,Number(n.slice(-1)))
  }
 }
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 let lastPaint,lastMotion
 let cur=0,raf=0,last=0,auto=null,flight=null,cache=''
 function paint(s,moving){
  const wave=(a,b)=>ease((s-a)/(b-a))
  function show(el,amount){
   el.style.visibility=amount>0?'visible':'hidden'
   el.inert=amount<.5
  }
  const start=1-wave(0,.68),end=wave(22.15,23)
  const edge=start+end
  const w=container.clientWidth,h=container.clientHeight
  const pw=w+(Math.min(w,2*h*1920/3350)-w)*edge
  const ph=pw*3350/1920
  paper.style.width=pw+'px'
  paper.style.left=(w-pw)/2+'px'
  paper.style.top=((h/2-.455*ph)*(1-edge)+(h-ph)*end)+'px'
  const pull=wave(12.95,13.87)*(1-wave(20,21))
  const inner=live.parentElement
  inner.style.width=(88+12*pull)+'%';inner.style.left=(6-6*pull)+'%';inner.style.height=(Math.min(innerHeight*.80,innerWidth*.80)*(1-pull)+innerHeight*pull)+'px'
  $('.window').style.backgroundColor=pull>.72?'#231f20':''
  const opening=wave(.53,1),closing=wave(22,22.55)
  show(iso,1-opening+closing)
  iso.style.clipPath='inset('+100*(closing?1-closing:0)+'% 0 '+100*(closing?0:opening)+'% 0)'
  const enter=wave(4,5),column=wave(13.68,14),returning=wave(21,22)
  show(live,enter-column+returning-closing)
  inner.style.clipPath='inset('+(100*(1-enter))+'% 0 '+100*closing+'% 0)'
  show(before,s>9.5&&s<10.5?1:0)
  const cutoff=s<10?wave(9.5,10):1-wave(10,10.5)
  before.style.clipPath='inset(0 '+(100-range.value)+'% '+(100*(1-cutoff))+'% 0)'
  if(live.style.visibility==='visible')draw(live,{progress:s>=21?s-3:s,moving})
  if(before.style.visibility==='visible'&&cache!==innerWidth+':'+innerHeight+moving){draw(before,{moving});cache=innerWidth+':'+innerHeight+moving}
  pages.forEach((p,i)=>{
   const incoming=i===14?column:i===1?wave(.53,1):wave(i-1,i)
   const outgoing=i===13?column:i===0?opening:wave(i,i+1)
   const val=incoming-outgoing
   show(p,val)
   if(val<=0)return
   p.style.clipPath='inset('+(100*(1-incoming))+'% 0 '+(100*outgoing)+'% 0)'
   const photo=p.querySelector('.photo img')
   if(photo&&!reduce)photo.style.transform='scale('+(1+.05*(s-i))+')'
   const c=p.querySelector('.other canvas');if(c&&!c.dataset.painted){draw(c);c.dataset.painted=1}
  })
  if(s>=15&&s<=18){
   const n=Math.min(64,Math.max(0,Math.round((s-15)*32))),f=6+Math.floor(n/16),k=n%16
   const img=pages[s<16.5?16:17].querySelector('.other img')
   const file=drawingURL('detail-'+(k?'m'+f+'-'+k:'f'+f)+'.svg')
   if(img.getAttribute('src')!==file)img.src=file
  }
 }
 function frame(t){
  raf=0;if(!container.isConnected)return
  const h=container.clientHeight
  if(auto!==null){
   const sec=(t-auto)/1000,i=starts.filter(n=>n<=sec).length-1
   if(i>=lastStop){auto=null;container.scrollTop=lastStop*h}
   else container.scrollTop=h*(i+ease((sec-starts[i+1]+3)/3))
   if(i===10){range.value=95-90*ease((sec-starts[i])/18);range.oninput()}
  }else if(flight){
   const u=(t-flight.start)/flight.duration
   container.scrollTop=h*(flight.from+(flight.to-flight.from)*ease(u));if(u>=1)flight=null
  }
  const goal=Math.min(lastStop,Math.max(0,container.scrollTop/h))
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
  if(reduce||!dir)container.scrollTop=to*container.clientHeight
  else flight={from:cur,to,start:performance.now(),duration:Math.min(cur,to)>=12&&Math.min(cur,to)<14?2400:1250}
  refresh()
 }
 paint(0,false);ready()
}
function renders(i){
 const views=['West','Southwest','Court','Roof','Underside']
 page(nav(modelLink+word(12),'<div class="stage">'+cv(5,{paper:true,angle:[-.78,0,1.85,.1,.23][i],top:[-.54,0,-.37,.89,0][i],under:i===4})+'</div>')+'<footer>Rhino studies '+tabs(views,'renders',i)+'</footer>')
 const c=$('canvas');c.className='wide';refresh=()=>draw(c);refresh()
}
function route(){
 dispose();dispose=()=>{}
 clearTimeout(timer);cancelAnimationFrame(turn);io?.disconnect()
 refresh=()=>{};onkey=()=>{};version++
 let [name,s,v]=location.hash.slice(1).split('/'),i=Number(s)||0
 if(name==='narrate')narrate()
 else if(name==='explore')explore()
 else if(name==='drawings')drawings()
 else if(name==='systems')assembly(systems[i]?i:0)
 else if(name==='renders')renders(parts[i]?i:0)
 else if(name==='part')sheet(0,parts[i]?i:0,[0,1,2].includes(+v)?+v:0)
 else if(name==='sheet')sheet(sheets[i]?i:0)
 else root.innerHTML='<div class="choice">'+link('explore',word(0))+link('narrate',word(1))+'</div>'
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

