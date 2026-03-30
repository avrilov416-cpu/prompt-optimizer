 "use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import supabase from "@/lib/supabase";
import RepositoryPromptDetailClient from "@/components/RepositoryPromptDetailClient";

type PromptDetailRow = {
  id: string;
  author_name?: string | null;
  created_at?: string | null;
  likes?: number | null;
  image_url?: string | null;
  content?: string | null;
  title?: string | null;
  description?: string | null;
  original_prompt?: string | null;
  category?: string | null;
};

export default function RepositoryPromptDetailPage() {
  const params = useParams();
  const id = params?.id as string | undefined;

  const [row, setRow] = useState<PromptDetailRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchPromptDetail() {
      if (!id) return;
      setIsLoading(true);
      setLoadError(null);

      const { data, error } = await supabase
        .from("prompts")
        .select("*")
        .eq("id", id)
        .single();

      if (cancelled) return;

      if (error || !data) {
        setRow(null);
        setLoadError(error?.message ?? "해당 글을 찾을 수 없습니다.");
      } else {
        setRow(data as PromptDetailRow);
      }
      setIsLoading(false);
    }

    void fetchPromptDetail();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const optimizedPrompt = row?.description ?? "";
  const originalInput =
    row?.original_prompt ?? "원본 데이터가 존재하지 않는 초기 게시글입니다.";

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

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-12">
        {isLoading ? (
          <div className="flex min-h-[12rem] items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
            <p className="text-sm text-zinc-500">불러오는 중…</p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
            <p className="text-sm font-medium text-red-200/90">
              {loadError}
            </p>
          </div>
        ) : row ? (
          <RepositoryPromptDetailClient
            id={row.id}
            authorName={row.author_name ?? "ㅇㅇ"}
            createdAt={row.created_at ?? null}
            likes={row.likes ?? 0}
            imageUrl={row.image_url ?? null}
            content={row.content ?? null}
            optimizedPrompt={optimizedPrompt}
            originalInput={originalInput}
          />
        ) : null}
      </div>
    </main>
  );
}
