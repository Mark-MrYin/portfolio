'use strict';
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
const reel=$('.reel'),frames=$$('.frame'),now=$('#current-play');
const view=$('#viewer'),screenEl=$('#screen'),extra=$('#extra');
let selected=0;
function showFrame(index){
  selected=(index+frames.length)%frames.length;
  frames.forEach((frame,i)=>{
    const pos=(i-selected+frames.length)%frames.length;
    frame.classList.toggle('current',pos===0);
    frame.classList.toggle('prev',pos===frames.length-1);
    frame.classList.toggle('next',pos===1);
    frame.setAttribute('aria-hidden',String(pos!==0));
    frame.tabIndex=pos===0?0:-1;
  });
  const chosen=frames[selected];
  now.href=chosen.href;now.dataset.movie=chosen.dataset.movie;
  now.dataset.name=chosen.dataset.name;
  now.setAttribute('aria-label','播放《'+chosen.dataset.name+'》');
  $('span',now).textContent=chosen.dataset.name;
}
$('.controls').hidden=false;
$$('[data-delta]').forEach(button=>button.addEventListener('click',()=>showFrame(selected+Number(button.dataset.delta))));
$('.hero').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.altKey||e.ctrlKey)return;
  e.preventDefault();
  const inside=reel.contains(document.activeElement);
  showFrame(selected+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));
  if(inside)frames[selected].focus({preventScroll:true});
});
let startX=0,startY=0,skipUntil=0;
reel.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY},{passive:true});
reel.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.3){
    showFrame(selected+(dx<0?1:-1));skipUntil=Date.now()+480;
  }
},{passive:true});
function present(title,el){
  $('#viewer-title').textContent=title;
  screenEl.replaceChildren(el);
  extra.replaceChildren();
  view.showModal();
  $('.dismiss').focus({preventScroll:true});
}
const media=$('#player');
function playFilm(a){
  media.controls=true;media.playsInline=true;media.preload='none';
  media.poster='assets/'+a.dataset.movie+'.jpg';
  media.src=a.href;
  media.setAttribute('aria-label',a.dataset.name);
  present(a.dataset.name,media);
  const open=document.createElement('a');open.href=a.href;open.textContent='单独打开视频';open.target='_blank';open.rel='noopener';
  if(a.dataset.movie==='lingyi'){
    extra.append('含闪烁与惊吓画面，请酌情播放。　',open);
    media.preload='metadata';
  }else{
    extra.append(open);
    media.play().catch(()=>{});
  }
}
$$('a[data-movie]').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!view.showModal)return;
  e.preventDefault();
  if(Date.now()<skipUntil)return;
  if(a.classList.contains('prev')||a.classList.contains('next'))return showFrame(frames.indexOf(a));
  playFilm(a);
}));
$$('.stage').forEach(stage=>{
  const full=$('.large',stage),img=$('img',full),expand=$('.expand',stage);
  const links=$$('a[data-alt]',stage);
  links.forEach(link=>link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    links.forEach(el=>el.setAttribute('aria-current',String(el===link)));
    img.src=link.href;img.alt=link.dataset.alt;
    full.href=link.href;expand.href=link.href;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.5},{opacity:1}],{duration:290});
  }));
  for(const el of [expand,full])el.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||!view.showModal)return;
    e.preventDefault();
    const copy=new Image();copy.src=img.src;copy.alt=img.alt;
    present(img.alt,copy);
  });
});
$('.dismiss').addEventListener('click',()=>view.close());
view.addEventListener('click',e=>{if(e.target===view)view.close()});
view.addEventListener('close',()=>{
  const player=$('video',view);
  if(player){player.pause();player.removeAttribute('src');player.load()}
  screenEl.replaceChildren();extra.replaceChildren();
});
if('IntersectionObserver'in window){
 const reveal=new IntersectionObserver((entries,io)=>entries.forEach(({target,isIntersecting})=>{
   if(isIntersecting){target.classList.add('entered');io.unobserve(target)}
 }),{rootMargin:'0px 0px 60px'});
 $$('.finder > *, .story > *, .stage, .films h2, .movies article, .about > *').forEach((el,i)=>{
    el.style.setProperty('--delay',(i%3)*65+'ms');reveal.observe(el);
 });
}