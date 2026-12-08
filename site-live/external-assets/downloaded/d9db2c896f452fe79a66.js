
/* VIEW TOGGLE — изолированный блок */
(function() {
  try {
    var section = document.querySelector('.cases-section');
    var btnGrid = document.getElementById('btnViewGrid');
    var btnList = document.getElementById('btnViewList');
    if (!section || !btnGrid || !btnList) return;

    /* Добавляем list-meta в каждую карточку */
    document.querySelectorAll('.case-card').forEach(function(card) {
      if (card.querySelector('.case-list-meta')) return; /* уже добавлено */
      var tagEl = card.querySelector('.case-tag');
      var industry = tagEl ? tagEl.textContent.trim() : '';
      var tagsRaw = (card.getAttribute('data-tags') || '').split(',').map(function(t){ return t.trim(); }).filter(Boolean);

      var meta = document.createElement('div');
      meta.className = 'case-list-meta';

      if (industry) {
        var ind = document.createElement('span');
        ind.className = 'case-list-industry';
        ind.textContent = industry;
        meta.appendChild(ind);
      }
      if (tagsRaw.length) {
        var tw = document.createElement('div');
        tw.className = 'case-list-tools';
        tagsRaw.slice(0, 4).forEach(function(t) {
          var chip = document.createElement('span');
          chip.className = 'case-list-tool';
          chip.textContent = t;
          tw.appendChild(chip);
        });
        meta.appendChild(tw);
      }
      var readBtn = document.createElement('a');
      readBtn.className = 'case-list-readbtn';
      readBtn.href = card.getAttribute('href') || '#';
      readBtn.innerHTML = 'Читать кейс&nbsp;<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h8M7 3l3 3-3 3"/></svg>';
      readBtn.addEventListener('click', function(e) { e.stopPropagation(); });
      meta.appendChild(readBtn);

      var body = card.querySelector('.case-body');
      if (body) body.appendChild(meta);
    });

    function setView(mode) {
      if (mode === 'list') {
        section.classList.add('view-list');
        btnList.classList.add('active');
        btnGrid.classList.remove('active');
      } else {
        section.classList.remove('view-list');
        btnList.classList.remove('active');
        btnGrid.classList.add('active');
      }
      try { localStorage.setItem('casesView', mode); } catch(e) {}
      section.dispatchEvent(new Event('cases:layoutchange'));
    }

    btnGrid.addEventListener('click', function() { setView('grid'); });
    btnList.addEventListener('click', function() { setView('list'); });

    try {
      if (localStorage.getItem('casesView') === 'list') setView('list');
    } catch(e) {}

  } catch(err) {
    console.warn('ViewToggle error:', err);
  }
})();
