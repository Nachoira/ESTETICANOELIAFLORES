"use client";
import { useEffect, useState } from "react";

export default function Intro() {
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");
  useEffect(() => {
    const root = document.documentElement;
    let seen = false;
    try { seen = sessionStorage.getItem("intro") === "1"; } catch {}
    if (window.location.pathname.startsWith("/admin")) { setPhase("gone"); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) { root.classList.add("intro-skip"); setPhase("gone"); return; }
    document.body.style.overflow = "hidden";
    const t1 = setTimeout(() => {
      try { sessionStorage.setItem("intro", "1"); } catch {}
      setPhase("leave");
    }, 2300);
    const t2 = setTimeout(() => { setPhase("gone"); document.body.style.overflow = ""; }, 3300);
    return () => { clearTimeout(t1); clearTimeout(t2); document.body.style.overflow = ""; };
  }, []);
  if (phase === "gone") return null;
  return (
    <div className={`intro ${phase === "leave" ? "intro-leave" : ""}`} aria-hidden="true">
      <img className="intro-logo" src="/logo-redondo.png" alt="" />
    </div>
  );
}
