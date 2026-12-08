(function(){
  // ── Словарь синонимов ────────────────────────────────────────────────
  // Группы: слова одной группы ищутся вместе
  var SYN_GROUPS = [
    ['horeca','ресторан','кафе','общепит','гостиница','отель','санаторий'],
    ['производство','завод','фабрика','предприятие','промышленность'],
    ['строительство','стройка','подрядчик'],
    ['недвижимость','девелопер','застройщик','риэлтор'],
    ['логистика','доставка','перевозка','транспорт'],
    ['автобизнес','автосервис','авто','ремонт'],
    ['crm','клиенты','продажи','воронка','сделки','лиды','заявки'],
    ['документооборот','документы','договора','договоры','согласование','эдо','кэдо'],
    ['hr','кадры','персонал','сотрудники','найм','рекрутинг','подбор','аутстаффинг'],
    ['телефония','звонки','звонок','колл-центр'],
    ['склад','остатки','товары','запасы','моисклад'],
    ['аналитика','отчёты','отчеты','статистика','дашборд'],
    ['автоматизация','роботы','бизнес-процессы','смарт-процессы'],
    ['бронирование','bnovo','logus'],
    ['тендер','закупки','поставки'],
    ['вэд','импорт','экспорт','таможня','международные'],
    ['жалобы','рекламации','претензии'],
    ['интеграция','синхронизация','1с'],
  ];

  // Строим плоский словарь из групп
  var SYNONYMS = {};
  SYN_GROUPS.forEach(function(group) {
    group.forEach(function(word) {
      SYNONYMS[word] = group.filter(function(w) { return w !== word; });
    });
  });

  function expandQuery(q) {
    if (!q) return [];
    var terms = [q];
    var words = q.split(/\s+/).filter(Boolean);
    words.forEach(function(w) {
      var syns = SYNONYMS[w];
      if (syns) terms = terms.concat(syns);
    });
    // deduplicate
    return terms.filter(function(t, i) { return terms.indexOf(t) === i; });
  }

  var inp           = document.getElementById('caseSearch');
  var clr           = document.getElementById('opsClear');
  var opsReset      = document.getElementById('opsReset');
  var opsCount      = document.getElementById('opsCount');
  var opsFBadge     = document.getElementById('opsFBadge');
  var opsFilterBtn  = document.getElementById('opsFilterBtn');
  var opsBackdrop   = document.getElementById('opsBackdrop');
  var opsDrawer     = document.getElementById('opsDrawer');
  var opsDrawerClose= document.getElementById('opsDrawerClose');
  var opsApply      = document.getElementById('opsApply');
  var opsDrawerReset= document.getElementById('opsDrawerReset');
  var empty         = document.getElementById('casesEmpty');
  var cards         = Array.prototype.slice.call(document.querySelectorAll('.case-card'));
  var state         = { q: '', tasks: {}, areas: {} };

  function cardTags(c){ var r=c.getAttribute('data-tags')||''; return r?r.split(',').map(function(s){return s.trim();}):[]; }
  function chipIds(id){ return id.split(',').map(function(s){return s.trim();}); }
  function tagsMatch(tags, store){
    var keys=Object.keys(store); if(!keys.length) return true;
    return keys.some(function(k){ return chipIds(k).some(function(id){ return tags.indexOf(id)!==-1; }); });
  }

  function render(){
    var q=(inp.value||'').trim().toLowerCase();
    var sel=Object.keys(state.tasks).length+Object.keys(state.areas).length;
    var active=!!(q||sel);
    if(opsFBadge){ if(sel){opsFBadge.textContent=sel;opsFBadge.classList.add('on');}else{opsFBadge.classList.remove('on');} }
    if(opsFilterBtn) opsFilterBtn.classList.toggle('active', sel>0);
    var matched=0;
    var qTerms = expandQuery(q);
    cards.forEach(function(card){
      var tags=cardTags(card);
      var searchable=(card.textContent+' '+tags.join(' ')).toLowerCase();
      var textMatch = !q || qTerms.some(function(t){ return searchable.indexOf(t) !== -1; });
      var ok=textMatch&&tagsMatch(tags,state.tasks)&&tagsMatch(tags,state.areas);
      if(ok){ matched++; card.style.display=''; }
      else   { card.style.display='none'; }
    });
    if(empty) empty.hidden=matched!==0;
    if(opsCount){
      opsCount.innerHTML='';
      if(active){ var b=document.createElement('b');b.textContent=matched;opsCount.appendChild(document.createTextNode('Найдено кейсов: '));opsCount.appendChild(b); }
    }
    if(opsReset) opsReset.classList.toggle('on',active);
    document.querySelector('.cases-section').dispatchEvent(new Event('cases:layoutchange'));
  }

  function openDrawer(){ opsDrawer.classList.add('open'); opsBackdrop.classList.add('open'); document.body.style.overflow='hidden'; }
  function closeDrawer(){ opsDrawer.classList.remove('open'); opsBackdrop.classList.remove('open'); document.body.style.overflow=''; }

  if(opsFilterBtn)   opsFilterBtn.addEventListener('click', openDrawer);
  if(opsDrawerClose) opsDrawerClose.addEventListener('click', closeDrawer);
  if(opsBackdrop)    opsBackdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeDrawer(); });

  function bindOpts(id, key){
    var w=document.getElementById(id); if(!w) return;
    w.querySelectorAll('.ops-dopt').forEach(function(btn){
      btn.addEventListener('click',function(){
        var store=state[key];
        var did=btn.getAttribute('data-id');
        if(store[did]){ delete store[did]; btn.classList.remove('on'); }
        else{ store[did]=1; btn.classList.add('on'); }
      });
    });
  }
  bindOpts('opsProblems', 'tasks');
  bindOpts('opsAreas',    'areas');

  if(opsApply) opsApply.addEventListener('click',function(){ closeDrawer(); render(); });

  if(opsDrawerReset) opsDrawerReset.addEventListener('click',function(){
    state.tasks={}; state.areas={};
    document.querySelectorAll('.ops-dopt.on').forEach(function(b){b.classList.remove('on');});
    render();
  });

  var deb;
  inp.addEventListener('input',function(){
    state.q=inp.value;
    inp.value?clr.classList.add('on'):clr.classList.remove('on');
    clearTimeout(deb); deb=setTimeout(function(){render();},120);
  });
  if(clr) clr.addEventListener('click',function(){ inp.value='';state.q='';clr.classList.remove('on');render();inp.focus(); });

  function resetAll(){
    inp.value='';state.q='';state.tasks={};state.areas={};
    clr.classList.remove('on');
    document.querySelectorAll('.ops-dopt.on').forEach(function(b){b.classList.remove('on');});
    render();
  }
  if(opsReset) opsReset.addEventListener('click', resetAll);
  var emptyReset=document.getElementById('emptyReset');
  if(emptyReset) emptyReset.addEventListener('click',function(){ resetAll(); inp.focus(); });


  render();
})();


