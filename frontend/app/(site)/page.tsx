import { Hero } from "@/components/home/hero";
import { ContactSection } from "@/components/home/contact-form";
import {
  AdvantagesSection,
  CategoriesSection,
  CtaSection,
  DistrictsSection,
  FeaturedSection,
  MapSection,
  ProcessSection,
  TeamSection,
  TestimonialsSection,
} from "@/components/home/sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoriesSection />
      <FeaturedSection />
      <DistrictsSection />
      <AdvantagesSection />
      <ProcessSection />
      <TeamSection />
      <MapSection />
      <TestimonialsSection />
      <ContactSection />
      <CtaSection />
    </>
  );
}
