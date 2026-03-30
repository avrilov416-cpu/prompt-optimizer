"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import PromptCard, { type PromptCardPrompt } from "@/components/PromptCard";
import {
  persistLikedPrompts,
  readLikedPromptsFromStorage,
} from "@/lib/likedPromptsStorage";
import supabase from "@/lib/supabase";

const TOAST_COPY = "✅ 프롬프트가 복사되었습니다";

type PromptRow = PromptCardPrompt;

type SelectedCategory = "text" | "image";

function RepositorySkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <li
          key={i}
          className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset]"
        >
          <div className="h-8 w-[45%] rounded bg-zinc-800/80 skeleton-line" />
          <div className="mt-3 h-20 w-full rounded bg-zinc-800/80 skeleton-line" />
          <div className="mt-4 space-y-2">
            <div className="h-4 w-[80%] rounded bg-zinc-800/80 skeleton-line" />
            <div className="h-4 w-[60%] rounded bg-zinc-800/80 skeleton-line" />
          </div>
          <div className="mt-5 h-9 w-full rounded bg-zinc-800/80 skeleton-line" />
        </li>
      ))}
    </ul>
  );
}

export default function RepositoryPage() {
  const [prompts, setPrompts] = useState<PromptRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] =
    useState<SelectedCategory>("text");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleteSubmitting, setIsDeleteSubmitting] = useState(false);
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

  const closeDeleteModal = useCallback(() => {
    setDeletingId(null);
    setDeletePassword("");
    setIsDeleteSubmitting(false);
  }, []);

  useEffect(() => {
    if (deletingId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDeleteModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deletingId, closeDeleteModal]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setLoadError(null);

      const { data, error } = await supabase
        .from("prompts")
        .select("*")
        .eq("category", selectedCategory)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("[repository] Supabase select failed:", error);
        setLoadError(error.message);
        setPrompts([]);
      } else {
        setPrompts((data ?? []) as PromptRow[]);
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
      if (typeof window === "undefined") return;
      if (readLikedPromptsFromStorage().includes(id)) return;

      const current = prompts.find((p) => p.id === id);
      if (!current) return;

      const likedSnapshot = readLikedPromptsFromStorage();
      if (!likedSnapshot.includes(id)) {
        persistLikedPrompts([...likedSnapshot, id]);
      }

      const previousLikes = current.likes ?? 0;
      const nextLikes = previousLikes + 1;

      setPrompts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, likes: nextLikes } : p)),
      );

      const { error } = await supabase
        .from("prompts")
        .update({ likes: nextLikes })
        .eq("id", id);

      if (error) {
        console.error("[repository] like update failed:", error);
        setPrompts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, likes: previousLikes } : p)),
        );
        persistLikedPrompts(
          readLikedPromptsFromStorage().filter((x) => x !== id),
        );
      }
    },
    [prompts],
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deletingId) return;

    setIsDeleteSubmitting(true);
    try {
      const response = await fetch(`/api/repository/${deletingId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      if (response.ok) {
        showToast("✅ 삭제되었습니다");
        const removedId = deletingId;
        setPrompts((prev) => prev.filter((p) => p.id !== removedId));
        persistLikedPrompts(
          readLikedPromptsFromStorage().filter((x) => x !== removedId),
        );
        closeDeleteModal();
        return;
      }

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      showToast(
        typeof payload.error === "string"
          ? payload.error
          : "삭제에 실패했습니다.",
      );
    } catch (e) {
      console.error("[repository] delete failed:", e);
      showToast("삭제에 실패했습니다.");
    } finally {
      setIsDeleteSubmitting(false);
    }
  }, [deletingId, deletePassword, showToast, closeDeleteModal]);

  const openDeleteModal = useCallback((id: string) => {
    setDeletingId(id);
    setDeletePassword("");
  }, []);

  const handleCopySuccess = useCallback(() => {
    showToast(TOAST_COPY);
  }, [showToast]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#030303] text-zinc-100">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_-15%,rgba(255,255,255,0.06),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_100%_0%,rgba(139,92,246,0.07),transparent)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 pt-10 md:px-8 md:pt-14">
        <header className="mb-10 flex flex-col gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-widest text-zinc-500">
              Community
            </p>
            <h1 className="bg-gradient-to-br from-white via-zinc-100 to-zinc-500 bg-clip-text text-3xl font-semibold tracking-tight text-transparent md:text-4xl">
              프롬프트 저장소
            </h1>
            <p className="mt-2 max-w-xl text-sm text-zinc-500">
              팀에서 다시 쓰기 좋은 프롬프트를 모아 두는 갤러리입니다.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.08]"
          >
            <span aria-hidden>🏠</span>
            메인으로 돌아가기
          </Link>
        </header>

        <div className="mb-6 flex items-center justify-center">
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

        {isLoading ? (
          <RepositorySkeleton />
        ) : loadError ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-200/90">
              프롬프트 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </p>
          </div>
        ) : prompts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.02] px-8 py-20 text-center">
            <p className="max-w-md text-base leading-relaxed text-zinc-400">
              아직 공유된 프롬프트가 없습니다. 첫 번째 프롬프트를 공유해 보세요!
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-5 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20"
            >
              메인으로 이동
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {prompts.map((prompt) => (
              <li key={prompt.id}>
                <PromptCard
                  prompt={prompt}
                  onLike={handleLike}
                  onDelete={openDeleteModal}
                  onCopySuccess={handleCopySuccess}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {deletingId !== null ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="presentation"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            aria-label="모달 닫기"
            onClick={closeDeleteModal}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0a0a0a] p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.06]"
          >
            <h2
              id="delete-modal-title"
              className="text-lg font-semibold tracking-tight text-zinc-100"
            >
              글 삭제하기
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              이 프롬프트를 삭제하려면 작성 시 설정한 비밀번호를 입력하세요.
            </p>
            <div className="mt-6">
              <label
                htmlFor="delete-password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500"
              >
                비밀번호
              </label>
              <input
                id="delete-password"
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/[0.08] bg-[#111111] px-4 py-2.5 font-mono text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-red-500/40 focus:ring-2 focus:ring-red-500/20"
                placeholder="••••"
              />
            </div>
            <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleteSubmitting}
                className="rounded-xl border border-white/10 bg-transparent px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                disabled={isDeleteSubmitting}
                className="rounded-xl border border-red-500/40 bg-red-600/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleteSubmitting ? "삭제 중…" : "삭제 확정"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-24 right-5 z-[70] max-w-sm transition-all duration-300 md:bottom-8 md:right-8 ${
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
