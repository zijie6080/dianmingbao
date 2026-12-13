"use client";

import { useState, useEffect, useRef } from "react";
import { AttendanceDots } from "./attendance-dots";

export function Demo() {
  const view = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    let timer: number;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearInterval(timer);
        if (!entry.isIntersecting || media.matches) return;
        setStep(0);
        let n = 0;
        timer = window.setInterval(() => {
          setStep(++n);
          if (n === 4 || media.matches) window.clearInterval(timer);
        }, 750);
      },
      { threshold: 0.55 }
    );
    if (view.current) observer.observe(view.current);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, []);
  const count = Math.min(41 + step, 45);
  return (
    <div ref={view} className="min-w-0">
      <p className="flex items-center gap-2 text-sm font-medium">
        <span className="size-2 rounded-full bg-emerald-600" />
        {count === 45 ? "全员到齐" : "已签到"}
      </p>
      <div className="num my-3 flex items-baseline gap-2 leading-none">
        <strong key={count} className="count-in text-[clamp(44px,6vw,80px)] font-semibold tracking-tight">
          {count}
        </strong>
        <span className="text-lg text-muted-foreground sm:text-2xl">/ 45</span>
      </div>
      <AttendanceDots count={count} total={45} />
    </div>
  );
}
