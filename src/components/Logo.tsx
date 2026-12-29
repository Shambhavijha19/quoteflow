import Link from "next/link";

export function Logo({ href = "/", subtitle = false }: { href?: string; subtitle?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 transition-transform group-hover:scale-[1.03]">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-[17px] font-bold tracking-tight text-slate-900">
          Quote<span className="text-indigo-600">Flow</span>
        </span>
        {subtitle && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Zero-AI · MCP
          </span>
        )}
      </div>
    </Link>
  );
}
