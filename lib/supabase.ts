import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url) {
  console.error(
    "[supabase] NEXT_PUBLIC_SUPABASE_URL이 설정되지 않았습니다. .env.local을 확인하세요.",
  );
}
if (!anonKey) {
  console.error(
    "[supabase] NEXT_PUBLIC_SUPABASE_ANON_KEY가 설정되지 않았습니다. .env.local을 확인하세요.",
  );
}
if (!url || !anonKey) {
  throw new Error(
    "Supabase 클라이언트를 초기화할 수 없습니다: 필수 환경 변수가 누락되었습니다.",
  );
}

const supabase = createClient(url, anonKey);

export default supabase;
