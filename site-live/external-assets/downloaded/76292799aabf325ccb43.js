/* Shared behaviour, Optim Pro case template 2.0.0. No client content here. */
(()=>{
  'use strict';
  function init(){
  const root=document.getElementById('optim-case');
  if(!root||root.dataset.ready)return;
  root.dataset.ready='1';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const all=(s,node=root)=>Array.from(node.querySelectorAll(s));
  const schedule=fn=>{let frame;return ()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fn);};};
  const observeVisible=(el,fn)=>{
    if(!('IntersectionObserver' in window)){fn();return;}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();fn();}
    },{threshold:0.25});
    observer.observe(el);
  };

  function initCompare(group){
    if(group.dataset.compareReady)return;
    group.dataset.compareReady='1';
    const tabs=all('[role="tab"][data-state]',group);
    const panels=all('[role="tabpanel"]',group);
    const wrap=group.querySelector('.ba-panels');
    const toggle=group.querySelector('.ba-toggle');
    if(tabs.length!==2||panels.length!==2||!wrap||!toggle)return;
    let timer,transitionTimer,manual=false,current=tabs.find(t=>t.getAttribute('aria-selected')==='true')?.dataset.state||'before';
    function apply(next){
      current=next;
      panels.forEach(p=>{p.hidden=true;p.classList.remove('active');});
      tabs.forEach(t=>{
        const selected=t.dataset.state===next;
        t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;
        t.classList.toggle('active',selected);
        const panel=group.querySelector('#'+CSS.escape(t.getAttribute('aria-controls')));
        if(selected&&panel){panel.hidden=false;panel.classList.add('active');}
      });
      toggle.classList.toggle('show-after',next==='after');
      group.dataset.state=next;
      group.dispatchEvent(new CustomEvent('case:state',{bubbles:true,detail:{state:next}}));
      requestAnimationFrame(()=>drawConnectors(group));
    }
    function set(next,user=false){
      if(user){manual=true;clearTimeout(timer);}
      if(!['before','after'].includes(next))return;
      if(transitionTimer){
        clearTimeout(transitionTimer);transitionTimer=null;
        if(next===current){wrap.classList.remove('changing');toggle.classList.toggle('show-after',next==='after');return;}
      }
      if(group.dataset.state===next)return;
      if(reduce.matches||!group.dataset.state){wrap.classList.remove('changing');apply(next);return;}
      toggle.classList.toggle('show-after',next==='after');
      wrap.classList.add('changing');
      transitionTimer=setTimeout(()=>{
        transitionTimer=null;apply(next);
        requestAnimationFrame(()=>wrap.classList.remove('changing'));
      },420);
    }
    function measure(){
      // Measure both layouts at the actual width, without exposing them or triggering a transition.
      let max=0;
      panels.forEach(p=>{
        const hidden=p.hidden,style=p.getAttribute('style');
        p.hidden=false;
        p.style.cssText='position:absolute;visibility:hidden;display:block;top:0;left:0;width:100%;pointer-events:none;';
        max=Math.max(max,p.getBoundingClientRect().height);
        p.hidden=hidden;
        if(style===null)p.removeAttribute('style');else p.setAttribute('style',style);
      });
      wrap.style.minHeight=Math.ceil(max)+'px';
    }
    tabs.forEach((t,i)=>{
      t.addEventListener('click',()=>set(t.dataset.state,true));
      t.addEventListener('keydown',e=>{
        let target;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight')target=1-i;
        if(e.key==='Home')target=0;if(e.key==='End')target=1;
        if(target!==undefined){e.preventDefault();tabs[target].focus();set(tabs[target].dataset.state,true);}
      });
    });
    const remeasure=schedule(measure);
    if('ResizeObserver' in window){new ResizeObserver(remeasure).observe(toggle);}
    addEventListener('resize',remeasure);
    document.fonts?.ready.then(remeasure);
    all('img',group).forEach(im=>im.addEventListener('load',remeasure));
    set(current);measure();
    if(group.dataset.auto==='true')observeVisible(group,()=>{
      if(!manual&&!reduce.matches)timer=setTimeout(()=>{if(!manual&&!reduce.matches)set('after');},2500);
    });
    reduce.addEventListener?.('change',e=>{if(e.matches)clearTimeout(timer);});
  }

  function drawConnectors(container){
    all('[data-flow-canvas]',container).forEach(stage=>{
      if(stage.closest('[hidden]'))return;
      let svg=stage.querySelector(':scope > [data-flow-svg] > .flow-svg');
      if(!svg){
        const host=stage.querySelector(':scope > [data-flow-svg]');
        if(!host)return;
        svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('class','flow-svg');svg.setAttribute('aria-hidden','true');host.append(svg);
      }
      const frame=stage.getBoundingClientRect();
      if(!frame.width||!frame.height)return;
      svg.setAttribute('viewBox',`0 0 ${frame.width} ${frame.height}`);
      svg.replaceChildren();
      const mobile=matchMedia('(max-width: '+(Number(stage.dataset.mobileAt)||680)+'px)').matches;
      const point=(rect,side,offset)=>{
        switch(side){
          case 'left':return {x:rect.left-frame.left-offset,y:rect.top-frame.top+rect.height/2};
          case 'right':return {x:rect.right-frame.left+offset,y:rect.top-frame.top+rect.height/2};
          case 'top':return {x:rect.left-frame.left+rect.width/2,y:rect.top-frame.top-offset};
          case 'bottom':return {x:rect.left-frame.left+rect.width/2,y:rect.bottom-frame.top+offset};
        }
      };
      all('[data-edge]',stage).forEach(link=>{
        const from=stage.querySelector('[data-node="'+CSS.escape(link.dataset.from)+'"]');
        const to=stage.querySelector('[data-node="'+CSS.escape(link.dataset.to)+'"]');
        if(!from||!to||!from.getClientRects().length||!to.getClientRects().length)return;
        const fs=(mobile&&link.dataset.fromMobile)||link.dataset.fromSide||'right';
        const ts=(mobile&&link.dataset.toMobile)||link.dataset.toSide||'left';
        const a=point(from.getBoundingClientRect(),fs,4),b=point(to.getBoundingClientRect(),ts,7);
        if(!a||!b)return;
        const vectors={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};
        const bend=Math.max(12,Math.min(90,Math.hypot(b.x-a.x,b.y-a.y)*.45));
        const v1=vectors[fs],v2=vectors[ts];
        const d=`M${a.x},${a.y} C${a.x+v1[0]*bend},${a.y+v1[1]*bend} ${b.x+v2[0]*bend},${b.y+v2[1]*bend} ${b.x},${b.y}`;
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',d);path.setAttribute('class','flow-path');svg.append(path);
        const tip=document.createElementNS('http://www.w3.org/2000/svg','path');
        const angle={left:0,right:Math.PI,top:Math.PI/2,bottom:-Math.PI/2}[ts];
        const back={x:b.x-8*Math.cos(angle),y:b.y-8*Math.sin(angle)};
        const dx=4*Math.sin(angle),dy=-4*Math.cos(angle);
        tip.setAttribute('d',`M${back.x+dx},${back.y+dy} L${b.x},${b.y} L${back.x-dx},${back.y-dy}`);
        tip.setAttribute('class','flow-tip');svg.append(tip);
      });
    });
  }
  const redraw=schedule(()=>drawConnectors(root));
  all('[data-flow-canvas]').forEach(stage=>{
    if('ResizeObserver' in window){
      const ro=new ResizeObserver(redraw);ro.observe(stage);all('[data-node]',stage).forEach(n=>ro.observe(n));
    }
  });
  addEventListener('resize',redraw);document.fonts?.ready.then(redraw);
  root.addEventListener('case:state',redraw);
  all('[data-compare]').forEach(initCompare);drawConnectors(root);

  all('.business-chart').forEach(chart=>{
    if(reduce.matches)return;
    chart.dataset.pending='';
    observeVisible(chart,()=>{delete chart.dataset.pending;});
  });
  reduce.addEventListener?.('change',e=>{if(e.matches)all('.business-chart').forEach(c=>{delete c.dataset.pending;});});

  const modal=root.querySelector('.case-lightbox');
  let prior=null,oldOverflow='';
  function close(){if(modal.open)modal.close();}
  if(modal&&typeof modal.showModal==='function'){
    all('[data-zoom]').forEach(a=>a.addEventListener('click',event=>{
      event.preventDefault();prior=a;oldOverflow=document.body.style.overflow;
      const im=a.querySelector('img'),cap=a.closest('figure')?.querySelector('figcaption');
      modal.querySelector('img').src=a.href;modal.querySelector('img').alt=im?.alt||'';
      modal.querySelector('figcaption').textContent=cap?.textContent||'';
      modal.showModal();document.body.style.overflow='hidden';modal.querySelector('button').focus();
    }));
    modal.querySelector('button').addEventListener('click',close);
    modal.addEventListener('click',e=>{if(e.target===modal)close();});
    modal.addEventListener('close',()=>{document.body.style.overflow=oldOverflow;prior?.focus();});
    modal.addEventListener('keydown',e=>{
      if(e.key==='Tab'){e.preventDefault();modal.querySelector('button').focus();}
    });
  }
  // The canvas is decorative; static rendering for reduced motion, no scrolling handlers.
  const canvas=root.querySelector('#bg-canvas');
  if(canvas){
    const ctx=canvas.getContext('2d');
    if(ctx){
      const dots=Array.from({length:40},()=>({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.000035,vy:(Math.random()-.5)*.000035}));
      let w=0,h=0,raf;
      function paint(){
        ctx.clearRect(0,0,w,h);
        dots.forEach((p,i)=>{
          if(!reduce.matches){p.x=(p.x+p.vx+1)%1;p.y=(p.y+p.vy+1)%1;}
          ctx.fillStyle='rgba(47,199,247,.35)';ctx.beginPath();ctx.arc(p.x*w,p.y*h,1.5,0,Math.PI*2);ctx.fill();
          for(let j=i+1;j<dots.length;j++){
            const q=dots[j],dist=Math.hypot((p.x-q.x)*w,(p.y-q.y)*h);
            if(dist<155){ctx.strokeStyle=`rgba(47,199,247,${.08*(1-dist/155)})`;ctx.beginPath();ctx.moveTo(p.x*w,p.y*h);ctx.lineTo(q.x*w,q.y*h);ctx.stroke();}
          }
        });
        if(!reduce.matches&&!document.hidden)raf=requestAnimationFrame(paint);
      }
      function resize(){
        cancelAnimationFrame(raf);w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,1.5);
        canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);paint();
      }
      addEventListener('resize',schedule(resize));
      document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)paint();});
      reduce.addEventListener?.('change',resize);resize();
    }
  }
  const api=Object.freeze({drawConnectors,initCompare,reducedMotion:()=>reduce.matches});
  
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  addEventListener('load',init,{once:true});
})();


// Match the counters on the current team page when they are updated.
fetch('/team/', {credentials:'same-origin'}).then(r=>r.ok?r.text():Promise.reject(r.status)).then(html=>{
  const doc=new DOMParser().parseFromString(html,'text/html');
  document.querySelectorAll('#optim-case [data-team-name]').forEach(card=>{
    const name=card.getAttribute('data-team-name');
    const source=[...doc.querySelectorAll('.tm-card')].find(item=>item.querySelector('.tm-name')?.textContent.trim()===name);
    if(!source) return;
    const numbers=[...source.querySelectorAll('.tm-stat-num')].map(el=>el.textContent.trim());
    if(numbers.length<2) return;
    card.querySelector('[data-team-stat="certificates"]').textContent=numbers[0];
    card.querySelector('[data-team-stat="projects"]').textContent=numbers[1];
  });
}).catch(()=>{});
