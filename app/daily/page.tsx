"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type PromptType = "text" | "image";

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

function ResultSkeleton() {
  return (
    <div className="space-y-3">
      <div className="h-4 w-[85%] rounded bg-zinc-800/60 skeleton-line" />
      <div className="h-4 w-[95%] rounded bg-zinc-800/60 skeleton-line" />
      <div className="h-4 w-[78%] rounded bg-zinc-800/60 skeleton-line" />
      <div className="h-4 w-[88%] rounded bg-zinc-800/60 skeleton-line" />
      <div className="h-4 w-[70%] rounded bg-zinc-800/60 skeleton-line" />
      <div className="mt-2 h-6 w-[55%] rounded bg-zinc-800/60 skeleton-line" />
    </div>
  );
}

export default function DailyPage() {
  const [promptType, setPromptType] = useState<PromptType>("text");
  const [prompt, setPrompt] = useState("");

  const [compressedPrompt, setCompressedPrompt] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);

  const [tokenStats, setTokenStats] = useState<{
    original: number;
    optimized: number;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const reductionRate = useMemo(() => {
    if (!tokenStats) return null;
    if (tokenStats.original <= 0) return null;
    if (tokenStats.optimized >= tokenStats.original) return null;
    return Math.round(
      ((tokenStats.original - tokenStats.optimized) / tokenStats.original) *
        100,
    );
  }, [tokenStats]);

  const onOptimize = useCallback(async () => {
    if (!prompt.trim() || isOptimizing) return;

    setIsOptimizing(true);
    setTokenStats(null);

    try {
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          mode: "dev",
          type: promptType,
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

      if (data.mode === "dev") {
        setCompressedPrompt(data.optimizedPrompt ?? "");
      } else {
        setCompressedPrompt("");
      }
    } catch (e) {
      console.error(e);
      setCompressedPrompt("최적화 요청 중 오류가 발생했습니다.");
    } finally {
      setIsOptimizing(false);
    }
  }, [isOptimizing, prompt, promptType]);

  const copyText = useCallback(async () => {
    if (!compressedPrompt.trim() || isOptimizing) return;
    try {
      await navigator.clipboard.writeText(compressedPrompt);
      showToast("✅ 프롬프트가 복사되었습니다");
    } catch (e) {
      console.error(e);
      showToast("복사에 실패했습니다. 다시 시도해 주세요.");
    }
  }, [compressedPrompt, isOptimizing, showToast]);

  // Share modal state
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareNickname, setShareNickname] = useState("");
  const [sharePassword, setSharePassword] = useState("");
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const resetShareModal = useCallback(() => {
    setIsShareModalOpen(false);
    setIsSharing(false);
    setShareNickname("");
    setSharePassword("");
    setContent("");
    setImageFile(null);
    setImagePreview(null);
  }, []);

  const openShareModal = useCallback(() => {
    if (!compressedPrompt.trim()) {
      showToast("먼저 최적화를 진행해주세요.");
      return;
    }
    setIsShareModalOpen(true);
  }, [compressedPrompt, showToast]);

  const onImageSelected = useCallback(
    (file: File | null) => {
      setImageFile(file);
      if (!file) {
        setImagePreview(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        setImagePreview(typeof result === "string" ? result : null);
      };
      reader.onerror = () => {
        setImagePreview(null);
      };
      reader.readAsDataURL(file);
    },
    [setImageFile],
  );

  const handleShareConfirm = useCallback(async () => {
    if (isSharing) return;
    if (!compressedPrompt.trim()) {
      showToast("먼저 최적화를 진행해주세요.");
      return;
    }

    const nickname = shareNickname.trim();
    const password = sharePassword.trim();
    if (!nickname) {
      showToast("닉네임을 입력해 주세요.");
      return;
    }
    if (!password) {
      showToast("비밀번호를 입력해 주세요.");
      return;
    }
    if (password.length !== 4) {
      showToast("비밀번호는 4자리로 입력해 주세요.");
      return;
    }

    setIsSharing(true);

    try {
      const formData = new FormData();
      // 결과물(AI가 최적화한 영어 텍스트)
      const optimizedResult = compressedPrompt;
      // 원본(사용자가 처음에 입력한 한글 텍스트)
      const originalText = prompt;

      formData.append("title", "바이브 코딩 프롬프트");
      // (기존 스키마 호환) description에는 최적화 결과물을 저장
      formData.append("description", optimizedResult);
      // (신규) 최적화 결과/원본 입력을 별도 필드로 저장
      formData.append("prompt", optimizedResult);
      formData.append("original_prompt", originalText);
      formData.append("content", content);
      formData.append("tags", JSON.stringify(["AI", "Vibe-Coding"]));
      formData.append("author_name", nickname);
      formData.append("password", password);
      formData.append("category", promptType);
      if (imageFile) {
        formData.append("image", imageFile, imageFile.name);
      }

      const response = await fetch("/api/share", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response
          .json()
          .catch(() => ({}))) as { error?: string };
        showToast(payload.error ?? "저장소 공유에 실패했습니다.");
        return;
      }

      showToast("✅ 저장소에 성공적으로 공유되었습니다.");
      resetShareModal();
    } catch (e) {
      console.error(e);
      showToast("저장소 공유에 실패했습니다.");
    } finally {
      setIsSharing(false);
    }
  }, [
    compressedPrompt,
    imageFile,
    isSharing,
    promptType,
    resetShareModal,
    shareNickname,
    sharePassword,
    content,
    showToast,
  ]);

  const categoryLabel = promptType === "image" ? "🎨 이미지" : "📝 텍스트";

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

      <div className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-16 pt-12 md:px-8 md:pt-16">
        <header className="mb-10 text-center md:mb-12">
          <h1 className="bg-gradient-to-br from-white via-zinc-100 to-violet-500 bg-clip-text text-3xl font-semibold tracking-tight text-transparent md:text-4xl">
            ⚡ 일일 기능 개발 최적화
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-500 md:text-base">
            구현할 기능과 제약사항을 입력하면 완벽한 AI 프롬프트로
            압축해 드립니다.
          </p>
        </header>

        <div className="mx-auto flex max-w-2xl items-center justify-center">
          <div className="inline-flex rounded-2xl border border-white/[0.08] bg-white/[0.02] p-1 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setPromptType("text")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                promptType === "text"
                  ? "bg-white/10 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              📝 텍스트/업무 최적화
            </button>
            <button
              type="button"
              onClick={() => setPromptType("image")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                promptType === "image"
                  ? "bg-white/10 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              🎨 이미지/그림 프롬프트
            </button>
          </div>
        </div>

        <section className="mt-10 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm md:p-5">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
            입력
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              promptType === "image"
                ? "구현할 이미지 프롬프트 요구사항과 제약사항을 입력하세요..."
                : "구현할 기능과 제약사항을 입력하세요..."
            }
            className="h-56 w-full resize-y rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-4 py-3 text-sm leading-relaxed text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-white/20 focus:ring-2 focus:ring-white/10 md:h-60"
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => void onOptimize()}
              disabled={isOptimizing || !prompt.trim()}
              className="inline-flex items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 shadow transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isOptimizing ? "최적화 중…" : "최적화하기"}
            </button>
          </div>
        </section>

        <section className="mt-6 flex min-h-0 flex-1 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.02] shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] px-4 py-3 md:px-5">
            <h2 className="pt-0.5 text-sm font-semibold text-zinc-200">
              압축된 프롬프트
            </h2>
            <button
              type="button"
              onClick={() => void copyText()}
              disabled={!compressedPrompt.trim() || isOptimizing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Copy
            </button>
          </div>

          <div className="min-h-[22rem] flex-1 p-4 md:p-5">
            {tokenStats ? (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-3 py-2 text-xs text-zinc-300">
                <span>
                  📊 토큰 사용량: {tokenStats.original} ➡️{" "}
                  {tokenStats.optimized}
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

            {isOptimizing ? (
              <div className="rounded-xl border border-white/[0.05] bg-[#0a0a0a] p-4 md:p-5">
                <ResultSkeleton />
              </div>
            ) : (
              <pre className="max-h-[min(28rem,55vh)] overflow-auto whitespace-pre-wrap rounded-xl border border-white/[0.05] bg-[#0a0a0a] p-4 font-mono text-sm leading-relaxed text-zinc-300 md:max-h-[min(32rem,60vh)] md:p-5">
                {compressedPrompt || "프롬프트를 입력하고 최적화를 실행하세요."}
              </pre>
            )}
          </div>
        </section>

        <section className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/repository"
            className="inline-flex items-center justify-center rounded-full border border-violet-400/30 bg-violet-600/10 px-5 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-600/15 hover:text-violet-100"
          >
            📂 프롬프트 갤러리 구경하기
          </Link>

          <button
            type="button"
            onClick={() => openShareModal()}
            className="inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            🚀 프롬프트 저장소에 공유하기
          </button>
        </section>
      </div>

      {isShareModalOpen ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="프롬프트 저장소에 공유하기"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#0b0b0b]/95 p-4 shadow-2xl backdrop-blur-sm md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-100 md:text-lg">
                  프롬프트 저장소에 공유하기
                </h3>
                <div className="mt-2 inline-flex items-center gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    카테고리
                  </span>
                  <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                    {categoryLabel}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetShareModal()}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
              >
                닫기
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  작성자 소개글 (선택)
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="이 프롬프트에 대한 간단한 소개나 사용 팁을 남겨주세요... (선택사항)"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white mb-4 h-24 resize-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  닉네임
                </label>
                <input
                  value={shareNickname}
                  onChange={(e) => setShareNickname(e.target.value)}
                  placeholder="예: Namgyu"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-white/20 focus:ring-2 focus:ring-white/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  공유 비밀번호
                </label>
                <input
                  value={sharePassword}
                  onChange={(e) => setSharePassword(e.target.value)}
                  placeholder="4자리 숫자"
                  type="password"
                  inputMode="numeric"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-white/20 focus:ring-2 focus:ring-white/10"
                />
              </div>

              <div className="space-y-2">
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  이미지(선택)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    onImageSelected(file);
                  }}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-3 py-2 text-sm text-zinc-200 outline-none transition file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-zinc-100 hover:file:bg-white/15"
                />

                {imagePreview ? (
                  <div className="relative mt-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="프롬프트 이미지 미리보기"
                      className="h-32 w-full rounded-xl border border-white/[0.08] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onImageSelected(null)}
                      className="absolute right-2 top-2 rounded-lg border border-white/10 bg-black/50 px-2 py-1 text-xs font-semibold text-zinc-100 transition hover:bg-black/70"
                    >
                      X
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => resetShareModal()}
                disabled={isSharing}
                className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void handleShareConfirm()}
                disabled={isSharing}
                className="inline-flex items-center justify-center rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSharing ? "공유 중…" : "공유 확정"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 right-5 z-[70] max-w-sm transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        {toast ? (
          <div className="pointer-events-auto rounded-xl border border-white/10 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        ) : null}
      </div>
    </main>
  );
}

