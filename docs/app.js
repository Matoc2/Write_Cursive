const $=id=>document.getElementById(id)
const icons={
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
pen:'M3 21L6 9 15 4 20 9 15 18Z M3 21L11 13 M17 2L22 7 M12 12h.1',
edit:'M4 20l1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19z M15 5l4 4 M13 21h8',
reset:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
loop:'M16 2l4 4-4 4 M20 6H8Q3 6 3 12 M8 22l-4-4 4-4 M4 18h12q5 0 5-6',
undo:'M9 5l-6 6 6 6 M3 11h11q7 0 7 8',
erase:'M10 20H7L2 15 15 2l7 7-11 11H21 M8 9l8 8',
play:'M6 4L20 12 6 20Z',pause:'M6 4h4v16H6z M15 4h4v16h-4z'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const word=$('word'),demo=$('demo'),practice=$('practice'),play=$('play'),seek=$('seek')
const pad=$('pad')
$('wordForm').onsubmit=e=>e.preventDefault()
$('openHelp').onclick=()=>$('help').showModal()
$('closeHelp').onclick=()=>$('help').close()
const pen=`<g id="nib" pointer-events="none"><g transform="rotate(38)"><defs>
<linearGradient id="barrel"><stop stop-color="#36111b"/><stop offset=".32" stop-color="#94384b"/><stop offset=".48" stop-color="#bf6471"/><stop offset=".6" stop-color="#812235"/><stop offset="1" stop-color="#34121b"/></linearGradient>
<linearGradient id="gold"><stop stop-color="#af7430"/><stop offset=".48" stop-color="#ffe5a2"/><stop offset="1" stop-color="#a46726"/></linearGradient></defs>
<path fill="url(#gold)" stroke="#865425" stroke-width=".6" d="M0 0L-7-15 -5-23H5L7-15Z"/><path stroke="#47241a" d="M0 0V-12"/><circle cy="-12" r="1.5" fill="#4e3425"/>
<rect x="-7" y="-84" width="14" height="62" rx="5" fill="url(#barrel)"/><rect x="-8" y="-80" width="16" height="44" rx="3" fill="url(#barrel)"/>
<path stroke="url(#gold)" stroke-width="3" d="M-8-37H8 M-7-23H7 M-8-76H8"/><rect x="2" y="-77" width="2.6" height="26" rx="1" fill="url(#gold)"/></g></g>`
let current='',parts=[],total,position=1,running=false,last=0,scale,origin,topY,active=null

function stop(){
  running=false
  play.innerHTML=icon('play')+'再生'
}
// 単語を各画の開始位置・長さ・ペン移動距離に分解する。

function strokeOrder(word){
  const ordered=[],marks=[]
  let x=0,index=0
  for(const c of word){
    if(/[A-Z]/.test(c) && marks.length) ordered.push(...marks.splice(0))
    const [advance,...paths]=letters[c]
    index++
    paths.forEach((d,j)=>{
      const queue=j && 'itj'.includes(c) ? marks : ordered
      queue.push({c,d,j,x,index,advance})
    })
    x+=advance
  }
  return ordered.concat(marks)
}

function render(){
  const width=demo.parentElement.parentElement.clientWidth,h=demo.clientHeight
  const size=Array.from(current,c=>letters[c][0]).reduce((a,b)=>a+b,0)
  scale=Math.min(h/129,Math.max(1,(width-105)/(size+35)))
  const w=Math.max(width,Math.ceil((size+35)*scale+105))
  origin=(w-size*scale)/2-12*scale
  topY=(h-124*scale)/2
  let lines=''
  for(let y of [8,44,80,116]){
    const yy=topY+y*scale
    lines+='<path stroke="'+(y===80?'#90a7ba':'#c6d4df')+'" stroke-width="'+(y===80?1.4:1)+'" stroke-dasharray="'+(y===44?'7 6':'none')+'" d="M0 '+yy+'H'+w+'"/>'
  }
  lines+='<path stroke="#e9bdbb" d="M'+(width<600?22:49)+' 0v'+h+'"/>'
  for(const s of [demo,practice]){
    s.parentElement.style.width=w+'px'
    s.innerHTML=lines
  }
  const transform='translate('+origin+' '+topY+') scale('+scale+') matrix(1 0 -.31 1 24.8 0)'
  pad.setAttribute('viewBox',[-origin/scale,-topY/scale,w/scale,h/scale].join(' '))
  const group=document.createElementNS(demo.namespaceURI,'g')
  group.setAttribute('transform',transform)
  group.style.cssText='fill:none;stroke:#272c41;stroke-width:2.65;stroke-linecap:round;stroke-linejoin:round'
  demo.append(group)
  parts=[];total=0
  let entry=80
  for(let {c,d,j,x,index,advance} of strokeOrder(current)){
      const path=document.createElementNS(demo.namespaceURI,'path')
      if(!j && c===c.toLowerCase())d=d.replace(/^M0 80/,'M0 '+entry)
      path.setAttribute('d',d)
      path.setAttribute('transform','translate('+x+' 0)')
      group.append(path)
      const len=path.getTotalLength()
      if(!j){
        const end=path.getPointAtLength(len)
        entry=Math.abs(end.x-advance)<0.1 ? end.y : 80
      }
      if(j)path.style.strokeWidth=len<3?4:2.5
      const prev=parts.at(-1)
      const start=path.getPointAtLength(0)
      const gap=prev?Math.hypot(prev.end.x+prev.x-start.x-x,prev.end.y-start.y):0
      const lift=gap>0.2?Math.min(42,gap*.55):0
      parts.push({path,index,x,len,from:total,lift,end:path.getPointAtLength(len)})
      total+=len+lift
  }
  const ghost=group.cloneNode(true)
  ghost.style.stroke='#d5d9df'
  ghost.style.display=$('trace').checked?'':'none'
  practice.append(ghost)
  const guide=ghost.cloneNode(true)
  guide.style.display=''
  guide.style.stroke='#efede8'
  demo.insertBefore(guide,group)
  demo.insertAdjacentHTML('beforeend',pen)
  paint()
}
// 同じ距離からインクの表示範囲とペン先の座標を求める。

function paint(){
  let t=position*total,selected=false
  for(const [i,p] of parts.entries()){
    const local=t-p.from
    const distance=Math.max(0,Math.min(p.len,local-p.lift))
    p.path.style.visibility=distance?'visible':'hidden'
    p.path.style.strokeDasharray=distance>=p.len?'none':distance+' '+(p.len+1)
    if(!selected && (local<=p.len+p.lift || i===parts.length-1)){
      selected=true
      const pt=p.path.getPointAtLength(distance)
      let x=pt.x+p.x,y=pt.y
      if(local<p.lift && i){
        const prev=parts[i-1],a=local/p.lift
        x=a*x+(1-a)*(prev.x+prev.end.x)
        y=a*y+(1-a)*prev.end.y-8*Math.sin(Math.PI*a)
      }
      const px=origin+scale*(x+.31*(80-y)),py=topY+scale*y
      const stage=demo.parentElement.parentElement
      const penSize=1.28
      $('nib').setAttribute('transform','translate('+px+' '+py+') scale('+penSize+')')
      if(px>stage.scrollLeft+stage.clientWidth-85||px<stage.scrollLeft+45)stage.scrollLeft=px-stage.clientWidth*.45
      $('count').textContent=current[p.index-1]+'　'+p.index+' / '+current.length
    }
  }
  seek.value=Math.round(position*10000)
}

function frame(now){
  if(!running)return
  position=Math.min(1,position+Math.min(now-last,70)*.135*Number($('speed').value)/total)
  last=now;paint()
  if(position===1){
    if($('loop').ariaPressed==='true')position=0
    else return stop()
  }
  raf=requestAnimationFrame(frame)
}
let raf

function pause(){cancelAnimationFrame(raf);stop()}
play.onclick=()=>{
  if(running)return pause()
  if(position===1)position=0
  running=true;last=performance.now()
  play.innerHTML=icon('pause')+'一時停止'
  raf=requestAnimationFrame(frame)
}
$('reset').onclick=()=>{pause();position=0;paint()}
seek.oninput=()=>{pause();position=seek.value/10000;paint()}
$('loop').onclick=e=>{const b=e.currentTarget;b.ariaPressed=String(b.ariaPressed!=='true')}
$('trace').onchange=()=>practice.lastElementChild.style.display=$('trace').checked?'':'none'

function buttons(){$('clear').disabled=$('undo').disabled=!pad.childElementCount}
$('clear').onclick=()=>{active=null;pad.replaceChildren();buttons()}
$('undo').onclick=()=>{active=null;pad.lastElementChild?.remove();buttons()}
// 画面上のポインター位置を練習帳のSVG座標に変換する。

function point(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse())
  return p.x.toFixed(2)+' '+p.y.toFixed(2)
}
pad.onpointerdown=e=>{
  if(active||e.button!==0)return
  pad.setPointerCapture(e.pointerId)
  const path=document.createElementNS(demo.namespaceURI,'path')
  path.style.cssText='fill:none;stroke:#264d86;stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round'
  path.setAttribute('d','M'+point(e)+'l.01 0')
  pad.append(path);active={path,id:e.pointerId};buttons()
}
pad.onpointermove=e=>{
  if(active?.id!==e.pointerId)return
  const path=active.path
  path.setAttribute('d',path.getAttribute('d')+'L'+point(e))
}
pad.onlostpointercapture=e=>{if(active?.id===e.pointerId)active=null}

function isWord(value){
  return /^[A-Za-z]+$/.test(value)
}


function change(){
  const valid=isWord(word.value)
  $('err').textContent=valid?'':'半角英字（A〜Z、a〜z）の単語を1つ入力してください。'
  word.setAttribute('aria-invalid',!valid)
  if(!valid||current===word.value)return
  pause();current=word.value;position=1
  $('clear').onclick()
  for(const b of $('examples').children)b.classList.toggle('active',b.textContent===current)
  render()
  document.querySelectorAll('.stage').forEach(s=>s.scrollLeft=0)
}
for(const sample of ['Hello','Apple','Dream','Love']){
  const b=document.createElement('button')
  b.type='button';b.textContent=sample;b.onclick=()=>{word.value=sample;change()}
  $('examples').append(b)
}
word.oninput=change
window.onresize=render
change()
