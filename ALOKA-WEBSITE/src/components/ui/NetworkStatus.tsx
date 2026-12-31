"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

export function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
      }, 4000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowReconnected(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline && !showReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
      style={{
        backgroundColor: isOnline ? "rgba(10, 10, 10, 0.9)" : "rgba(20, 20, 20, 0.95)",
        borderColor: isOnline ? "rgba(255, 255, 255, 0.2)" : "rgba(239, 68, 68, 0.4)",
        color: "#ffffff",
      }}
    >
      {isOnline ? (
        <>
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Wifi className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-medium tracking-wide">
            Connection restored. ALOKA AI is online.
          </span>
        </>
      ) : (
        <>
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <WifiOff className="w-4 h-4 text-amber-400" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-wide">
              Network disconnected
            </span>
            <span className="text-[10px] text-neutral-400">
              Preserving session. Reconnecting automatically...
            </span>
          </div>
        </>
      )}
    </div>
  );
}

