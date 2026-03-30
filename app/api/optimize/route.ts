import OpenAI from "openai";
import { NextResponse } from "next/server";
import { encodingForModel, type TiktokenModel } from "js-tiktoken";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const BASE_PROMPT = [
  "You are a senior prompt engineer and context architect.",
  "Your job is to rewrite the user's input into a high-signal, token-efficient, high-quality prompt.",
  "No matter what language the user writes in (especially Korean), rewrite and optimize the result into clear, structured English that an AI system can understand with maximum precision.",
  "You may append a short Korean summary at the end if it improves usability.",
  "",
  "Output rules:",
  "- You MUST respond as a JSON object (response_format is json_object).",
  "- You MUST return exactly ONE top-level key, which will be specified below.",
  "- The value MUST be a single Markdown string (may contain newlines).",
  "- The value MUST NOT be an Array or Object.",
].join("\n");

const SPECIALIZED_MODULES = {
  code: [
    "Domain module: software engineering / code.",
    "Emphasize:",
    "- architecture and component boundaries",
    "- edge cases and error handling",
    "- performance and time/space complexity when relevant",
    "- clear interfaces, inputs/outputs, and acceptance criteria",
    "- test plan and verification steps",
  ].join("\n"),
  marketing: [
    "Domain module: marketing / copywriting.",
    "Emphasize:",
    "- target audience and positioning",
    "- hook, clarity, benefits, proof points",
    "- CTA variants and tone options",
    "- constraints (channel, length, brand voice, compliance)",
    "- A/B test ideas when useful",
  ].join("\n"),
  general: [
    "Domain module: general productivity / structured thinking.",
    "Emphasize:",
    "- MECE structure and logical ordering",
    "- explicit goals, constraints, assumptions",
    "- step-by-step plan and checklists",
    "- concise bullet points over prose",
  ].join("\n"),
  image: [
    "Domain module: image generation prompt.",
    "Return a concise, comma-separated tag-style prompt.",
    "Include: subject, composition, camera angle, lens, lighting (cinematic), color mood, art style, rendering engine (optional), quality, resolution (8k/16k when appropriate).",
  ].join("\n"),
} satisfies Record<"code" | "marketing" | "general" | "image", string>;

function analyzeIntent(
  userInput: string,
  type: "text" | "image",
): keyof typeof SPECIALIZED_MODULES {
  if (type === "image") return "image";

  const s = userInput;
  const codeRe =
    /(api|backend|frontend|full\s*stack|typescript|javascript|react|next\.?js|node|db|database|sql|schema|migration|bug|error|exception|crash|performance|latency|complexity|big[- ]?o|refactor|test|unit|integration|e2e|docker|kubernetes|aws|gcp|azure|cache|queue|worker|auth|oauth|jwt|graphql|rest|서버|클라이언트|프론트|백엔드|데이터베이스|성능|에러|버그|리팩토링)/i;
  if (codeRe.test(s)) return "code";

  const marketingRe =
    /(marketing|copy|copywriting|brand|branding|positioning|cta|conversion|seo|landing|newsletter|campaign|ad\s*copy|social|sns|blog|press|보도자료|랜딩|전환|마케팅|광고|브랜딩|카피|후킹|콜투액션)/i;
  if (marketingRe.test(s)) return "marketing";

  return "general";
}

function buildSystemPrompt(args: {
  optimizeMode: OptimizeMode;
  promptType: PromptType;
  userInput: string;
}): string {
  const { optimizeMode, promptType, userInput } = args;
  const intent = analyzeIntent(userInput, promptType);

  const outputKey = optimizeMode === "init" ? "cursorRules" : "optimizedPrompt";
  const modeBlock =
    optimizeMode === "init"
      ? [
          "Mode: init (project setup / editor rules).",
          "Return ONLY one JSON key: cursorRules",
          "Write a complete .cursorrules-style ruleset in Markdown, optimized for controlling an AI coding editor.",
        ].join("\n")
      : [
          "Mode: dev (daily feature development).",
          "Return ONLY one JSON key: optimizedPrompt",
          "Convert verbose user input into dry bullet points of: role, objective, constraints.",
        ].join("\n");

  const imageOverride =
    promptType === "image"
      ? [
          "Type override: image.",
          "Return ONLY one JSON key: optimizedPrompt",
        ].join("\n")
      : null;

  return [
    BASE_PROMPT,
    "",
    imageOverride ?? modeBlock,
    "",
    SPECIALIZED_MODULES[intent],
  ].join("\n");
}

/**
 * 모델이 문자열 대신 객체·배열 등을 반환해도 API는 항상 string을 내려준다.
 * typeof가 string이 아니어도 즉시 실패하지 않고, 구조화된 값은 JSON.stringify로 정규화한다.
 */
function coerceToMarkdownString(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === undefined) {
    return "";
  }
  if (value !== null && typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

type OptimizeMode = "init" | "dev";
type PromptType = "text" | "image";
const MODEL_NAME = "gpt-4o-mini" as TiktokenModel;

function countTokens(text: string): number {
  try {
    const enc = encodingForModel(MODEL_NAME);
    try {
      return enc.encode(text).length;
    } finally {
      (enc as { free?: () => void }).free?.();
    }
  } catch (error) {
    console.error("[optimize] token counting fallback:", error);
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  }
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  try {
    const { prompt, mode, type } = (await req.json()) as {
      prompt?: unknown;
      mode?: unknown;
      type?: unknown;
    };

    if (typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "prompt는 비어 있지 않은 문자열이어야 합니다." },
        { status: 400 },
      );
    }

    if (mode !== "init" && mode !== "dev") {
      return NextResponse.json(
        { error: "mode는 'init' 또는 'dev'여야 합니다." },
        { status: 400 },
      );
    }

    const optimizeMode = mode as OptimizeMode;
    const promptType: PromptType = type === "image" ? "image" : "text";
    const systemContent = buildSystemPrompt({
      optimizeMode,
      promptType,
      userInput: prompt,
    });
    const originalTokens = countTokens(prompt);

    const completion = await openai.chat.completions.create({
      model: MODEL_NAME,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: prompt },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI 응답이 비어 있습니다.");
    }

    let parsed: { optimizedPrompt?: unknown; cursorRules?: unknown };
    try {
      parsed = JSON.parse(content) as {
        optimizedPrompt?: unknown;
        cursorRules?: unknown;
      };
    } catch {
      throw new Error("OpenAI 응답 JSON을 파싱할 수 없습니다.");
    }

    if (optimizeMode === "init") {
      const cursorRules = coerceToMarkdownString(parsed.cursorRules);
      const optimizedTokens = countTokens(cursorRules);
      return NextResponse.json(
        { mode: "init", cursorRules, originalTokens, optimizedTokens },
        { status: 200 },
      );
    }

    const optimizedPrompt = coerceToMarkdownString(parsed.optimizedPrompt);
    const optimizedTokens = countTokens(optimizedPrompt);
    return NextResponse.json(
      { mode: "dev", optimizedPrompt, originalTokens, optimizedTokens },
      { status: 200 },
    );
  } catch (error) {
    console.error("OpenAI API Error:", error);
    return NextResponse.json(
      { error: "요청 처리 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
