/*
 * 챗봇 창과 질문 전송을 맡는 코드입니다.
 * 질문을 Worker의 /api/chat으로 보내고, 돌아온 답변과 근거 기록을 화면에 그립니다.
 * 정적 파일만 서빙하는 로컬 서버에서는 챗봇이 동작하지 않으며, 그때는 안내 답변이 대신 표시됩니다.
 */

// 챗봇 화면 요소 찾기. index.html의 data-* 속성과 짝을 이룹니다.
const chatForm = document.querySelector('[data-chat-form]');
const chatLog = document.querySelector('[data-chat-log]');
const chatMeta = document.querySelector('[data-chat-meta]');
const chatReset = document.querySelector('[data-chat-reset]');
const chatToggle = document.querySelector('[data-chat-toggle]');
const chatPanel = document.querySelector('[data-chat-panel]');
const chatClose = document.querySelector('[data-chat-close]');
const chatEmpty = document.querySelector('[data-chat-empty]');

// 모델 코드명을 화면에 보이는 이름으로 바꾸는 표입니다.
const MODEL_LABELS = {
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast': 'Llama 3.1 8B',
  '@cf/meta/llama-3.2-3b-instruct': 'Llama 3.2 3B',
  '@cf/qwen/qwen3-30b-a3b-fp8': 'Qwen3 30B',
  '@cf/deepseek-ai/deepseek-v4.1-flash-1214': 'DeepSeek V4.1 Flash',
};

// 대화 내용을 세션 저장소에 둘 때 쓰는 열쇠 이름입니다.
const CURRENT_KEY = 'web-archive-chat-current-v1';
const LEGACY_KEY = 'web-archive-chat-history-v1';

// 현재 대화 내용과 사용량 표시 상태를 담아 둡니다.
let currentMessages = [];
let lastDailyNeurons = 0;
let sessionNeurons = 0;
let currentModelLabel = 'Llama 3.1 8B';

// 모델 이름과 오늘 사용량을 한 줄 문구로 만듭니다.
function dailyNeuronsDisplay() {
  return `모델: ${currentModelLabel} · 오늘 사용한 뉴론: ${Math.round(lastDailyNeurons).toLocaleString()} / 10,000`;
}

// 대화 내용을 이 브라우저 세션에만 저장합니다.
function saveCurrent() {
  // 저장 공간을 쓸 수 없으면 세션 안에서만 유지합니다.
  try {
    if (currentMessages.length) sessionStorage.setItem(CURRENT_KEY, JSON.stringify(currentMessages));
    else sessionStorage.removeItem(CURRENT_KEY);
  } catch {
    // 저장 공간을 쓸 수 없으면 세션 안에서만 유지합니다.
  }
}

// 처음 열릴 때 사용량 문구를 먼저 채웁니다.
if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();

// Worker에서 오늘 사용량과 현재 모델을 가져옵니다. 로컬 정적 서버에서는 실패해도 괜찮습니다.
async function loadDailyNeurons() {
  // 로컬 정적 서버에서는 사용할 수 없습니다.
  try {
    const response = await fetch('/api/usage');
    if (!response.ok) return;
    const data = await response.json();
    if (data.model && MODEL_LABELS[data.model]) currentModelLabel = MODEL_LABELS[data.model];
    if (typeof data.dailyNeurons === 'number') lastDailyNeurons = data.dailyNeurons;
    // 처음 열릴 때 사용량 문구를 먼저 채웁니다.
    if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  } catch {
    // 로컬 정적 서버에서는 사용할 수 없습니다.
  }
}

// 시작점. 사용량 정보를 불러옵니다.
loadDailyNeurons();

// 답변에 딸려 온 모델과 사용량 정보를 화면 문구에 반영합니다.
function formatMeta(meta) {
  if (!meta) return '';
  if (meta.model && MODEL_LABELS[meta.model]) currentModelLabel = MODEL_LABELS[meta.model];
  if (typeof meta.dailyNeurons === 'number') {
    lastDailyNeurons = meta.dailyNeurons;
  } else if (meta.usage && typeof meta.usage.neurons === 'number') {
    sessionNeurons += meta.usage.neurons;
    lastDailyNeurons = sessionNeurons;
  }
  // 처음 열릴 때 사용량 문구를 먼저 채웁니다.
  if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  if (meta.usage && typeof meta.usage.neurons === 'number') {
    return `이번 답변 ${Math.round(meta.usage.neurons)} Neurons`;
  }
  return '';
}

// 대화가 생기면 인사말 영역을 숨깁니다.
function updateEmptyState() {
  if (chatEmpty) chatEmpty.hidden = currentMessages.length > 0;
}

// 챗봇 말풍선 옆에 붙는 고정 아이콘(SVG 문자열)입니다.
const BOT_AVATAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/></svg>';

// 메시지 한 건을 말풍선으로 그립니다. 질문은 오른쪽, 답변은 왼쪽에 둡니다.
function appendMessageDom(message) {
  const isQuestion = message.role === '질문';
  const row = document.createElement('div');
  row.className = isQuestion ? 'chat-row chat-row-user' : 'chat-row chat-row-bot';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  bubble.append(document.createTextNode(message.text));

  if (Array.isArray(message.sources) && message.sources.length) {
    // 답변의 근거 기록 목록입니다. 제목이 있으면 링크로 보여 줍니다.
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

// 저장된 대화를 처음부터 다시 그립니다.
function renderCurrent() {
  if (!chatLog) return;
  chatLog.textContent = '';
  currentMessages.forEach((message) => appendMessageDom(message));
  updateEmptyState();
}

// 이전에 저장된 대화를 복원합니다.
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

// 복원한 대화를 화면에 그립니다.
renderCurrent();

// 질문을 보내면 Worker에 묻고 답변과 근거를 받아 화면에 붙입니다.
if (chatForm && chatLog) {
  chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = chatForm.querySelector('input[name="question"]');
    const question = input.value.trim();
    if (!question) return;

    // 보낸 질문을 대화 목록에 넣고 저장한 뒤 화면에 그립니다.
    const questionMessage = { role: '질문', text: question, sources: [], meta: null };
    currentMessages.push(questionMessage);
    saveCurrent();
    appendMessageDom(questionMessage);
    input.value = '';

    // Worker 연결에 실패하면 아래 안내 답변이 표시됩니다.
    try {
      // Worker에 질문을 보내는 요청입니다.
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) throw new Error(`챗봇 응답 실패 (${response.status})`);
      const data = await response.json();
      // Worker가 돌려준 답변과 근거 기록, 메타 정보를 대화에 넣습니다.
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
      // Worker가 돌려준 답변과 근거 기록, 메타 정보를 대화에 넣습니다.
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

// 다시 시작 버튼. 대화와 입력칸, 사용량 문구를 초기화합니다.
if (chatReset) {
  chatReset.addEventListener('click', () => {
    currentMessages = [];
    saveCurrent();
    // 복원한 대화를 화면에 그립니다.
    renderCurrent();
    const input = chatForm ? chatForm.querySelector('input[name="question"]') : null;
    if (input) {
      input.value = '';
      input.focus();
    }
    // 처음 열릴 때 사용량 문구를 먼저 채웁니다.
    if (chatMeta) chatMeta.textContent = dailyNeuronsDisplay();
  });
}

// 챗봇 열기닫기 버튼 처리 묶음입니다.
if (chatToggle && chatPanel) {
  // 챗봇 패널을 열고 닫고, 열리면 입력칸으로 포커스를 옮깁니다.
  function setChatOpen(open) {
    chatPanel.hidden = !open;
    chatToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const input = chatPanel.querySelector('input[name="question"]');
      if (input) input.focus();
    }
  }

  // 열기 버튼을 누르면 패널 상태를 반대로 바꿉니다.
  chatToggle.addEventListener('click', () => setChatOpen(chatPanel.hidden));
  if (chatClose) chatClose.addEventListener('click', () => setChatOpen(false));
  // #chat 링크를 눌러도 챗봇이 열리게 합니다.
  document.querySelectorAll('a[href="#chat"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      setChatOpen(true);
    });
  });
  // 상세 창이 열려 있지 않을 때만 Escape로 챗봇을 닫습니다.
  document.addEventListener('keydown', (event) => {
    const modal = document.querySelector('[data-modal]');
    const modalOpen = modal && !modal.hidden;
    if (event.key === 'Escape' && !chatPanel.hidden && !modalOpen) {
      setChatOpen(false);
      chatToggle.focus();
    }
  });
}
