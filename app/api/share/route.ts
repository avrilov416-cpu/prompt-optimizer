import { NextResponse } from "next/server";
import supabase from "@/lib/supabase";

const RATE_LIMIT_MS = 60_000;
const RATE_LIMIT_MESSAGE = "도배 방지: 1분 후에 다시 시도해주세요.";

/**
 * App Router의 Request에는 Node의 req.ip가 없으므로 헤더를 우선 사용합니다.
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const vercelIp = req.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) return vercelIp.split(",")[0]?.trim() || vercelIp;

  return "unknown_ip";
}

function parseTagsFromFormData(value: FormDataEntryValue | null): string[] | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return null;
    if (!parsed.every((t): t is string => typeof t === "string")) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");

    let title: unknown;
    let description: unknown;
    let tagsEntry: unknown;
    let author_name: unknown;
    let password: unknown;
    let category: unknown;
    let fileEntry: unknown = null;
    let content: unknown = null;
    let original_prompt: unknown = null;

    const tagsFromJson = (value: unknown): string[] | null => {
      if (Array.isArray(value)) {
        if (!value.every((t) => typeof t === "string")) return null;
        return value;
      }
      if (typeof value === "string") {
        try {
          const parsed = JSON.parse(value) as unknown;
          if (!Array.isArray(parsed)) return null;
          if (!parsed.every((t) => typeof t === "string")) return null;
          return parsed as string[];
        } catch {
          return null;
        }
      }
      return null;
    };

    if (isJson) {
      const body = (await req.json()) as Record<string, unknown>;
      title = body.title;
      description = body.description;
      tagsEntry = body.tags;
      author_name = body.author_name;
      password = body.password;
      category = body.category;
      content = body.content;
      original_prompt = body.original_prompt;
    } else {
      const formData = await req.formData();
      title = formData.get("title");
      description = formData.get("description");
      tagsEntry = formData.get("tags");
      author_name = formData.get("author_name");
      password = formData.get("password");
      category = formData.get("category");
      fileEntry = formData.get("file") ?? formData.get("image");
      content = formData.get("content");
      original_prompt = formData.get("original_prompt");
    }

    const tagsFinal = isJson
      ? tagsFromJson(tagsEntry)
      : parseTagsFromFormData(tagsEntry as FormDataEntryValue | null);

    if (typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json(
        { error: "title은 비어 있지 않은 문자열이어야 합니다." },
        { status: 400 },
      );
    }
    if (typeof description !== "string" || description.trim().length === 0) {
      return NextResponse.json(
        { error: "description은 비어 있지 않은 문자열이어야 합니다." },
        { status: 400 },
      );
    }
    if (!tagsFinal) {
      return NextResponse.json(
        { error: "tags는 문자열 배열이어야 합니다." },
        { status: 400 },
      );
    }
    if (typeof author_name !== "string" || author_name.trim().length === 0) {
      return NextResponse.json(
        { error: "author_name은 비어 있지 않은 문자열이어야 합니다." },
        { status: 400 },
      );
    }
    if (typeof password !== "string" || password.trim().length === 0) {
      return NextResponse.json(
        { error: "password는 비어 있지 않은 문자열이어야 합니다." },
        { status: 400 },
      );
    }
    const resolvedContent =
      typeof content === "string" && content.trim().length > 0
        ? content.trim()
        : null;

    const resolvedOriginalPrompt =
      typeof original_prompt === "string" && original_prompt.trim().length > 0
        ? original_prompt.trim()
        : null;

    const ipAddress = getClientIp(req);

    const { data: latest, error: rateError } = await supabase
      .from("prompts")
      .select("created_at")
      .eq("ip_address", ipAddress)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (rateError) {
      console.error("[api/share] rate-limit lookup failed:", rateError);
      return NextResponse.json(
        { error: "요청을 처리할 수 없습니다." },
        { status: 500 },
      );
    }

    if (latest?.created_at) {
      const lastMs = new Date(latest.created_at).getTime();
      if (Number.isFinite(lastMs) && Date.now() - lastMs < RATE_LIMIT_MS) {
        return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
      }
    }

    let imageUrl: string | null = null;
    if (fileEntry instanceof File && fileEntry.size > 0) {
      const ext = fileEntry.name.includes(".")
        ? fileEntry.name.split(".").pop()?.toLowerCase() ?? "png"
        : "png";
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const filePath = `shares/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from("prompt-images")
        .upload(filePath, fileEntry, { upsert: true });

      if (uploadError) {
        console.error("[api/share] storage upload failed:", uploadError);
        return NextResponse.json(
          { error: "이미지 업로드에 실패했습니다." },
          { status: 500 },
        );
      }

      const { data: publicData } = supabase.storage
        .from("prompt-images")
        .getPublicUrl(filePath);
      imageUrl = publicData.publicUrl ?? null;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("prompts")
      .insert({
        title: title.trim(),
        description: description.trim(),
        tags: tagsFinal,
        author_name: author_name.trim(),
        password: password.trim(),
        ip_address: ipAddress,
        ...(typeof category === "string" && category.trim()
          ? { category: category.trim() }
          : {}),
        ...(resolvedContent ? { content: resolvedContent } : {}),
        ...(resolvedOriginalPrompt
          ? { original_prompt: resolvedOriginalPrompt }
          : {}),
        ...(imageUrl ? { image_url: imageUrl } : {}),
      })
      .select()
      .single();

    if (insertError) {
      console.error("[api/share] insert failed:", insertError);
      return NextResponse.json(
        { error: "저장에 실패했습니다." },
        { status: 500 },
      );
    }

    const safePayload =
      inserted && typeof inserted === "object" && inserted !== null
        ? Object.fromEntries(
            Object.entries(inserted as Record<string, unknown>).filter(
              ([key]) => key !== "password",
            ),
          )
        : inserted;

    return NextResponse.json({ data: safePayload }, { status: 201 });
  } catch (e) {
    console.error("[api/share] unexpected error:", e);
    return NextResponse.json(
      { error: "요청 처리 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
