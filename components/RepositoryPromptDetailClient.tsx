"use client";

import { useCallback, useRef, useState } from "react";
import supabase from "@/lib/supabase";
import {
  persistLikedPrompts,
  readLikedPromptsFromStorage,
} from "@/lib/likedPromptsStorage";

type Props = {
  id: string;
  authorName: string;
  createdAt: string | null;
  likes: number;
  imageUrl: string | null;
  content: string | null;
  optimizedPrompt: string;
  originalInput: string;
};

function HeartIcon({ filled }: { filled: boolean }) {
  if (filled) {
    return (
      <svg
        className="h-5 w-5 shrink-0 text-red-500"
        viewBox="0 0 24 24"
        aria-hidden
      >
        <path
          fill="currentColor"
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        />
      </svg>
    );
  }

  return (
    <svg
      className="h-5 w-5 shrink-0 text-zinc-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </svg>
  );
}

function formatDateKo(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RepositoryPromptDetailClient({
  id,
  authorName,
  createdAt,
  likes: initialLikes,
  imageUrl,
  content,
  optimizedPrompt,
  originalInput,
}: Props) {
  const [likes, setLikes] = useState(initialLikes);
  const [likeBusy, setLikeBusy] = useState(false);
  const [isLiked, setIsLiked] = useState(() => {
    return readLikedPromptsFromStorage().includes(id);
  });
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

  const handleCopy = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast("✅ 복사되었습니다");
      } catch (e) {
        console.error("[detail] copy failed:", e);
        showToast("복사에 실패했습니다.");
      }
    },
    [showToast],
  );

  const handleLikeClick = useCallback(async () => {
    if (likeBusy) return;
    if (isLiked) return;

    const likedSnapshot = readLikedPromptsFromStorage();
    if (likedSnapshot.includes(id)) return;

    const previousLikes = likes ?? 0;
    const nextLikes = previousLikes + 1;

    setLikeBusy(true);
    setLikes(nextLikes);
    setIsLiked(true);
    persistLikedPrompts([...likedSnapshot, id]);

    const { error } = await supabase
      .from("prompts")
      .update({ likes: nextLikes })
      .eq("id", id);

    if (error) {
      console.error("[detail] like update failed:", error);
      setLikes(previousLikes);
      persistLikedPrompts(likedSnapshot.filter((x) => x !== id));
      setIsLiked(false);
    }

    setLikeBusy(false);
  }, [id, isLiked, likeBusy, likes]);

  const dateLabel = formatDateKo(createdAt);

  const intro = (content ?? "").trim();
  const optimized = (optimizedPrompt ?? "").trim();
  const original = (originalInput ?? "").trim();

  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageModalSrc, setImageModalSrc] = useState<string | null>(null);

  const openImageModal = useCallback(() => {
    if (!imageUrl) return;
    setImageModalSrc(imageUrl);
    setImageModalOpen(true);
  }, [imageUrl]);

  const closeImageModal = useCallback(() => {
    setImageModalOpen(false);
    setImageModalSrc(null);
  }, []);

  return (
    <section>
      <div className="mb-10 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] backdrop-blur-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">
              Community
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-3xl">
              {authorName}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {dateLabel ? `작성시간: ${dateLabel}` : "작성시간: 알 수 없음"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleLikeClick()}
              disabled={likeBusy || isLiked}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                isLiked
                  ? "cursor-not-allowed border-red-500/30 bg-red-500/10 text-red-300"
                  : "border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] hover:border-white/20"
              } disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <HeartIcon filled={isLiked} />
              <span className="tabular-nums text-zinc-300">
                {likes.toLocaleString()}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-10">
        {imageUrl ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => void openImageModal()}
              className="group relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] transition hover:-translate-y-0.5"
              aria-label="이미지 크게 보기"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Prompt"
                className="h-auto w-full max-h-[70vh] object-contain"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 opacity-0 transition group-hover:opacity-100">
                <p className="text-sm font-semibold text-white">
                  원본 크기로 보기
                </p>
              </div>
            </button>
          </div>
        ) : null}

        <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-6">
          <h2 className="text-base font-semibold text-zinc-100">
            작성자의 한마디
          </h2>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
            {intro ? (
              intro
            ) : (
              <span className="text-zinc-500">
                등록된 소개글이 없습니다.
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-zinc-100">
                최적화된 프롬프트
              </h2>
              <button
                type="button"
                onClick={() => void handleCopy(optimized)}
                disabled={!optimized}
                className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
              >
                복사하기
              </button>
            </div>
            <pre className="mt-4 max-h-[40vh] overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-zinc-300">
              {optimized || "최적화된 프롬프트가 없습니다."}
            </pre>
          </div>

          <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-zinc-100">
                원본 입력값
              </h2>
              <button
                type="button"
                onClick={() => void handleCopy(original)}
                disabled={!original}
                className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
              >
                복사하기
              </button>
            </div>
            <pre className="mt-4 max-h-[40vh] overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-zinc-300">
              {original || "등록된 원본 입력값이 없습니다."}
            </pre>
          </div>
        </div>
      </div>

      {imageModalOpen && imageModalSrc ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="이미지 크게 보기"
        >
          <button
            type="button"
            onClick={() => closeImageModal()}
            className="absolute inset-0"
            aria-label="모달 닫기"
          />
          <div className="relative w-full max-w-4xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageModalSrc}
              alt="Prompt"
              className="w-full max-h-[80vh] object-contain rounded-2xl border border-white/[0.08] bg-white/[0.02]"
            />
            <button
              type="button"
              onClick={() => closeImageModal()}
              className="absolute right-3 top-3 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:bg-black/70"
              aria-label="닫기"
            >
              X
            </button>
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
    </section>
  );
}

