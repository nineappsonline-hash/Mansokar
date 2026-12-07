"use client";

import { useState } from "react";
import Image from "next/image";

const fallback = "/images/part-placeholder.svg";

/** Render the catalog image without letting a broken remote URL leave
 * an empty product tile. This does not claim the fallback is a real photo. */
export function ProductCardImage({
  src,
  alt,
  optimizeRemotePng,
  missingAlt,
}: {
  src: string;
  alt: string;
  optimizeRemotePng: boolean;
  missingAlt: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const broken = failedSrc === src;
  const current = broken ? fallback : src;
  const imageAlt = broken ? missingAlt : alt;
  const onError = () => { if (current !== fallback) setFailedSrc(src); };

  return optimizeRemotePng && !broken ? (
    <Image
      src={current}
      alt={imageAlt}
      onError={onError}
      loading="lazy"
      width={320}
      height={240}
      sizes="(max-width: 540px) 108px, 320px"
      quality={75}
      className="product-card-image"
    />
  ) : (
    <img
      src={current}
      alt={imageAlt}
      onError={onError}
      loading="lazy"
      decoding="async"
      width={320}
      height={240}
      className="product-card-image"
    />
  );
}
