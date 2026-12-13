"use client";

import { useEffect, useId, useRef, useState } from "react";

// The aircraft follows the tangent of its trail, slowing as it comes into the foreground.
const route = "M-10 340 C48 228 157 234 242 250 C389 279 352 126 263 174 C166 227 312 307 504 153";
const rest = "translate(504 153)";

export function Flight() {
  const id = useId();
  const trail = useRef<SVGPathElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const plane = useRef<SVGGElement>(null);
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    const path = trail.current,
      stroke = reveal.current,
      craft = plane.current;
    if (!path || !stroke || !craft) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const length = path.getTotalLength();
    let frame = 0;
    const settle = () => {
      cancelAnimationFrame(frame);
      craft.setAttribute("transform", rest);
      craft.style.opacity = "1";
      stroke.style.strokeDashoffset = "0";
    };
    if (reduced.matches) {
      settle();
      return;
    }
    const start = performance.now();
    const fly = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1950));
      if (t === 1) {
        settle();
        return;
      }
      const progress = 1 - Math.pow(1 - t, 1.55);
      const d = length * progress;
      const a = path.getPointAtLength(d),
        b = path.getPointAtLength(d + 2);
      const bearing = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const landing = Math.min(1, (1 - progress) * 4);
      const scale = 0.16 + 0.84 * Math.pow(progress, 3);
      craft.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${(bearing + 19) * landing}) scale(${scale})`);
      craft.style.opacity = String(Math.min(t * 10, 1));
      stroke.style.strokeDashoffset = String(1 - progress);
      frame = requestAnimationFrame(fly);
    };
    fly(start);
    reduced.addEventListener("change", settle);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", settle);
    };
  }, [replay]);
  return (
    <div className="flight">
      <svg viewBox="0 0 720 380" aria-hidden="true">
        <defs>
          <linearGradient id={id + "wing"} x1="0" y1="0" x2=".52" y2="1">
            <stop stopColor="#a2e5ff" />
            <stop offset=".35" stopColor="#49afff" />
            <stop offset=".78" stopColor="#1762f2" />
            <stop offset="1" stopColor="#1243bc" />
          </linearGradient>
          <linearGradient id={id + "far"} x1=".2" y1="0" x2=".44" y2="1">
            <stop stopColor="#ebfaff" />
            <stop offset=".42" stopColor="#94d7ff" />
            <stop offset="1" stopColor="#3f93ff" />
          </linearGradient>
          <linearGradient id={id + "shadow"} x1="0" y1="1" x2=".32" y2="0">
            <stop stopColor="#346cec" />
            <stop offset=".5" stopColor="#093baa" />
            <stop offset="1" stopColor="#091e69" />
          </linearGradient>
          <mask id={id + "mask"} maskUnits="userSpaceOnUse" x="-20" y="0" width="760" height="380">
            <path ref={reveal} d={route} stroke="white" strokeWidth="8" fill="none" pathLength="1" strokeDasharray="1 1" />
          </mask>
        </defs>
        <path
          ref={trail}
          mask={`url(#${id}mask)`}
          d={route}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="7 12"
        />
        <g ref={plane} transform={rest}>
          <g className="glider">
            <path d="M-110 -25L145 -59 -44 17Z" fill={`url(#${id}far)`} />
            <path d="M-44 16L145 -59 -54 71Z" fill={`url(#${id}shadow)`} />
            <path d="M-54 71L-18 29 145 -59Z" fill="#00267b" />
            <path d="M-20 29L145 -59 14 87Z" fill={`url(#${id}wing)`} />
            <path d="M-54 70L-20 29 145 -59 -19 30Z" fill="#d2f6ff" />
            <path d="M-110 -25L145 -59 -107 -24Z" fill="white" />
            <path d="M-44 16L145 -59 -44 18Z" fill="#a7ddff" />
            <path d="M14 87L145 -59 15 84Z" fill="#1647bb" />
          </g>
        </g>
      </svg>
      <button type="button" className="flight-replay" aria-label="重播纸飞机动画" onClick={() => setReplay((n) => n + 1)} />
    </div>
  );
}
