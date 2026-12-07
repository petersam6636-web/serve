
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import {
  House,
  RefreshCw,
  Settings,
} from "lucide-react";

gsap.registerPlugin(useGSAP);

type BottomNavigationProps = {
  homeHref?: string;
  updateHref?: string;
  settingsHref?: string;
  className?: string;
};

const BottomNavigation = ({
  homeHref = "/home",
  updateHref = "/update",
  settingsHref = "/settings",
  className = "",
}: BottomNavigationProps) => {
  const pathname = usePathname();

  const navigationRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  const navigationItems = [
    {
      name: "Home",
      href: homeHref,
      icon: House,
    },
    {
      name: "Update",
      href: updateHref,
      icon: RefreshCw,
    },
    {
      name: "Settings",
      href: settingsHref,
      icon: Settings,
    },
  ];

  // Find the currently active navigation item
  const foundIndex = navigationItems.findIndex(({ href }) => {
    return (
      pathname === href ||
      (href !== "/" && pathname.startsWith(`${href}/`))
    );
  });

  const activeIndex = foundIndex === -1 ? 0 : foundIndex;

  /**
   * Move the liquid indicator.
   *
   * 0 = 0%
   * 1 = 100%
   * 2 = 200%
   *
   * Each 100% moves the indicator by its own width.
   */
  const animateIndicator = (position: number) => {
    if (!indicatorRef.current) return;

    const safePosition = Math.max(
      0,
      Math.min(position, navigationItems.length - 1)
    );

    gsap.to(indicatorRef.current, {
      xPercent: safePosition * 100,
      duration: 0.7,
      ease: "power4.out",
      overwrite: "auto",
    });
  };

  // Animate whenever the active route changes
  useGSAP(
    () => {
      animateIndicator(activeIndex);
    },
    {
      scope: navigationRef,
      dependencies: [activeIndex],
    }
  );

  return (
    <div
      className={`fixed inset-x-0 bottom-5 z-50 px-4 ${className}`}
    >
      <nav
        aria-label="Bottom navigation"
        className="
          relative mx-auto w-full max-w-md
          rounded-full border border-white/10
          bg-[#080D19]/80 p-1.5
          shadow-[0_12px_45px_rgba(0,0,0,0.35)]
          backdrop-blur-2xl
          supports-[backdrop-filter]:bg-[#080D19]/65
        "
      >
        {/* Navigation track */}
        <div
          ref={navigationRef}
          className="relative isolate flex w-full items-center"
        >
          {/* Animated liquid glass indicator */}
          <span
            ref={indicatorRef}
            aria-hidden="true"
            className="
              pointer-events-none absolute left-0 top-0 z-0
              h-full w-[calc(100%/3)]
              overflow-hidden rounded-full
              border border-white/15
              bg-gradient-to-br
              from-white/20 via-white/10 to-white/5
              shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_5px_20px_rgba(0,0,0,0.2)]
              backdrop-blur-xl
            "
          >
            {/* Glass reflection */}
            <span
              className="
                absolute inset-x-5 top-0 h-px
                bg-gradient-to-r
                from-transparent via-white/50 to-transparent
              "
            />

            {/* Soft liquid glow */}
            <span
              className="
                absolute -right-3 -top-4
                h-14 w-14 rounded-full
                bg-blue-400/20 blur-2xl
              "
            />

            <span
              className="
                absolute -bottom-5 -left-3
                h-12 w-12 rounded-full
                bg-cyan-300/10 blur-2xl
              "
            />
          </span>

          {/* Navigation items */}
          <div className="relative z-10 flex w-full">
            {navigationItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === activeIndex;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-label={item.name}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => animateIndicator(index)}
                  className="
                    group relative flex flex-1
                    flex-col items-center justify-center
                    gap-1 rounded-full
                    px-2 py-2.5
                    outline-none
                    transition-colors duration-300
                    focus-visible:ring-2
                    focus-visible:ring-blue-400/70
                  "
                >
                  {/* Icon */}
                  <Icon
                    size={20}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className={`
                      transition-all duration-300
                      ${
                        isActive
                          ? "scale-110 text-white drop-shadow-[0_0_8px_rgba(147,197,253,0.5)]"
                          : "text-slate-400 group-hover:text-white"
                      }
                    `}
                  />

                  {/* Label */}
                  <span
                    className={`
                      text-[10px] font-medium tracking-wide
                      transition-all duration-300
                      ${
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-slate-200"
                      }
                    `}
                  >
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
};

export default BottomNavigation;