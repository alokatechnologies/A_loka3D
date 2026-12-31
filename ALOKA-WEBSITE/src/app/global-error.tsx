"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ALOKA AI Global Error]:", error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="max-w-md w-full bg-[#111111] border border-white/10 rounded-2xl p-8 backdrop-blur-xl">
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">System Error</h1>
          <p className="text-sm text-neutral-400 mb-6 leading-relaxed">
            A critical system exception was encountered.
          </p>
          <button
            onClick={() => reset()}
            className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-black bg-white rounded-full hover:bg-neutral-200 transition-colors"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}

