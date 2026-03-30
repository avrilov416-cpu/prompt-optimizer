"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { readLikedPromptsFromStorage } from "@/lib/likedPromptsStorage";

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
      className="h-5 w-5 shrink-0 text-zinc-500"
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

function summarize(text: string, max = 160): string {
  const t = text.trim();
  if (!t) return "";
  if (t.length <= max) return t;
  return `${t.slice(0, max).trimEnd()}…`;
}

function normalizeTags(tags: unknown): string[] {
  if (Array.isArray(tags)) {
    return tags.filter((t): t is string => typeof t === "string");
  }
  return [];
}

function formatTagLabel(tag: string): string {
  const s = tag.trim();
  if (!s) return s;
  return s.startsWith("#") ? s : `#${s}`;
}

export type PromptCardPrompt = {
  id: string;
  title: string | null;
  description: string | null;
  tags: unknown;
  author_name?: string | null;
  image_url?: string | null;
  category?: string | null;
  likes?: number | null;
};

export interface PromptCardProps {
  prompt: PromptCardPrompt;
  /** 좋아요 API·낙관적 업데이트는 부모에서 처리 */
  onLike: (id: string) => void | Promise<void>;
  /** 삭제 모달을 열 때 id 전달 */
  onDelete: (id: string) => void;
  /** 복사 성공 시 (토스트 등) */
  onCopySuccess?: () => void;
}

export function PromptCard({
  prompt: item,
  onLike,
  onDelete,
  onCopySuccess,
}: PromptCardProps) {
  const router = useRouter();
  const [likeBusy, setLikeBusy] = useState(false);
  const likeGuardRef = useRef(false);

  const title = item.title?.trim() || "제목 없음";
  const description = item.description ?? "";
  const summary = summarize(description);
  const tags = normalizeTags(item.tags);
  const likes = item.likes ?? 0;
  const authorLabel = item.author_name?.trim() || "ㅇㅇ";
  const categoryLabel = item.category === "image" ? "🎨 이미지" : "📝 텍스트";

  const alreadyLiked = readLikedPromptsFromStorage().includes(item.id);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(description);
      onCopySuccess?.();
    } catch (e) {
      console.error("[PromptCard] copy failed:", e);
    }
  }, [description, onCopySuccess]);

  const handleLikeClick = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (readLikedPromptsFromStorage().includes(item.id)) return;
    if (likeGuardRef.current) return;
    likeGuardRef.current = true;
    setLikeBusy(true);
    try {
      await Promise.resolve(onLike(item.id));
    } finally {
      likeGuardRef.current = false;
      setLikeBusy(false);
    }
  }, [item.id, onLike]);

  const handleCardClick = useCallback(() => {
    router.push(`/repository/${item.id}`);
  }, [item.id, router]);

  return (
    <article
      onClick={() => handleCardClick()}
      className="group flex cursor-pointer select-none h-full flex-col rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset] transition-all duration-200 hover:-translate-y-1 hover:border-white/[0.18] hover:bg-white/[0.04] hover:shadow-2xl"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleCardClick();
      }}
    >
      {item.image_url ? (
        <img
          src={item.image_url}
          alt="Prompt Result"
          className="w-full h-48 object-cover rounded-t-lg mb-4"
        />
      ) : null}
      <h2 className="text-base font-semibold leading-snug text-zinc-100 group-hover:text-white">
        {title}
      </h2>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <p className="text-xs text-zinc-500">
          작성자: <span className="text-zinc-400">{authorLabel}</span>
        </p>
        <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300">
          {categoryLabel}
        </span>
      </div>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-500">
        {summary || "설명이 없습니다."}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {tags.length > 0 ? (
          tags.map((tag) => (
            <span
              key={`${item.id}-${tag}`}
              className="rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-200/90"
            >
              {formatTagLabel(tag)}
            </span>
          ))
        ) : (
          <span className="text-xs text-zinc-600">태그 없음</span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void handleLikeClick();
          }}
          disabled={alreadyLiked || likeBusy}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-transparent text-sm transition disabled:opacity-90 ${
            alreadyLiked
              ? "cursor-not-allowed text-zinc-500"
              : "cursor-pointer text-zinc-500 hover:border-white/10 hover:bg-white/[0.04] hover:text-zinc-300 disabled:cursor-wait disabled:opacity-70"
          }`}
          title={
            alreadyLiked
              ? "이미 좋아요를 누른 프롬프트입니다"
              : "좋아요"
          }
        >
          <HeartIcon filled={alreadyLiked} />
          <span className="tabular-nums text-zinc-400">
            {likes.toLocaleString()}
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void handleCopy();
            }}
            className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.12]"
          >
            복사하기
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
            title="삭제"
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            삭제
          </button>
        </div>
      </div>
    </article>
  );
}

export default PromptCard;
