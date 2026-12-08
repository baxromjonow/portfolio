import { useRef } from "react";
import { gsap, ScrollTrigger, prefersReduced, isTouch, scrollToId, useIsoLayoutEffect } from "../lib/motion";
import { projects } from "../data/projects";

const live = projects.filter((p) => p.url).length;

function Chars({ text }) {
  return Array.from(text).map((c, i) => (
    <span className="ch" key={i}><span>{c}</span></span>
  ));
}

export default function Hero({ ready }) {
  const root = useRef(null);

  useIsoLayoutEffect(() => {
    if (!ready) return undefined;
    const reduced = prefersReduced();
    const ctx = gsap.context(() => {
      if (!reduced) {
        const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
        tl.from(".hero-l1 .ch > span", {
          yPercent: 130, rotateX: -95, rotateZ: 8,
          transformOrigin: "50% 100%", duration: 1.4, stagger: { each: 0.05, from: "start" },
        })
          .from(".hero-l2 .ch > span", {
            yPercent: -130, rotateX: 95, rotateZ: -8,
            transformOrigin: "50% 0%", duration: 1.4, stagger: { each: 0.035, from: "end" },
          }, 0.1)
          .from(".hero-photo", { clipPath: "inset(50% 50% 50% 50% round 14px)", rotate: -10, duration: 1.5, ease: "expo.out" }, 0.25)
          .from(".hero-photo img", { scale: 1.35, duration: 1.8, ease: "expo.out" }, 0.25)
          .from(".hero-grid", { autoAlpha: 0, scale: 1.3, duration: 2, ease: "expo.out" }, 0)
          .from(".hero-meta > *", { y: 60, autoAlpha: 0, stagger: 0.09, duration: 1.1 }, 0.6)
          .from(".hero-facts b", {
            textContent: 0, duration: 1.6, ease: "power2.out", snap: { textContent: 1 }, stagger: 0.15,
          }, 0.8)
          .from(".hero-ticker", { yPercent: 100, autoAlpha: 0, duration: 1 }, 0.9);

        // Harflar ustiga kelganda (telefonda — bosilganda) sakraydi.
        const letters = root.current.querySelectorAll(".hero-title .ch > span");
        const jump = (el) => {
          if (gsap.isTweening(el)) return;
          gsap.timeline()
            .to(el, { yPercent: -22, rotate: gsap.utils.random(-12, 12), scaleY: 1.12, duration: 0.25, ease: "power2.out" })
            .to(el, { yPercent: 0, rotate: 0, scaleY: 1, duration: 0.9, ease: "elastic.out(1.1, 0.3)" });
        };
        letters.forEach((el) => {
          el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && jump(el));
          el.addEventListener("pointerdown", () => {
            // Bosilgan harf va qo'shnilari to'lqin bo'lib sakraydi.
            const list = Array.from(el.closest(".hero-l1, .hero-l2").querySelectorAll(".ch > span"));
            const i = list.indexOf(el);
            list.forEach((x, j) => gsap.delayedCall(Math.abs(j - i) * 0.05, () => jump(x)));
          });
        });

        // Portret 3D buriladi: kompyuterda sichqonchaga, telefonda barmoq va
        // giroskopga qarab. Nur — tayyor gradient, faqat transform bilan suriladi.
        const photo = root.current.querySelector(".hero-photo");
        const glare = root.current.querySelector(".hero-glare");
        const rx = gsap.quickTo(photo, "rotationX", { duration: 0.8, ease: "power3" });
        const ry = gsap.quickTo(photo, "rotationY", { duration: 0.8, ease: "power3" });
        const gx = gsap.quickTo(glare, "xPercent", { duration: 0.8, ease: "power3" });
        const gy = gsap.quickTo(glare, "yPercent", { duration: 0.8, ease: "power3" });
        const l1 = gsap.quickTo(".hero-l1", "x", { duration: 1.2, ease: "power3" });
        const l2 = gsap.quickTo(".hero-l2", "x", { duration: 1.2, ease: "power3" });
        const tilt = (nx, ny) => {
          rx(ny * -22);
          ry(nx * 26);
          gx(nx * 50);
          gy(ny * 50);
          l1(nx * -40);
          l2(nx * 40);
        };
        if (!isTouch()) {
          root.current.addEventListener("pointermove", (e) => {
            tilt(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
          });
        } else {
          // Telefonda: barmoq harakati + yengil "nafas olish" aylanishi.
          const breathe = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: 2.6 } })
            .to(photo, { rotationY: 10, rotationX: -4 })
            .to(photo, { rotationY: -10, rotationX: 4 });
          const onTouch = (e) => {
            const t = e.touches[0];
            if (!t) return;
            breathe.pause();
            tilt(t.clientX / window.innerWidth - 0.5, t.clientY / window.innerHeight - 0.5);
          };
          const onEnd = () => {
            tilt(0, 0);
            gsap.delayedCall(1, () => breathe.resume());
          };
          root.current.addEventListener("touchmove", onTouch, { passive: true });
          root.current.addEventListener("touchstart", onTouch, { passive: true });
          root.current.addEventListener("touchend", onEnd, { passive: true });
          // Android: giroskop ruxsatsiz ishlaydi (iOS ruxsat so'raydi — u yerda o'tkazamiz).
          if (typeof window.DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") {
            let gotGyro = false;
            const onTiltDevice = (e) => {
              if (e.gamma == null) return;
              if (!gotGyro) { gotGyro = true; breathe.pause(); }
              tilt(gsap.utils.clamp(-0.5, 0.5, e.gamma / 50), gsap.utils.clamp(-0.5, 0.5, (e.beta - 45) / 60));
            };
            window.addEventListener("deviceorientation", onTiltDevice, { passive: true });
          }
        }
      }

      // Scroll: ism ikki tomonga tarqaladi, portret yaqinlashadi.
      if (!reduced) {
        const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
        gsap.to(".hero-l1", { xPercent: -18, ease: "none", scrollTrigger: st });
        gsap.to(".hero-l2", { xPercent: 14, ease: "none", scrollTrigger: st });
        gsap.to(".hero-photo", { yPercent: 18, scale: 1.08, ease: "none", scrollTrigger: st });
        gsap.to(".hero-color", { opacity: 1, ease: "none", scrollTrigger: { ...st, end: "40% top" } });
        gsap.to(".hero-meta", { autoAlpha: 0, y: -40, ease: "none", scrollTrigger: { ...st, end: "45% top" } });
      }
      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, [ready]);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero-grid" aria-hidden="true" />
      <h1 className="hero-title">
        <span className="sr-only">Baxromjonov Asadbek — Frontend developer va IT instructor</span>
        <span className="hero-l1" aria-hidden="true"><Chars text="ASADBEK" /></span>
        <span className="hero-photo" aria-hidden="true">
          <img src="/img/asadbek-hero.webp" alt="" width="672" height="896" fetchpriority="high" />
          <img className="hero-color" src="/img/asadbek-hero.webp" alt="" width="672" height="896" />
          <span className="hero-glare" />
        </span>
        <span className="hero-l2" aria-hidden="true"><Chars text="BAXROMJONOV" /></span>
      </h1>

      <div className="hero-meta">
        <p className="hero-lead">
          Frontend developer va IT ustoz. Darsda o‘rgataman, kechqurun esa o‘quvchilar va markaz uchun
          platformalar quraman: <em>darslikdan serverdagi deploygacha.</em>
        </p>
        <div className="hero-facts">
          <div><b>{projects.length}</b><span>loyiha</span></div>
          <div><b>{live}</b><span>jonli manzil</span></div>
          <div><b>1</b><span>o‘z serverim</span></div>
        </div>
        <div className="hero-cta">
          <a href="#works" className="btn btn-light" onClick={(e) => { e.preventDefault(); scrollToId("works"); }}>
            Ishlarni ko‘rish <span aria-hidden="true">↓</span>
          </a>
          <a href="#contact" className="btn btn-ghost" onClick={(e) => { e.preventDefault(); scrollToId("contact"); }}>
            Menga yozish
          </a>
        </div>
      </div>

      <div className="hero-ticker" aria-hidden="true">
        <div>
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              React · Vite · GSAP · Node.js · Next.js · PostgreSQL · Docker · Nginx · Cloudflare Tunnel · Telegram Bots · Figma ·&nbsp;
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
