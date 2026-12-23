(function () {
  'use strict';

  const groups = window.CHUNKS;
  const els = {
    groupNav: document.getElementById('groupNav'),
    groupKicker: document.getElementById('groupKicker'),
    groupTitle: document.getElementById('groupTitle'),
    groupSubtitle: document.getElementById('groupSubtitle'),
    cardStage: document.getElementById('cardStage'),
    cardPosition: document.getElementById('cardPosition'),
    prevCard: document.getElementById('prevCard'),
    nextCard: document.getElementById('nextCard'),
    cardsView: document.getElementById('cardsView'),
    tableView: document.getElementById('tableView'),
    cardsMode: document.getElementById('cardsMode'),
    tableMode: document.getElementById('tableMode'),
    tableWrap: document.getElementById('tableWrap')
  };

  const state = {
    groupIndex: 0,
    cardIndex: 0,
    mode: 'cards',
    flipped: false
  };

  function currentGroup() { return groups[state.groupIndex]; }
  function currentChunk() { return currentGroup().chunks[state.cardIndex]; }
  function esc(value) { return String(value).replace(/[&<>'"]/g, function (char) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]; }); }

  function renderNav() {
    els.groupNav.innerHTML = groups.map(function (group, index) {
      const active = index === state.groupIndex ? ' is-active' : '';
      return '<button class="group-tab' + active + '" style="--tab-color:var(--' + group.color + ')" data-group="' + index + '" type="button">' +
        '<div class="tab-number">0' + (index + 1) + '</div>' +
        '<div class="tab-title">' + esc(group.title) + '</div>' +
        '<div class="tab-count">' + group.chunks.length + ' карточек</div></button>';
    }).join('');
  }

  function renderHeader() {
    const group = currentGroup();
    els.groupKicker.textContent = 'ГРУППА 0' + (state.groupIndex + 1);
    els.groupTitle.textContent = group.title;
    els.groupSubtitle.textContent = group.subtitle;
  }

  function renderCard() {
    const group = currentGroup();
    const chunk = currentChunk();
    const indexLabel = String(state.cardIndex + 1).padStart(2, '0') + ' / ' + String(group.chunks.length).padStart(2, '0');
    els.cardStage.innerHTML = '<div class="flashcard' + (state.flipped ? ' is-flipped' : '') + '" style="--card-color:var(--' + group.color + ')" data-index="' + state.cardIndex + '">' +
      '<button class="card-surface" type="button" aria-label="' + (state.flipped ? 'Скрыть перевод чанка ' : 'Показать перевод чанка ') + esc(chunk.en) + '">' +
        '<div class="card-face card-front">' +
          '<div class="card-top"><span>CHUNK ' + indexLabel + '</span><span>нажми на карточку</span></div>' +
          '<div class="chunk-text" lang="en">' + esc(chunk.en) + '</div>' +
          '<div class="card-index">' + indexLabel + '</div>' +
        '</div>' +
        '<div class="card-face card-back">' +
          '<div class="card-top"><span>СМЫСЛ · ' + indexLabel + '</span><span>перевод и пример</span></div>' +
          '<div class="card-back-content"><div class="meaning-label">Перевод</div><div class="meaning">' + esc(chunk.ru) + '</div>' +
          '<div class="example-label">Пример из жизни</div><p class="example" lang="en">' + esc(chunk.ex) + '</p></div>' +
          '<div class="card-index">' + indexLabel + '</div>' +
        '</div>' +
      '</button></div>';
    els.cardPosition.innerHTML = String(state.cardIndex + 1).padStart(2, '0') + ' <span>/ ' + String(group.chunks.length).padStart(2, '0') + '</span>';
  }

  function renderTable() {
    const group = currentGroup();
    const rows = group.chunks.map(function (chunk, index) { return { chunk: chunk, index: index }; });
    els.tableWrap.innerHTML = '<table class="chunk-table"><thead><tr><th>#</th><th>Чанк</th><th>Смысл</th><th>Пример</th></tr></thead><tbody>' + rows.map(function (item) {
      const chunk = item.chunk;
      return '<tr data-card-index="' + item.index + '"><td>' + String(item.index + 1).padStart(2, '0') + '</td><td lang="en">' + esc(chunk.en) + '</td><td>' + esc(chunk.ru) + '</td><td lang="en">' + esc(chunk.ex) + '</td></tr>';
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
    renderNav(); renderHeader(); renderCard(); renderTable(); renderMode();
  }

  function setGroup(index) {
    state.groupIndex = index; state.cardIndex = 0; state.flipped = false;
    renderAll();
  }

  function moveCard(step) {
    const count = currentGroup().chunks.length;
    state.cardIndex = (state.cardIndex + step + count) % count;
    state.flipped = false;
    renderCard();
  }

  els.groupNav.addEventListener('click', function (event) {
    const tab = event.target.closest('[data-group]');
    if (tab) setGroup(Number(tab.dataset.group));
  });
  els.cardsMode.addEventListener('click', function () { state.mode = 'cards'; renderMode(); });
  els.tableMode.addEventListener('click', function () { state.mode = 'table'; renderMode(); });
  els.prevCard.addEventListener('click', function () { moveCard(-1); });
  els.nextCard.addEventListener('click', function () { moveCard(1); });
  els.tableWrap.addEventListener('click', function (event) {
    const row = event.target.closest('[data-card-index]');
    if (!row) return;
    state.cardIndex = Number(row.dataset.cardIndex); state.flipped = false; state.mode = 'cards'; renderCard(); renderMode();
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
