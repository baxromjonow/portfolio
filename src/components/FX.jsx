import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced, isTouch } from "../lib/motion";

// Butun sayt bo'ylab ishlaydigan effektlar:
// • tepada scroll progress chizig'i
// • o'z kursor (nuqta + halqa), havola/tugma ustida kattalashadi
// • magnit tugmalar
// • scroll tezligiga qarab sarlavhalar egiladi (skew), hero ticker tezlashadi
// • bo'lim sarlavhalari pardadan chiqqandek ochiladi
export default function FX() {
  const bar = useRef(null);
  const dot = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    if (prefersReduced()) return undefined;
    const cleanups = [];
    const ctx = gsap.context(() => {
      // ── Progress ──
      gsap.to(bar.current, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.3 },
      });

      // ── Sarlavhalar ochilishi ──
      gsap.utils.toArray("main h2.display").forEach((h) => {
        if (h.closest(".ix-head")) return; // Index o'z animatsiyasiga ega
        gsap.fromTo(
          h,
          { clipPath: "inset(-20% -10% 100% -10%)", yPercent: 35, rotateX: -35, filter: "blur(10px)", transformOrigin: "50% 100%" },
          {
            clipPath: "inset(-20% -10% -20% -10%)",
            yPercent: 0,
            rotateX: 0,
            filter: "blur(0px)",
            duration: 1.3,
            ease: "expo.out",
            scrollTrigger: { trigger: h, start: "top 88%", toggleActions: "play none none reverse" },
          }
        );
      });

      // ── Scroll tezligi: skew + ticker ──
      const skewEls = gsap.utils.toArray("main h2.display, .band-row, .mf-text, .ct-big");
      const setters = skewEls.map((el) => gsap.quickTo(el, "skewY", { duration: 0.6, ease: "power3.out" }));
      const ticker = document.querySelector(".hero-ticker > div");
      const clamp = gsap.utils.clamp(-9, 9);
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const v = self.getVelocity();
          const skew = clamp(v / -350);
          setters.forEach((s) => s(skew));
          const anim = ticker?.getAnimations?.()[0];
          if (anim) anim.playbackRate = 1 + Math.min(Math.abs(v) / 250, 12);
        },
      });
      // Scroll to'xtaganda hammasi tekislanadi.
      let idle;
      const settle = () => {
        clearTimeout(idle);
        idle = setTimeout(() => {
          setters.forEach((s) => s(0));
          const anim = ticker?.getAnimations?.()[0];
          if (anim) gsap.to(anim, { playbackRate: 1, duration: 0.8 });
        }, 120);
      };
      window.addEventListener("scroll", settle, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", settle));
    });

    // ── Kursor va magnit (faqat sichqoncha bilan) ──
    if (!isTouch()) {
      document.documentElement.classList.add("has-fx-cursor");
      const xd = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3" });
      const yd = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3" });
      const xr = gsap.quickTo(ring.current, "x", { duration: 0.5, ease: "power3" });
      const yr = gsap.quickTo(ring.current, "y", { duration: 0.5, ease: "power3" });
      const move = (e) => {
        xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
      };
      const HOT = "a, button, [role='button'], input, textarea, select, label, .wk-card, .ix-card";
      const over = (e) => {
        const hot = e.target.closest?.(HOT);
        ring.current.classList.toggle("is-hot", !!hot);
        dot.current.classList.toggle("is-hot", !!hot);
      };
      const down = () => gsap.to(ring.current, { scale: 0.7, duration: 0.2 });
      const up = () => gsap.to(ring.current, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" });
      const leave = () => gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.3 });
      const enter = () => gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.3 });
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerover", over, { passive: true });
      window.addEventListener("pointerdown", down);
      window.addEventListener("pointerup", up);
      document.addEventListener("pointerleave", leave);
      document.addEventListener("pointerenter", enter);
      cleanups.push(() => {
        document.documentElement.classList.remove("has-fx-cursor");
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerover", over);
        window.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", up);
        document.removeEventListener("pointerleave", leave);
        document.removeEventListener("pointerenter", enter);
      });

      // Magnit: element kursorga tortiladi, qo'yib yuborilganda prujina bilan qaytadi.
      const magnets = document.querySelectorAll(".btn, .nav-links a, .ft-top, .ct-links a");
      magnets.forEach((el) => {
        const strength = el.classList.contains("btn") ? 0.4 : 0.25;
        const mx = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
        const my = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
        const onMove = (e) => {
          const r = el.getBoundingClientRect();
          mx((e.clientX - (r.left + r.width / 2)) * strength);
          my((e.clientY - (r.top + r.height / 2)) * strength);
        };
        const onLeave = () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" });
        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
        });
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  return (
    <>
      <div className="fx-progress" ref={bar} aria-hidden="true" />
      <div className="fx-dot" ref={dot} aria-hidden="true" />
      <div className="fx-ring" ref={ring} aria-hidden="true" />
    </>
  );
}
