"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

// The aircraft follows the tangent of its trail, slowing as it comes into the foreground.
const route = "M-10 340 C48 228 157 234 242 250 C389 279 352 126 263 174 C166 227 312 307 504 153";
const rest = "translate(504 153)";

const motionQuery = "(prefers-reduced-motion: reduce)";
const entryMs = 2800;
const cruiseMs = 6200;
const exitMs = 1000;
const period = entryMs + cruiseMs + exitMs;

function subscribeMotion(notify: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
}

export function Flight() {
  const id = useId();
  const trail = useRef<SVGPathElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const plane = useRef<SVGGElement>(null);
  const elapsed = useRef(0);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => true
  );
  // Explicit play is allowed even if the OS suppresses autoplay.
  const [choice, setChoice] = useState<{ reduced: boolean; play: boolean } | null>(null);
  const playing = choice?.reduced === reduced ? choice.play : !reduced;
  const label = playing ? "暂停纸飞机动画" : "播放纸飞机动画";

  useEffect(() => {
    const path = trail.current,
      stroke = reveal.current,
      craft = plane.current;
    if (!path || !stroke || !craft) return;
    if (!playing) {
      if (reduced && !choice?.reduced) {
        elapsed.current = 0;
        craft.setAttribute("transform", rest);
        craft.style.opacity = "1";
        path.style.opacity = "1";
        stroke.style.strokeDashoffset = "0";
      }
      return;
    }
    const length = path.getTotalLength();
    let frame = 0;
    let previous: number | undefined;
    let inView = false;
    const fly = (now: number) => {
      // Count visible frames only, even when the browser restores a background tab.
      const ms = (elapsed.current + (previous === undefined ? 0 : Math.min(90, now - previous))) % period;
      elapsed.current = ms;
      previous = now;
      const progress = 1 - Math.pow(1 - Math.min(1, ms / entryMs), 1.55);
      const d = length * progress;
      let x = 504,
        y = 153,
        rotation = 0;
      const scale = 0.19 + 0.81 * progress ** 3;
      let opacity = Math.min(1, ms / 180);
      if (ms < entryMs) {
        const a = path.getPointAtLength(d),
          b = path.getPointAtLength(d + 2);
        x = a.x;
        y = a.y;
        const bearing = (Math.atan2(b.y - y, b.x - x) * 180) / Math.PI;
        rotation = (bearing + 19) * Math.min(1, (1 - progress) * 4);
      } else if (ms < entryMs + cruiseMs) {
        const phase = ((ms - entryMs) / cruiseMs) * 2 * Math.PI;
        x += 35 * Math.sin(phase);
        y -= 32 * Math.sin(2 * phase);
        rotation = -7 * Math.sin(2 * phase) + 3 * Math.sin(phase);
      } else {
        const leave = (ms - entryMs - cruiseMs) / exitMs;
        x += 295 * leave ** 2;
        y -= 155 * leave;
        rotation = -11 * leave;
        opacity = Math.min(1, (1 - leave) * 2.5);
      }
      craft.setAttribute("transform", `translate(${x} ${y}) rotate(${rotation}) scale(${scale})`);
      craft.style.opacity = String(opacity);
      path.style.opacity = String(opacity);
      path.style.strokeDashoffset = String(-ms * 0.025);
      stroke.style.strokeDashoffset = String(1 - progress);
      frame = requestAnimationFrame(fly);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (inView && !document.hidden) frame = requestAnimationFrame(fly);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncVisibility();
    });
    observer.observe(path.ownerSVGElement!);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [playing, choice, reduced]);

  function replay() {
    elapsed.current = 0;
    setChoice({ reduced, play: true });
  }
  return (
    <>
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
        <button type="button" className="flight-replay" aria-label="重播纸飞机动画" onClick={replay} />
      </div>
      <button
        className="flight-toggle"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setChoice({ reduced, play: !playing })}
      >
        {playing ? <Pause aria-hidden size={15} fill="currentColor" /> : <Play aria-hidden size={15} fill="currentColor" />}
      </button>
    </>
  );
}
