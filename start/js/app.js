/*
 * 목록과 검색, 상세 창을 맡는 코드입니다.
 * data/my_data/data.json을 읽어 화면을 만들고, site.texts에 있는 화면 문구를 이 파일에서 적용합니다.
 * 상세 화면의 항목 이름(만든 사람, 날짜 등)은 renderDetail 안의 fields 배열에서 바꿉니다.
 */

// 화면 요소 찾기. index.html의 data-* 속성과 짝을 이룹니다.
const statusEl = document.querySelector('[data-status]');
const listEl = document.querySelector('[data-record-list]');
const countEl = document.querySelector('[data-record-count]');
const searchInput = document.querySelector('[data-search-input]');
const modal = document.querySelector('[data-modal]');
const modalContent = document.querySelector('[data-modal-content]');
const modalClose = document.querySelector('[data-modal-close]');

// 데이터를 담아 두는 상태 값입니다.
let items = [];
let emptyResultsText = '검색 결과가 없습니다.';
let lastFocusedLink = null;

// 상태 문구(건수 안내, 오류 안내)를 화면에 표시합니다.
function setStatus(message) {
  if (statusEl) statusEl.textContent = message;
}

// 기록 목록 그리기입니다. 검색 결과가 없으면 빈 안내 문구를 보여 줍니다.
function renderList(filtered) {
  if (!listEl) return;
  listEl.textContent = '';

  if (!filtered.length) {
    const li = document.createElement('li');
    li.className = 'record-meta';
    li.style.padding = '1rem';
    li.textContent = emptyResultsText;
    listEl.append(li);
    return;
  }

  filtered.forEach((item) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `?record=${encodeURIComponent(item.id)}`;
    a.dataset.recordLink = item.id;

    // 썸네일. 이미지가 없으면 기본 썸네일을 대신 붙입니다.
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

    // 제목 아래 부가 정보. 날짜, 출처 이름, 첫 주제어를 한 줄로 만듭니다.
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

// 상세 창 내용 그리기입니다.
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

  // 상세 항목 이름과 값을 정합니다. 항목 이름을 바꾸려면 여기서 고칩니다.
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

// 상세를 열고, 닫은 뒤 돌아갈 위치를 기억합니다.
function openModal(item, trigger) {
  if (!modal || !item) return;
  lastFocusedLink = trigger || null;
  renderDetail(item);
  modal.hidden = false;
  document.body.classList.add('modal-open');
  modalClose.focus();
}

// 상세를 닫고 배경 스크롤을 되돌린 뒤 원래 위치로 포커스를 돌립니다.
function closeModal() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
  if (lastFocusedLink) lastFocusedLink.focus();
}

// 검색어에 맞는 기록만 남겨 목록을 다시 그립니다.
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

// data/my_data/data.json을 읽어오고 화면 문구를 적용한 뒤 목록을 처음 그립니다.
async function loadItems() {
  try {
    const response = await fetch('data/my_data/data.json');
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
    // 고정 문구 적용. site.texts 값이 없으면 index.html의 기본 문구가 그대로 남습니다.
    if (data.site && data.site.texts) {
      const texts = data.site.texts;
      const setText = (selector, value) => { const el = document.querySelector(selector); if (el && value) el.textContent = value; };
      setText('#records-title', texts.recordsTitle);
      setText('[data-help-open]', texts.helpButton);
      setText('[data-footer-note]', texts.footerNote);
      setText('[data-chat-intro]', texts.chatIntro);
      setText('[data-chat-greeting]', texts.chatGreeting);
      setText('[data-chat-submit]', texts.chatSubmit);
      const chatTitleEl = document.getElementById('chat-title');
      if (chatTitleEl && texts.chatTitle) chatTitleEl.textContent = texts.chatTitle;
      if (texts.emptyResults) emptyResultsText = texts.emptyResults;
      if (searchInput) {
        if (texts.searchPlaceholder) searchInput.placeholder = texts.searchPlaceholder;
        if (texts.searchLabel) searchInput.setAttribute('aria-label', texts.searchLabel);
      }
      const chatInput = document.querySelector('[data-chat-form] input[name="question"]');
      if (chatInput && texts.chatPlaceholder) chatInput.placeholder = texts.chatPlaceholder;
      const footerLink = document.querySelector('[data-footer-link]');
      if (footerLink) {
        if (texts.footerLinkLabel) footerLink.textContent = texts.footerLinkLabel;
        if (texts.footerLinkUrl) footerLink.href = texts.footerLinkUrl;
      }
    }
  } catch (error) {
    setStatus('데이터를 불러오지 못했습니다. 로컬 서버를 켜고 이 폴더에서 실행해 주세요.');
    return;
  }

  if (countEl) countEl.textContent = `총 ${items.length}건`;
  setStatus('');
  renderList(items);

  if (searchInput) searchInput.addEventListener('input', applyFilter);

  // 목록 클릭을 한 번에 받아서, 눌린 기록의 상세를 엽니다.
  if (listEl) {
    listEl.addEventListener('click', (event) => {
      const link = event.target.closest('[data-record-link]');
      if (!link) return;
      event.preventDefault();
      const item = items.find((entry) => entry.id === link.dataset.recordLink);
      openModal(item, link);
    });
  }

  // 주소에 ?record=값이 있으면 그 기록의 상세를 바로 엽니다.
  const initialId = new URLSearchParams(window.location.search).get('record');
  if (initialId) {
    const item = items.find((entry) => entry.id === initialId);
    if (item) openModal(item, null);
  }
}

// 닫기 버튼으로 상세를 닫습니다.
if (modalClose) modalClose.addEventListener('click', closeModal);
if (modal) {
  // 배경막 바깥쪽을 누르면 상세를 닫습니다.
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
}
// Escape 키로 상세를 닫습니다.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

// 시작점. 페이지를 열면 데이터를 불러옵니다.
loadItems();

// 사용 안내 창 요소입니다.
const helpModal = document.querySelector('[data-help-modal]');
const helpOpen = document.querySelector('[data-help-open]');
const helpClose = document.querySelector('[data-help-close]');

// 사용 안내를 닫고, 상세 창이 없을 때만 배경 스크롤을 되돌립니다.
function closeHelpModal() {
  if (!helpModal || helpModal.hidden) return;
  helpModal.hidden = true;
  const recordModal = document.querySelector('[data-modal]');
  if (!recordModal || recordModal.hidden) document.body.classList.remove('modal-open');
  if (helpOpen) helpOpen.focus();
}

// 사용 안내 버튼을 누르면 안내 창을 엽니다.
if (helpOpen && helpModal) {
  helpOpen.addEventListener('click', () => {
    helpModal.hidden = false;
    document.body.classList.add('modal-open');
    // 안내 창 닫기 버튼 연결입니다.
    if (helpClose) helpClose.focus();
  });
}
// 안내 창 닫기 버튼 연결입니다.
if (helpClose) helpClose.addEventListener('click', closeHelpModal);
if (helpModal) {
  helpModal.addEventListener('click', (event) => {
    if (event.target === helpModal) closeHelpModal();
  });
  // Escape 키로 사용 안내 창을 닫습니다.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !helpModal.hidden) closeHelpModal();
  });
}
