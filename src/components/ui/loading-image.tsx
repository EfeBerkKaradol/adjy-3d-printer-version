"use client";

import { useState } from "react";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

// ==========================================
// YÜKLENEN GÖRSEL
// next/image ile aynı; görsel inene kadar altında yanıp sönen
// iskelet durur. Sayfa hızlı gelse bile ürün fotoğrafları ağdan
// sonra iner; o arada kartlar boş, düz renk kutu gibi
// görünüyordu. Yalnızca `fill` görsellerde kullanılır (kapsayıcı
// `relative` olmalı). Kaynak değişirse `key` ile yeniden kurun.
// ==========================================

type Props = React.ComponentProps<typeof Image>;

export function LoadingImage({ alt, onLoad, onError, ...props }: Props) {
  const [hazir, setHazir] = useState(false);

  return (
    <>
      {!hazir && <Skeleton className="absolute inset-0" />}
      <Image
        {...props}
        alt={alt}
        onLoad={(e) => {
          setHazir(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setHazir(true);
          onError?.(e);
        }}
      />
    </>
  );
}
