export default function DailyDocsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 md:px-6">
      <header className="border-b border-gray-800 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100 md:text-4xl">
          💻 일일 기능 개발 로그
        </h1>
        <p className="mt-3 text-sm text-zinc-500">
          날짜별 주요 기능 추가와 UI 개선 내역을 기록합니다.
        </p>
      </header>

      <section className="mt-8 space-y-6">
        <article className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">
              2026-03-24 (오늘)
            </h2>
            <span className="rounded-full bg-blue-500/20 px-2.5 py-1 text-xs font-medium text-blue-400">
              기능 추가
            </span>
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-gray-300">
            <li>이미지 프롬프트 최적화 엔진 적용</li>
            <li>갤러리 이미지 업로드 기능 추가</li>
          </ul>
        </article>

        <article className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">2026-03-23</h2>
            <span className="rounded-full bg-blue-500/20 px-2.5 py-1 text-xs font-medium text-blue-400">
              UI 개편
            </span>
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-gray-300">
            <li>글로벌 네비게이션 바(GNB) 적용</li>
            <li>드롭다운 메뉴 인터랙션 및 스타일 적용</li>
          </ul>
        </article>
      </section>
    </main>
  );
}
