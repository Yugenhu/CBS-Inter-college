(()=>{
"use strict";
document.documentElement.classList.add('js');
if(document.body.dataset.page==='home'){const legacy={about:'about.html',academics:'academics.html',journey:'academics.html#journey',campus:'campus.html',disclosure:'disclosure.html',admissions:'admissions.html',contact:'contact.html'};const next=legacy[location.hash.slice(1)];if(next)location.replace(next);}
const $=s=>document.querySelector(s), toggle=$('#menuToggle'), menu=$('#mobileMenu'), header=$('.site-header'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const links=[...menu.querySelectorAll('.menu-links a')], desktop=matchMedia('(min-width:1050px)');
links.forEach((a,i)=>a.style.transitionDelay=(i*32)+'ms');
function setMenu(open,restore=true){
 menu.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);menu.inert=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
 document.querySelectorAll('main,footer').forEach(e=>e.inert=open);
 if(open)links[0].focus({preventScroll:true}); else if(restore)toggle.focus({preventScroll:true});
}
toggle.addEventListener('click',()=>setMenu(!menu.classList.contains('open')));desktop.addEventListener('change',e=>{if(e.matches&&menu.classList.contains('open'))setMenu(false,false)});
links.forEach(a=>a.addEventListener('click',()=>setMenu(false,false)));
header.querySelector('.nav-cta').addEventListener('click',()=>{if(menu.classList.contains('open'))setMenu(false,false)});
header.querySelector('.brand').addEventListener('click',()=>{if(menu.classList.contains('open'))setMenu(false,false)});
document.addEventListener('keydown',e=>{if(!menu.classList.contains('open'))return;if(e.key==='Escape'){setMenu(false);return}if(e.key==='Tab'){const focusables=[...header.querySelectorAll('a,button'),...menu.querySelectorAll('a')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===focusables[0]){e.preventDefault();focusables.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focusables.at(-1)){e.preventDefault();focusables[0].focus()}}});
function updateNav(){header.classList.toggle('scrolled',scrollY>20)}
window.addEventListener('scroll',updateNav,{passive:true});updateNav();
document.querySelectorAll('.faq button').forEach(btn=>btn.addEventListener('click',()=>{const open=btn.parentElement.classList.toggle('open');btn.setAttribute('aria-expanded',String(open))}));document.body.classList.add('faq-ready');
if('IntersectionObserver' in window&&!reduced.matches){const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');obs.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(e=>obs.observe(e))}else{document.querySelectorAll('.reveal').forEach(e=>e.classList.add('visible'))}
const stages=[['Discover.','Build confidence and curiosity through Playway and primary education.','PLAYWAY – 5','Aa','Foundations','#123D35'],['Learn.','Explore core ideas and develop independent learning habits in Classes 6–8.','CLASS 6 – 8','123','Curiosity','#123D35'],['Explore.','Build subject knowledge and prepare for high-school UP Board examinations.','CLASS 9 – 10','∑','Knowledge','#123D35'],['Achieve.','Choose Science or Arts in senior secondary and prepare for your next chapter.','CLASS 11 – 12','XII','Possibility','#123D35']];
const wheel=$('#wheel');if(wheel){let current=0;const nodes=[...wheel.querySelectorAll('.wheel-node')];
function showStage(i){current=(i+stages.length)%stages.length;const s=stages[current];$('#stageNumber').textContent=String(current+1).padStart(2,'0');$('#stageTitle').textContent=s[0];$('#stageDesc').textContent=s[1];$('#stageRange').textContent=s[2];$('#stageGlyph').textContent=s[3];$('#stageTheme').textContent=s[4];$('.wheel-center').style.background=s[5];wheel.style.setProperty('--progress',(current+1)*25);nodes.forEach((n,j)=>{n.classList.toggle('active',current===j);n.setAttribute('aria-pressed',String(current===j))});if(!reduced.matches){$('.wheel-center').animate([{opacity:.65,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});$('.journey-copy').animate([{opacity:.5,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})}}
nodes.forEach(n=>n.addEventListener('click',()=>showStage(Number(n.dataset.stage))));$('#stagePrev').addEventListener('click',()=>showStage(current-1));$('#stageNext').addEventListener('click',()=>showStage(current+1));let start=null;wheel.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX,y:e.clientY,id:e.pointerId};wheel.setPointerCapture(e.pointerId)});wheel.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))showStage(current+(dx<0?1:-1));start=null});wheel.addEventListener('pointercancel',()=>start=null);wheel.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showStage(current+(e.key==='ArrowRight'?1:-1));nodes[current].focus()}});
}

const video=$('#heroVideo'), motion=$('#motion');
if(video&&motion){
 let pausedByUser=false;
 function syncControl(){motion.setAttribute('aria-label',video.paused?'Play campus video':'Pause campus video');motion.querySelector('span').textContent=video.paused?'▶':'Ⅱ';}
 async function startVideo(){
  if(reduced.matches||pausedByUser)return;
  if(!video.getAttribute('src'))video.src=video.dataset.src;
  video.muted=true;
  try{await video.play();if(!reduced.matches)motion.hidden=false;}catch{motion.hidden=false;}
  syncControl();
 }
 function updateMotion(){
  if(reduced.matches){video.pause();video.removeAttribute('src');video.load();motion.hidden=true;}
  else startVideo();
 }
 motion.addEventListener('click',()=>{if(video.paused){pausedByUser=false;startVideo();}else{pausedByUser=true;video.pause();}syncControl();});
 video.addEventListener('play',syncControl);video.addEventListener('pause',syncControl);
 reduced.addEventListener('change',updateMotion);updateMotion();
}

var form=document.getElementById('admissionForm'),status=document.getElementById('formStatus');if(form&&status)form.addEventListener('submit',function(e){e.preventDefault();if(!form.reportValidity())return;var student=document.getElementById('student').value.trim(),klass=document.getElementById('class').value,phone=document.getElementById('phone').value.trim().replace(/[^0-9]/g,'');if(!student||!klass||phone.length<10||phone.length>13){status.textContent='Please check the name, class and mobile number.';return}var msg='Hello CBS Inter College, I would like admission information.%0AStudent: '+encodeURIComponent(student)+'%0AClass: '+encodeURIComponent(klass)+'%0AParent mobile: '+encodeURIComponent(phone)+'%0APlease share fees, availability and admission details.';status.textContent='Opening WhatsApp. Please press Send there to submit your enquiry.';var url='https://wa.me/919838280008?text='+msg;var win=window.open(url,'_blank','noopener,noreferrer');if(!win){status.innerHTML='Please open <a style="text-decoration:underline" href="'+url+'" target="_blank" rel="noopener">the WhatsApp enquiry link</a>.'}});
})();
