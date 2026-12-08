(() => {
  const root = document.getElementById('alfakvest-maintenance');
  if (!root || root.dataset.initialized) return;
  root.dataset.initialized = 'true';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for(const comparison of root.querySelectorAll('[data-process]')) {
    const kind=comparison.dataset.process,stage=comparison.querySelector('.process-stage'),svg=comparison.querySelector('svg');
    const cards=[...comparison.querySelectorAll('[data-process-key]')],buttons=[...comparison.querySelectorAll('[data-process-state]')];
    const caption=comparison.querySelector('.process-caption'),origin=comparison.querySelector('.process-origin'),summary=comparison.querySelector('.process-summary');
    let state='before',manual=false,autoTimer,settleTimer,lastWidth=0,metrics;
    function measure(card,width,variant){
      const probe=card.cloneNode(true);probe.removeAttribute('data-process-key');probe.setAttribute('aria-hidden','true');
      for(const tag of ['b','small']){const text=probe.querySelector(tag);text.textContent=text.dataset[variant];}
      Object.assign(probe.style,{position:'absolute',width:`${width}px`,height:'auto',minHeight:'0',visibility:'hidden',transition:'none',left:'0',top:'0'});
      stage.append(probe);const h=Math.ceil(probe.getBoundingClientRect().height);probe.remove();return h;
    }
    function layout(force=false){
      const w=stage.clientWidth;if(!w)return;
      if(force||w!==lastWidth||!metrics){
        lastWidth=w;const mobile=w<640;
        const beforeWidth=w*(kind==='pipeline'?.44:.44),afterWidth=kind==='pipeline'?(w-88)/3:(w-100)/3;
        const narrow=mobile?w*.78:Math.min(beforeWidth,afterWidth);
        const h=Math.max(120,...cards.flatMap(c=>['before','after'].map(v=>measure(c,narrow,v))));
        metrics={w,mobile,h,beforeWidth,afterWidth};
      }
      const {w:width,mobile,h,beforeWidth,afterWidth}=metrics;const gap=30;
      if(mobile){
        const space=kind==='pipeline'?54:46;
        cards.forEach((c,i)=>{
          let cw,left;
          if(kind==='reporting'&&i<2){cw=width*.78;left=state==='before'&&i===1?width*.1:0;}
          else{cw=state==='before'?width*.88:width;left=state==='before'&&i%2?width-cw:0;}
          Object.assign(c.style,{left:`${left}px`,top:`${i*(h+space)}px`,width:`${cw}px`,height:`${h}px`});
        });
        let height=cards.length*h+(cards.length-1)*space;
        if(summary){summary.style.top=`${height+24}px`;height+=86;}
        stage.style.height=`${height}px`;
      } else if(kind==='pipeline'){
        const before=[[0,0],[width-beforeWidth,h*.55],[0,h*1.1]];
        const after=[[0,0],[afterWidth+44,h*.55],[2*(afterWidth+44),h*1.1]];
        cards.forEach((c,i)=>Object.assign(c.style,{left:`${(state==='before'?before:after)[i][0]}px`,top:`${(state==='before'?before:after)[i][1]}px`,width:`${state==='before'?beforeWidth:afterWidth}px`,height:`${h}px`}));
        if(summary)summary.style.top=`${h*2.1+52}px`;stage.style.height=`${h*2.1+24}px`;
      } else {
        const before=[[0,0],[0,h+gap],[width-beforeWidth,0],[width-beforeWidth,h+gap]];
        const after=[[0,0],[0,h+gap],[afterWidth+50,(h+gap)/2],[2*(afterWidth+50),(h+gap)/2]];
        cards.forEach((c,i)=>Object.assign(c.style,{left:`${(state==='before'?before:after)[i][0]}px`,top:`${(state==='before'?before:after)[i][1]}px`,width:`${state==='before'?beforeWidth:afterWidth}px`,height:`${h}px`}));
        stage.style.height=`${2*h+gap}px`;
      }
    }
    function draw(){
      svg.replaceChildren();const ns='http://www.w3.org/2000/svg',frame=stage.getBoundingClientRect();
      svg.setAttribute('viewBox',`0 0 ${frame.width} ${frame.height}`);
      const boxes=cards.map(c=>{const left=parseFloat(c.style.left),top=parseFloat(c.style.top),width=parseFloat(c.style.width),height=parseFloat(c.style.height);return {left,right:left+width,top,bottom:top+height,cx:left+width/2,cy:top+height/2};});
      function path(type,d){const p=document.createElementNS(ns,'path');p.setAttribute('class',type);p.setAttribute('d',d);svg.append(p);}
      function tip(x,y,direction){
        const d=direction==='down'?`M ${x} ${y} L ${x-4} ${y-7} L ${x+4} ${y-7} Z`:direction==='up'?`M ${x} ${y} L ${x-4} ${y+7} L ${x+4} ${y+7} Z`:direction==='left'?`M ${x} ${y} L ${x+7} ${y-4} L ${x+7} ${y+4} Z`:`M ${x} ${y} L ${x-7} ${y-4} L ${x-7} ${y+4} Z`;
        path('process-tip',d);
      }
      function edge(from,to,port=0){
        const a=boxes[from],b=boxes[to];
        if(metrics.mobile){
          const x1=a.cx,y1=a.bottom+3,x2=b.cx+port,y2=b.top-5,end=y2-7,mid=(y1+end)/2;
          path('process-wire',`M ${x1} ${y1} C ${x1} ${mid} ${x2} ${mid} ${x2} ${end}`);tip(x2,y2,'down');
        } else {
          const right=b.cx>a.cx,vertical=Math.abs(b.cx-a.cx)<10;
          if(vertical){
            const x=a.cx,y1=a.bottom+3,y2=b.top-5;path('process-wire',`M ${x} ${y1} L ${x} ${y2-7}`);tip(x,y2,'down');return;
          }
          const x1=right?a.right+3:a.left-3,y1=a.cy,x2=right?b.left-5:b.right+5,y2=b.cy+port,end=right?x2-7:x2+7,mid=(x1+end)/2;
          path('process-wire',`M ${x1} ${y1} C ${mid} ${y1} ${mid} ${y2} ${end} ${y2}`);tip(x2,y2,right?'right':'left');
        }
      }
      if(kind==='pipeline'){
        edge(0,1);edge(1,2);
      } else if(metrics.mobile){
        const rail=metrics.w-6,target=boxes[2],bend=target.top-20,tipY=target.top-5;
        for(const b of boxes.slice(0,2))path('process-wire',`M ${b.right+3} ${b.cy} L ${rail} ${b.cy}`);
        path('process-wire',`M ${rail} ${boxes[0].cy} L ${rail} ${bend} L ${target.cx} ${bend} L ${target.cx} ${tipY-7}`);tip(target.cx,tipY,'down');edge(2,3);
      } else{edge(0,2,-18);edge(1,2,18);edge(2,3);}
    }
    function change(next,user=false){
      if(user){manual=true;clearTimeout(autoTimer);}if(next===state)return;
      clearTimeout(settleTimer);state=next;comparison.dataset.state=next;comparison.dataset.processMoving='true';
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.processState===next)));
      for(const el of comparison.querySelectorAll('[data-before][data-after]'))el.textContent=el.dataset[next];
      layout();const finish=()=>{draw();delete comparison.dataset.processMoving;};
      if(reduced.matches)finish();else settleTimer=setTimeout(finish,1020);
    }
    comparison.dataset.processPreparing='true';comparison.dataset.processReady='true';layout(true);draw();requestAnimationFrame(()=>delete comparison.dataset.processPreparing);
    buttons.forEach((b,i)=>{b.addEventListener('click',()=>change(b.dataset.processState,true));b.addEventListener('keydown',e=>{let target;if(['ArrowLeft','ArrowRight'].includes(e.key))target=buttons[1-i];if(e.key==='Home')target=buttons[0];if(e.key==='End')target=buttons[1];if(!target)return;e.preventDefault();target.focus();change(target.dataset.processState,true);});});
    if('ResizeObserver' in window)new ResizeObserver(()=>{if(stage.clientWidth!==lastWidth){comparison.dataset.processPreparing='true';layout(true);draw();requestAnimationFrame(()=>delete comparison.dataset.processPreparing);}}).observe(stage);
    document.fonts?.ready.then(()=>{comparison.dataset.processPreparing='true';layout(true);draw();requestAnimationFrame(()=>delete comparison.dataset.processPreparing);});
    if(!reduced.matches&&'IntersectionObserver' in window){const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;observer.disconnect();if(!manual)autoTimer=setTimeout(()=>change('after'),2300);},{threshold:.65});observer.observe(comparison.querySelector('.process-toggle'));}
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
