import { loadArchive } from './data.js';
import { searchRecords } from './search.js';

const state = { collections: [], records: [], query: '', collectionId: '', selectedId: '' };
const elements = {
  filters: document.querySelector('#collection-filter'),
  search: document.querySelector('#search-input'),
  count: document.querySelector('#result-count'),
  list: document.querySelector('#record-list'),
  detail: document.querySelector('#record-detail'),
  status: document.querySelector('#status-message')
};

start();

async function start() {
  try {
    const archive = await loadArchive();
    Object.assign(state, archive);
    state.selectedId = new URLSearchParams(location.search).get('record') || state.records[0]?.id || '';
    renderFilters();
    bindEvents();
    render();
  } catch (error) {
    elements.status.textContent = `자료를 불러올 수 없습니다. ${error.message} 로컬 HTTP 서버에서 열었는지 확인하세요.`;
    elements.status.hidden = false;
  }
}

function bindEvents() {
  elements.search.addEventListener('input', (event) => {
    state.query = event.target.value;
    render();
  });
  elements.filters.addEventListener('change', (event) => {
    state.collectionId = event.target.value;
    render();
  });
}

function renderFilters() {
  elements.filters.innerHTML = '<option value="">모든 컬렉션</option>';
  state.collections.forEach((collection) => {
    const option = document.createElement('option');
    option.value = collection.id;
    option.textContent = collection.title;
    elements.filters.append(option);
  });
}

function render() {
  const results = searchRecords(state.records, state.query, state.collectionId);
  if (!results.some((record) => record.id === state.selectedId)) state.selectedId = results[0]?.id || '';
  elements.count.textContent = `${results.length}건의 기록`;
  renderList(results);
  renderDetail(state.records.find((record) => record.id === state.selectedId));
}

function renderList(records) {
  elements.list.replaceChildren();
  if (!records.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = '조건에 맞는 기록이 없습니다.';
    elements.list.append(empty);
    return;
  }

  records.forEach((record) => {
    const button = document.createElement('button');
    button.className = `record-card${record.id === state.selectedId ? ' is-active' : ''}`;
    button.type = 'button';
    button.innerHTML = `<span class="record-date">${escapeHtml(record.date || '날짜 미상')}</span><strong>${escapeHtml(record.title || '제목 없음')}</strong><span>${escapeHtml(record.creator || '생산자 미상')}</span>`;
    button.addEventListener('click', () => selectRecord(record.id));
    elements.list.append(button);
  });
}

function selectRecord(id) {
  state.selectedId = id;
  const url = new URL(location.href);
  url.searchParams.set('record', id);
  history.replaceState({}, '', url);
  render();
}

function renderDetail(record) {
  elements.detail.replaceChildren();
  if (!record) {
    elements.detail.textContent = '왼쪽 목록에서 기록을 선택하세요.';
    return;
  }

  const collection = state.collections.find((item) => item.id === record.collection);
  const title = document.createElement('h2');
  title.textContent = record.title;
  const metadata = document.createElement('dl');
  [['생산자', record.creator], ['날짜', record.date], ['유형', record.type], ['컬렉션', collection?.title], ['주제', record.subjects?.join(', ')], ['권리', record.rights]].forEach(([label, value]) => {
    if (!value) return;
    const dt = document.createElement('dt'); dt.textContent = label;
    const dd = document.createElement('dd'); dd.textContent = value;
    metadata.append(dt, dd);
  });
  const description = document.createElement('p');
  description.className = 'description';
  description.textContent = record.description || '';
  const body = document.createElement('div');
  body.className = 'record-body';
  record.body.split(/\n\s*\n/).forEach((paragraph) => {
    const element = document.createElement(paragraph.startsWith('# ') ? 'h3' : 'p');
    element.textContent = paragraph.replace(/^#\s+/, '');
    body.append(element);
  });
  const link = document.createElement('a');
  link.href = `../data/${record.path}`;
  link.textContent = '원본 Markdown 열기';
  link.target = '_blank';
  link.rel = 'noopener';
  elements.detail.append(title, metadata, description, body, link);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}
