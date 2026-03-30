"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import supabase from "@/lib/supabase";
import PromptCard, { type PromptCardPrompt } from "@/components/PromptCard";
import {
  persistLikedPrompts,
  readLikedPromptsFromStorage,
} from "@/lib/likedPromptsStorage";

const TOAST_COPY = "✅ 프롬프트가 복사되었습니다";
const TOAST_DELETED = "✅ 삭제되었습니다";

function BestSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset]"
        >
          <div className="h-28 w-full rounded-xl bg-zinc-800/80 skeleton-line" />
          <div className="mt-4 space-y-3">
            <div className="h-4 w-[70%] rounded bg-zinc-800/80 skeleton-line" />
            <div className="h-4 w-[90%] rounded bg-zinc-800/80 skeleton-line" />
            <div className="h-4 w-[60%] rounded bg-zinc-800/80 skeleton-line" />
          </div>
          <div className="mt-5 h-10 w-full rounded-xl bg-zinc-800/80 skeleton-line" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  type SelectedCategory = "text" | "image";

  const [bestPrompts, setBestPrompts] = useState<PromptCardPrompt[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<SelectedCategory>("text");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingLikeById, setPendingLikeById] = useState<
    Record<string, boolean>
  >({});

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

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(null);

      const { data, error } = await supabase
        .from("prompts")
        .select("*")
        .eq("category", selectedCategory)
        .order("likes", { ascending: false })
        .limit(6);

      if (cancelled) return;

      if (error) {
        console.error("[home] best prompts select failed:", error);
        setLoadError(error.message);
        setBestPrompts([]);
      } else {
        setBestPrompts((data ?? []) as PromptCardPrompt[]);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory]);

  const handleLike = useCallback(
    async (id: string) => {
      if (pendingLikeById[id]) return;

      const likedSnapshot = readLikedPromptsFromStorage();
      if (likedSnapshot.includes(id)) return;

      const current = bestPrompts.find((p) => p.id === id);
      if (!current) return;

      const previousLikes = current.likes ?? 0;
      const nextLikes = previousLikes + 1;

      setPendingLikeById((prev) => ({ ...prev, [id]: true }));
      setBestPrompts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, likes: nextLikes } : p)),
      );
      persistLikedPrompts([...likedSnapshot, id]);

      const { error } = await supabase
        .from("prompts")
        .update({ likes: nextLikes })
        .eq("id", id);

      if (error) {
        console.error("[home] like update failed:", error);
        setBestPrompts((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, likes: previousLikes } : p,
          ),
        );
        persistLikedPrompts(likedSnapshot.filter((x) => x !== id));
      }

      setPendingLikeById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [bestPrompts, pendingLikeById],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const raw = window.prompt("삭제 비밀번호를 입력하세요");
      if (raw === null) return;
      const password = raw.trim();
      if (!password) {
        showToast("비밀번호를 입력해 주세요.");
        return;
      }

      const response = await fetch(`/api/repository/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        showToast(payload.error ?? "삭제에 실패했습니다.");
        return;
      }

      showToast(TOAST_DELETED);
      setBestPrompts((prev) => prev.filter((p) => p.id !== id));

      const likedSnapshot = readLikedPromptsFromStorage();
      if (likedSnapshot.includes(id)) {
        persistLikedPrompts(likedSnapshot.filter((x) => x !== id));
      }
    },
    [showToast],
  );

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
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium tracking-wide text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
            Context Optimizer
          </p>
          <h1 className="bg-gradient-to-br from-white via-zinc-100 to-zinc-500 bg-clip-text text-3xl font-semibold tracking-tight text-transparent md:text-4xl">
            프롬프트를 토큰 효율적으로
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-500 md:text-base">
            일일 개발 지시를 압축하거나, 프로젝트 초기에 쓸{" "}
            <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs text-zinc-300">
              .cursorrules
            </code>{" "}
            초안을 한 번에 만듭니다.
          </p>
        </header>

        <section className="mt-10">
          <h2 className="text-center text-xl font-semibold text-zinc-100 md:text-2xl">
            🏆 명예의 전당: 주간 베스트 프롬프트
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-zinc-500">
            좋아요 TOP 6 프롬프트를 한눈에 확인하세요.
          </p>

          <div className="mt-6 flex items-center justify-center">
            <div
              className="inline-flex rounded-2xl border border-white/[0.08] bg-white/[0.02] p-1 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm"
              role="tablist"
              aria-label="카테고리 선택"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "text"}
                onClick={() => setSelectedCategory("text")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  selectedCategory === "text"
                    ? "bg-violet-600/15 text-violet-100 ring-1 ring-violet-400/30"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                📝 텍스트/업무 최적화
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "image"}
                onClick={() => setSelectedCategory("image")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  selectedCategory === "image"
                    ? "bg-violet-600/15 text-violet-100 ring-1 ring-violet-400/30"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                🎨 이미지/그림 프롬프트
              </button>
            </div>
          </div>

          <div className="mt-8">
            {isLoading ? (
              <BestSkeleton />
            ) : loadError ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
                <p className="text-sm font-medium text-red-200/90">
                  베스트 프롬프트를 불러오지 못했습니다.
                </p>
              </div>
            ) : bestPrompts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.02] px-8 py-16 text-center">
                <p className="text-base text-zinc-400">
                  아직 좋아요가 충분한 프롬프트가 없습니다.
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {bestPrompts.map((prompt) => (
                  <li key={prompt.id}>
                    <PromptCard
                      prompt={prompt}
                      onLike={handleLike}
                      onDelete={handleDelete}
                      onCopySuccess={() => showToast(TOAST_COPY)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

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
