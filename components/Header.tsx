"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="fixed top-0 z-50 w-full border-b border-gray-800 bg-gray-900/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          className="text-base font-semibold tracking-tight text-zinc-100 transition hover:text-white"
        >
          ✨ Prompt Optimizer
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <Link
            href="/"
            className="text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            제품 기능
          </Link>
          <Link
            href="/repository"
            className="text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            프롬프트 갤러리
          </Link>
          <div className="relative group">
            <Link
              href="/"
              className="text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
            >
              리소스
            </Link>
            <div className="absolute left-0 top-full mt-2 w-48 invisible opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
              <div className="overflow-hidden rounded-lg border border-gray-800 bg-gray-900/95 shadow-xl backdrop-blur-md">
                <Link
                  href="/setup"
                  className="block px-4 py-3 text-sm text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
                >
                  ⚙️ 프로젝트 초기 세팅
                </Link>
                <Link
                  href="/daily"
                  className="block px-4 py-3 text-sm text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
                >
                  💻 일일 기능 개발
                </Link>
              </div>
            </div>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            요금제
          </Link>
        </nav>

        <Link
          href="/"
          className="inline-flex items-center rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:ring-offset-2 focus:ring-offset-[#111827]"
        >
          최적화 도구
        </Link>
      </div>
    </header>
  );
}
