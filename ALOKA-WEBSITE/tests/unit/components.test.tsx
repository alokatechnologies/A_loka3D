import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { cn, formatTime } from "@/lib/utils";
import { WebGLFallback } from "@/components/3d/WebGLFallback";
import { FAQSection } from "@/sections/FAQSection";
import { AlokaLogo } from "@/components/ui/AlokaLogo";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/footer/Footer";

describe("Utility Functions", () => {
  it("should merge class names correctly with cn()", () => {
    const result = cn("bg-black", "text-white", { "opacity-50": true, "hidden": false });
    expect(result).toBe("bg-black text-white opacity-50");
  });

  it("should format seconds into MM:SS format with formatTime()", () => {
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(120)).toBe("2:00");
    expect(formatTime(9)).toBe("0:09");
  });
});

describe("Official ALOKA Brand Logo", () => {
  it("should render official logo with correct image and aspect ratio", () => {
    render(<AlokaLogo size={36} />);
    const logoImg = screen.getByAltText(/ALOKA TECHNOLOGIES Emblem/i);
    expect(logoImg).toBeInTheDocument();
    expect(logoImg).toHaveAttribute("src", expect.stringContaining("aloka-logo.png"));
    expect(logoImg).toHaveStyle({ width: "36px", height: "31px" });
  });

  it("should render official wordmark typography when enabled", () => {
    render(<AlokaLogo withWordmark={true} />);
    expect(screen.getByText("ALOKA")).toBeInTheDocument();
    expect(screen.getByText("TECHNOLOGIES")).toBeInTheDocument();
  });

  it("should support dark-theme variant for light backgrounds", () => {
    render(<AlokaLogo theme="dark" />);
    const logoImg = screen.getByAltText(/ALOKA TECHNOLOGIES Emblem/i);
    expect(logoImg).toHaveAttribute("src", expect.stringContaining("aloka-logo-dark.png"));
  });
});

describe("Core UI Components", () => {
  it("should render WebGLFallback gracefully with official emblem", () => {
    const { container } = render(<WebGLFallback />);
    expect(container).toBeDefined();
    expect(container.querySelector(".rounded-full")).toBeInTheDocument();
    expect(screen.getByAltText(/ALOKA TECHNOLOGIES Emblem/i)).toBeInTheDocument();
  });

  it("should render FAQSection and allow accordion interaction", () => {
    render(<FAQSection />);
    expect(screen.getByText(/FREQUENTLY ASKED QUESTIONS/i)).toBeInTheDocument();

    const firstQuestion = screen.getByText(/What is ALOKA TECHNOLOGIES\?/i);
    expect(firstQuestion).toBeInTheDocument();

    // Click on another question to test accordion toggle
    const secondQuestion = screen.getByText(/What products are currently developed by ALOKA TECHNOLOGIES\?/i);
    fireEvent.click(secondQuestion);
    expect(secondQuestion).toBeInTheDocument();
  });

  it("should render redesigned minimal Navbar with logo and three official social links", () => {
    const { container } = render(<Navbar />);

    // Check Logo
    const logoLink = container.querySelector("a[href='/']");
    expect(logoLink).toBeInTheDocument();
    expect(screen.getByText("ALOKA")).toBeInTheDocument();
    expect(screen.getByText("TECHNOLOGIES")).toBeInTheDocument();

    // Check all three official social links
    const externalLinks = container.querySelectorAll("a[target='_blank']");
    expect(externalLinks).toHaveLength(3);

    const [instagram, xProfile, github] = Array.from(externalLinks);

    // 1. Instagram
    expect(instagram).toHaveAttribute("href", "https://www.instagram.com/aloka_technologies?rpxt=eWtreG11OW5wOGpq");
    expect(instagram).toHaveAttribute("rel", "noopener noreferrer");
    expect(instagram.querySelector("svg")).toBeInTheDocument();

    // 2. X (Twitter)
    expect(xProfile).toHaveAttribute("href", "https://x.com/aloka_techno");
    expect(xProfile).toHaveAttribute("rel", "noopener noreferrer");
    expect(xProfile.querySelector("svg")).toBeInTheDocument();

    // 3. GitHub
    expect(github).toHaveAttribute("href", "https://github.com/alokatechnologies");
    expect(github).toHaveAttribute("rel", "noopener noreferrer");
    expect(github.querySelector("svg")).toBeInTheDocument();

    // Verify no old navigation pill
    expect(container.querySelector("nav")).toBeNull();
  });

  it("should render Footer with accessible Admin Portal login link", () => {
    render(<Footer />);
    const adminLink = screen.getByRole("link", { name: /Admin Portal/i });
    expect(adminLink).toBeInTheDocument();
    expect(adminLink).toHaveAttribute("href", "/admin/login");
    expect(screen.getByText(/2026 ALOKA TECHNOLOGIES/i)).toBeInTheDocument();
  });
});
