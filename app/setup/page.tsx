"use client";

import { useState } from "react";

type OptimizeResponse =
  | {
      mode: "init";
      cursorRules: string;
      originalTokens?: number;
      optimizedTokens?: number;
    }
  | {
      mode: "dev";
      optimizedPrompt: string;
      originalTokens?: number;
      optimizedTokens?: number;
    };

export default function SetupOptimizePage() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [tokenStats, setTokenStats] = useState<{
    original: number;
    optimized: number;
  } | null>(null);

  const onOptimize = async () => {
    if (!prompt.trim() || isOptimizing) return;

    try {
      setIsOptimizing(true);
      setTokenStats(null);

      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          mode: "init",
          type: "setup",
        }),
      });

      if (!response.ok) throw new Error("Failed to optimize prompt");

      const data = (await response.json()) as OptimizeResponse;

      if (
        typeof data.originalTokens === "number" &&
        typeof data.optimizedTokens === "number"
      ) {
        setTokenStats({
          original: data.originalTokens,
          optimized: data.optimizedTokens,
        });
      }

      if (data.mode === "init") {
        setResult(data.cursorRules ?? "");
      } else {
        setResult(data.optimizedPrompt ?? "");
      }
    } catch (error) {
      console.error(error);
      setResult("최적화 요청 중 오류가 발생했습니다.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const copyText = async () => {
    if (!result.trim()) return;
    await navigator.clipboard.writeText(result);
  };

  const reductionRate =
    tokenStats &&
    tokenStats.original > 0 &&
    tokenStats.optimized < tokenStats.original
      ? Math.round(
          ((tokenStats.original - tokenStats.optimized) / tokenStats.original) *
            100,
        )
      : null;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#030303] text-zinc-100">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_-15%,rgba(255,255,255,0.06),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_100%_0%,rgba(139,92,246,0.08),transparent)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col px-5 pb-16 pt-12 md:px-8 md:pt-16">
        <section className="py-16 text-center md:py-20">
          <h1 className="mx-auto max-w-4xl bg-gradient-to-br from-white via-zinc-100 to-violet-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent md:text-6xl md:leading-tight">
            ⚙️ 프로젝트 초기 세팅 최적화
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-zinc-400 md:text-lg">
            프로젝트 아키텍처 원칙과 코딩 규칙을 AI가 정확히 따를 수 있도록 구조화합니다.
          </p>
        </section>

        <section className="mb-8 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm md:p-5">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
            입력
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="프로젝트의 기술 스택, 핵심 아키텍처 원칙, 코딩 컨벤션 등을 입력하세요..."
            className="h-56 w-full resize-y rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-4 py-3 text-sm leading-relaxed text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-white/20 focus:ring-2 focus:ring-white/10 md:h-60"
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onOptimize}
              disabled={isOptimizing}
              className="inline-flex items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 shadow transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isOptimizing ? "최적화 중…" : "최적화하기"}
            </button>
          </div>
        </section>

        <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.02] shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] px-4 py-3 md:px-5">
            <h2 className="pt-0.5 text-sm font-semibold text-zinc-200">
              .cursorrules 초안
            </h2>
            <button
              type="button"
              onClick={() => void copyText()}
              disabled={!result.trim() || isOptimizing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Copy
            </button>
          </div>

          <div className="min-h-[22rem] flex-1 p-4 md:p-5">
            {tokenStats ? (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-3 py-2 text-xs text-zinc-300">
                <span>
                  📊 토큰 사용량: {tokenStats.original} ➡️ {tokenStats.optimized}
                </span>
                {reductionRate !== null ? (
                  <span className="text-green-400">
                    🔻 {reductionRate}% 비용 절약!
                  </span>
                ) : (
                  <span className="text-blue-400">✨ AI 구조화 최적화 완료</span>
                )}
              </div>
            ) : null}
            <pre className="max-h-[min(28rem,55vh)] overflow-auto whitespace-pre-wrap rounded-xl border border-white/[0.05] bg-[#0a0a0a] p-4 font-mono text-sm leading-relaxed text-zinc-300 md:max-h-[min(32rem,60vh)] md:p-5">
              {result || "프로젝트 세팅 정보를 입력하고 최적화를 실행하세요."}
            </pre>
          </div>
        </section>
      </div>
    </main>
  );
}
