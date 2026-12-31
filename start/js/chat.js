const chatForm = document.querySelector('[data-chat-form]');
const chatLog = document.querySelector('[data-chat-log]');
const chatMeta = document.querySelector('[data-chat-meta]');
const chatReset = document.querySelector('[data-chat-reset]');
const chatToggle = document.querySelector('[data-chat-toggle]');
const chatPanel = document.querySelector('[data-chat-panel]');
const chatClose = document.querySelector('[data-chat-close]');
const chatEmpty = document.querySelector('[data-chat-empty]');

const MODEL_LABELS = {
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast': 'Llama 3.1 8B',
  '@cf/meta/llama-3.2-3b-instruct': 'Llama 3.2 3B',
  '@cf/qwen/qwen3-30b-a3b-fp8': 'Qwen3 30B',
  '@cf/deepseek-ai/deepseek-v4.1-flash-1214': 'DeepSeek V4.1 Flash',
};

const CURRENT_KEY = 'web-archive-chat-current-v1';
const LEGACY_KEY = 'web-archive-chat-history-v1';

let currentMessages = [];
let lastDailyNeurons = 0;
let sessionNeurons = 0;
let currentModelLabel = 'Llama 3.1 8B';

function dailyNeuronsDisplay() {
  return `모델: ${currentModelLabel} · 오늘 사용한 뉴론: ${Math.round(lastDailyNeurons).toLocaleString()} / 10,000`;
}

function saveCurrent() {
  try {
    if (currentMessages.length) sessionStorage.setItem(CURRENT_KEY, JSON.stringify(currentMessages));
    else sessionStorage.removeItem(CURRENT_KEY);
  } catch {
    // 저장 공간을 쓸 수 없으면 세션 안에서만 유지합니다.
  }
}

if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();

async function loadDailyNeurons() {
  try {
    const response = await fetch('/api/usage');
    if (!response.ok) return;
    const data = await response.json();
    if (data.model && MODEL_LABELS[data.model]) currentModelLabel = MODEL_LABELS[data.model];
    if (typeof data.dailyNeurons === 'number') lastDailyNeurons = data.dailyNeurons;
    if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  } catch {
    // 로컬 정적 서버에서는 사용할 수 없습니다.
  }
}

loadDailyNeurons();

function formatMeta(meta) {
  if (!meta) return '';
  if (meta.model && MODEL_LABELS[meta.model]) currentModelLabel = MODEL_LABELS[meta.model];
  if (typeof meta.dailyNeurons === 'number') {
    lastDailyNeurons = meta.dailyNeurons;
  } else if (meta.usage && typeof meta.usage.neurons === 'number') {
    sessionNeurons += meta.usage.neurons;
    lastDailyNeurons = sessionNeurons;
  }
  if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  if (meta.usage && typeof meta.usage.neurons === 'number') {
    return `이번 답변 ${Math.round(meta.usage.neurons)} Neurons`;
  }
  return '';
}

function updateEmptyState() {
  if (chatEmpty) chatEmpty.hidden = currentMessages.length > 0;
}

const BOT_AVATAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/></svg>';

function appendMessageDom(message) {
  const isQuestion = message.role === '질문';
  const row = document.createElement('div');
  row.className = isQuestion ? 'chat-row chat-row-user' : 'chat-row chat-row-bot';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  bubble.append(document.createTextNode(message.text));

  if (Array.isArray(message.sources) && message.sources.length) {
    const sourcesBox = document.createElement('div');
    sourcesBox.className = 'chat-sources';
    sourcesBox.append(document.createTextNode('근거 기록:'));
    const sourceList = document.createElement('ul');
    message.sources.forEach((source) => {
      const sourceItem = document.createElement('li');
      if (source.url) {
        const link = document.createElement('a');
        link.href = source.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = source.title || source.id;
        sourceItem.append(link);
      } else {
        sourceItem.textContent = source.title || source.id;
      }
      sourceList.append(sourceItem);
    });
    sourcesBox.append(sourceList);
    bubble.append(sourcesBox);
  }

  const metaText = formatMeta(message.meta);
  if (metaText) {
    const metaLine = document.createElement('span');
    metaLine.className = 'chat-response-meta';
    metaLine.textContent = metaText;
    bubble.append(metaLine);
  }

  if (isQuestion) {
    row.append(bubble);
  } else {
    const avatar = document.createElement('span');
    avatar.className = 'chat-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.innerHTML = BOT_AVATAR_SVG;
    row.append(avatar, bubble);
  }

  chatLog.append(row);
  updateEmptyState();
}

function renderCurrent() {
  if (!chatLog) return;
  chatLog.textContent = '';
  currentMessages.forEach((message) => appendMessageDom(message));
  updateEmptyState();
}

try {
  const saved = JSON.parse(sessionStorage.getItem(CURRENT_KEY) || '[]');
  if (Array.isArray(saved) && saved.length) {
    currentMessages = saved;
  } else {
    const legacy = JSON.parse(sessionStorage.getItem(LEGACY_KEY) || '[]');
    if (Array.isArray(legacy)) currentMessages = legacy;
  }
  sessionStorage.removeItem('start-dam-chat-archives-v1');
} catch {
  currentMessages = [];
}

renderCurrent();

if (chatForm && chatLog) {
  chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = chatForm.querySelector('input[name="question"]');
    const question = input.value.trim();
    if (!question) return;

    const questionMessage = { role: '질문', text: question, sources: [], meta: null };
    currentMessages.push(questionMessage);
    saveCurrent();
    appendMessageDom(questionMessage);
    input.value = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) throw new Error(`챗봇 응답 실패 (${response.status})`);
      const data = await response.json();
      const answerMessage = {
        role: '챗봇',
        text: data.answer || '답변을 만들지 못했습니다.',
        sources: data.sources || [],
        meta: data.meta || null,
      };
      currentMessages.push(answerMessage);
      saveCurrent();
      appendMessageDom(answerMessage);
    } catch {
      const answerMessage = {
        role: '챗봇',
        text: '챗봇 연결은 실습 후반에 설정합니다. 로컬에서는 Worker를 함께 실행해야 동작합니다.',
        sources: [],
        meta: null,
      };
      currentMessages.push(answerMessage);
      saveCurrent();
      appendMessageDom(answerMessage);
    }
  });
}

if (chatReset) {
  chatReset.addEventListener('click', () => {
    currentMessages = [];
    saveCurrent();
    renderCurrent();
    const input = chatForm ? chatForm.querySelector('input[name="question"]') : null;
    if (input) {
      input.value = '';
      input.focus();
    }
    if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  });
}

if (chatToggle && chatPanel) {
  function setChatOpen(open) {
    chatPanel.hidden = !open;
    chatToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const input = chatPanel.querySelector('input[name="question"]');
      if (input) input.focus();
    }
  }

  chatToggle.addEventListener('click', () => setChatOpen(chatPanel.hidden));
  if (chatClose) chatClose.addEventListener('click', () => setChatOpen(false));
  document.querySelectorAll('a[href="#chat"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      setChatOpen(true);
    });
  });
  document.addEventListener('keydown', (event) => {
    const modal = document.querySelector('[data-modal]');
    const modalOpen = modal && !modal.hidden;
    if (event.key === 'Escape' && !chatPanel.hidden && !modalOpen) {
      setChatOpen(false);
      chatToggle.focus();
    }
  });
}
