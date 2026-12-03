"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconChevronLeft, IconChevronRight } from "@/components/ui/icons";

/**
 * Horizontal snap carousel for product rails.
 * - Mobile: swipe, ~1.2 cards visible so the next card peeks in.
 * - sm+: exactly 4 cards per view; arrows scroll one viewport at a time.
 * Arrows hide automatically at either end of the scroll range.
 */
export function PeekRail({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateArrows = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      ro.disconnect();
    };
  }, [updateArrows]);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({
      left: dir * el.clientWidth * 0.85,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:snap-proximity sm:px-0 sm:pb-0"
      >
        {children}
      </div>
      {canLeft ? <RailArrow dir="left" onClick={() => scroll(-1)} /> : null}
      {canRight ? <RailArrow dir="right" onClick={() => scroll(1)} /> : null}
    </div>
  );
}

/** Each carousel item — wrap every card in this so widths are explicit. */
export function PeekItem({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-[72vw] shrink-0 snap-start sm:w-[calc(25%-9px)]">
      {children}
    </div>
  );
}

function RailArrow({
  dir,
  onClick,
}: {
  dir: "left" | "right";
  onClick: () => void;
}) {
  const Icon = dir === "left" ? IconChevronLeft : IconChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "left" ? "Scroll left" : "Scroll right"}
      className={`tap absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-surface-200 bg-white text-ink-700 shadow-md transition hover:border-brand-300 hover:text-brand-700 ${
        dir === "left" ? "left-1 sm:-left-4" : "right-1 sm:-right-4"
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
