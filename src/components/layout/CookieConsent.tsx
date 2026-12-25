"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/useClientState";

// ==========================================
// ÇEREZ BİLDİRİMİ
// Sayfanın altında ince bir şerit — ilk ekranı
// kapatmaz. Karar localStorage'da saklanır.
// ==========================================

export const CONSENT_STORAGE_KEY = "cookie-consent";
const STORAGE_KEY = CONSENT_STORAGE_KEY;
/** Karar verilince yayılan olay — Analytics bunu dinler */
export const CONSENT_EVENT = "adjy:cookie-consent";

function readConsent(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Gizli sekme / engellenmiş depolama: bildirim gösterilmez
    return "unavailable";
  }
}

export function CookieConsent() {
  const hydrated = useHydrated();
  const [decided, setDecided] = useState(false);

  // Hidrasyondan önce sunucuyla aynı çıktıyı ver (hiçbir şey)
  const alreadyDecided = hydrated ? Boolean(readConsent()) : true;
  const visible = hydrated && !alreadyDecided && !decided;

  function decide(value: "accepted" | "rejected") {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Depolama yoksa da bildirimi kapat
    }
    setDecided(true);
    try {
      window.dispatchEvent(new Event(CONSENT_EVENT));
    } catch {
      // Olay gönderilemezse Analytics bir sonraki sayfada yüklenir
    }
  }

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[60] border-t-2 border-foreground bg-background"
      role="region"
      aria-label="Çerez bildirimi"
    >
      <div className="adjy-container flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground sm:text-sm">
          Deneyiminizi iyileştirmek için çerez kullanıyoruz.{" "}
          <Link
            href="/cerez-politikasi"
            className="underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Çerez politikamızı
          </Link>{" "}
          inceleyebilirsiniz.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => decide("rejected")}>
            Reddet
          </Button>
          <Button size="sm" onClick={() => decide("accepted")}>
            Kabul et
          </Button>
        </div>
      </div>
    </div>
  );
}
