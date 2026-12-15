const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const root=$('#app'),entry=root.innerHTML,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const parts=['Anc 1','West 1','West 2','Courtyard South','Courtyard West']
const sheets=['Site Plan','West Elevation','North Elevation','Level One','Level One RCP','Level Two','Level Two RCP','Section Perspective']
const systems=['1. Roof Joint','2. Balcony','3. Gallery']
const headings=['Explore','Narrate','History','Preservation Diplomacy','The Scroll','One Roof','The Column','The Balcony','The Screen','Drawings','Casa Americana','Systems','Renders']
const word=i=>`<h1 class="word w${i}" aria-label="${headings[i]}"></h1>`
const link=(to,t)=>`<a href="#${to}">${t}</a>`
const btn=(id,t)=>`<button id="${id}">${t}</button>`
const nav=(a,b)=>`<nav>${a}</nav><div class="area">${b}</div>`
const modelLink=link('explore','Back to model')
const tabs=(items,path,i)=>items.map((x,j)=>`<a href="#${path}/${j}" ${j===i?'aria-current="page"':''}>${x}</a>`).join('')
const compare='<label class="compare">Before <input aria-label="Before and after" type="range" min="0" max="100" value="50"> After</label>'
const zoomTools=btn('minus','−')+btn('fit','Fit')+btn('plus','+')
const pic=(file,alt)=>`<img draggable="false" class="fitted" alt="${alt}" src="art/${file}">`
const scroll=(body='',cl='')=>`<div class="scroll ${cl}"><div class="viewport">${body}</div></div>`
const cv=(step=5,options={})=>`<canvas data-options='${JSON.stringify({step,...options})}' aria-label="Casa Americana, Rhino axonometric"></canvas>`
const load=src=>new Promise((yes,no)=>{const e=document.createElement('script');e.src=src;e.onload=yes;e.onerror=no;document.head.append(e)})
let renderReady,version=0,io,timer,turn,refresh=()=>{},onkey=()=>{}
function ready(){return renderReady??=Promise.all([load('lib/three.classic.js'),load('art/model.js')]).then(()=>load('projection.js'))}
function draw(c,o={}){if(!c)return;const opts=Object.assign(JSON.parse(c.dataset.options||'{}'),o);ready().then(()=>{if(c.isConnected)project(c,opts)})}
function split(node,c){node.oninput=()=>{c.style.clipPath='inset(0 '+(100-node.value)+'% 0 0)'};node.oninput()}
function pan(node,el,z=1,x=0,y=0){
 let down,dist=0
 function update(){
  z=Math.max(1,Math.min(12,z))
  x=Math.max((1-z)*node.clientWidth/2,Math.min((z-1)*node.clientWidth/2,x))
  y=Math.max((1-z)*node.clientHeight/2,Math.min((z-1)*node.clientHeight/2,y))
  el.style.transformOrigin='center';el.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
 }
 node.onwheel=e=>{e.preventDefault();z*=Math.exp(-e.deltaY*.002);update()}
 node.onpointerdown=e=>{down=[e.clientX-x,e.clientY-y];dist=0}
 node.onpointermove=e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];dist+=Math.abs(dx-x)+Math.abs(dy-y);if(dist>5)node.setPointerCapture(e.pointerId);x=dx;y=dy;update()}
 node.onpointerup=node.onpointercancel=()=>down=null
 node.ondblclick=()=>{z=z>1?1:2.5;update()}
 $('#plus').onclick=()=>{z*=1.35;update()};$('#minus').onclick=()=>{z/=1.35;update()};$('#fit').onclick=()=>{z=1;update()}
 update()
}
function page(html,c=''){root.innerHTML='<div class="page '+c+'">'+html+'</div>'}
function explore(){
 const spots=[[19,49],[41,46],[61,55],[76,53],[39,57]]
 const hits=spots.map(([x,y],i)=>`<button aria-label="${parts[i]}" style="left:${x}%;top:${y}%" onclick="location.hash='part/${i}/0'"></button>`).join('')
 const body=scroll('<div class="live">'+cv(5)+cv(0)+hits+'</div>','unroll')
 page(nav(link('renders','Renders')+link('drawings','Drawings')+link('systems/0','Systems')+link('narrate','Narrate'),
 '<div class="stack left">'+btn('bones','Skeletal')+btn('default','Default')+btn('before','Pre-intervention')+btn('compare','Before and after')+'</div>'+body+'<div class="stack right">'+tabs(parts,'part')+'</div>')+'<footer>'+link('','Home')+'<div class="tools">'+zoomTools+'</div><div id="range"></div></footer>','explore')
 const [after,before]=all('canvas')
 let current='default'
 function mode(m){
  current=m
  all('.left button').forEach(b=>b.setAttribute('aria-pressed',b.id===m))
  $('#range').innerHTML=m==='compare'?compare:''
  before.style.display=['compare','before'].includes(m)?'block':'none'
  after.style.display=m==='before'?'none':'block';before.style.clipPath=''
  if(m!=='before')draw(after,{structure:m==='bones'})
  if(m==='compare'||m==='before')draw(before)
  if(m==='compare')split($('input'),before)
 }
 all('.left button').forEach(b=>b.onclick=()=>mode(b.id))
 mode(current);refresh=()=>mode(current)
 pan($('.viewport'),$('.live'))
}
function drawings(){
 page(nav(modelLink+word(9),'<div class="stage">'+cv(5,{structure:true,paper:true})+'</div>')+'<footer>'+tabs(sheets,'sheet')+'</footer>')
 const canvas=$('canvas');canvas.className='wide'
 let angle=0,start
 refresh=()=>draw(canvas,{angle})
 canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start==null)return;angle+=(e.clientX-start)*.008;start=e.clientX;refresh()}
 canvas.onpointerup=canvas.onpointercancel=()=>start=null
 let time=performance.now()
 function rotate(t){if(start!=null)return;const u=Math.min(1,(t-time)/1700);angle=-.8*(1-u)**2;refresh();if(u<1)turn=requestAnimationFrame(rotate)}
 ready().then(()=>{if(!canvas.isConnected)return;time=performance.now();if(reduce)refresh();else turn=requestAnimationFrame(rotate)})
}
function sheet(i,part=-1,view=0){
 const names=['Section Perspective','Plan','Elevation'],isPart=part>=0
 const which=isPart?[7,3,part===3?2:1][view]:i
 const next=isPart?'part/'+part+'/'+((view+1)%3):'sheet/'+((i+1)%8)
 page(nav(modelLink+(isPart?parts[part]+' '+names.map((n,v)=>link('part/'+part+'/'+v,n)).join(''):link('drawings','Drawings')+sheets[i]),'<div class="stage">'+pic(which+'.png',sheets[which])+'</div>')+'<footer>'+zoomTools+link(next,isPart?'Next view':'Next drawing')+'</footer>')
 const img=$('.stage img'),stage=$('.stage')
 if(which!==7)stage.classList.add('sheet')
 const points=[[[.85,.51],[.375,.22],[.278,.682]],[[.57,.48],[.46,.42],[.44,.68]],[[.27,.45],[.412,.714],[.65,.68]],[[.72,.52],[.51,.575],[.52,.69]],[[.49,.49],[.365,.477],[.53,.68]]]
 function fit(){
  if(!isPart){pan(stage,img);return}
  const [x,y]=points[part][view],z=[3,3.25,3.4][view],w=Math.min(stage.clientWidth,stage.clientHeight*img.naturalWidth/img.naturalHeight),h=w*img.naturalHeight/img.naturalWidth
  pan(stage,img,z,(.5-x)*w*z,(.5-y)*h*z)
 }
 img.onload=fit;if(img.complete)fit();refresh=fit
 onkey=k=>{if(k==='ArrowRight')location.hash=next}
}
function assembly(i){
 page(nav(modelLink+tabs(systems,'systems',i),'<div class="system">'+pic('f'+(i*6+5)+'.svg',systems[i])+'<img class="fitted motion" alt="" hidden></div>')+'<footer>'+btn('prev','Previous')+btn('play','Explore assembly')+'<input type="range" aria-label="Assembly step" min="0" max="80" value="80"><output>6. of 6</output>'+btn('next','Next')+'</footer>')
 const [base,over]=all('.system img')
 let pos=80,running=false
 function paint(){
  clearTimeout(timer)
  const f=i*6+Math.floor(pos/16),k=pos%16,animated=[1,2,3,4,6,7,8,9].includes(f)
  if(base.dataset.i!=f){base.src='art/f'+f+'.svg';base.dataset.i=f}
  over.hidden=!k
  if(k){over.src='art/'+(animated?'m'+f+'-'+k:'f'+(f+1))+'.svg';over.style.opacity=animated?1:k/16}
  $('input').value=pos
  if(pos===80)running=false
  $('#play').textContent=running?'Pause':pos===80?'Explore assembly':'Play'
  $('output').textContent=(Math.floor(pos/16)+1)+'. of 6'
  if(running)timer=setTimeout(()=>{pos=reduce?Math.min(80,(Math.floor(pos/16)+1)*16):pos+1;paint()},k?86:1650)
 }
 function jump(p){running=false;pos=Math.max(0,Math.min(80,p));paint()}
 $('#play').onclick=()=>{if(pos===80)pos=0;running=!running;paint()}
 $('#prev').onclick=()=>jump(Math.ceil(pos/16)*16-16);$('#next').onclick=()=>jump(pos===80?0:Math.floor(pos/16)*16+16)
 $('input').oninput=e=>jump(+e.target.value)
 onkey=k=>{if(k==='ArrowRight')$('#next').click();if(k==='ArrowLeft')$('#prev').click()}
}
const sources=['Mariano Garrigues legacy<br>COAM','Mariano Garrigues legacy<br>COAM','Øyvind Holmstad<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>','M a n u e l<br>Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>','Córdoba<br>Project reference collection']
const descriptions=['Chancery entrance court and seal','Chancery tower façade','Alhambra celosía','Madrid balconies','The crossing ribs at Córdoba']
function photo(i,other){
 const block=`<figure class="photo">${pic('p'+i+'.jpg',descriptions[i])}<figcaption class="credit">${sources[i]}</figcaption></figure>`
 return other?'<div class="photoPair">'+block+'<div class="other">'+other+'</div></div>':'<div class="media single">'+block+'</div>'
}
const sceneStop=(h,body,caption)=>'<section>'+word(h)+body+'<p>'+caption+'</p></section>'
const build=(n,more='')=>'<div class="movement">'+scroll(cv(n)+more)+(more?compare:'')+'</div>'
const board=(file,alt)=>'<div class="big">'+pic(file,alt)+'</div>'
const framed=o=>'<div class="frame"><div class="media">'+cv(5,{paper:true,...o})+'</div></div>'
function narrate(){
 const local=window.archivePreview===true
 const stops=[
 '<section class="initial">'+scroll()+'</section>',
 sceneStop(2,local?photo(0):framed({step:0}),'This is the U.S. Embassy in Madrid, finished in 1955. Beside the chancery, the Casa Americana opened a library, an exhibition room and a screening room to the city.'),
 sceneStop(2,local?photo(1):'<div class="record"><a href="https://opac.hsp.org/Record/marc-212162" target="_blank" rel="noopener">Casa Americana<br>Biblioteca Nacional, Madrid<br>1955</a><small>Historical Society of Pennsylvania</small></div>','Then the public rooms closed, and the embassy turned inward. My project, Reviving Casa Americana, gives those rooms back to Madrid.'),
 sceneStop(3,framed({step:0}),'In the 1950s, the United States built embassies as cultural diplomacy. In 1955 it commissioned Josep Lluís Sert, a Catalan architect in exile, to design its embassy in Baghdad.'),
 sceneStop(3,framed({lift:.001}),'Baghdad got folded roofs, screens and shade. Madrid got a flat-roofed slab. I want to recover the diplomatic intention behind those public rooms.'),
 ...['I keep the two west buildings and their historic façades.','The ground comes up to meet them, returning the garden and the buildings to their original levels.','The gallery stands on stone stilts over a sunken court. Its bays follow the rhythm of the chancery tower.','Stairs and bridges connect the hall, the library and the gallery.','One roof system lands on all three.'].map((text,i)=>sceneStop(4,build(i+1),text)),
 sceneStop(4,build(5,cv(0)),'The west façades keep their openings. The tower’s stone lay governs every new stone. Where I cut, I cut at a joint.'),
 sceneStop(5,framed({lift:.25}),'The stone joints continue from the wall onto the roof. The roof is the façade, folded.'),
 sceneStop(5,framed({lift:1}),'The ribs bear on beams, the beams on struts, and the struts on columns.'),
 sceneStop(5,local?photo(4,cv(5,{paper:true,under:true})):framed({under:true}),'I looked to the crossing ribs at Córdoba. Each stone panel above can be lifted out and replaced.'),
 sceneStop(6,board('f0.svg','Key the column'),'Outside, the stone reads as one continuous lay. Inside the library, the columns extend inward to become bookshelves.'),
 sceneStop(7,photo(3,pic('f8.svg','Glass pivot open')),'The glass opens at door height, like a Madrid balcony.'),
 sceneStop(8,photo(2,pic('f10.svg','Mesh and glass open')),'The steel lattice pivots with the glass. I use the celosía for shade, privacy and air.'),
 sceneStop(9,board('3.png','Level One'),'The plan shows the three buildings as one public floor.'),
 sceneStop(9,board('7.png','Section Perspective'),'The section shows the sunken court, the stilts and the roof bearing on its columns.'),
 sceneStop(10,framed({angle:-.58,zoom:1.3}),'The embassy today is a building you look at through a fence. This is a building you walk into, read in, and sit in a lecture.'),
 sceneStop(10,scroll(cv(5)),'That is the project. A public house, returned.<a class="end" href="#explore">Explore project further</a>')]
 root.innerHTML='<article class="story">'+stops.join('')+'</article><a class="storyNav" href="#explore" hidden>Explore</a>'
 const container=$('.story'),pages=all('section');pages.forEach(p=>{if(p.querySelector('.scroll')&&!p.classList.contains('initial'))p.classList.add('scrollStop')})
 split($('input'),$('.movement canvas+canvas'))
 function show(p){p.querySelectorAll('canvas').forEach(c=>draw(c))}
 const starts=[0,10,28,45,68,90,99,108,117,126,135,170,184,198,210,224,237,250,263,275,290]
 let clockStart=null,active=-1
 function stop(){clearTimeout(timer);clockStart=null}
 function play(){
  if(clockStart===null)return
  const elapsed=(performance.now()-clockStart)/1000
  const i=starts.filter(t=>t<=elapsed).length-1
  pages[i].scrollIntoView({behavior:reduce?'instant':'smooth'})
  if(i===starts.length-1)return stop()
  timer=setTimeout(play,Math.max(20,(starts[i+1]-elapsed)*1000+5))
 }
 container.addEventListener('wheel',stop,{passive:true})
 container.addEventListener('touchstart',stop,{passive:true})
 function rest(){
  const index=Math.round(container.scrollTop/container.clientHeight)
  if(active===index||Math.abs(container.scrollTop/container.clientHeight-index)>.09)return
  active=index
  const section=pages[index],c=section.querySelector('canvas')
  if(reduce)return
  const sheet=section.querySelector('.big img')
  if(sheet)sheet.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:720})
  if(index===10&&clockStart!==null){
   const input=section.querySelector('input'),start=performance.now()
   const run=now=>{if(index!==active||clockStart===null)return;const t=Math.min(1,(now-start)/8000);input.value=95-90*t;input.oninput();if(t<1)requestAnimationFrame(run)}
   input.onpointerdown=stop;requestAnimationFrame(run)
  }
  if(!c||![6,7,8,9,11,12].includes(index))return
  ready().then(()=>{
   const start=performance.now(),base=JSON.parse(c.dataset.options)
   function animate(now){
    if(!c.isConnected||active!==index)return
    const t=Math.min(1,(now-start)/1150),k=(1-t)**3
    draw(c,index<10?{arrive:k*(index===6?-2:3)}:{lift:base.lift*(1-k)+(index===12?.25:.001)*k})
    if(t<1)requestAnimationFrame(animate)
   }
   requestAnimationFrame(animate)
  })
 }
 io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)show(e.target)}),{root:container,rootMargin:'60% 0px'})
 pages.forEach(p=>io.observe(p))
 container.onscroll=()=>{$('.storyNav').hidden=container.scrollTop<innerHeight*.55;rest()}
 refresh=()=>pages.forEach(p=>{if(Math.abs(p.getBoundingClientRect().top)<innerHeight*1.4)show(p)})
 onkey=k=>{
  if(k.toLowerCase()==='t'){
   if(clockStart!==null)return stop()
   clockStart=performance.now()-1000*starts[Math.round(container.scrollTop/container.clientHeight)];play();return
  }
  stop()
  const dir=['ArrowDown','ArrowRight','PageDown',' '].includes(k)?1:['ArrowUp','ArrowLeft','PageUp'].includes(k)?-1:0
  if(dir)container.scrollBy({top:dir*container.clientHeight,behavior:reduce?'instant':'smooth'})
  if(k==='Home'||k==='End')container.scrollTop=k==='Home'?0:container.scrollHeight
 }
}
function renders(i){
 const views=['West','Southwest','Court','Roof','Underside']
 page(nav(modelLink+word(12),'<div class="stage">'+cv(5,{paper:true,angle:[-.78,0,1.85,.1,.23][i],top:[-.54,0,-.37,.89,0][i],under:i===4})+'</div>')+'<footer>Rhino studies '+tabs(views,'renders',i)+'</footer>')
 const c=$('canvas');c.className='wide';refresh=()=>draw(c);refresh()
}
function route(){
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
 else root.innerHTML=entry
}
window.onresize=()=>refresh()
window.onhashchange=route
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]'),sc=$('.explore .scroll')
 if(!a||!sc||reduce||e.metaKey||e.ctrlKey)return
 e.preventDefault();sc.classList.add('exiting')
 const r=version
 setTimeout(()=>{if(version===r)location.href=a.href},470)
})
document.onkeydown=e=>{
 if(e.key==='Escape'){location.hash=location.hash==='#explore'?'':'explore';return}
 if(e.target.tagName==='INPUT'||e.key===' '&&e.target.tagName==='BUTTON')return
 if($('.story')&&['ArrowUp','ArrowDown','PageDown','PageUp',' '].includes(e.key))e.preventDefault()
 onkey(e.key)
}
route()
