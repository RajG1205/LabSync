import { useId } from "react";
import { cn } from "@/lib/utils";

type LogoVariant = "horizontal" | "primary" | "icon" | "compact";
type LogoSurface = "light" | "dark";

export function LabSyncMark({
  className,
  surface = "light",
}: {
  className?: string;
  surface?: LogoSurface;
}) {
  const uid = useId().replace(/:/g, "");
  const flaskMaskId = `ls-flask-${uid}`;
  const orbitMaskId = `ls-orbit-${uid}`;
  const clipId = `ls-clip-${uid}`;

  const flaskColor = surface === "dark" ? "#F7F4EC" : "#26352F";
  const bluePrimary = surface === "dark" ? "#D6A17E" : "#315B49";
  const blueAccent = surface === "dark" ? "#E6B995" : "#B66B49";

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <defs>
        <mask id={flaskMaskId}>
          <rect width="80" height="80" fill="white" />
          <path
            d="M 10 53 C 8 60, 18 63, 35 55 C 51 47, 66 31, 66 22"
            stroke="black"
            strokeWidth="7.5"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
        <mask id={orbitMaskId}>
          <rect width="80" height="80" fill="white" />
          <path
            d="M 27 14 H 53 M 33 16 V 29 L 17 55"
            stroke="black"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M 47 16 V 29 L 55 41"
            stroke="black"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </mask>
        <clipPath id={clipId}>
          <path d="M 34.5 29.5 L 20 53.5 C 18.6 55.8 20.2 58.8 23 58.8 H 57 C 59.8 58.8 61.4 55.8 60 53.5 L 45.5 29.5 Z" />
        </clipPath>
      </defs>

      <g mask={`url(#${orbitMaskId})`}>
        <path
          d="M 10 53 C 7 43, 18 32, 31 27 C 46 21, 64 17, 66 23 C 68 29, 53 45, 36 53 C 20 60, 12 61, 10 53 Z"
          stroke={bluePrimary}
          strokeWidth="3.2"
          fill="none"
        />
      </g>

      <g mask={`url(#${flaskMaskId})`}>
        <g clipPath={`url(#${clipId})`}>
          <path
            d="M 16 44 C 24 41, 33 48, 42 45 C 50 42.5, 57 40, 64 43 L 64 62 H 16 Z"
            fill={blueAccent}
          />
          <path
            d="M 16 49 C 26 47, 36 52, 46 49 C 54 46.5, 59 46, 64 47.5 L 64 62 H 16 Z"
            fill={bluePrimary}
          />
        </g>
        <circle cx="38" cy="33.5" r="2.3" fill={blueAccent} />
        <circle cx="44" cy="38.5" r="2.8" fill={bluePrimary} />
        <circle cx="39.5" cy="42" r="1.5" fill={blueAccent} />
        <path
          d="M 33 17 V 29 L 17.2 54.5 C 15.1 57.8 17.5 62 21.4 62 H 58.6 C 62.5 62 64.9 57.8 62.8 54.5 L 47 29 V 17"
          stroke={flaskColor}
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="26.5" y="12" width="27" height="5.5" rx="2.75" fill={flaskColor} />
      </g>

      <path
        d="M 10.2 52.8 C 9.2 58.2, 16.5 61.5, 34 54 C 50.5 46.8, 66.2 31.8, 66.4 22.8 C 66.5 20.5, 64.5 19.2, 61.5 19.8 C 65 20.8, 64.2 26.2, 57.5 34 C 49.5 43.2, 37.5 50.2, 26.5 54.5 C 17 58.2, 11.4 56.6, 10.2 52.8 Z"
        fill={blueAccent}
      />
    </svg>
  );
}

export function LabSyncLogo({
  variant = "horizontal",
  surface = "light",
  size = "md",
  showTagline = false,
  className,
}: {
  variant?: LogoVariant;
  surface?: LogoSurface;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const labColor = surface === "dark" ? "text-[#F7F4EC]" : "text-[#26352F]";
  const syncColor = surface === "dark" ? "text-[#D6A17E]" : "text-[#315B49]";
  const taglineColor = surface === "dark" ? "text-[#D4D8CE]" : "text-[#68736B]";
  const iconSizeClass = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSizeClass =
    size === "sm" ? "text-[17px]" : size === "lg" ? "text-[22px]" : "text-[19px]";

  if (variant === "icon") {
    return <LabSyncMark surface={surface} className={cn(iconSizeClass, className)} />;
  }

  if (variant === "compact") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 select-none", className)}>
        <LabSyncMark surface={surface} className="h-6 w-6" />
        <span className="text-[15px] font-extrabold tracking-[-0.03em] leading-none">
          <span className={labColor}>Lab</span>
          <span className={syncColor}>Sync</span>
        </span>
      </span>
    );
  }

  if (variant === "primary" || showTagline) {
    return (
      <span className={cn("inline-flex items-center gap-3 select-none", className)}>
        <LabSyncMark surface={surface} className={iconSizeClass} />
        <span className="flex flex-col">
          <span className={cn("font-extrabold tracking-[-0.03em] leading-none", textSizeClass)}>
            <span className={labColor}>Lab</span>
            <span className={syncColor}>Sync</span>
          </span>
          <span
            className={cn(
              "mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] leading-none",
              taglineColor,
            )}
          >
            Research equipment. Intelligently connected.
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <LabSyncMark surface={surface} className={iconSizeClass} />
      <span className={cn("font-extrabold tracking-[-0.03em] leading-none", textSizeClass)}>
        <span className={labColor}>Lab</span>
        <span className={syncColor}>Sync</span>
      </span>
    </span>
  );
}
