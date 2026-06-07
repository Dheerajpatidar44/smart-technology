import Features from "../components/features";
import HeroSection from "../components/heroSection";
// import ReliableServices from "../components/reliableServices";
import Services from "./services/page";
import Products from "./products/page";
import Testimonials from "../components/testimonials";
import MobileBottomNav from "../components/MobileBottomNav";


export default function Page() {
  return (
    <>
      <HeroSection />
      <Services />
      <Products />
      <Features />
      <Testimonials />
      {/* <ReliableServices /> */}
      <MobileBottomNav />
    </>
  )
}