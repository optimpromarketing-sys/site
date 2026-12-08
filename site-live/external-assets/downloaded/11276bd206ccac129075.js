(function(){
'use strict';
var ROOT='.optim-crew-v6[data-crew-profile]',DELAY=10000;
function text(el){return el&&el.textContent?el.textContent.trim():''}
function el(tag,cls,value){var n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n}
function setup(root){
 if(root.dataset.oc6EnhancedV2==='1')return;
 var panel=root.querySelector('[data-crew-panel]');
 var person=Array.isArray(window.CREW_TEAM)?window.CREW_TEAM[0]:null;
 if(!panel||!person)return;
 root.dataset.oc6EnhancedV2='1';
 var busy=false;
 function decorate(){
  if(busy)return;
  var title=panel.querySelector(':scope > h2');
  if(!title)return;
  busy=true;
  try{
   if(text(title)==='Немного обо мне'){
    Array.prototype.forEach.call(panel.querySelectorAll(':scope > h3'),function(h){
     if(text(h)!=='Моя роль в проектах')return;
     var list=h.nextElementSibling;
     if(list&&list.tagName==='UL')list.remove();
     h.remove();
    });
   }else if(text(title)==='Что мы сделали для клиентов'){
    if(!panel.querySelector('[data-crew-role-overview]')){
     var items=Array.isArray(person.responsibilities)?person.responsibilities.filter(Boolean):[];
     if(items.length){
      var intro=el('section','oc6-project-role-overview');
      intro.setAttribute('data-crew-role-overview','');
      intro.appendChild(el('h2','','Моя роль в проектах'));
      intro.appendChild(el('p','',items.join(' ')));
      panel.insertBefore(intro,title);
     }
    }
    Array.prototype.forEach.call(root.querySelectorAll('.oc6-contribution'),function(n){n.remove()});
   }
  }finally{busy=false}
 }
 new MutationObserver(decorate).observe(root,{childList:true,subtree:true});
 decorate();
 if(person.autoSwitch||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 var tabs=Array.prototype.slice.call(root.querySelectorAll('button[data-tab]'));
 var bottom=root.querySelector('.oc6-bottom');
 if(tabs.length<2||!bottom)return;
 var control=el('button','oc6-control oc6-autoplay-v2','Пауза автопоказа');
 control.type='button';
 control.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-height:38px;';
 bottom.appendChild(control);
 var area=root.querySelector('[data-crew-panel-wrap]');
 var progress=el('div','oc6-autobar oc6-autobar-v2');
 progress.style.cssText='display:block;height:3px;margin-top:18px;overflow:hidden;';
 var fill=el('div','oc6-autobar-fill');
 fill.style.cssText='height:100%;width:0%;transition:width .12s linear;';
 progress.appendChild(fill);
 if(area)area.insertBefore(progress,bottom);
 var timer=null,progressTimer=null,paused=false,manual=false,inView=true,focus=false,started=0,remaining=DELAY;
 function stopTimers(){if(timer!==null)clearTimeout(timer);if(progressTimer!==null)clearInterval(progressTimer);timer=null;progressTimer=null}
 function refreshControl(){control.textContent=paused||manual?'Продолжить автопоказ':'Пауза автопоказа';control.setAttribute('aria-pressed',String(paused||manual))}
 function suspended(){return paused||manual||!inView||focus||document.hidden}
 function suspend(){if(timer!==null)remaining=Math.max(150,remaining-(Date.now()-started));stopTimers()}
 function start(){
  if(suspended()||timer!==null)return;
  if(remaining<=0)remaining=DELAY;
  var duration=remaining;
  started=Date.now();
  timer=setTimeout(function(){
   stopTimers();remaining=DELAY;
   var i=tabs.findIndex(function(tab){return tab.getAttribute('aria-pressed')==='true'});
   tabs[(i+1)%tabs.length].click();
   fill.style.width='0%';
   start();
  },duration);
  progressTimer=setInterval(function(){
   var left=Math.max(0,duration-(Date.now()-started));
   fill.style.width=((DELAY-left)/DELAY*100).toFixed(1)+'%';
  },120);
 }
 tabs.forEach(function(tab){tab.addEventListener('click',function(event){if(event.isTrusted){manual=true;suspend();refreshControl()}})});
 control.addEventListener('click',function(){
  if(manual||paused){manual=false;paused=false;remaining=DELAY;fill.style.width='0%';refreshControl();start()}
  else{paused=true;suspend();refreshControl()}
 });
 root.addEventListener('focusin',function(event){if(event.target===control)return;focus=true;suspend()});
 root.addEventListener('focusout',function(){focus=false;start()});
 document.addEventListener('visibilitychange',function(){if(document.hidden)suspend();else start()});
 if(window.IntersectionObserver){
  new IntersectionObserver(function(entries){inView=entries.some(function(entry){return entry.isIntersecting});if(!inView)suspend();else start()},{threshold:0}).observe(root);
 }
 refreshControl();
 start();
}
function init(){Array.prototype.forEach.call(document.querySelectorAll(ROOT),setup)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();