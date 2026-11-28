"use client";

import { useEffect, useRef } from "react";

const EDGE_MASK =
  "linear-gradient(90deg, transparent, #000 3%, #000 97%, transparent), linear-gradient(180deg, transparent, #000 4%, #000 95%, transparent)";

/** Tyst loop i startsidans hero. Står still på förhandsbilden för den som valt reducerad rörelse. */
export function HeroVideo({
  src,
  poster,
  label,
  className,
}: {
  src: string;
  poster?: string;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (mq.matches) video.pause();
      else void video.play().catch(() => {});
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={label}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      width={1440}
      height={918}
      className={className}
      style={{
        // Webbläsare färghanterar video olika, så videons bakgrund kan bli en nyans
        // mörkare än sidans och synas som en ruta. Lighten låter sidans bakgrund vinna
        // där videon är mörkare; masken tonar ut kanterna för säkerhets skull.
        mixBlendMode: "lighten",
        maskImage: EDGE_MASK,
        WebkitMaskImage: EDGE_MASK,
        maskComposite: "intersect",
        WebkitMaskComposite: "source-in",
      }}
    />
  );
}
