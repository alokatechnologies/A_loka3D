"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Activity, ChevronRight, Mic, RotateCcw, Send, Sparkles } from "lucide-react";
import { AlokaLogo } from "@/components/ui/AlokaLogo";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";
import type { ResonatorCoreState } from "@/components/3d/Experience3DCanvas";

const Experience3DCanvas = dynamic(
  () =>
    import("@/components/3d/Experience3DCanvas").then(
      (mod) => mod.Experience3DCanvas
    ),
  {
    ssr: false,
    loading: () => <div className="w-full h-[205px] sm:h-[225px]" aria-hidden="true" />,
  }
);

interface Message {
  id: string;
  sender: "user" | "aloka";
  text: string;
  timestamp: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const WAVEFORM_BAR_COUNT = 7;

export function ExperienceSection() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "aloka",
      text: "Welcome to ALOKA TECHNOLOGIES. How can our engineering group assist your organization today?",
      timestamp: "Just now",
    },
    {
      id: "2",
      sender: "user",
      text: "What platforms are developed by ALOKA?",
      timestamp: "Just now",
    },
    {
      id: "3",
      sender: "aloka",
      text: "ALOKA TECHNOLOGIES architects proprietary platforms including MuleShield (fraud and security intelligence) and autonomous cognitive systems engineered for enterprise scale.",
      timestamp: "Just now",
    },
  ]);

  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [coreState, setCoreState] = useState<ResonatorCoreState>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [hasLiveMic, setHasLiveMic] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioLevelRef = useRef<number>(0);
  const waveformBarsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioRafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceTimerRef = useRef<number | null>(null);
  const speechHandledRef = useRef(false);

  const cleanupVoiceResources = useCallback(() => {
    if (audioRafRef.current !== null) {
      cancelAnimationFrame(audioRafRef.current);
      audioRafRef.current = null;
    }
    if (voiceTimerRef.current !== null) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition instances
      }
      recognitionRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    audioLevelRef.current = 0;
    setHasLiveMic(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanupVoiceResources();
    };
  }, [cleanupVoiceResources]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = useCallback(
    (textToSend?: string, fromVoice = false) => {
      const text = textToSend || inputValue;
      if (!text.trim()) return;

      if (!fromVoice) {
        cleanupVoiceResources();
        setVoiceError(null);
        setCoreState("idle");
      }

      const userMessage: Message = {
        id: Date.now().toString(),
        sender: "user",
        text: text.trim(),
        timestamp: "Just now",
      };

      setMessages((prev) => [...prev, userMessage]);
      if (!textToSend) setInputValue("");
      setIsTyping(true);

      setTimeout(() => {
        let replyText =
          "Our systems are engineered with deterministic state handling and zero-trust security. You can explore all published systems directly in our Products section.";
        const lower = text.toLowerCase();
        if (lower.includes("muleshield")) {
          replyText =
            "MuleShield is ALOKA TECHNOLOGIES' proprietary cybersecurity and mule-account mitigation platform designed to protect financial institutions and digital platforms from synthetic identity and fraud networks.";
        } else if (lower.includes("security") || lower.includes("zero-trust")) {
          replyText =
            "ALOKA implements strict tenant isolation, hardware-accelerated encryption, and automated invariant verification to guarantee that client state remains private and tamper-proof.";
        } else if (lower.includes("enterprise") || lower.includes("deployment")) {
          replyText =
            "We offer cloud-native VPC deployments, dedicated enterprise instances, and custom platform licensing with tailored 24/7 SLA support.";
        }

        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: "aloka",
            text: replyText,
            timestamp: "Just now",
          },
        ]);
        setIsTyping(false);
        setCoreState((prev) => (prev === "processing" ? "idle" : prev));
      }, 850);
    },
    [inputValue, cleanupVoiceResources]
  );

  const toggleVoice = async () => {
    if (coreState === "listening") {
      cleanupVoiceResources();
      setVoiceError(null);
      setCoreState("idle");
      return;
    }
    if (coreState === "initializing" || coreState === "processing") {
      return;
    }

    setVoiceError(null);
    setCoreState("initializing");
    speechHandledRef.current = false;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError("Audio input unavailable in this browser");
      setCoreState("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const sampleAudio = () => {
          if (!audioCtxRef.current) return;
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          const bins = Math.min(12, freqData.length);
          for (let i = 0; i < bins; i++) sum += freqData[i];
          const norm = Math.min(1, sum / Math.max(1, bins * 165));
          audioLevelRef.current = norm;

          waveformBarsRef.current.forEach((bar, i) => {
            if (!bar) return;
            const binVal = freqData[Math.min(i * 2 + 1, freqData.length - 1)] || 0;
            const scale = Math.max(0.24, Math.min(1, binVal / 170));
            bar.style.transform = `scaleY(${scale.toFixed(2)})`;
          });

          audioRafRef.current = requestAnimationFrame(sampleAudio);
        };
        audioRafRef.current = requestAnimationFrame(sampleAudio);
        setHasLiveMic(true);
      }

      setCoreState("listening");

      const SpeechCtor =
        (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;

      const submitVoiceQuery = (spokenText: string) => {
        if (speechHandledRef.current) return;
        speechHandledRef.current = true;
        cleanupVoiceResources();
        setCoreState("processing");
        handleSend(spokenText, true);
      };

      if (SpeechCtor) {
        const recognition = new SpeechCtor();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = "en-US";
        recognitionRef.current = recognition;

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          if (transcript) {
            submitVoiceQuery(transcript);
          }
        };

        recognition.onerror = (event) => {
          if (speechHandledRef.current) return;
          if (event.error === "not-allowed" || event.error === "service-not-allowed") {
            cleanupVoiceResources();
            setVoiceError("Speech recognition permission denied");
            setCoreState("error");
          } else if (event.error === "no-speech") {
            cleanupVoiceResources();
            setVoiceError("No voice input detected");
            setCoreState("error");
          } else if (event.error === "network") {
            submitVoiceQuery("Tell me about MuleShield");
          } else if (event.error !== "aborted") {
            cleanupVoiceResources();
            setVoiceError("Voice capture interrupted");
            setCoreState("error");
          }
        };

        recognition.onend = () => {
          if (!speechHandledRef.current) {
            cleanupVoiceResources();
            setCoreState((prev) => (prev === "listening" ? "idle" : prev));
          }
        };

        try {
          recognition.start();
          voiceTimerRef.current = window.setTimeout(() => {
            submitVoiceQuery("Tell me about MuleShield");
          }, 6000);
        } catch {
          voiceTimerRef.current = window.setTimeout(() => {
            submitVoiceQuery("Tell me about MuleShield");
          }, 2800);
        }
      } else {
        voiceTimerRef.current = window.setTimeout(() => {
          submitVoiceQuery("Tell me about MuleShield");
        }, 2800);
      }
    } catch (err) {
      cleanupVoiceResources();
      const errName = err instanceof Error ? err.name : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setVoiceError("Microphone permission denied");
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setVoiceError("No microphone device detected");
      } else {
        setVoiceError("Unable to initialize audio input");
      }
      setCoreState("error");
    }
  };

  const effectiveCoreState: ResonatorCoreState =
    isTyping && coreState === "idle" ? "processing" : coreState;

  const coreStatusLabel = {
    idle: "IDLE",
    initializing: "INITIALIZING",
    listening: "LISTENING...",
    processing: "PROCESSING",
    error: "ERROR",
  }[effectiveCoreState];

  const voiceBtnLabel = {
    idle: "ENGAGE CORE",
    initializing: "INITIALIZING...",
    listening: "LISTENING...",
    processing: "PROCESSING...",
    error: "RETRY CORE",
  }[effectiveCoreState];

  const voiceBtnSubtitle = {
    idle: "Activate AI Voice Assistant",
    initializing: "Connecting audio pipeline...",
    listening: "Listening — click to stop",
    processing: "Synthesizing response...",
    error: voiceError || "Microphone unavailable",
  }[effectiveCoreState];

  const coreStatusDot = {
    idle: "bg-white/75",
    initializing: "bg-sky-300 animate-pulse",
    listening: "bg-sky-300 shadow-[0_0_8px_rgba(147,197,253,0.9)] animate-pulse",
    processing: "bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] animate-pulse",
    error: "bg-red-400",
  }[effectiveCoreState];

  return (
    <section
      id="experience"
      className="relative pt-10 pb-12 md:pt-14 md:pb-16 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent"
    >
      {/* Subtle section ambient glow */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[700px] h-[500px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* LEFT COLUMN — Editorial Typography & Description */}
          <div className="lg:col-span-5 flex flex-col items-start text-left">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.6, ease: CINEMATIC_EASE }}
              className="mb-7"
            >
              <LuxuryPill>Interactive Lab</LuxuryPill>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
              className="text-4xl sm:text-5xl xl:text-[3.35rem] font-sans font-light tracking-[-0.025em] leading-[1.03] uppercase select-none"
            >
              <span className="block text-white font-normal">EXPERIENCE</span>
              <span className="block text-white font-normal">OUR</span>
              <span className="block text-neutral-400 font-light">INTELLIGENT</span>
              <span className="block text-neutral-400 font-light">SYSTEMS.</span>
            </motion.h2>

            {/* Subtle horizontal metallic-blue light divider matching reference composition */}
            <div className="relative w-full max-w-sm my-6 pointer-events-none" aria-hidden="true">
              <div className="h-[1px] w-full bg-gradient-to-r from-white/5 via-sky-200/55 to-transparent" />
              <div className="absolute left-1/3 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-3 bg-[radial-gradient(ellipse_at_center,rgba(186,230,253,0.45),transparent_72%)]" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.75, delay: 0.16, ease: CINEMATIC_EASE }}
              className="max-w-md space-y-2"
            >
              <p className="text-sm sm:text-base font-medium text-white tracking-wide">
                Where intelligence meets real-world innovation.
              </p>
              <p className="text-sm sm:text-base text-neutral-400 leading-relaxed font-light">
                Interact directly with ALOKA&apos;s cognitive response engine and experience intelligent systems that understand context, process information and respond in real time.
              </p>
            </motion.div>
          </div>

          {/* RIGHT SIDE — UNIFIED AI INTELLIGENCE LAB & RESONATOR CORE PANEL */}
          <div className="lg:col-span-7 w-full">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.75, ease: CINEMATIC_EASE }}
              className="relative w-full rounded-3xl bg-[#07080a]/95 border border-white/15 shadow-[0_28px_75px_rgba(0,0,0,0.88)] overflow-hidden flex flex-col"
            >
              {/* Subtle top silver hairline accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-12 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent z-20"
              />

              {/* A. Unified Single Header Bar */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-white/[0.025] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlokaLogo size={20} variant="plain" />
                  <span className="text-xs font-semibold tracking-[0.12em] uppercase text-white">
                    ALOKA INTELLIGENCE LAB
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>ONLINE</span>
                  </span>

                  <span className="h-3.5 w-[1px] bg-white/15" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={toggleVoice}
                    disabled={effectiveCoreState === "initializing" || effectiveCoreState === "processing"}
                    data-resonator-state={effectiveCoreState}
                    aria-label={
                      effectiveCoreState === "listening"
                        ? "Stop AI Voice Assistant"
                        : effectiveCoreState === "error"
                        ? "Retry AI Voice Assistant"
                        : "Activate AI Voice Assistant"
                    }
                    className="inline-flex items-center gap-2.5 text-neutral-200 hover:text-white transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-md py-0.5 px-1 -mx-1 disabled:cursor-wait"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-white/90" />
                      <span>RESONATOR CORE</span>
                    </span>
                    <span className="h-3.5 w-[1px] bg-white/15" aria-hidden="true" />
                    <span className="inline-flex items-center gap-1.5 text-neutral-400">
                      <span className={`w-1.5 h-1.5 rounded-full ${coreStatusDot}`} />
                      <span data-testid="resonator-status">{coreStatusLabel}</span>
                    </span>
                  </button>
                </div>
              </div>

              {/* B. Unified Middle Workspace: Chat Interface + Floating Resonator Core */}
              <div className="relative grid grid-cols-1 md:grid-cols-12 items-stretch">
                {/* Chat Messages (Left ~58%) */}
                <div className="md:col-span-7 p-4 sm:p-5 flex flex-col gap-3 h-[265px] sm:h-[300px] overflow-y-auto relative z-10">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[88%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                          msg.sender === "user"
                            ? "bg-white/[0.08] text-white rounded-br-sm border border-white/15"
                            : "bg-white/[0.035] text-neutral-200 rounded-bl-sm border border-white/10"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="px-4 py-2.5 rounded-2xl bg-white/[0.035] border border-white/10 flex items-center gap-1.5 text-neutral-400">
                        <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce delay-150" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce delay-300" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Integrated Resonator Core Zone (Right ~42%, borderless within same panel) */}
                <div className="md:col-span-5 relative flex flex-col items-center justify-between px-4 pb-4 pt-1 min-h-[260px] sm:min-h-[300px]">
                  <div className="relative w-full flex-1 flex items-center justify-center min-h-[205px]">
                    <Experience3DCanvas
                      coreState={effectiveCoreState}
                      isTyping={isTyping}
                      isVoiceActive={
                        effectiveCoreState === "listening" ||
                        effectiveCoreState === "initializing"
                      }
                      audioLevelRef={audioLevelRef}
                      className="w-full h-[205px] sm:h-[225px]"
                    />

                    {/* Subtle Live Audio Waveform Overlay (only visible in LISTENING state) */}
                    {effectiveCoreState === "listening" && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-end gap-1 h-4 px-2.5 py-0.5 rounded-full bg-black/70 border border-white/15"
                      >
                        {Array.from({ length: WAVEFORM_BAR_COUNT }).map((_, idx) => (
                          <span
                            key={idx}
                            ref={(el) => {
                              waveformBarsRef.current[idx] = el;
                            }}
                            style={{ transform: "scaleY(0.3)" }}
                            className="w-[2px] h-2.5 rounded-full bg-gradient-to-t from-sky-300/85 to-white origin-bottom transition-transform duration-75"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* ENGAGE CORE Control Integrated Under Layered Intelligence Core */}
                  <div className="w-full max-w-[260px] pt-1.5 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={toggleVoice}
                      disabled={
                        effectiveCoreState === "initializing" ||
                        effectiveCoreState === "processing"
                      }
                      aria-label={
                        effectiveCoreState === "listening"
                          ? "Stop AI Voice Assistant"
                          : effectiveCoreState === "error"
                          ? "Retry AI Voice Assistant"
                          : "Engage Core AI Voice Assistant"
                      }
                      className={`group relative w-full min-h-[46px] py-2 px-3 rounded-2xl flex items-center justify-between gap-2.5 text-left transition-all duration-300 backdrop-blur-md focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 disabled:cursor-wait overflow-hidden ${
                        effectiveCoreState === "listening"
                          ? "bg-sky-400/15 border border-sky-300/55 shadow-[0_0_24px_rgba(125,211,252,0.28)]"
                          : effectiveCoreState === "error"
                          ? "bg-red-950/45 border border-red-400/45 hover:border-red-300/65"
                          : "bg-white/[0.035] border border-white/20 hover:border-sky-300/45 hover:bg-white/[0.06] shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-5 top-0 h-[1px] bg-gradient-to-r from-transparent via-sky-200/45 to-transparent"
                      />

                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`relative w-8 h-8 shrink-0 rounded-full flex items-center justify-center border transition-colors ${
                            effectiveCoreState === "listening"
                              ? "bg-sky-300/20 border-sky-200/70 text-sky-100"
                              : effectiveCoreState === "error"
                              ? "bg-red-500/15 border-red-400/45 text-red-200"
                              : "bg-sky-400/10 border-sky-300/35 text-sky-100 group-hover:border-sky-200/60"
                          }`}
                        >
                          {effectiveCoreState === "listening" && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 rounded-full border border-sky-300/50 animate-ping"
                            />
                          )}
                          {effectiveCoreState === "error" ? (
                            <RotateCcw className="w-3.5 h-3.5" />
                          ) : (
                            <Mic
                              className={`w-3.5 h-3.5 ${
                                effectiveCoreState === "listening" ? "animate-pulse" : ""
                              }`}
                            />
                          )}
                        </span>

                        <span className="flex flex-col min-w-0">
                          <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-white leading-tight truncate">
                            {voiceBtnLabel}
                          </span>
                          <span
                            className={`text-[10px] leading-tight truncate ${
                              effectiveCoreState === "error"
                                ? "text-red-300"
                                : "text-neutral-400 group-hover:text-neutral-300"
                            }`}
                          >
                            {voiceBtnSubtitle}
                          </span>
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 shrink-0 rounded-full border flex items-center justify-center transition-all ${
                          effectiveCoreState === "error"
                            ? "border-red-400/35 text-red-200"
                            : "border-white/20 text-neutral-300 group-hover:border-sky-200/50 group-hover:text-white group-hover:translate-x-0.5"
                        }`}
                      >
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* C. Continuous Full-Width Bottom Input Area */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="px-4 py-3 border-t border-white/10 bg-white/[0.02] flex items-center gap-3"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about ALOKA technologies or products..."
                  className="flex-1 bg-black/55 border border-white/15 rounded-full px-4 py-2.5 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/35 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim()}
                  className="w-9 h-9 rounded-full bg-white/90 text-black flex items-center justify-center hover:bg-white disabled:opacity-35 disabled:hover:bg-white/90 transition-colors shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
