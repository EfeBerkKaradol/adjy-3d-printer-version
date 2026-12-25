import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Orbitron } from "next/font/google";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SiteShell } from "@/components/layout/SiteShell";
import { MotionProvider } from "@/components/motion-provider";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/components/session-provider";
import { CartSyncProvider } from "@/components/cart-sync-provider";
import { WishlistProvider } from "@/components/wishlist-provider";
import { Toaster } from "sonner";
import { CookieConsent } from "@/components/layout/CookieConsent";
import "./globals.css";
import { getAbsoluteUrl } from "@/lib/url";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

// latin-ext şart: ğ, ş, İ, ı bu alt kümede. Yalnızca "latin" seçilince
// Türkçe harfleri taşıyan dosya önden yüklenmiyor, metin önce yedek
// yazı tipiyle çizilip sonra değişiyordu.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
  // Küçük etiketlerin yazı tipi: önden yüklenmez, ilk görselin yolunu kesmez
  preload: false,
});

// Orbitron'un Google Fonts'ta latin-ext alt kümesi yok (yalnızca
// "latin"); asıl işi "ADJY" logosu, eklenecek bir şey yok.
const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: {
    default: "ADJY — Özel Ölçüde Tasarım Ürünleri",
    template: "%s | ADJY",
  },
  description:
    "Siparişe özel üretilen vazo, saksı, aydınlatma ve kişiye özel hediyeler. Ölçüsünü, rengini ve yazısını seçin; Beşiktaş'taki atölyemizde 3D baskı ile üretip kargolayalım.",
  keywords: [
    "dekoratif ürünler",
    "tasarım vazo",
    "dekoratif saksı",
    "özel ölçü üretim",
    "3D baskı dekorasyon",
    "seramik dekoratif ürün",
    "alçı dekoratif ürün",
    "kişiye özel hediye",
  ],
  authors: [{ name: "ADJY" }],
  creator: "ADJY",
  // Tek kaynaktan: canonical, og:url ve og:image hep sitenin
  // gerçekten sunulduğu adresten üretilsin. Eski yedek adres
  // artık kullanılmayan bir önizleme alan adına işaret ediyordu.
  metadataBase: new URL(getAbsoluteUrl()),
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "ADJY",
    title: "ADJY — Özel Ölçüde Tasarım Ürünleri",
    description:
      "Siparişe özel üretilen ev ürünleri ve kişiye özel hediyeler. Ölçüsünü, rengini ve yazısını siz seçin, atölyemiz bassın.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ADJY — Özel Ölçüde Tasarım Ürünleri",
    description:
      "Siparişe özel üretilen ev ürünleri ve kişiye özel hediyeler. Ölçüsünü, rengini ve yazısını siz seçin, atölyemiz bassın.",
  },
  manifest: "/manifest.json",
  // Merchant Center (ADJY, 5875752891) "HTML etiketi" doğrulaması.
  // Etiket sitede kalmalı: kaldırılırsa Google sahipliği düşürür.
  // GOOGLE_SITE_VERIFICATION tanımlıysa onu kullanır.
  verification: {
    google:
      process.env.GOOGLE_SITE_VERIFICATION ||
      "_npMgZ5XLJruG_7uQ6UgIWqtTIKWc-IyxRuoK8mUhBw",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${orbitron.variable} antialiased`}
      >
        <SessionProvider>
          <CartSyncProvider>
          <WishlistProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="light"
              enableSystem
              disableTransitionOnChange
            >
              <MotionProvider>
              <SiteShell
                announcement={<AnnouncementBar />}
                header={<Header />}
                footer={<Footer />}
                cookieConsent={<CookieConsent />}
              >
                {children}
              </SiteShell>
              </MotionProvider>
              <Toaster richColors position="top-right" />
              {/* useSearchParams Suspense sınırı ister; ölçüm
                  sayfanın çizilmesini bekletmemeli. */}
              <Suspense fallback={null}>
                <VisitTracker />
              </Suspense>
              {/* Yalnızca çerez onayı "Kabul et" ise yüklenir */}
              {GA4_ID && <GoogleAnalytics id={GA4_ID} />}
              <SpeedInsights />
              <Analytics />
            </ThemeProvider>
          </WishlistProvider>
          </CartSyncProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
