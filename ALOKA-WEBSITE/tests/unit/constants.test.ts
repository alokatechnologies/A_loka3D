import { describe, it, expect } from "vitest";
import { CAPABILITIES, WORKFLOW_STEPS, FAQ_ITEMS, NAV_LINKS } from "@/lib/constants";

describe("ALOKA AI Constants & Data Models", () => {
  it("should define all 6 required AI capabilities", () => {
    expect(CAPABILITIES).toHaveLength(6);
    const expectedTitles = [
      "AI Conversations",
      "Voice Intelligence",
      "Smart Automation",
      "Appointment Assistance",
      "Hotel Discovery",
      "Web Actions",
    ];
    const titles = CAPABILITIES.map((c) => c.title);
    expect(titles).toEqual(expectedTitles);

    CAPABILITIES.forEach((c) => {
      expect(c.category).toBeDefined();
      expect(c.details.length).toBeGreaterThanOrEqual(3);
      expect(c.metrics).toBeDefined();
    });
  });

  it("should define the 4-step workflow in chronological sequence (Connect, Interact, Automate, Experience)", () => {
    expect(WORKFLOW_STEPS).toHaveLength(4);
    expect(WORKFLOW_STEPS.map((s) => s.number)).toEqual(["01", "02", "03", "04"]);
    expect(WORKFLOW_STEPS.map((s) => s.title)).toEqual([
      "Connect",
      "Interact",
      "Automate",
      "Experience",
    ]);
  });

  it("should contain comprehensive FAQ entries across all categories", () => {
    expect(FAQ_ITEMS.length).toBeGreaterThanOrEqual(6);
    const categories = new Set(FAQ_ITEMS.map((f) => f.category));
    expect(categories).toContain("General");
    expect(categories).toContain("Technology");
    expect(categories).toContain("Security");
    expect(categories).toContain("Integrations");

    FAQ_ITEMS.forEach((f) => {
      expect(f.question.length).toBeGreaterThan(10);
      expect(f.answer.length).toBeGreaterThan(20);
    });
  });

  it("should define clean navigation links with products and without removed personas section", () => {
    expect(NAV_LINKS).toHaveLength(6);
    const navLabels = NAV_LINKS.map((l) => l.label);
    expect(navLabels).toEqual(["Home", "About", "Products", "Features", "Experience", "Contact"]);
    expect(navLabels).not.toContain("Personas");
  });
});
