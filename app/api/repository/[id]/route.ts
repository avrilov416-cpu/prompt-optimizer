import { NextResponse } from "next/server";
import supabase from "@/lib/supabase";

type RouteParams = { params: Promise<{ id: string }> };

function normalizePassword(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

export async function DELETE(request: Request, context: RouteParams) {
  try {
    const { id } = await context.params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "JSON 바디가 필요합니다." },
        { status: 400 },
      );
    }

    const clientPassword = normalizePassword(body.password);

    const { data: row, error: selectError } = await supabase
      .from("prompts")
      .select("id, password")
      .eq("id", id)
      .maybeSingle();

    if (selectError) {
      console.error("[api/repository/[id]] select failed:", selectError);
      return NextResponse.json(
        { error: "요청을 처리할 수 없습니다." },
        { status: 500 },
      );
    }

    if (!row) {
      return NextResponse.json({ error: "Not Found" }, { status: 404 });
    }

    const stored = row.password;
    const hasStoredPassword =
      typeof stored === "string" && stored.trim().length > 0;

    if (hasStoredPassword) {
      if (clientPassword !== stored.trim()) {
        return NextResponse.json(
          { error: "비밀번호가 일치하지 않습니다." },
          { status: 401 },
        );
      }
    }

    const { error: deleteError } = await supabase
      .from("prompts")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("[api/repository/[id]] delete failed:", deleteError);
      return NextResponse.json(
        { error: "삭제에 실패했습니다." },
        { status: 500 },
      );
    }

    return new NextResponse(null, { status: 200 });
  } catch (e) {
    console.error("[api/repository/[id]] unexpected error:", e);
    return NextResponse.json(
      { error: "요청 처리 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
