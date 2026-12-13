"use client";

import { useState, useEffect } from "react";
import { AttendanceDots } from "./attendance-dots";

export function Demo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const timer = setInterval(() => {
      if (!media.matches) setStep((n) => n + 1);
    }, 900);
    const end = setTimeout(() => clearInterval(timer), 4000);
    return () => {
      clearInterval(timer);
      clearTimeout(end);
    };
  }, []);
  const count = Math.min(41 + step, 45);
  return (
    <div className="min-w-0">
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
