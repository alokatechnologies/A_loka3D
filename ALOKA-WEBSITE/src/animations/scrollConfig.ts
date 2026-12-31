import type { Transition, Variants } from "framer-motion";

export const CINEMATIC_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const VIEWPORT_BIDIRECTIONAL = {
  once: false,
  amount: "some" as const,
};

export const VIEWPORT_ONCE_FALLBACK = {
  once: true,
  amount: "some" as const,
};

export const SECTION_TRANSITION: Transition = {
  duration: 0.75,
  ease: CINEMATIC_EASE,
};

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: CINEMATIC_EASE },
  },
};

export const maskedRiseVariant: Variants = {
  hidden: { opacity: 0, y: "100%" },
  visible: {
    opacity: 1,
    y: "0%",
    transition: { duration: 0.75, ease: CINEMATIC_EASE },
  },
};

export const staggerContainerVariant = (stagger = 0.08, delay = 0.05): Variants => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: stagger,
      delayChildren: delay,
    },
  },
});

export const scaleRevealVariant: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 18 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.75, ease: CINEMATIC_EASE },
  },
};
