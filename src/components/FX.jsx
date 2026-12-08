import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced, isTouch } from "../lib/motion";

// Butun sayt bo'ylab ishlaydigan effektlar. Hammasi faqat transform va
// opacity bilan ishlaydi (filter/blur/clip-path yo'q) — scroll silliq qoladi.
// • tepada scroll progress chizig'i
// • kompyuterda: o'z kursor + magnit tugmalar
// • telefonda: bosilgan joydan to'lqin (ripple) + tugma/kartalar siqilishi
// • scroll tezligiga qarab sarlavhalar egiladi, hero ticker tezlashadi
// • bo'lim sarlavhalari 3D burilib ochiladi
export default function FX() {
  const bar = useRef(null);
  const dot = useRef(null);
  const ring = useRef(null);
  const ripples = useRef(null);

  useEffect(() => {
    if (prefersReduced()) return undefined;
    const cleanups = [];
    const on = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    };

    const ctx = gsap.context(() => {
      // ── Progress (scaleX — kompozitorda) ──
      gsap.to(bar.current, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      });

      // ── Sarlavhalar ochilishi ──
      const heads = gsap.utils.toArray("main h2.display").filter((h) => !h.closest(".ix-head"));
      heads.forEach((h) => {
        gsap.fromTo(
          h,
          { yPercent: 45, rotateX: -50, autoAlpha: 0, transformPerspective: 900, transformOrigin: "50% 100%" },
          {
            yPercent: 0,
            rotateX: 0,
            autoAlpha: 1,
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: { trigger: h, start: "top 90%", toggleActions: "play none none reverse" },
          }
        );
      });

      // ── Scroll tezligi: skew + ticker ──
      // Faqat sarlavhalar egiladi; qiymat bitta ticker ichida, kadrda bir marta yoziladi.
      const setters = heads.map((el) => gsap.quickSetter(el, "skewY", "deg"));
      const ticker = document.querySelector(".hero-ticker > div");
      const tickAnim = () => ticker?.getAnimations?.()[0];
      const clamp = gsap.utils.clamp(-7, 7);
      let target = 0;
      let current = 0;
      const st = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          target = clamp(self.getVelocity() / -400);
        },
      });
      const loop = () => {
        target *= 0.9; // scroll to'xtasa o'zi so'nadi
        const next = current + (target - current) * 0.15;
        if (Math.abs(next - current) < 0.01 && Math.abs(next) < 0.01) {
          if (current !== 0) {
            current = 0;
            setters.forEach((s) => s(0));
            const a = tickAnim();
            if (a) a.playbackRate = 1;
          }
          return;
        }
        current = next;
        setters.forEach((s) => s(current));
        const a = tickAnim();
        if (a) a.playbackRate = 1 + Math.min(Math.abs(current) * 1.6, 10);
      };
      gsap.ticker.add(loop);
      cleanups.push(() => {
        gsap.ticker.remove(loop);
        st.kill();
      });
    });

    if (!isTouch()) {
      // ── Kursor ──
      document.documentElement.classList.add("has-fx-cursor");
      const xd = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3" });
      const yd = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3" });
      const xr = gsap.quickTo(ring.current, "x", { duration: 0.5, ease: "power3" });
      const yr = gsap.quickTo(ring.current, "y", { duration: 0.5, ease: "power3" });
      const HOT = "a, button, [role='button'], input, textarea, select, label, .wk-card, .ix-card";
      let hot = false;
      on(window, "pointermove", (e) => {
        xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
      }, { passive: true });
      on(window, "pointerover", (e) => {
        const h = !!e.target.closest?.(HOT);
        if (h === hot) return;
        hot = h;
        gsap.to(ring.current, { scale: h ? 1.9 : 1, backgroundColor: h ? "rgba(255,255,255,1)" : "rgba(255,255,255,0)", duration: 0.35, ease: "power3.out" });
        gsap.to(dot.current, { scale: h ? 0 : 1, duration: 0.25 });
      }, { passive: true });
      on(window, "pointerdown", () => gsap.to(ring.current, { scale: hot ? 1.5 : 0.7, duration: 0.2 }));
      on(window, "pointerup", () => gsap.to(ring.current, { scale: hot ? 1.9 : 1, duration: 0.6, ease: "elastic.out(1, 0.4)" }));
      on(document, "pointerleave", () => gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.3 }));
      on(document, "pointerenter", () => gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.3 }));
      cleanups.push(() => document.documentElement.classList.remove("has-fx-cursor"));

      // ── Magnit tugmalar (o'lcham faqat kirishda o'qiladi) ──
      document.querySelectorAll(".btn, .nav-links a, .ft-top, .ct-links a").forEach((el) => {
        const k = el.classList.contains("btn") ? 0.4 : 0.25;
        const mx = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
        const my = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
        let r = null;
        on(el, "pointerenter", () => { r = el.getBoundingClientRect(); });
        on(el, "pointermove", (e) => {
          if (!r) r = el.getBoundingClientRect();
          mx((e.clientX - (r.left + r.width / 2)) * k);
          my((e.clientY - (r.top + r.height / 2)) * k);
        });
        on(el, "pointerleave", () => {
          r = null;
          gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" });
        });
      });
    } else {
      // ── Telefon: bosilgan joydan to'lqin ──
      const layer = ripples.current;
      on(window, "pointerdown", (e) => {
        if (e.pointerType === "mouse") return;
        const el = document.createElement("i");
        el.className = "fx-ripple";
        layer.appendChild(el);
        gsap.set(el, { x: e.clientX, y: e.clientY, xPercent: -50, yPercent: -50, scale: 0.2, opacity: 0.9 });
        gsap.to(el, { scale: 3.2, opacity: 0, duration: 0.7, ease: "power2.out", onComplete: () => el.remove() });
      }, { passive: true });

      // ── Tugma va kartalar bosilganda siqilib, prujina bilan qaytadi ──
      const PRESS = ".btn, .nav-links a, .ix-card, .ct-links a, .ab-teach span, .ix-filters button, .ft-top";
      let pressed = null;
      on(document, "pointerdown", (e) => {
        if (e.pointerType === "mouse") return;
        pressed = e.target.closest?.(PRESS);
        if (pressed) gsap.to(pressed, { scale: 0.93, duration: 0.15, ease: "power2.out", overwrite: "auto" });
      }, { passive: true });
      const release = () => {
        if (!pressed) return;
        gsap.to(pressed, { scale: 1, duration: 0.7, ease: "elastic.out(1.2, 0.35)", overwrite: "auto" });
        pressed = null;
      };
      on(document, "pointerup", release, { passive: true });
      on(document, "pointercancel", release, { passive: true });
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
      <div className="fx-ripples" ref={ripples} aria-hidden="true" />
    </>
  );
}
