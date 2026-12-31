import data from "../data/data.json";

const MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
const items = Array.isArray(data.items) ? data.items : [];

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1);
}

function retrieve(question, limit = 5) {
  const terms = tokenize(question);
  if (!terms.length) return [];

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

  return scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}

const OVERVIEW_PATTERN = /안녕|하이|소개|뭐가 있|무엇이 있|어떤.*있|알려줘|알고 있|알고있|전체|목록|요약|들려줘|보여줘/;

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 2));
}

function isOverviewQuestion(question) {
  return OVERVIEW_PATTERN.test(question.toLowerCase());
}

function sourceList(records) {
  return records.map((item) => ({
    id: item.id,
    title: item.title || item.id,
    url: item.url || "",
  }));
}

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

async function handleChat(request, env) {
  let question = "";
  try {
    const body = await request.json();
    question = String(body.question || "").trim().slice(0, 500);
  } catch {
    return Response.json({ answer: "질문을 읽지 못했습니다.", sources: [] }, { status: 400 });
  }

  if (!question) {
    return Response.json({ answer: "질문을 입력해 주세요.", sources: [] });
  }

  if (/총\s*몇|몇\s*개의?\s*기록|기록은?\s*몇\s*개|전체.*몇|개수|^\s*몇\s*개/.test(question)) {
    return Response.json({
      answer: `총 ${items.length}건입니다.`,
      sources: [],
      meta: { model: MODEL, dailyNeurons: await readDailyNeurons(env), usage: null },
    });
  }

  const overview = isOverviewQuestion(question);
  const records = overview ? items.slice(0, 8) : retrieve(question);
  if (!overview && !records.length) {
    return Response.json({
      answer: "이 아카이브의 기록에서는 관련 내용을 찾을 수 없습니다.",
      sources: [],
      meta: { model: MODEL, dailyNeurons: await readDailyNeurons(env), usage: null },
    });
  }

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

  const answer = String(result.response || "답변을 만들지 못했습니다.");
  const promptText = `${context}\n${question}`;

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

export class UsageCounter {
  constructor(ctx) {
    this.storage = ctx.storage;
  }

  async fetch(request) {
    if (request.method === "GET") {
      const date = new URL(request.url).searchParams.get("date") || new Date().toISOString().slice(0, 10);
      const total = (await this.storage.get(`neurons-${date}`)) || 0;
      return Response.json({ date, total });
    }
    const { date, amount } = await request.json();
    const key = `neurons-${date}`;
    const current = (await this.storage.get(key)) || 0;
    const total = current + (Number(amount) || 0);
    await this.storage.put(key, total);
    return Response.json({ date, total });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/usage") {
      return Response.json({
        model: MODEL,
        dailyNeurons: await readDailyNeurons(env),
        date: new Date().toISOString().slice(0, 10),
      });
    }
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({ answer: "POST 요청만 받습니다.", sources: [] }, { status: 405 });
      }
      return handleChat(request, env);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not Found", { status: 404 });
  },
};
