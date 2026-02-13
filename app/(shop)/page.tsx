// Home Page

import CatalogDownload from "@/components/home/CatalogDownload";
import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedProductsScroll from "@/components/home/FeaturedProducts";
import HeroSection from "@/components/home/HeroSection";
import QualityControl from "@/components/home/QualityControl";
import TrustBadges from "@/components/home/TrustBadges";


export default function HomePage() {
  return (
    <>
      <HeroSection />
      <CategoryGrid />
      <QualityControl />
      <FeaturedProductsScroll/>
      <CatalogDownload />
      <TrustBadges />
    </>
  )
}
