import type { Metadata } from "next";
import { EditorialFeatures } from "@/components/landing/editorial-features";
import { EditorialFooter } from "@/components/landing/editorial-footer";
import { EditorialHero } from "@/components/landing/editorial-hero";
import { EditorialHowItWorks } from "@/components/landing/editorial-how-it-works";
import { EditorialManifesto } from "@/components/landing/editorial-manifesto";
import { EditorialNavbar } from "@/components/landing/editorial-navbar";
import { EditorialPrivacyAndTrust } from "@/components/landing/editorial-privacy-stats";
import { EditorialProductPreview } from "@/components/landing/editorial-product-preview";

export const metadata: Metadata = {
  title: "FACELENS — See Beyond the Image",
  description:
    "FaceLens is a visual intelligence platform that helps authorized investigators, researchers, and security professionals organize image collections and perform visual similarity searches across user-provided datasets.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#050505] text-[#F4F4F4] selection:bg-[#F4F4F4] selection:text-[#050505]">
      <EditorialNavbar />
      <main>
        <EditorialHero />
        <EditorialManifesto />
        <EditorialFeatures />
        <EditorialHowItWorks />
        <EditorialProductPreview />
        <EditorialPrivacyAndTrust />
      </main>
      <EditorialFooter />
    </div>
  );
}
