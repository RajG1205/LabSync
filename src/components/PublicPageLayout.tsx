import type { ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { FounderSection } from "@/components/FounderSection";
import { PageHeader, type BreadcrumbItem } from "@/components/ds/PagePrimitives";

export function PublicPageLayout({
  eyebrow,
  title,
  description,
  breadcrumbs,
  actions,
  narrow = false,
  showFounder = false,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  narrow?: boolean;
  /** Render the founder / MechLabs story above the footer (public marketing pages). */
  showFounder?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />
      <main className="flex-1">
        <section className="border-b border-border bg-card">
          <div
            className={`mx-auto px-4 py-10 sm:px-6 lg:py-12 ${narrow ? "max-w-4xl" : "max-w-6xl"}`}
          >
            <PageHeader
              {...(eyebrow !== undefined ? { eyebrow } : {})}
              title={title}
              {...(description !== undefined ? { description } : {})}
              {...(breadcrumbs !== undefined ? { breadcrumbs } : {})}
              {...(actions !== undefined ? { actions } : {})}
            />
          </div>
        </section>
        <div
          className={`mx-auto px-4 py-10 sm:px-6 lg:py-12 ${narrow ? "max-w-4xl" : "max-w-6xl"}`}
        >
          {children}
        </div>
      </main>
      {showFounder && <FounderSection />}
      <AppFooter />
    </div>
  );
}
