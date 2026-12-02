import { Github, Linkedin, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOUNDER, FOUNDER_MAILTO } from "@/lib/founder";

type Props = {
  /** `dark` for the navy footer, `light` for page surfaces. */
  surface?: "light" | "dark";
  /** Show the email address as visible text (used on the contact page and founder section). */
  showEmailText?: boolean;
  className?: string;
};

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export function FounderLinks({ surface = "light", showEmailText = false, className }: Props) {
  const base =
    surface === "dark"
      ? "border-white/15 text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-white"
      : "border-border text-foreground hover:bg-accent hover:text-primary";
  const item = cn(
    "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors",
    base,
  );

  return (
    <ul className={cn("flex flex-wrap items-center gap-2.5", className)}>
      <li>
        <a
          href={FOUNDER.linkedinUrl}
          {...external}
          className={item}
          aria-label={`${FOUNDER.name} on LinkedIn (opens in a new tab)`}
        >
          <Linkedin className="h-4 w-4" aria-hidden="true" />
          LinkedIn
        </a>
      </li>
      <li>
        <a
          href={FOUNDER.githubUrl}
          {...external}
          className={item}
          aria-label={`${FOUNDER.name} on GitHub (opens in a new tab)`}
        >
          <Github className="h-4 w-4" aria-hidden="true" />
          GitHub
        </a>
      </li>
      <li>
        <a
          href={FOUNDER_MAILTO}
          className={item}
          aria-label={showEmailText ? `Email ${FOUNDER.email}` : `Email ${FOUNDER.name}`}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          {showEmailText ? FOUNDER.email : "Email"}
        </a>
      </li>
    </ul>
  );
}
