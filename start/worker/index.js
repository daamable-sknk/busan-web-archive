/*
 * 챗봇 Worker 본체입니다.
 * 정적 파일 서빙과 챗봇 답변(/api/chat), 사용량 조회(/api/usage)를 맡습니다.
 * 데이터는 배포할 때 ../data/my_data/data.json이 코드에 함께 들어갑니다. 데이터를 바꾸면 다시 배포해야 챗봇 근거에 반영됩니다.
 */

// 배포 시 함께 들어가는 데이터 파일입니다.
import data from "../data/my_data/data.json";

// 답변을 만드는 AI 모델입니다. 모델을 바꾸려면 이 한 줄만 고칩니다.
const MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
// 챗봇이 근거로 삼는 기록 목록입니다.
const items = Array.isArray(data.items) ? data.items : [];

// 질문을 검색에 쓸 단어로 나눕니다. 한 글자짜리 단어는 버립니다.
function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1);
}

// 질문과 관련 있는 기록을 점수 순으로 상위 5건까지 찾습니다. 제목이 가장 중요합니다.
function retrieve(question, limit = 5) {
  const terms = tokenize(question);
  if (!terms.length) return [];

  // 기록마다 제목, 주제, 설명에 질문 단어가 몇 번 맞는지로 점수를 매깁니다.
  const scored = items.map((item) => {
    const title = (item.title || "").toLowerCase();
    const subject = (Array.isArray(item.subject) ? item.subject.join(" ") : "").toLowerCase();
    const description = (item.description || "").toLowerCase();
    const whole = `${title} ${subject} ${description}`;

    let score = 0;
    terms.forEach((term) => {
      if (title.includes(term)) score += 3;
      if (subject.includes(term)) score += 2;
      if (description.includes(term)) score += 1;
      if (whole.includes(term)) score += 0.1;
    });
    return { item, score };
  });

  // 점수가 있는 기록만 남겨 점수 높은 순으로 자릅니다.
  return scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}

// “전체 소개해 줘” 같은 질문을 알아보는 패턴입니다.
const OVERVIEW_PATTERN = /안녕|하이|소개|뭐가 있|무엇이 있|어떤.*있|알려줘|알고 있|알고있|전체|목록|요약|들려줘|보여줘/;

// 토큰 수를 대략 셉니다. 정확한 값이 아니라 화면 표시용 추정입니다.
function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 2));
}

// 질문이 전체 소개 요청인지 판단합니다.
function isOverviewQuestion(question) {
  return OVERVIEW_PATTERN.test(question.toLowerCase());
}

// 답변에 딸릴 근거 기록 목록을 작은 형태로 만듭니다.
function sourceList(records) {
  return records.map((item) => ({
    id: item.id,
    title: item.title || item.id,
    url: item.url || "",
  }));
}

// 카운터에서 오늘 사용량을 읽어 옵니다. 실패하면 null을 돌려줍니다.
async function readDailyNeurons(env) {
  try {
    const stub = env.COUNTER.get(env.COUNTER.idFromName("daily"));
    const date = new Date().toISOString().slice(0, 10);
    const response = await stub.fetch(`https://counter/total?date=${date}`);
    if (!response.ok) return null;
    return (await response.json()).total;
  } catch {
    return null;
  }
}

// 챗봇 질문 하나를 처리하는 본체입니다.
async function handleChat(request, env) {
  let question = "";
  try {
    // 질문 본문을 읽고 500자로 자릅니다.
    const body = await request.json();
    question = String(body.question || "").trim().slice(0, 500);
  } catch {
    // 질문 본문을 읽지 못하면 오류로 돌려줍니다.
    return Response.json({ answer: "질문을 읽지 못했습니다.", sources: [] }, { status: 400 });
  }

  if (!question) {
    // 빈 질문에는 안내 문구를 돌려줍니다.
    return Response.json({ answer: "질문을 입력해 주세요.", sources: [] });
  }

  // 전체 개수 질문은 AI를 부르지 않고 건수로 바로 답합니다.
  if (/총\s*몇|몇\s*개의?\s*기록|기록은?\s*몇\s*개|전체.*몇|개수|^\s*몇\s*개/.test(question)) {
    // 전체 개수 질문에 대한 답입니다.
    return Response.json({
      answer: `총 ${items.length}건입니다.`,
      sources: [],
      meta: { model: MODEL, dailyNeurons: await readDailyNeurons(env), usage: null },
    });
  }

  // 전체 소개 질문이면 검색 대신 기록 앞부분을 근거로 씁니다.
  const overview = isOverviewQuestion(question);
  const records = overview ? items.slice(0, 8) : retrieve(question);
  // 관련 기록이 없으면 지어내지 말고 찾을 수 없다고 답합니다.
  if (!overview && !records.length) {
    // 관련 기록이 없을 때의 답입니다.
    return Response.json({
      answer: "이 아카이브의 기록에서는 관련 내용을 찾을 수 없습니다.",
      sources: [],
      meta: { model: MODEL, dailyNeurons: await readDailyNeurons(env), usage: null },
    });
  }

  // 찾은 기록을 AI가 읽을 수 있는 텍스트 묶음으로 만듭니다.
  const context = records
    .map((item, index) => {
      const parts = [
        `[${index + 1}] 제목: ${item.title || ""}`,
        `날짜: ${item.date || ""}`,
        `유형: ${item.type || ""}`,
        `주제: ${Array.isArray(item.subject) ? item.subject.join(", ") : item.subject || ""}`,
        `설명: ${item.description || ""}`,
      ];
      return parts.join("\n");
    })
    .join("\n\n");

  // 찾은 기록만 근거로 AI에게 답변을 만듭니다.
  const result = await env.AI.run(MODEL, {
    messages: [
      {
        role: "system",
        content: overview
          ? "당신은 이 아카이브의 기록만을 근거로 답하는 도우미입니다. 아래 제공된 기록은 전체 기록 중 일부입니다. 어떤 종류의 기록이 있는지 주제와 유형 중심으로 소개하고, 전체 목록이 아님을 밝혀 주세요. 답변 끝에 근거가 된 기록의 제목을 밝혀 주세요."
          : "당신은 이 아카이브의 기록만을 근거로 답하는 도우미입니다. 아래 제공된 기록 안에서 답하고, 근거가 부족하면 기록에서 찾을 수 없다고 말하세요. 답변 끝에 근거가 된 기록의 제목을 밝혀 주세요.",
      },
      {
        role: "user",
        content: `기록:\n${context}\n\n질문: ${question}`,
      },
    ],
    max_tokens: 600,
    temperature: 0.2,
  });

  // AI 답변 텍스트를 꺼냅니다.
  const answer = String(result.response || "답변을 만들지 못했습니다.");
  const promptText = `${context}\n${question}`;

  // 답변 뒤 오늘 사용량을 카운터에 더하고 새 합계를 받아 둡니다.
  let dailyNeurons = null;
  try {
    const stub = env.COUNTER.get(env.COUNTER.idFromName("daily"));
    const counterResponse = await stub.fetch("https://counter/increment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: new Date().toISOString().slice(0, 10),
        amount: result.usage?.neurons || 0,
      }),
    });
    if (counterResponse.ok) {
      dailyNeurons = (await counterResponse.json()).total;
    }
  } catch {
    dailyNeurons = null;
  }

  // 답변, 근거 기록, 모델과 사용량 정보를 JSON으로 돌려줍니다.
  return Response.json({
    answer,
    sources: sourceList(records),
    meta: {
      model: MODEL,
      dailyNeurons,
      usage: result.usage || null,
      estimated: {
        promptTokens: estimateTokens(promptText),
        completionTokens: estimateTokens(answer),
      },
    },
  });
}

// 날짜별 AI 사용량을 저장하는 카운터입니다.
export class UsageCounter {
  // 저장소를 받아 둡니다.
  constructor(ctx) {
    this.storage = ctx.storage;
  }

  // GET은 조회, 그 외는 더하기로 보고 날짜별 합계를 갱신합니다.
  async fetch(request) {
    if (request.method === "GET") {
      const date = new URL(request.url).searchParams.get("date") || new Date().toISOString().slice(0, 10);
      const total = (await this.storage.get(`neurons-${date}`)) || 0;
      // 저장된 합계를 돌려줍니다.
      return Response.json({ date, total });
    }
    // 더할 날짜와 양을 읽어 저장된 합계에 더합니다.
    const { date, amount } = await request.json();
    const key = `neurons-${date}`;
    const current = (await this.storage.get(key)) || 0;
    const total = current + (Number(amount) || 0);
    await this.storage.put(key, total);
    // 갱신된 합계를 돌려줍니다.
    return Response.json({ date, total });
  }
}

// Worker의 시작점입니다. 경로에 따라 사용량 조회, 챗봇, 정적 파일을 나눕니다.
export default {
  // 요청 경로 확인입니다.
  async fetch(request, env) {
    const url = new URL(request.url);
    // 챗봇 창에 보이는 모델 이름과 오늘 사용량을 알려 줍니다.
    if (url.pathname === "/api/usage") {
      // 챗봇 창 표시용 모델 이름과 오늘 사용량입니다.
      return Response.json({
        model: MODEL,
        dailyNeurons: await readDailyNeurons(env),
        date: new Date().toISOString().slice(0, 10),
      });
    }
    // 챗봇 질문은 POST 요청만 받습니다.
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        // 챗봇 주소에는 POST 요청만 받습니다.
        return Response.json({ answer: "POST 요청만 받습니다.", sources: [] }, { status: 405 });
      }
      return handleChat(request, env);
    }
    // 나머지 경로는 정적 파일을 그대로 내보냅니다.
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not Found", { status: 404 });
  },
};
