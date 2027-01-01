import Image from "next/image";
import styles from "./brand-logo.module.css";

/** Frame the original mark above its tagline, preserving the supplied lettering. */
export function BrandLogo({
  className = "",
  src,
  alt = "MOPC · موبِك",
}: {
  className?: string;
  src?: string;
  alt?: string;
}) {
  const original = !src || src === "/images/mopc/logo-dark.png";
  return (
    <span className={`${styles.root} ${className}`}>
      <span className={original ? styles.mark : styles.full}>
        <Image
          src={original ? "/images/mopc/logo-dark-web-v1.webp" : src!}
          alt={alt}
          width={360}
          height={120}
          sizes="180px"
          // The Cloudflare adapter serves the original PNG through its image
          // endpoint. The bundled WebP is pre-sized for high-DPI logo display.
          unoptimized
        />
      </span>
    </span>
  );
}
