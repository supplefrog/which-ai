import type { ComponentType } from "react";

type RunModule = { PageOne: ComponentType; PageTwo: ComponentType; PageThree: ComponentType; PageFour: ComponentType; PageFive: ComponentType };

// Each document loads only its candidate, including that candidate's CSS.
export const localRegistry: Record<string, () => Promise<RunModule>> = {
  "local-personal-80-astra-raster": () => import("@/variants/local-personal-80-astra-raster/gpt-6.2-astra/source/Designs"),
  "local-personal-80-astra": () => import("@/variants/local-personal-80-astra/gpt-6.2-astra/source/Designs"),
  "local-personal-71-neon": () => import("@/variants/local-personal-71-neon/gemini-4-neon/source/Designs"),
  "local-addy": () => import("@/variants/local-addy/gpt-6.1-sol/source/Designs"),
  "local-emil": () => import("@/variants/local-emil/gpt-6.1-sol/source/Designs"),
  "local-taste-gpt": () => import("@/variants/local-taste-gpt/gpt-6.1-sol/source/Designs"),
  "local-hallmark": () => import("@/variants/local-hallmark/gpt-6.1-sol/source/Designs"),
  "local-impeccable": () => import("@/variants/local-impeccable/gpt-6.1-sol/source/Designs"),
  "local-vercel-review": () => import("@/variants/local-vercel-review/gpt-6.1-sol/source/Designs"),
  "local-personal": () => import("@/variants/local-personal/gpt-6.1-sol/source/Designs"),
  "local-personal-431": () => import("@/variants/local-personal-431/gpt-6.1-sol/source/Designs"),
};
