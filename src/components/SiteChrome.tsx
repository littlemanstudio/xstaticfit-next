"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import TopBanner from "@/components/TopBanner";
import SmoothScroll from "@/components/SmoothScroll";
import MetaPixel from "@/components/MetaPixel";
import AdChrome, { isAdLanding } from "@/components/funnel/AdChrome";
import SkipLink from "@/components/SkipLink";

/** The storefront shell. The private /admin area brings its own shell, so none of this renders there. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return <main className="flex-1">{children}</main>;
  if (isAdLanding(pathname)) return <AdChrome>{children}</AdChrome>;
  return (
    <>
      <SkipLink />
      <SmoothScroll />
      <TopBanner />
      <Header />
      <CartDrawer />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <Footer />
      <MetaPixel />
    </>
  );
}
