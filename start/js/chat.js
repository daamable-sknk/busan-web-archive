const chatForm = document.querySelector('[data-chat-form]');
const chatLog = document.querySelector('[data-chat-log]');
const chatMeta = document.querySelector('[data-chat-meta]');
const chatReset = document.querySelector('[data-chat-reset]');
const chatToggle = document.querySelector('[data-chat-toggle]');
const chatPanel = document.querySelector('[data-chat-panel]');
const chatClose = document.querySelector('[data-chat-close]');
const chatEmpty = document.querySelector('[data-chat-empty]');

const CURRENT_KEY = 'web-archive-chat-current-v1';

let currentMessages = [];

if (chatMeta) chatMeta.textContent = '챗봇을 연결하면 모델 이름과 오늘 사용한 뉴론이 여기에 표시됩니다.';

function saveCurrent() {
  try {
    if (currentMessages.length) sessionStorage.setItem(CURRENT_KEY, JSON.stringify(currentMessages));
    else sessionStorage.removeItem(CURRENT_KEY);
  } catch {
    // 저장 공간을 쓸 수 없으면 세션 안에서만 유지합니다.
  }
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
  bubble.textContent = message.text;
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
  if (Array.isArray(saved)) currentMessages = saved;
  sessionStorage.removeItem('web-archive-chat-archives-v1');
} catch {
  currentMessages = [];
}

renderCurrent();

if (chatForm && chatLog) {
  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = chatForm.querySelector('input[name="question"]');
    const question = input.value.trim();
    if (!question) return;

    const questionMessage = { role: '질문', text: question };
    const answerMessage = { role: '챗봇', text: '챗봇 연결은 실습 후반에 설정합니다.' };
    currentMessages.push(questionMessage, answerMessage);
    saveCurrent();
    appendMessageDom(questionMessage);
    appendMessageDom(answerMessage);

    input.value = '';
    input.focus();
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
