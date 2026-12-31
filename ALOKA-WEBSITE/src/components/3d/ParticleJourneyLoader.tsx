"use client";

import dynamic from "next/dynamic";

export const ParticleJourneyLoader = dynamic(
  () => import("./ParticleJourneyCanvas").then((mod) => mod.ParticleJourneyCanvas),
  {
    ssr: false,
    loading: () => null,
  }
);
