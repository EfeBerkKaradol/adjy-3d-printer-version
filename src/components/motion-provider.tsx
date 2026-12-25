"use client";

import { LazyMotion } from "framer-motion";

// Animasyon motoru sayfa açıldıktan sonra iner. Menü, filtre ve karşılama
// "m" bileşenlerini kullanır (framer-motion/m); "motion" kullanan bileşen
// motorun tamamını ilk yüke geri getirir.
const motor = () => import("./motion-motoru").then((r) => r.default);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={motor}>{children}</LazyMotion>;
}
