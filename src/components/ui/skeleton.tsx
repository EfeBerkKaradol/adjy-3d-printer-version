import { cn } from "@/lib/utils"

// Yükleme iskeleti. Görünüm ve animasyon globals.css'te
// (.adjy-skeleton): zemine göre belirgin blok, basamaklı yanıp
// sönme ve üstünden geçen piksel ışık şeridi.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("adjy-skeleton", className)}
      {...props}
    />
  )
}

export { Skeleton }
