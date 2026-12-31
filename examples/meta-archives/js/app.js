const statusEl = document.querySelector('[data-status]');
const listEl = document.querySelector('[data-record-list]');
const countEl = document.querySelector('[data-record-count]');
const searchInput = document.querySelector('[data-search-input]');
const modal = document.querySelector('[data-modal]');
const modalContent = document.querySelector('[data-modal-content]');
const modalClose = document.querySelector('[data-modal-close]');

let items = [];
let lastFocusedLink = null;

function setStatus(message) {
  if (statusEl) statusEl.textContent = message;
}

function renderList(filtered) {
  if (!listEl) return;
  listEl.textContent = '';

  if (!filtered.length) {
    const li = document.createElement('li');
    li.className = 'record-meta';
    li.style.padding = '1rem';
    li.textContent = '검색 결과가 없습니다.';
    listEl.append(li);
    return;
  }

  filtered.forEach((item) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `?record=${encodeURIComponent(item.id)}`;
    a.dataset.recordLink = item.id;

    const thumb = document.createElement('img');
    thumb.className = 'record-thumb';
    thumb.src = item.image || 'assets/images/default-thumb.svg';
    thumb.alt = '';
    thumb.loading = 'lazy';
    a.append(thumb);

    const textWrap = document.createElement('span');
    textWrap.className = 'record-text';

    const title = document.createElement('span');
    title.className = 'record-title';
    title.textContent = item.title || '(제목 없음)';

    const meta = document.createElement('span');
    meta.className = 'record-meta';
    let sourceLabel = item.type || '';
    if (item.url) {
      try {
        sourceLabel = new URL(item.url).hostname.replace(/^www\./, '');
      } catch {
        sourceLabel = item.type || '';
      }
    }
    const subjectLabel = Array.isArray(item.subject) ? item.subject[0] : item.subject;
    meta.textContent = [item.date, sourceLabel, subjectLabel].filter(Boolean).join(' · ');

    textWrap.append(title, document.createElement('br'), meta);
    a.append(textWrap);
    li.append(a);
    listEl.append(li);
  });
}

function renderDetail(item) {
  modalContent.textContent = '';

  const heading = document.createElement('h2');
  heading.id = 'modal-title';
  heading.textContent = item.title || '(제목 없음)';
  modalContent.append(heading);

  if (item.image) {
    const img = document.createElement('img');
    img.className = 'detail-image';
    img.src = item.image;
    img.alt = item.title || '';
    modalContent.append(img);
  }

  const fields = [
    ['만든 사람', item.creator],
    ['날짜', item.date],
    ['유형', item.type],
    ['주제어', Array.isArray(item.subject) ? item.subject.join(', ') : item.subject],
    ['설명', item.description],
    ['권리 정보', item.rights],
    ['출처 링크', item.url],
    ['식별자', item.id],
  ];

  const dl = document.createElement('dl');
  dl.className = 'detail';
  fields.forEach(([label, value]) => {
    const empty = !value || !String(Array.isArray(value) ? value.join(', ') : value).trim();
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    if (label === '출처 링크' && !empty) {
      const link = document.createElement('a');
      link.href = value;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = value;
      dd.append(link);
    } else if (empty) {
      dd.textContent = '없음';
      dd.className = 'is-empty';
    } else {
      dd.textContent = value;
    }
    row.append(dt, dd);
    dl.append(row);
  });
  modalContent.append(dl);
}

function openModal(item, trigger) {
  if (!modal || !item) return;
  lastFocusedLink = trigger || null;
  renderDetail(item);
  modal.hidden = false;
  document.body.classList.add('modal-open');
  modalClose.focus();
}

function closeModal() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
  if (lastFocusedLink) lastFocusedLink.focus();
}

function applyFilter() {
  if (!searchInput) return;
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    renderList(items);
    return;
  }
  const filtered = items.filter((item) =>
    [item.title, item.creator, item.description, item.type, ...(item.subject || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(query),
  );
  renderList(filtered);
}

async function loadItems() {
  try {
    const response = await fetch('data/data.json');
    if (!response.ok) throw new Error(`데이터를 불러오지 못했습니다. (${response.status})`);
    const data = await response.json();
    items = Array.isArray(data.items) ? data.items : [];
    if (data.site && data.site.title) {
      document.title = data.site.title;
      const siteTitleEl = document.querySelector('[data-site-title]');
      if (siteTitleEl) siteTitleEl.textContent = data.site.title;
    }
    if (data.site && data.site.headline) {
      const siteHeadlineEl = document.querySelector('[data-site-headline]');
      if (siteHeadlineEl) siteHeadlineEl.textContent = data.site.headline;
    }
    if (data.site && data.site.description) {
      const siteDescriptionEl = document.querySelector('[data-site-description]');
      if (siteDescriptionEl) siteDescriptionEl.textContent = data.site.description;
    }
  } catch (error) {
    setStatus('데이터를 불러오지 못했습니다. 로컬 서버를 켜고 이 폴더에서 실행해 주세요.');
    return;
  }

  if (countEl) countEl.textContent = `총 ${items.length}건`;
  setStatus('');
  renderList(items);

  if (searchInput) searchInput.addEventListener('input', applyFilter);

  if (listEl) {
    listEl.addEventListener('click', (event) => {
      const link = event.target.closest('[data-record-link]');
      if (!link) return;
      event.preventDefault();
      const item = items.find((entry) => entry.id === link.dataset.recordLink);
      openModal(item, link);
    });
  }

  const initialId = new URLSearchParams(window.location.search).get('record');
  if (initialId) {
    const item = items.find((entry) => entry.id === initialId);
    if (item) openModal(item, null);
  }
}

if (modalClose) modalClose.addEventListener('click', closeModal);
if (modal) {
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
}
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

loadItems();

const helpModal = document.querySelector('[data-help-modal]');
const helpOpen = document.querySelector('[data-help-open]');
const helpClose = document.querySelector('[data-help-close]');

function closeHelpModal() {
  if (!helpModal || helpModal.hidden) return;
  helpModal.hidden = true;
  const recordModal = document.querySelector('[data-modal]');
  if (!recordModal || recordModal.hidden) document.body.classList.remove('modal-open');
  if (helpOpen) helpOpen.focus();
}

if (helpOpen && helpModal) {
  helpOpen.addEventListener('click', () => {
    helpModal.hidden = false;
    document.body.classList.add('modal-open');
    if (helpClose) helpClose.focus();
  });
}
if (helpClose) helpClose.addEventListener('click', closeHelpModal);
if (helpModal) {
  helpModal.addEventListener('click', (event) => {
    if (event.target === helpModal) closeHelpModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !helpModal.hidden) closeHelpModal();
  });
}
