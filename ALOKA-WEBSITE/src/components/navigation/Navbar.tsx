"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

interface SocialLink {
  name: string;
  href: string;
  ariaLabel: string;
  icon: (props: { className?: string }) => React.JSX.Element;
}

// 1. Instagram Icon (Authentic Clean SVG)
function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" />
    </svg>
  );
}

// 2. X (Twitter) Icon (Official Geometry SVG)
function XIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// 3. GitHub Icon (Official Octocat Silhouette SVG)
function GitHubIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

// Exactly ordered as requested: Instagram, X, GitHub
const SOCIAL_LINKS: SocialLink[] = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/aloka_technologies?rpxt=eWtreG11OW5wOGpq",
    ariaLabel: "Official ALOKA Technologies Instagram Profile",
    icon: InstagramIcon,
  },
  {
    name: "X (Twitter)",
    href: "https://x.com/aloka_techno",
    ariaLabel: "Official ALOKA Technologies X Profile",
    icon: XIcon,
  },
  {
    name: "GitHub",
    href: "https://github.com/alokatechnologies",
    ariaLabel: "Official ALOKA Technologies GitHub Organization",
    icon: GitHubIcon,
  },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 24;
      setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const heroSection = document.getElementById("hero");
    if (heroSection) {
      heroSection.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 pointer-events-none transition-[background-color,backdrop-filter,padding] duration-300 ${
        isScrolled
          ? "bg-gradient-to-b from-[#050505]/90 via-[#050505]/55 to-transparent backdrop-blur-md py-4 sm:py-5"
          : "bg-transparent py-5 sm:py-7 md:py-8"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-between w-full">
        {/* LEFT SIDE: Official ALOKA TECHNOLOGIES Logo */}
        <div className="pointer-events-auto flex items-center">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="group inline-flex items-center gap-3 sm:gap-3.5 border-0 outline-none focus:outline-none focus-visible:outline-none focus-visible:drop-shadow-[0_0_16px_rgba(255,255,255,0.55)] py-1 select-none transition-[transform,opacity] duration-200 ease-out hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none"
            aria-label="ALOKA TECHNOLOGIES Home"
          >
            {/* Authentic Metallic 3D Emblem Asset */}
            <div className="relative shrink-0 flex items-center justify-center drop-shadow-[0_0_12px_rgba(255,255,255,0.25)]">
              <Image
                src="/images/aloka-logo.png"
                alt="ALOKA TECHNOLOGIES Emblem"
                width={38}
                height={33}
                priority
                unoptimized
                className="object-contain w-8 h-7 sm:w-9 sm:h-8 md:w-[38px] md:h-[33px] transition-transform duration-200 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </div>

            {/* Wordmark Hierarchy (Matching Reference Image) */}
            <div className="flex flex-col">
              <span className="text-sm sm:text-base md:text-[17px] font-sans font-bold tracking-[0.14em] text-white leading-tight">
                ALOKA
              </span>
              <span className="text-[9px] sm:text-[10px] font-mono tracking-[0.24em] text-neutral-400 uppercase leading-none mt-0.5">
                TECHNOLOGIES
              </span>
            </div>
          </Link>
        </div>

        {/* RIGHT SIDE: Official Social Media Icons (Instagram, X, GitHub) */}
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 md:gap-5">
          {SOCIAL_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.ariaLabel}
                title={item.ariaLabel}
                className="group relative p-2 sm:p-2.5 text-neutral-300 hover:text-white bg-transparent hover:bg-white/[0.06] border border-transparent hover:border-white/15 transition-[transform,opacity,color,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-lg flex items-center justify-center motion-reduce:transition-none motion-reduce:hover:transform-none"
              >
                <Icon className="w-[19px] h-[19px] sm:w-5 sm:h-5 md:w-[21px] md:h-[21px] transition-transform duration-200 ease-out group-hover:opacity-100 motion-reduce:transition-none" />
              </a>
            );
          })}
        </div>
      </div>
    </header>
  );
}
