"use client";
import { useEffect, useRef, useState } from "react";

export default function Reveal({
  from = "left", delay = 0, className = "", children,
}: { from?: "left" | "right" | "up"; delay?: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setOn(true); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`rv rv-${from} ${on ? "in" : ""} ${className}`}>
      {children}
    </div>
  );
}
