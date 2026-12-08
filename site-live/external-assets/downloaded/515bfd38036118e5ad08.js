/* Shared behaviour, Optim Pro case template 2.1.0. No client content here. */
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
    let timer,manual=false,current=tabs.find(t=>t.getAttribute('aria-selected')==='true')?.dataset.state||'before';
    let motionTimer,flowFrame,epoch=0,motions=[],temporary=[];
    const ease='cubic-bezier(.22,1,.36,1)';
    const animate=(el,frames,options)=>{
      const motion=el.animate(frames,{easing:ease,fill:'backwards',...options});
      motions.push(motion);return motion;
    };
    function stopMotion(){
      ++epoch;clearTimeout(motionTimer);cancelAnimationFrame(flowFrame);
      motions.forEach(a=>a.cancel());motions=[];
      temporary.forEach(el=>el.remove());temporary=[];
      delete group.dataset.motionPhase;
    }
    function flowOnce(token){
      if(token!==epoch||reduce.matches)return;
      group.dataset.motionPhase='flow';
      const packets=[];
      all('[data-flow-canvas]',group).filter(s=>!s.closest('[hidden]')).forEach(stage=>{
        const svg=stage.querySelector('.flow-svg');
        all('.flow-path',stage).forEach((path,i)=>{
          const length=path.getTotalLength();
          if(!length)return;
          animate(path,[{strokeDasharray:String(length),strokeDashoffset:length,opacity:.15},
                        {strokeDasharray:String(length),strokeDashoffset:0,opacity:.7}],{duration:420,delay:i*65});
          const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
          dot.setAttribute('class','flow-packet');dot.setAttribute('r','3.2');
          svg.append(dot);temporary.push(dot);
          packets.push({dot,path,length,delay:180+i*110});
        });
        all('.flow-tip',stage).forEach((tip,i)=>animate(tip,[{opacity:0},{opacity:1}],{duration:280,delay:160+i*65}));
      });
      const started=performance.now();
      function frame(now){
        if(token!==epoch)return;
        let running=false;
        packets.forEach(({dot,path,length,delay})=>{
          const t=(now-started-delay)/880;
          if(t<1)running=true;
          const p=path.getPointAtLength(length*Math.max(0,Math.min(1,t)));
          dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);
          dot.style.opacity=t<0||t>1?'0':String(Math.min(1,t*8,(1-t)*8));
        });
        if(running)flowFrame=requestAnimationFrame(frame);
        else{temporary.forEach(el=>el.remove());temporary=[];delete group.dataset.motionPhase;}
      }
      flowFrame=requestAnimationFrame(frame);
    }
    function set(next,user=false){
      if(user){manual=true;clearTimeout(timer);}
      if(!['before','after'].includes(next))return;
      const previous=panels.find(p=>!p.hidden);
      const oldNodes=new Map();
      if(previous)all('[data-node]',previous).forEach(n=>oldNodes.set(n.dataset.motionKey||n.dataset.node,
        {rect:n.getBoundingClientRect(),html:Array.from(n.children).filter(c=>!c.classList.contains('motion-old-copy')).map(c=>c.outerHTML).join(''),node:n}));
      const changed=next!==current;
      stopMotion();
      const moving=changed&&!reduce.matches&&typeof wrap.animate==='function';
      const token=epoch;
      // The old text list exits before the new list enters; only one panel is accessible.
      if(moving&&previous&&!oldNodes.size){
        const rect=previous.getBoundingClientRect(),bounds=wrap.getBoundingClientRect();
        const ghost=previous.cloneNode(true);
        ghost.removeAttribute('id');ghost.removeAttribute('role');ghost.removeAttribute('aria-labelledby');
        all('[id]',ghost).forEach(el=>el.removeAttribute('id'));
        ghost.setAttribute('aria-hidden','true');ghost.classList.add('comparison-ghost');
        Object.assign(ghost.style,{left:(rect.left-bounds.left)+'px',top:(rect.top-bounds.top)+'px',width:rect.width+'px'});
        wrap.append(ghost);temporary.push(ghost);
        animate(ghost,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-10px)'}],{duration:180,fill:'forwards'});
      }
      current=next;
      // Hide the old panel synchronously before exposing the next one.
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
      const active=panels.find(p=>!p.hidden);
      if(moving&&oldNodes.size){
        group.dataset.motionPhase='morph';
        const used=new Set();
        all('[data-node]',active).forEach((node,i)=>{
          const key=node.dataset.motionKey||node.dataset.node,old=oldNodes.get(key),rect=node.getBoundingClientRect();
          if(old){
            used.add(key);
            const dx=old.rect.left-rect.left,dy=old.rect.top-rect.top;
            animate(node,[{transform:`translate(${dx}px,${dy}px) scale(${old.rect.width/rect.width},${old.rect.height/rect.height})`,opacity:.86},
                          {transform:'translate(0,0) scale(1,1)',opacity:1}],{duration:940});
            if(old.html!==node.innerHTML){
              const actual=Array.from(node.children),copy=document.createElement('span');
              copy.className='motion-old-copy';copy.innerHTML=old.html;copy.setAttribute('aria-hidden','true');
              node.append(copy);temporary.push(copy);
              animate(copy,[{opacity:1},{opacity:0}],{duration:150,fill:'forwards'});
              actual.forEach(el=>animate(el,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,delay:150}));
            }
          }else animate(node,[{opacity:0,transform:'translateY(22px) scale(.96)'},
                             {opacity:1,transform:'translateY(0) scale(1)'}],{duration:720,delay:180+i*55});
        });
        const bounds=wrap.getBoundingClientRect();
        oldNodes.forEach((old,key)=>{
          if(used.has(key))return;
          const ghost=old.node.cloneNode(true);ghost.removeAttribute('data-node');ghost.removeAttribute('data-motion-key');
          ghost.classList.add('motion-exit-card');ghost.setAttribute('aria-hidden','true');
          all('[id]',ghost).forEach(el=>el.removeAttribute('id'));
          Object.assign(ghost.style,{left:(old.rect.left-bounds.left)+'px',top:(old.rect.top-bounds.top)+'px',width:old.rect.width+'px',height:old.rect.height+'px'});
          wrap.append(ghost);temporary.push(ghost);
          animate(ghost,[{opacity:.8,transform:'translateY(0)'},{opacity:0,transform:'translateY(-12px)'}],{duration:190,fill:'forwards'});
        });
        motionTimer=setTimeout(()=>{
          if(token!==epoch)return;
          motions.forEach(a=>a.cancel());motions=[];temporary.forEach(el=>el.remove());temporary=[];
          delete group.dataset.motionPhase;drawConnectors(group);flowOnce(token);
        },1060);
      }else if(moving){
        group.dataset.motionPhase='text';
        all('li',active).forEach((li,i)=>animate(li,[{opacity:0,transform:'translateY(16px)'},
          {opacity:1,transform:'translateY(0)'}],{duration:680,delay:190+i*65}));
        motionTimer=setTimeout(()=>{if(token===epoch){temporary.forEach(el=>el.remove());temporary=[];delete group.dataset.motionPhase;}},1050);
      }
      group.dispatchEvent(new CustomEvent('case:state',{bubbles:true,detail:{state:next}}));
      requestAnimationFrame(()=>drawConnectors(group));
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
    addEventListener('resize',()=>{stopMotion();remeasure();drawConnectors(group);});
    document.fonts?.ready.then(remeasure);
    all('img',group).forEach(im=>im.addEventListener('load',remeasure));
    set(current);measure();
    if(group.dataset.auto==='true')observeVisible(group,()=>{
      if(!manual&&!reduce.matches)timer=setTimeout(()=>{if(!manual&&!reduce.matches)set('after');},2500);
    });
    reduce.addEventListener?.('change',e=>{if(e.matches){clearTimeout(timer);stopMotion();drawConnectors(group);}});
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

  // Optional compact portrait illustration, sized from its adjacent text instead of the column width.
  all('.feature[data-image-fit="text"]').forEach(feature=>{
    const copy=feature.querySelector('.feature-copy'),img=feature.querySelector('.figure img');
    if(!copy||!img)return;
    function fit(){
      if(!img.naturalWidth||!img.naturalHeight)return;
      const height=Math.max(160,copy.getBoundingClientRect().height);
      const width=Math.min(feature.clientWidth,height*img.naturalWidth/img.naturalHeight);
      feature.style.setProperty('--feature-image-width',Math.round(width)+'px');
    }
    if('ResizeObserver'in window)new ResizeObserver(fit).observe(copy);
    img.addEventListener('load',fit);document.fonts?.ready.then(fit);addEventListener('resize',schedule(fit));fit();
  });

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
  {const slot=root.querySelector('[data-visual="transport"]');if(slot){(function(slot,api){
// Case-local compact height and orthogonal routes. Core supplies one visible-entry transition.
const group=slot.querySelector('[data-compare]');
if(group){
  const wrap=group.querySelector('.ba-panels');
  const ns='http://www.w3.org/2000/svg';
  let timer,frame;
  function fit(){
    const panel=group.querySelector('[role="tabpanel"]:not([hidden])');
    if(panel)wrap.style.height=Math.ceil(panel.getBoundingClientRect().height)+'px';
  }
  function draw(moving=false){
    cancelAnimationFrame(frame);
    const stage=group.querySelector('[role="tabpanel"]:not([hidden]) [data-flow-canvas]');
    if(!stage)return;
    let svg=stage.querySelector('.case-routes');
    if(!svg){svg=document.createElementNS(ns,'svg');svg.setAttribute('class','case-routes');svg.setAttribute('aria-hidden','true');stage.append(svg);}
    svg.replaceChildren();
    const bounds=stage.getBoundingClientRect();
    svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    const mobile=matchMedia('(max-width:680px)').matches;
    function port(n,side,offset){
      const r=n.getBoundingClientRect(),x=r.left-bounds.left,y=r.top-bounds.top;
      return side==='left'?{x:x-offset,y:y+r.height/2}:side==='right'?{x:x+r.width+offset,y:y+r.height/2}:side==='top'?{x:x+r.width/2,y:y-offset}:{x:x+r.width/2,y:y+r.height+offset};
    }
    const packets=[];
    stage.querySelectorAll('[data-edge]').forEach((edge,i)=>{
      const source=stage.querySelector('[data-node="'+edge.dataset.from+'"]'),target=stage.querySelector('[data-node="'+edge.dataset.to+'"]');
      if(!source||!target)return;
      const from=(mobile&&edge.dataset.fromMobile)||edge.dataset.fromSide,to=(mobile&&edge.dataset.toMobile)||edge.dataset.toSide;
      const a=port(source,from,4),b=port(target,to,6),direction={left:[1,0],right:[-1,0],top:[0,1],bottom:[0,-1]}[to];
      const end={x:b.x-direction[0]*6,y:b.y-direction[1]*6};
      let d;
      if(from==='left'||from==='right'){
        const rail=(a.x+end.x)/2;
        d=Math.abs(a.y-end.y)<.5?`M${a.x},${a.y} L${end.x},${end.y}`:`M${a.x},${a.y} H${rail} V${end.y} H${end.x}`;
      }else{
        const rail=(a.y+end.y)/2;
        d=Math.abs(a.x-end.x)<.5?`M${a.x},${a.y} L${end.x},${end.y}`:`M${a.x},${a.y} V${rail} H${end.x} V${end.y}`;
      }
      const path=document.createElementNS(ns,'path');path.setAttribute('class','case-wire');path.setAttribute('d',d);svg.append(path);
      const px=-direction[1]*3.2,py=direction[0]*3.2,tip=document.createElementNS(ns,'path');
      tip.setAttribute('class','case-tip');tip.setAttribute('d',`M${b.x},${b.y} L${end.x+px},${end.y+py} L${end.x-px},${end.y-py} Z`);svg.append(tip);
      if(moving&&!api.reducedMotion()){
        const dot=document.createElementNS(ns,'circle');dot.setAttribute('class','case-packet');dot.setAttribute('r','2.6');dot.style.opacity='0';svg.append(dot);
        packets.push({path,dot,length:path.getTotalLength(),delay:i*100});
      }
    });
    const start=performance.now();
    function tick(now){
      let active=false;
      packets.forEach(({path,dot,length,delay})=>{
        const t=(now-start-delay)/900;
        if(t<1)active=true;
        const p=path.getPointAtLength(length*Math.max(0,Math.min(1,t)));
        dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.style.opacity=t<0||t>1?'0':String(Math.min(1,t*10,(1-t)*10));
      });
      if(active)frame=requestAnimationFrame(tick);else packets.forEach(p=>p.dot.remove());
    }
    if(packets.length)frame=requestAnimationFrame(tick);
  }
  function refresh(){fit();if(group.dataset.motionPhase!=='morph')draw();}
  const observer=new ResizeObserver(refresh);
  group.querySelectorAll('[data-flow-canvas]').forEach(el=>observer.observe(el));
  group.addEventListener('case:state',()=>{
    clearTimeout(timer);cancelAnimationFrame(frame);fit();
    if(api.reducedMotion())draw();else timer=setTimeout(()=>{fit();draw(true);},1120);
  });
  document.fonts?.ready.then(refresh);addEventListener('resize',refresh);
  fit();draw();
  // Earlier single entry transition for these two case visuals.
  let entryTimer,manualEntry=false;
  function cancelEntry(){manualEntry=true;clearTimeout(entryTimer);}
  group.querySelectorAll('[role="tab"]').forEach(tab=>{
    tab.addEventListener('click',e=>{if(e.isTrusted)cancelEntry();});
    tab.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))cancelEntry();});
  });
  if(!api.reducedMotion()&&'IntersectionObserver'in window){
    const entry=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      entry.disconnect();
      entryTimer=setTimeout(()=>{
        if(manualEntry||api.reducedMotion()||group.dataset.state==='after')return;
        // Native comparison click also cancels its default 2500 ms entry timer.
        group.querySelector('[role="tab"][data-state="after"]').click();
      },650);
    },{threshold:.25});
    entry.observe(group);
  }
}

})(slot,api);}}
{const slot=root.querySelector('[data-visual="documents"]');if(slot){(function(slot,api){
// Case-local compact height and orthogonal routes. Core supplies one visible-entry transition.
const group=slot.querySelector('[data-compare]');
if(group){
  const wrap=group.querySelector('.ba-panels');
  const ns='http://www.w3.org/2000/svg';
  let timer,frame;
  function fit(){
    const panel=group.querySelector('[role="tabpanel"]:not([hidden])');
    if(panel)wrap.style.height=Math.ceil(panel.getBoundingClientRect().height)+'px';
  }
  function draw(moving=false){
    cancelAnimationFrame(frame);
    const stage=group.querySelector('[role="tabpanel"]:not([hidden]) [data-flow-canvas]');
    if(!stage)return;
    let svg=stage.querySelector('.case-routes');
    if(!svg){svg=document.createElementNS(ns,'svg');svg.setAttribute('class','case-routes');svg.setAttribute('aria-hidden','true');stage.append(svg);}
    svg.replaceChildren();
    const bounds=stage.getBoundingClientRect();
    svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    const mobile=matchMedia('(max-width:680px)').matches;
    function port(n,side,offset){
      const r=n.getBoundingClientRect(),x=r.left-bounds.left,y=r.top-bounds.top;
      return side==='left'?{x:x-offset,y:y+r.height/2}:side==='right'?{x:x+r.width+offset,y:y+r.height/2}:side==='top'?{x:x+r.width/2,y:y-offset}:{x:x+r.width/2,y:y+r.height+offset};
    }
    const packets=[];
    stage.querySelectorAll('[data-edge]').forEach((edge,i)=>{
      const source=stage.querySelector('[data-node="'+edge.dataset.from+'"]'),target=stage.querySelector('[data-node="'+edge.dataset.to+'"]');
      if(!source||!target)return;
      const from=(mobile&&edge.dataset.fromMobile)||edge.dataset.fromSide,to=(mobile&&edge.dataset.toMobile)||edge.dataset.toSide;
      const a=port(source,from,4),b=port(target,to,6),direction={left:[1,0],right:[-1,0],top:[0,1],bottom:[0,-1]}[to];
      const end={x:b.x-direction[0]*6,y:b.y-direction[1]*6};
      let d;
      if(from==='left'||from==='right'){
        const rail=(a.x+end.x)/2;
        d=Math.abs(a.y-end.y)<.5?`M${a.x},${a.y} L${end.x},${end.y}`:`M${a.x},${a.y} H${rail} V${end.y} H${end.x}`;
      }else{
        const rail=(a.y+end.y)/2;
        d=Math.abs(a.x-end.x)<.5?`M${a.x},${a.y} L${end.x},${end.y}`:`M${a.x},${a.y} V${rail} H${end.x} V${end.y}`;
      }
      const path=document.createElementNS(ns,'path');path.setAttribute('class','case-wire');path.setAttribute('d',d);svg.append(path);
      const px=-direction[1]*3.2,py=direction[0]*3.2,tip=document.createElementNS(ns,'path');
      tip.setAttribute('class','case-tip');tip.setAttribute('d',`M${b.x},${b.y} L${end.x+px},${end.y+py} L${end.x-px},${end.y-py} Z`);svg.append(tip);
      if(moving&&!api.reducedMotion()){
        const dot=document.createElementNS(ns,'circle');dot.setAttribute('class','case-packet');dot.setAttribute('r','2.6');dot.style.opacity='0';svg.append(dot);
        packets.push({path,dot,length:path.getTotalLength(),delay:i*100});
      }
    });
    const start=performance.now();
    function tick(now){
      let active=false;
      packets.forEach(({path,dot,length,delay})=>{
        const t=(now-start-delay)/900;
        if(t<1)active=true;
        const p=path.getPointAtLength(length*Math.max(0,Math.min(1,t)));
        dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.style.opacity=t<0||t>1?'0':String(Math.min(1,t*10,(1-t)*10));
      });
      if(active)frame=requestAnimationFrame(tick);else packets.forEach(p=>p.dot.remove());
    }
    if(packets.length)frame=requestAnimationFrame(tick);
  }
  function refresh(){fit();if(group.dataset.motionPhase!=='morph')draw();}
  const observer=new ResizeObserver(refresh);
  group.querySelectorAll('[data-flow-canvas]').forEach(el=>observer.observe(el));
  group.addEventListener('case:state',()=>{
    clearTimeout(timer);cancelAnimationFrame(frame);fit();
    if(api.reducedMotion())draw();else timer=setTimeout(()=>{fit();draw(true);},1120);
  });
  document.fonts?.ready.then(refresh);addEventListener('resize',refresh);
  fit();draw();
  // Earlier single entry transition for these two case visuals.
  let entryTimer,manualEntry=false;
  function cancelEntry(){manualEntry=true;clearTimeout(entryTimer);}
  group.querySelectorAll('[role="tab"]').forEach(tab=>{
    tab.addEventListener('click',e=>{if(e.isTrusted)cancelEntry();});
    tab.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))cancelEntry();});
  });
  if(!api.reducedMotion()&&'IntersectionObserver'in window){
    const entry=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      entry.disconnect();
      entryTimer=setTimeout(()=>{
        if(manualEntry||api.reducedMotion()||group.dataset.state==='after')return;
        // Native comparison click also cancels its default 2500 ms entry timer.
        group.querySelector('[role="tab"][data-state="after"]').click();
      },650);
    },{threshold:.25});
    entry.observe(group);
  }
}

})(slot,api);}}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  addEventListener('load',init,{once:true});
})();

