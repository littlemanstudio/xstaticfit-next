"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart, useHasHydrated } from "@/store/cart";
import { EASE } from "@/lib/motion";
import { useDialog } from "@/lib/useDialog";
import RollingText from "./RollingText";
import Magnetic from "./Magnetic";

const LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/shipping", label: "Shipping & Returns" },
  { href: "/about", label: "About" },
  { href: "/guarantee", label: "Guarantee" },
  { href: "/contact", label: "Contact" },
];

const MENU_LINKS = LINKS;

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const cart = useCart();
  const hydrated = useHasHydrated();
  const count = hydrated ? cart.count() : 0;
  const pathname = usePathname();

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Publish the header's real rendered height as a CSS var so hero
  // sections can overlap it exactly, no more no less, regardless of
  // breakpoint. Overlapping too far bleeds into the promo banner above it.
  useEffect(() => {
    function publishHeight() {
      if (headerRef.current) {
        document.documentElement.style.setProperty(
          "--header-h",
          `${headerRef.current.offsetHeight}px`
        );
      }
    }
    publishHeight();
    window.addEventListener("resize", publishHeight);
    return () => window.removeEventListener("resize", publishHeight);
  }, []);

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 text-white transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled ? "bg-ink" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 md:px-10">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Image src="/images/logo-white.png" alt="" aria-hidden width={28} height={28} className="h-6 w-6 sm:h-8 sm:w-8" />
            <span className="whitespace-nowrap font-stencil text-sm tracking-[0.1em] sm:text-lg">
              XSTATIC FIT
            </span>
          </Link>
          <span className="hidden h-px w-6 bg-white/30 lg:block" />

          <nav className="hidden items-center text-[11px] font-semibold uppercase tracking-[4px] lg:flex">
            {LINKS.map((l) => {
              const isActive = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`group relative ml-8 py-1 transition-colors before:absolute before:inset-x-0 before:bottom-0 before:h-[1.5px] before:origin-left before:scale-x-0 before:bg-accent before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-accent hover:before:scale-x-100 ${
                    isActive ? "text-accent before:scale-x-100" : ""
                  }`}
                >
                  <RollingText>{l.label}</RollingText>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          <button
            onClick={() => setMenuOpen(true)}
            className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[4px] hover:text-accent sm:gap-3 lg:hidden"
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <span className="hidden sm:inline">Menu</span>
            <span className="relative flex h-3 w-4 shrink-0 flex-col justify-between">
              <span className="h-[1.5px] w-full bg-current" />
              <span className="h-[1.5px] w-full bg-current" />
              <span className="h-[1.5px] w-full bg-current" />
            </span>
          </button>
          <Magnetic strength={0.4}>
            <button
              onClick={cart.open}
              className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[4px]"
              aria-label="Cart, open"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="shrink-0"
              >
                <path d="M6 6h15l-1.5 9h-12L5 3H2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="9" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold normal-case tracking-normal text-ink">
                {count}
              </span>
            </button>
          </Magnetic>
        </div>
      </div>

      <AnimatePresence>{menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}</AnimatePresence>
    </header>
  );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const box = useDialog(true, onClose);

  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink text-white outline-none"
    >
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6 sm:py-4 md:px-10">
        <div className="flex items-center gap-2">
          <Image src="/images/logo-white.png" alt="" aria-hidden width={24} height={24} className="h-6 w-6" />
          <span className="font-stencil text-sm tracking-[0.1em] sm:text-lg">XSTATIC FIT</span>
        </div>
        <motion.button
          onClick={onClose}
          whileHover={{ rotate: 90 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center"
          aria-label="Close menu"
        >
          <span className="absolute h-[1.5px] w-5 rotate-45 bg-white" />
          <span className="absolute h-[1.5px] w-5 -rotate-45 bg-white" />
        </motion.button>
      </div>

      <nav
        onMouseLeave={() => setHovered(null)}
        className="flex flex-1 flex-col justify-center gap-1 px-4 py-8 sm:px-6 md:px-10"
      >
        {MENU_LINKS.map((l, i) => {
          const isDimmed = hovered !== null && hovered !== i;
          return (
            <motion.div
              key={l.href}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 + i * 0.06, ease: EASE }}
              className="border-b border-white/10 py-3 first:pt-0"
            >
              <div
                onMouseEnter={() => setHovered(i)}
                className="group flex items-baseline transition-[opacity,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  opacity: isDimmed ? 0.28 : 1,
                  filter: isDimmed ? "blur(2px)" : "blur(0px)",
                }}
              >
                <Link href={l.href} onClick={onClose} className="min-w-0 flex-1">
                  <RollingText className="font-stencil text-2xl uppercase leading-tight tracking-wide transition-colors group-hover:text-accent sm:text-5xl lg:text-6xl">
                    {l.label}
                  </RollingText>
                </Link>
              </div>
            </motion.div>
          );
        })}
      </nav>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="flex flex-col gap-4 border-t border-white/10 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8 md:px-10"
      >
        <div className="flex gap-6 text-[11px] font-semibold uppercase tracking-[3px] text-white/50">
          <Link href="/privacy" onClick={onClose} className="hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/terms" onClick={onClose} className="hover:text-white">
            Terms &amp; Conditions
          </Link>
        </div>
        <a
          href="mailto:contact@xstaticfit.com"
          className="text-[11px] font-semibold uppercase tracking-[3px] text-white/50 hover:text-white"
        >
          contact@xstaticfit.com
        </a>
      </motion.div>
    </motion.div>
  );
}
