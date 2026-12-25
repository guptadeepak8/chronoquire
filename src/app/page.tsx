import { getCurrentUser } from "@/lib/auth";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingHero } from "@/components/landing/LandingHero";
import { WorkspacePreview } from "@/components/landing/WorkspacePreview";
import { WorkflowSection } from "@/components/landing/WorkflowSection";
import { InvoiceShowcase } from "@/components/landing/InvoiceShowcase";
import { RateSnapshotSection } from "@/components/landing/RateSnapshotSection";
import { TestimonialsStrip } from "@/components/landing/TestimonialsStrip";
import { PricingSection } from "@/components/landing/PricingSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#111110] selection:bg-[#111110] selection:text-[#FAF8F4]">
      <LandingNav isAuthenticated={isAuthenticated} />
      <main>
        <LandingHero isAuthenticated={isAuthenticated}>
          <WorkspacePreview />
        </LandingHero>
        <WorkflowSection />
        <InvoiceShowcase />
        <RateSnapshotSection />
        <TestimonialsStrip />
        <PricingSection />
        <FaqSection />
      </main>
      <LandingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
