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
          yPercent: 130, rotateX: -95, rotateZ: 8, filter: "blur(14px)",
          transformOrigin: "50% 100%", duration: 1.4, stagger: { each: 0.05, from: "start" },
        })
          .from(".hero-l2 .ch > span", {
            yPercent: -130, rotateX: 95, rotateZ: -8, filter: "blur(14px)",
            transformOrigin: "50% 0%", duration: 1.4, stagger: { each: 0.035, from: "end" },
          }, 0.1)
          .from(".hero-photo", { clipPath: "inset(50% 50% 50% 50% round 14px)", rotate: -10, duration: 1.5, ease: "expo.out" }, 0.25)
          .from(".hero-photo img", { scale: 1.8, rotate: 8, duration: 1.8, ease: "expo.out" }, 0.25)
          .from(".hero-grid", { autoAlpha: 0, scale: 1.3, duration: 2, ease: "expo.out" }, 0)
          .from(".hero-meta > *", { y: 60, autoAlpha: 0, filter: "blur(8px)", stagger: 0.09, duration: 1.1 }, 0.6)
          .from(".hero-facts b", {
            textContent: 0, duration: 1.6, ease: "power2.out", snap: { textContent: 1 }, stagger: 0.15,
          }, 0.8)
          .from(".hero-ticker", { yPercent: 100, autoAlpha: 0, duration: 1 }, 0.9);

        // Harflar ustiga kelganda sakraydi.
        root.current.querySelectorAll(".hero-title .ch > span").forEach((el) => {
          const jump = () => {
            if (gsap.isTweening(el)) return;
            gsap.timeline()
              .to(el, { yPercent: -22, rotate: gsap.utils.random(-12, 12), scaleY: 1.12, duration: 0.25, ease: "power2.out" })
              .to(el, { yPercent: 0, rotate: 0, scaleY: 1, duration: 0.9, ease: "elastic.out(1.1, 0.3)" });
          };
          el.addEventListener("pointerenter", jump);
        });

        // Portret sichqonchaga qarab 3D buriladi, nur effekti ergashadi.
        if (!isTouch()) {
          const photo = root.current.querySelector(".hero-photo");
          const rx = gsap.quickTo(photo, "rotationX", { duration: 0.8, ease: "power3" });
          const ry = gsap.quickTo(photo, "rotationY", { duration: 0.8, ease: "power3" });
          const l1 = gsap.quickTo(".hero-l1", "x", { duration: 1.2, ease: "power3" });
          const l2 = gsap.quickTo(".hero-l2", "x", { duration: 1.2, ease: "power3" });
          const onMove = (e) => {
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            rx(ny * -22);
            ry(nx * 26);
            l1(nx * -40);
            l2(nx * 40);
            photo.style.setProperty("--gx", `${(nx + 0.5) * 100}%`);
            photo.style.setProperty("--gy", `${(ny + 0.5) * 100}%`);
          };
          root.current.addEventListener("pointermove", onMove);
        }
      }

      // Scroll: ism ikki tomonga tarqaladi, portret yaqinlashadi.
      if (!reduced) {
        const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
        gsap.to(".hero-l1", { xPercent: -18, ease: "none", scrollTrigger: st });
        gsap.to(".hero-l2", { xPercent: 14, ease: "none", scrollTrigger: st });
        gsap.to(".hero-photo", { yPercent: 18, scale: 1.08, ease: "none", scrollTrigger: st });
        gsap.to(".hero-photo img", { filter: "grayscale(0) contrast(1.05)", ease: "none", scrollTrigger: { ...st, end: "40% top" } });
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
