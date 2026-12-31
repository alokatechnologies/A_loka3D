import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="max-w-md w-full bg-[#111111] border border-white/10 rounded-2xl p-8 backdrop-blur-xl">
        <h1 className="text-6xl font-bold tracking-tight text-white mb-2">404</h1>
        <h2 className="text-xl font-medium text-white/80 mb-4">Page Not Found</h2>
        <p className="text-sm text-neutral-400 mb-8 leading-relaxed">
          The requested resource could not be located in ALOKA AI systems.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-black bg-white rounded-full hover:bg-neutral-200 transition-colors"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}

