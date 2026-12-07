
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import {
  House,
  RefreshCw,
  Settings,
} from "lucide-react";
import { getThemeSnapshot, subscribeToTheme } from "@/lib/theme";

gsap.registerPlugin(useGSAP);

export type BottomNavigationTab = "home" | "update" | "settings";

type BottomNavigationProps = {
  homeHref?: string;
  updateHref?: string;
  settingsHref?: string;
  className?: string;
  activeTab?: BottomNavigationTab;
  onHomeClick?: () => void;
  onSettingsClick?: () => void;
};

const BottomNavigation = ({
  homeHref = "/home",
  updateHref = "/update",
  settingsHref = "/settings",
  className = "",
  activeTab,
  onHomeClick,
  onSettingsClick,
}: BottomNavigationProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);

  const navigationRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const navigationInProgressRef = useRef(false);
  const indicatorInitializedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const syncTheme = () => setIsDark(getThemeSnapshot() === "dark");
    syncTheme();
    return subscribeToTheme(syncTheme);
  }, []);

  const navigationItems = [
    {
      name: "Home",
      tab: "home" as const,
      href: homeHref,
      icon: House,
      onClick: onHomeClick,
    },
    {
      name: "Update",
      tab: "update" as const,
      href: updateHref,
      icon: RefreshCw,
    },
    {
      name: "Settings",
      tab: "settings" as const,
      href: settingsHref,
      icon: Settings,
      onClick: onSettingsClick,
    },
  ];

  // Find the currently active navigation item
  const foundIndex = activeTab
    ? navigationItems.findIndex((item) => item.tab === activeTab)
    : navigationItems.findIndex(({ href }) =>
        pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))
      );

  const activeIndex = foundIndex === -1 ? 0 : foundIndex;

  useEffect(() => {
    router.prefetch(homeHref);
    router.prefetch(updateHref);
    if (settingsHref !== "/settings") router.prefetch(settingsHref);
  }, [homeHref, router, settingsHref, updateHref]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      delete document.documentElement.dataset.pageDirection;
    }, 250);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (pendingIndex !== null && activeIndex === pendingIndex) {
      setPendingIndex(null);
    }
  }, [activeIndex, pendingIndex]);

  /**
   * Move the liquid indicator.
   *
   * 0 = 0%
   * 1 = 100%
   * 2 = 200%
   *
   * Each 100% moves the indicator by its own width.
   */
  const animateIndicator = (position: number, onComplete?: () => void) => {
    if (!indicatorRef.current) {
      onComplete?.();
      return;
    }

    const safePosition = Math.max(
      0,
      Math.min(position, navigationItems.length - 1)
    );

    gsap.to(indicatorRef.current, {
      xPercent: safePosition * 100,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 0.2,
      ease: "power2.inOut",
      overwrite: "auto",
      onComplete,
    });
  };

  const selectNavigationItem = (index: number, action: () => void) => {
    if (navigationInProgressRef.current) return;
    if (index === activeIndex) {
      action();
      return;
    }

    navigationInProgressRef.current = true;
    document.documentElement.dataset.pageDirection =
      index > activeIndex ? "next" : "previous";
    setPendingIndex(index);
    animateIndicator(index, () => {
      navigationInProgressRef.current = false;
      action();
    });
  };

  const activateNavigationItem = (index: number) => {
    const item = navigationItems[index];
    if (!item) return;

    selectNavigationItem(index, () => {
      if (item.onClick) {
        item.onClick();
      } else {
        router.push(item.href, { scroll: false });
      }
    });
  };

  useEffect(() => {
    const onTouchStart = (event: TouchEvent) => {
      if (
        !window.matchMedia("(max-width: 767px)").matches ||
        event.touches.length !== 1
      ) {
        touchStartRef.current = null;
        return;
      }

      if (
        event.target instanceof Element &&
        event.target.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog']"
        )
      ) {
        touchStartRef.current = null;
        return;
      }

      const touch = event.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const onTouchEnd = (event: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || event.changedTouches.length !== 1) return;

      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;
      if (
        Math.abs(deltaX) < 64 ||
        Math.abs(deltaY) > 80 ||
        Math.abs(deltaX) < Math.abs(deltaY) * 1.25
      ) {
        return;
      }

      const targetIndex = activeIndex + (deltaX < 0 ? 1 : -1);
      if (targetIndex < 0 || targetIndex >= navigationItems.length) return;
      activateNavigationItem(targetIndex);
    };

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [activeIndex, homeHref, onHomeClick, onSettingsClick, settingsHref, updateHref]);

  // Animate whenever the active route changes
  useGSAP(
    () => {
      if (!indicatorRef.current) return;
      if (!indicatorInitializedRef.current) {
        gsap.set(indicatorRef.current, { xPercent: activeIndex * 100 });
        indicatorInitializedRef.current = true;
        return;
      }
      if (pendingIndex !== null) return;
      animateIndicator(activeIndex);
    },
    {
      scope: navigationRef,
      dependencies: [activeIndex, pendingIndex],
    }
  );

  return (
    <div
      className={`fixed inset-x-0 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-[90] px-4 ${className}`}
    >
      <nav
        aria-label="Bottom navigation"
        className={`relative mx-auto w-full max-w-sm rounded-full border p-1 backdrop-blur-2xl ${
          isDark
            ? "border-[#302844] bg-[#151225]/90 shadow-[0_12px_45px_rgba(0,0,0,0.38)] supports-[backdrop-filter]:bg-[#151225]/75"
            : "border-[#E8E2F0]/90 bg-white/90 shadow-[0_12px_45px_rgba(34,20,66,0.14)] supports-[backdrop-filter]:bg-white/75"
        }`}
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
            className={`pointer-events-none absolute left-0 top-0 z-0 h-full w-[calc(100%/3)] overflow-hidden rounded-full border backdrop-blur-xl ${
              isDark
                ? "border-[#A78BFA]/25 bg-gradient-to-br from-[#302844] via-[#201A35] to-[#151225] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),0_5px_20px_rgba(0,0,0,0.24)]"
                : "border-[#7C3AED]/15 bg-gradient-to-br from-white via-[#F8F7FC] to-[#F1EDFA] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_5px_20px_rgba(34,20,66,0.1)]"
            }`}
          >
            {/* Glass reflection */}
            <span
              className={`absolute inset-x-5 top-0 h-px bg-gradient-to-r ${
                isDark
                  ? "from-transparent via-white/35 to-transparent"
                  : "from-transparent via-[#7C3AED]/20 to-transparent"
              }`}
            />

            {/* Soft liquid glow */}
            <span
              className={`absolute -right-3 -top-4 h-14 w-14 rounded-full blur-2xl ${
                isDark ? "bg-[#8B5CF6]/20" : "bg-[#A78BFA]/20"
              }`}
            />

            <span
              className={`absolute -bottom-5 -left-3 h-12 w-12 rounded-full blur-2xl ${
                isDark ? "bg-[#C084FC]/10" : "bg-[#7C3AED]/10"
              }`}
            />
          </span>

          {/* Navigation items */}
          <div className="relative z-10 flex w-full">
            {navigationItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === (pendingIndex ?? activeIndex);
              const content = (
                <>
                  <Icon
                    size={19}
                    strokeWidth={isActive ? 2.3 : 1.8}
                    className={`
                      transition-all duration-300
                      ${isActive
                        ? isDark
                          ? "scale-110 text-[#F5F3FF] drop-shadow-[0_0_8px_rgba(167,139,250,0.45)]"
                          : "scale-110 text-[#7C3AED] drop-shadow-[0_0_8px_rgba(124,58,237,0.18)]"
                        : isDark
                          ? "text-[#AAA3BB] group-hover:text-[#F5F3FF]"
                          : "text-[#706B80] group-hover:text-[#191329]"}
                    `}
                  />
                  <span
                    className={`
                      text-[10px] font-medium tracking-wide
                      transition-all duration-300
                      ${isActive
                        ? isDark
                          ? "font-semibold text-[#F5F3FF]"
                          : "font-semibold text-[#7C3AED]"
                        : isDark
                          ? "text-[#AAA3BB] group-hover:text-[#F5F3FF]"
                          : "text-[#706B80] group-hover:text-[#191329]"}
                    `}
                  >
                    {item.name}
                  </span>
                </>
              );
              const itemClassName = `group relative flex flex-1
                flex-col items-center justify-center
                gap-0.5 rounded-full
                px-2 py-2
                outline-none
                transition-colors duration-300
                focus-visible:ring-2 ${
                  isDark
                    ? "focus-visible:ring-[#A78BFA]/70"
                    : "focus-visible:ring-[#7C3AED]/70"
                }
              `;

              return (
                item.onClick ? (
                  <button
                    type="button"
                    key={item.name}
                    aria-label={item.name}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() =>
                      activateNavigationItem(index)
                    }
                    className={itemClassName}
                  >
                    {content}
                  </button>
                ) : (
                  <Link
                    key={item.name}
                    href={item.href}
                    aria-label={item.name}
                    aria-current={isActive ? "page" : undefined}
                    onClick={(event) => {
                      if (
                        event.defaultPrevented ||
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      ) {
                        return;
                      }

                      event.preventDefault();
                      const destination = new URL(item.href, window.location.href);
                      if (
                        destination.pathname === pathname &&
                        destination.search === window.location.search
                      ) {
                        return;
                      }
                      activateNavigationItem(index);
                    }}
                    className={itemClassName}
                  >
                    {content}
                  </Link>
                )
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
};

export default BottomNavigation;