(function () {
  'use strict';

  const groups = window.CHUNKS;
  const totalChunks = groups.reduce((sum, group) => sum + group.chunks.length, 0);
  const els = {
    groupNav: document.getElementById('groupNav'),
    groupKicker: document.getElementById('groupKicker'),
    groupTitle: document.getElementById('groupTitle'),
    groupSubtitle: document.getElementById('groupSubtitle'),
    totalCount: document.getElementById('totalCount'),
    progressText: document.getElementById('progressText'),
    progressPercent: document.getElementById('progressPercent'),
    progressFill: document.getElementById('progressFill'),
    cardStage: document.getElementById('cardStage'),
    cardPosition: document.getElementById('cardPosition'),
    prevCard: document.getElementById('prevCard'),
    nextCard: document.getElementById('nextCard'),
    knowButton: document.getElementById('knowButton'),
    cardsView: document.getElementById('cardsView'),
    tableView: document.getElementById('tableView'),
    cardsMode: document.getElementById('cardsMode'),
    tableMode: document.getElementById('tableMode'),
    searchInput: document.getElementById('searchInput'),
    tableWrap: document.getElementById('tableWrap')
  };

  const savedProgress = readStorage('chunk-lab-progress', {});
  const savedState = readStorage('chunk-lab-state', {});
  const state = {
    groupIndex: Number.isInteger(savedState.groupIndex) && savedState.groupIndex < groups.length ? savedState.groupIndex : 0,
    cardIndex: 0,
    mode: savedState.mode === 'table' ? 'table' : 'cards',
    flipped: false,
    query: '',
    progress: savedProgress
  };

  els.totalCount.textContent = totalChunks + ' чанков';

  function readStorage(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (_) { return fallback; }
  }

  function persistState() {
    try { localStorage.setItem('chunk-lab-state', JSON.stringify({ groupIndex: state.groupIndex, mode: state.mode })); } catch (_) {}
  }

  function currentGroup() { return groups[state.groupIndex]; }
  function currentChunk() { return currentGroup().chunks[state.cardIndex]; }
  function chunkKey(index) { return currentGroup().id + '-' + index; }
  function isMastered(index) { return Boolean(state.progress[chunkKey(index)]); }
  function esc(value) { return String(value).replace(/[&<>'"]/g, function (char) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]; }); }

  function renderNav() {
    els.groupNav.innerHTML = groups.map(function (group, index) {
      const active = index === state.groupIndex ? ' is-active' : '';
      const mastered = group.chunks.filter(function (_, chunkIndex) { return Boolean(state.progress[group.id + '-' + chunkIndex]); }).length;
      return '<button class="group-tab' + active + '" style="--tab-color:var(--' + group.color + ')" data-group="' + index + '" type="button">' +
        '<div class="tab-number">0' + (index + 1) + '</div>' +
        '<div class="tab-title">' + esc(group.title) + '</div>' +
        '<div class="tab-count">' + mastered + ' / ' + group.chunks.length + ' отмечено</div></button>';
    }).join('');
  }

  function renderHeader() {
    const group = currentGroup();
    els.groupKicker.textContent = 'ГРУППА 0' + (state.groupIndex + 1);
    els.groupTitle.textContent = group.title;
    els.groupSubtitle.textContent = group.subtitle;
    els.groupTitle.style.setProperty('--group-color', 'var(--' + group.color + ')');
  }

  function renderProgress() {
    const group = currentGroup();
    const mastered = group.chunks.filter(function (_, index) { return isMastered(index); }).length;
    const percent = Math.round(mastered / group.chunks.length * 100);
    els.progressText.textContent = mastered + ' из ' + group.chunks.length + ' отмечено';
    els.progressPercent.textContent = percent + '%';
    els.progressFill.style.width = percent + '%';
    els.progressFill.style.background = 'var(--' + group.color + ')';
  }

  function renderCard() {
    const group = currentGroup();
    const chunk = currentChunk();
    const mastered = isMastered(state.cardIndex);
    const indexLabel = String(state.cardIndex + 1).padStart(2, '0') + ' / ' + String(group.chunks.length).padStart(2, '0');
    els.cardStage.innerHTML = '<div class="flashcard' + (state.flipped ? ' is-flipped' : '') + (mastered ? ' is-mastered' : '') + '" style="--card-color:var(--' + group.color + ')" data-index="' + state.cardIndex + '">' +
      '<button class="card-surface" type="button" aria-label="' + (state.flipped ? 'Скрыть перевод чанка ' : 'Показать перевод чанка ') + esc(chunk.en) + '">' +
        '<div class="card-face card-front">' +
          '<div class="card-top"><span>CHUNK ' + indexLabel + '</span><span class="mastered-pill">' + (mastered ? '✓ знаю' : 'в работе') + '</span></div>' +
          '<div class="chunk-text" lang="en">' + esc(chunk.en) + '</div>' +
          '<div class="card-cue">Нажми, чтобы увидеть смысл</div><div class="card-index">' + indexLabel + '</div>' +
        '</div>' +
        '<div class="card-face card-back">' +
          '<div class="card-top"><span>СМЫСЛ · ' + indexLabel + '</span><span class="mastered-pill">' + (mastered ? '✓ знаю' : 'в работе') + '</span></div>' +
          '<div class="meaning-label">Перевод</div><div class="meaning">' + esc(chunk.ru) + '</div>' +
          '<div class="example-label">Пример из жизни</div><p class="example" lang="en">' + esc(chunk.ex) + '</p>' +
          '<div class="card-index">' + indexLabel + '</div>' +
        '</div>' +
      '</button></div>';
    els.cardPosition.innerHTML = String(state.cardIndex + 1).padStart(2, '0') + ' <span>/ ' + String(group.chunks.length).padStart(2, '0') + '</span>';
    els.knowButton.classList.toggle('is-active', mastered);
    els.knowButton.querySelector('span').textContent = mastered ? 'Убрать отметку' : 'Знаю этот чанк';
  }

  function renderTable() {
    const group = currentGroup();
    const query = state.query.trim().toLowerCase();
    const rows = group.chunks.map(function (chunk, index) { return { chunk: chunk, index: index }; }).filter(function (item) {
      return !query || [item.chunk.en, item.chunk.ru, item.chunk.ex].join(' ').toLowerCase().includes(query);
    });
    if (!rows.length) {
      els.tableWrap.innerHTML = '<div class="empty-state">Ничего не найдено. Попробуй другое слово.</div>';
      return;
    }
    els.tableWrap.innerHTML = '<table class="chunk-table"><thead><tr><th>#</th><th>Чанк</th><th>Смысл</th><th>Пример</th></tr></thead><tbody>' + rows.map(function (item) {
      const chunk = item.chunk;
      return '<tr data-card-index="' + item.index + '"><td>' + String(item.index + 1).padStart(2, '0') + '</td><td lang="en">' + esc(chunk.en) + (isMastered(item.index) ? ' <span aria-label="отмечено">✓</span>' : '') + '</td><td>' + esc(chunk.ru) + '</td><td lang="en">' + esc(chunk.ex) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  function renderMode() {
    const cards = state.mode === 'cards';
    els.cardsView.hidden = !cards;
    els.tableView.hidden = cards;
    els.cardsMode.classList.toggle('is-active', cards);
    els.tableMode.classList.toggle('is-active', !cards);
    els.cardsMode.setAttribute('aria-pressed', String(cards));
    els.tableMode.setAttribute('aria-pressed', String(!cards));
  }

  function renderAll() {
    renderNav(); renderHeader(); renderProgress(); renderCard(); renderTable(); renderMode();
  }

  function setGroup(index) {
    state.groupIndex = index; state.cardIndex = 0; state.flipped = false; state.query = '';
    els.searchInput.value = '';
    persistState(); renderAll();
  }

  function moveCard(step) {
    const count = currentGroup().chunks.length;
    state.cardIndex = (state.cardIndex + step + count) % count;
    state.flipped = false;
    renderCard();
  }

  function toggleMastered() {
    const key = chunkKey(state.cardIndex);
    if (state.progress[key]) delete state.progress[key]; else state.progress[key] = true;
    try { localStorage.setItem('chunk-lab-progress', JSON.stringify(state.progress)); } catch (_) {}
    renderNav(); renderProgress(); renderCard();
  }

  els.groupNav.addEventListener('click', function (event) {
    const tab = event.target.closest('[data-group]');
    if (tab) setGroup(Number(tab.dataset.group));
  });
  els.cardsMode.addEventListener('click', function () { state.mode = 'cards'; persistState(); renderMode(); });
  els.tableMode.addEventListener('click', function () { state.mode = 'table'; persistState(); renderMode(); });
  els.prevCard.addEventListener('click', function () { moveCard(-1); });
  els.nextCard.addEventListener('click', function () { moveCard(1); });
  els.knowButton.addEventListener('click', toggleMastered);
  els.searchInput.addEventListener('input', function (event) { state.query = event.target.value; renderTable(); });
  els.tableWrap.addEventListener('click', function (event) {
    const row = event.target.closest('[data-card-index]');
    if (!row) return;
    state.cardIndex = Number(row.dataset.cardIndex); state.flipped = false; state.mode = 'cards'; persistState(); renderCard(); renderMode();
  });
  els.cardStage.addEventListener('click', function (event) {
    const surface = event.target.closest('.card-surface');
    if (surface && !surface.dataset.swiped) { state.flipped = !state.flipped; renderCard(); }
    if (surface) delete surface.dataset.swiped;
  });

  let pointerStartX = null;
  els.cardStage.addEventListener('pointerdown', function (event) { pointerStartX = event.clientX; });
  els.cardStage.addEventListener('pointerup', function (event) {
    if (pointerStartX === null) return;
    const delta = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(delta) < 48) return;
    const surface = els.cardStage.querySelector('.card-surface');
    if (surface) surface.dataset.swiped = 'true';
    moveCard(delta < 0 ? 1 : -1);
  });
  document.addEventListener('keydown', function (event) {
    if (state.mode !== 'cards' || event.target.matches('input')) return;
    if (event.key === 'ArrowRight') moveCard(1);
    if (event.key === 'ArrowLeft') moveCard(-1);
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); state.flipped = !state.flipped; renderCard(); }
  });

  renderAll();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
