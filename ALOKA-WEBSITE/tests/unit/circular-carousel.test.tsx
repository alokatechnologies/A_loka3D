import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { CircularCarousel, type CircularCarouselItem } from "@/components/ui/CircularCarousel";

describe("CircularCarousel 3D Component", () => {
  const mockItems: CircularCarouselItem[] = [
    {
      id: "prod-1",
      image: "https://example.com/product1.png",
      title: "MuleSheild",
      subtitle: "Fraud Detection & Security",
      category: "AI Platform",
      url: "https://mulesheild.ai",
      is_featured: true,
    },
    {
      id: "prod-2",
      image: "https://example.com/product2.png",
      title: "ALOKA AI Assistant",
      subtitle: "Cognitive Enterprise Agent",
      category: "Cognitive Platform",
      url: "https://aloka.ai/assistant",
      is_featured: false,
    },
  ];

  it("should render CircularCarousel with real product items and cylinder preset", () => {
    const { container } = render(
      <CircularCarousel
        items={mockItems}
        preset="cylinder"
        intro="rise"
        cardWidth={220}
        aspectRatio={1}
        speed={14}
        captions={true}
      />
    );

    expect(container).toBeDefined();
    const region = screen.getByRole("region", { name: /3D Circular Carousel Product Banners/i });
    expect(region).toBeInTheDocument();

    // Verify images rendered
    const images = screen.getAllByRole("img");
    expect(images.length).toBeGreaterThanOrEqual(2);
    expect(images[0]).toHaveAttribute("src", "https://example.com/product1.png");
  });

  it("should display captions when enabled", () => {
    render(
      <CircularCarousel
        items={mockItems}
        preset="cylinder"
        cardWidth={220}
        aspectRatio={1}
        captions={true}
      />
    );

    expect(screen.getAllByText("MuleSheild").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Fraud Detection & Security").length).toBeGreaterThanOrEqual(1);
  });

  it("should handle graceful fallback when items array is empty", () => {
    const { container } = render(
      <CircularCarousel
        items={[]}
        preset="cylinder"
        cardWidth={220}
        aspectRatio={1}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});

