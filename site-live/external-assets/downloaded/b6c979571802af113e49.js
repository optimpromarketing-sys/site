(() => {const root=document.getElementById('alfakvest-feedback');if(!root||root.dataset.initialized)return;root.dataset.initialized='true';const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const cmp of root.querySelectorAll('[data-flow]')){
 const stage=cmp.querySelector('.flow-stage'),cards=[...cmp.querySelectorAll('.flow-node')],svg=cmp.querySelector('svg'),buttons=[...cmp.querySelectorAll('[data-flow-state]')];let state='before',timer,autoTimer,manual=false,lastWidth=0;
 function measure(card,width){const probe=card.cloneNode(true);Object.assign(probe.style,{position:'absolute',width:width+'px',height:'auto',visibility:'hidden',transition:'none',left:'0',top:'0'});stage.append(probe);let max=0;for(const s of ['before','after']){for(const t of probe.querySelectorAll('[data-before]'))t.textContent=t.dataset[s];max=Math.max(max,probe.offsetHeight);}probe.remove();return max;}
 function draw(){svg.replaceChildren();const ns='http://www.w3.org/2000/svg';svg.setAttribute('viewBox',`0 0 ${stage.clientWidth} ${stage.clientHeight}`);function path(d,cls=''){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',cls);svg.append(p);}const branch=state==='after'&&cmp.dataset.flow==='handling',mobile=stage.clientWidth<650;const edges=branch?[[0,1],[1,2],[1,3]]:[[0,1],[1,2],[2,3]];
 for(const [a,b] of edges){const f=cards[a],t=cards[b];let x1,y1,x2,y2,d,tip;const down=mobile||branch|| (cmp.dataset.flow==='collection'&&state==='before'&&a===1);
 if(down){x1=f.offsetLeft+f.offsetWidth/2;y1=f.offsetTop+f.offsetHeight+4;x2=t.offsetLeft+t.offsetWidth/2;y2=t.offsetTop-5;const mid=(y1+y2)/2;d=`M ${x1} ${y1} L ${x1} ${mid} L ${x2} ${mid} L ${x2} ${y2-7}`;tip=`M ${x2} ${y2} L ${x2-4} ${y2-7} L ${x2+4} ${y2-7} Z`;}
 else{const reverse=t.offsetLeft<f.offsetLeft;x1=reverse?f.offsetLeft-4:f.offsetLeft+f.offsetWidth+4;y1=f.offsetTop+f.offsetHeight/2;x2=reverse?t.offsetLeft+t.offsetWidth+5:t.offsetLeft-5;y2=t.offsetTop+t.offsetHeight/2;const sign=reverse?-1:1;d=`M ${x1} ${y1} L ${x2-sign*7} ${y2}`;tip=`M ${x2} ${y2} L ${x2-sign*7} ${y2-4} L ${x2-sign*7} ${y2+4} Z`;}
 path(d);path(tip,'flow-tip');}}
 function layout(){const w=stage.clientWidth;if(!w)return;lastWidth=w;const mobile=w<650,branch=state==='after'&&cmp.dataset.flow==='handling',snake=state==='before'&&cmp.dataset.flow==='collection';const gap=mobile?36:40;const cw=mobile?w:branch||snake?(w-gap)/2:(w-3*gap)/4;const h=Math.max(...cards.map(c=>measure(c,cw)),135);let boxes;
 if(mobile)boxes=cards.map((c,i)=>({x:0,y:i*(h+gap),w:cw}));
 else if(branch)boxes=[{x:(w-cw)/2,y:0,w:cw},{x:(w-cw)/2,y:h+gap,w:cw},{x:0,y:2*(h+gap),w:cw},{x:cw+gap,y:2*(h+gap),w:cw}];
 else if(snake)boxes=[{x:0,y:0,w:cw},{x:cw+gap,y:0,w:cw},{x:cw+gap,y:h+gap,w:cw},{x:0,y:h+gap,w:cw}];
 else boxes=cards.map((c,i)=>({x:i*(cw+gap),y:0,w:cw}));
 // On narrow screens the two branch outcomes stay parallel in meaning; each gets a direct edge.
 if(mobile&&branch){boxes[2].w=(w-18)/2;boxes[3]={x:(w+18)/2,y:boxes[2].y,w:(w-18)/2};const hh=Math.max(...cards.map((c,i)=>measure(c,boxes[i].w)));cards.forEach((c,i)=>Object.assign(c.style,{left:boxes[i].x+'px',top:boxes[i].y+'px',width:boxes[i].w+'px',height:(i>1?hh:h)+'px'}));stage.style.height=(boxes[2].y+hh)+'px';}
 else{cards.forEach((c,i)=>Object.assign(c.style,{left:boxes[i].x+'px',top:boxes[i].y+'px',width:boxes[i].w+'px',height:h+'px'}));stage.style.height=(Math.max(...boxes.map(b=>b.y))+h)+'px';}}
 function refresh(){clearTimeout(timer);delete cmp.dataset.flowSettled;layout();const finish=()=>{draw();cmp.dataset.flowSettled='true';};if(reduced.matches)finish();else timer=setTimeout(finish,760);}
 function change(next,user=false){if(user){manual=true;clearTimeout(autoTimer);}state=next;cmp.dataset.state=next;for(const t of cmp.querySelectorAll('[data-before]'))t.textContent=t.dataset[next];buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.flowState===next)));refresh();}
 cmp.dataset.flowPreparing='true';cmp.dataset.flowReady='true';change('before');requestAnimationFrame(()=>delete cmp.dataset.flowPreparing);
 buttons.forEach((b,i)=>{b.addEventListener('click',()=>change(b.dataset.flowState,true));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const target=buttons[e.key==='Home'?0:e.key==='End'?1:1-i];target.focus();change(target.dataset.flowState,true);});});
 if('ResizeObserver'in window)new ResizeObserver(()=>{if(stage.clientWidth!==lastWidth)refresh();}).observe(stage);document.fonts?.ready.then(refresh);
 if(!reduced.matches&&'IntersectionObserver'in window){const obs=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;obs.disconnect();if(!manual)autoTimer=setTimeout(()=>change('after'),2600);},{threshold:.7});obs.observe(cmp.querySelector('.flow-toggle'));}
}
  for(const comparison of root.querySelectorAll('[data-text-compare]')) {
    const buttons=[...comparison.querySelectorAll('[data-text-state]')],container=comparison.querySelector('.ba-panels'),panels=[...container.children];
    let state='before',timer,autoTimer,manual=false;
    function measure(){let height=0;panels.forEach(p=>{if(p.hidden)p.dataset.measuring='true';height=Math.max(height,p.getBoundingClientRect().height);delete p.dataset.measuring;});container.style.setProperty('--text-panel-height',`${Math.ceil(height)}px`);}
    function render(next){state=next;panels.forEach(p=>p.hidden=!p.classList.contains(next));buttons.forEach(b=>{const active=b.dataset.textState===next;b.setAttribute('aria-selected',String(active));b.classList.toggle('active',active);b.tabIndex=active?0:-1;});comparison.querySelector('.ba-toggle').classList.toggle('show-after',next==='after');}
    function change(next,user=false){if(user){manual=true;clearTimeout(autoTimer);}if(next===state)return;clearTimeout(timer);if(reduced.matches){render(next);return;}container.dataset.textPhase='exit';timer=setTimeout(()=>{render(next);container.dataset.textPhase='enter';timer=setTimeout(()=>delete container.dataset.textPhase,720);},185);}
    buttons.forEach((b,i)=>{b.addEventListener('click',()=>change(b.dataset.textState,true));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();buttons[1-i].focus();change(buttons[1-i].dataset.textState,true);});});
    render('before');comparison.dataset.textReady='true';measure();if('ResizeObserver' in window)new ResizeObserver(measure).observe(comparison);document.fonts?.ready.then(measure);
    if(!reduced.matches&&'IntersectionObserver' in window){const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;observer.disconnect();if(!manual)autoTimer=setTimeout(()=>change('after'),2500);},{threshold:.6});observer.observe(comparison.querySelector('.ba-toggle'));}
  }
  for(const chart of root.querySelectorAll('.control-estimate')) {
    if(reduced.matches||!('IntersectionObserver' in window))continue;
    chart.dataset.chartMotion='true';
    const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;observer.disconnect();chart.dataset.chartVisible='true';},{threshold:.3});observer.observe(chart);
  }
  for(const chart of root.querySelectorAll('.feedback-business-chart')){if(reduced.matches||!('IntersectionObserver'in window))continue;chart.dataset.chartMotion='true';const obs=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;obs.disconnect();chart.dataset.chartVisible='true';},{threshold:.3});obs.observe(chart);}
  for(const counter of root.querySelectorAll('[data-feedback-count]')) {
    if(reduced.matches || !('IntersectionObserver' in window)) continue;
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      const target=Number(counter.dataset.feedbackCount),started=performance.now();
      counter.dataset.counting='true';
      function frame(now){
        const progress=Math.min(1,(now-started)/1000);
        counter.textContent=Math.round(target*(1-Math.pow(1-progress,3))).toLocaleString('ru-RU');
        if(progress<1)requestAnimationFrame(frame);else delete counter.dataset.counting;
      }
      requestAnimationFrame(frame);
    },{threshold:.7});
    observer.observe(counter);
  }
  const dialog = root.querySelector('.ak-image-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    for (const link of root.querySelectorAll('[data-zoom]')) {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = dialog.querySelector('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        dialog.querySelector('figcaption').textContent = link.closest('figure').querySelector('figcaption').textContent;
        dialog.showModal();
      });
    }
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  }

  const canvas = root.querySelector('canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;
  const points = Array.from({ length: 44 }, () => [Math.random(), Math.random()]);
  function drawBackground() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    points.forEach(([x, y], index) => {
      const left = x * width;
      const top = y * height;
      context.fillStyle = 'rgba(47,199,247,.29)';
      context.beginPath();
      context.arc(left, top, 1.5, 0, 2 * Math.PI);
      context.fill();
      for (const [otherX, otherY] of points.slice(index + 1)) {
        const distance = Math.hypot((otherX - x) * width, (otherY - y) * height);
        if (distance > 155) continue;
        context.strokeStyle = 'rgba(47,199,247,.07)';
        context.beginPath();
        context.moveTo(left, top);
        context.lineTo(otherX * width, otherY * height);
        context.stroke();
      }
    });
  }
  drawBackground();
  window.addEventListener('resize', drawBackground);
})();
