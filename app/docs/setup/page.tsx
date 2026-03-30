export default function SetupDocsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 md:px-6">
      <header className="border-b border-gray-800 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100 md:text-4xl">
          ⚙️ 프로젝트 초기 세팅 가이드
        </h1>
        <p className="mt-3 text-sm text-zinc-500">
          Prompt Optimizer를 팀 환경에 빠르게 온보딩하기 위한 핵심 단계입니다.
        </p>
      </header>

      <section className="mt-8 space-y-8 text-gray-300 leading-relaxed">
        <article>
          <h2 className="text-xl font-semibold text-zinc-100">1. 환경 변수 설정</h2>
          <p className="mt-2">
            먼저 OpenAI와 Supabase 연결을 위해 프로젝트 루트의 <code className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-zinc-200">.env.local</code> 파일을
            구성합니다. 민감한 값은 절대 저장소에 커밋하지 마세요.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md bg-gray-900 p-4 font-mono text-sm text-zinc-200">
{`OPENAI_API_KEY=your_openai_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key`}
          </pre>
        </article>

        <article>
          <h2 className="text-xl font-semibold text-zinc-100">2. Supabase 연동</h2>
          <p className="mt-2">
            Supabase 콘솔에서 <code className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-zinc-200">prompts</code> 테이블과
            <code className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-zinc-200"> prompt-images</code> 스토리지 버킷을 준비합니다.
            이후 RLS 정책에서 읽기/쓰기 권한을 서비스 목적에 맞게 제한하세요.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md bg-gray-900 p-4 font-mono text-sm text-zinc-200">
{`# 개발 서버 실행 전 점검
1) prompts 테이블 컬럼: title, description, tags, author_name, password, category, image_url
2) prompt-images 버킷 public 설정 또는 signed URL 전략 선택`}
          </pre>
        </article>

        <article>
          <h2 className="text-xl font-semibold text-zinc-100">3. 패키지 설치</h2>
          <p className="mt-2">
            의존성을 설치한 뒤 로컬 개발 서버를 실행해 API 라우트 및 UI 동작을 확인합니다.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md bg-gray-900 p-4 font-mono text-sm text-zinc-200">
{`npm install
npm run dev`}
          </pre>
        </article>
      </section>
    </main>
  );
}
