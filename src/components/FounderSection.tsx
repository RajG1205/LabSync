import { LabSyncMark } from "@/components/LabSyncLogo";
import { FounderLinks } from "@/components/FounderLinks";
import { FOUNDER } from "@/lib/founder";

/**
 * "About the Project & Its Creator" — rendered at the end of the public pages,
 * directly above the global footer. Copy is deliberately limited to what is
 * true: no adoption claims, partnerships or invented anecdotes.
 */
export function FounderSection() {
  const initials = FOUNDER.name
    .split(" ")
    .map((p) => p[0])
    .join("");

  return (
    <section
      aria-labelledby="founder-heading"
      className="border-t border-border bg-card"
      id="about-the-creator"
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          About the project &amp; its creator
        </p>
        <h2
          id="founder-heading"
          className="mt-3 max-w-3xl text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          A practical answer to a fragmented problem.
        </h2>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                About LabSync
              </h3>
              <p className="mt-3 text-[15px] leading-7 text-foreground/90">
                LabSync is designed to improve access to scientific research equipment by connecting
                researchers, students, universities and institutions through one discovery and
                booking experience. Valuable instruments exist across many facilities, but their
                availability, technical capabilities, locations and booking procedures are often
                scattered. LabSync aims to make that process more accessible, organised and
                transparent.
              </p>
            </div>

            <figure className="border-l-2 border-primary pl-5">
              <h3 className="sr-only">Motivation behind LabSync</h3>
              <blockquote className="text-[15px] leading-7 text-foreground/90">
                <p>
                  &ldquo;LabSync was conceived around a practical challenge: access to advanced
                  research equipment should not be unnecessarily difficult to discover or
                  coordinate. Valuable instruments exist across universities and research
                  facilities, but information about their capabilities, availability, and access
                  procedures can be fragmented. I wanted to explore how software engineering and
                  intelligent systems could make this process more connected, transparent, and
                  accessible. LabSync represents that effort to turn a real operational problem into
                  a structured digital solution.&rdquo;
                </p>
              </blockquote>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                {FOUNDER.name}, founder of {FOUNDER.brand}
              </figcaption>
            </figure>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {FOUNDER.brand}
              </h3>
              <p className="mt-3 text-[15px] leading-7 text-foreground/90">
                <strong className="font-semibold text-foreground">{FOUNDER.brand}</strong> —{" "}
                {FOUNDER.brandTagline} It is my founder-led technology and engineering brand, built
                around intelligent digital products, AI-powered applications and practical software
                solutions. LabSync is one expression of that approach: structured software applied
                to a real operational problem.
              </p>
            </div>
          </div>

          <aside className="panel h-fit p-6 sm:p-7">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#26352F] text-lg font-semibold tracking-wide text-white"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div>
                <p className="text-lg font-semibold leading-tight text-foreground">
                  {FOUNDER.name}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">{FOUNDER.title}</p>
                <p className="mt-0.5 text-xs font-medium text-primary">Founder, {FOUNDER.brand}</p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-6 text-muted-foreground">
              Interested in building practical software with AI, machine learning and modern web
              technologies, with an engineering-first approach to problem solving.
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <FounderLinks showEmailText />
            </div>

            <div className="mt-6 flex items-center gap-2.5 border-t border-border pt-5 text-xs text-muted-foreground">
              <LabSyncMark className="h-6 w-6" />
              <span>LabSync is a {FOUNDER.brand} product.</span>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
