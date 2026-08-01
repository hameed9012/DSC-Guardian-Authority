"use client";

import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { LINKS } from "@/lib/links";

type FooterLink = { name: string; href: string; badge?: string; external?: boolean };

const footerLinks: Record<string, FooterLink[]> = {
  Services: [
    { name: "Private Security", href: "#features" },
    { name: "How we operate", href: "#how-it-works" },
    { name: "Protection tiers", href: "#pricing" },
    { name: "Divisions", href: "#infra" },
  ],
  Company: [
    { name: "Discretion", href: "#security" },
    { name: "Client word", href: "#testimonials" },
    { name: "Presence", href: "#integrations" },
    { name: "Careers", href: "#developers", badge: "Hiring" },
  ],
  "Get in touch": [
    { name: "Request Protection", href: LINKS.securityRequestForm, external: true },
    { name: "Contact us", href: LINKS.contactForm, external: true },
    { name: "Apply", href: LINKS.discord, external: true },
    { name: "Personnel Portal", href: "/portal" },
  ],
  Community: [
    { name: "Discord", href: LINKS.discord, external: true },
    { name: "PARP™", href: LINKS.parp, external: true },
    { name: "Image credits", href: LINKS.sunsetCredit, external: true },
  ],
};

const socialLinks = [
  { name: "Discord", href: LINKS.discord },
  { name: "PARP™", href: LINKS.parp },
  { name: "Contact", href: LINKS.contactForm },
];

function AnimatedWaveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);

    const animate = () => {
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(100, 200, 150, 0.3)";
      ctx.lineWidth = 1;

      for (let wave = 0; wave < 3; wave++) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 5) {
          const y =
            height * 0.5 +
            Math.sin(x * 0.01 + time + wave * 0.5) * 30 +
            Math.sin(x * 0.02 + time * 1.5 + wave) * 20;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      time += 0.02;
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full" />;
}

export function FooterSection() {
  return (
    <footer className="relative bg-black">
      {/* Panoramic banner image */}
      <div className="relative w-full h-[340px] md:h-[420px] overflow-hidden">
        <img
          src="/images/52454b9db9c151bcf10ab61932d504fcb8c74011_2_690x468.jpeg"
          alt="Morning sunset showcase by mvdrer"
          className="w-full h-full object-cover object-center"
        />
        {/* Gradient fade to black at bottom */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black" />
        {/* Subtle dark vignette on sides */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40" />
      </div>

      {/* Footer content — black background, white text */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Main Footer */}
        <div className="py-16 lg:py-20">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-12 lg:gap-8">
            {/* Brand Column */}
            <div className="col-span-2">
              <a href="#" className="inline-flex items-center gap-2 mb-6">
                <span className="text-2xl font-display text-white">TRIDENT SECURITY</span>
                <span className="text-xs text-[#f59e0b]/80 font-mono">TS.</span>
              </a>

              <p className="text-white/50 leading-relaxed mb-8 max-w-xs text-sm">
                Tactical private security, investigation, and protective services. Discreet, professional, always eyes-on.
                <span className="block mt-3 text-white/30">A DeadScope Corporation company.</span>
              </p>

              {/* Social Links */}
              <div className="flex gap-6">
                {socialLinks.map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-white/40 hover:text-white transition-colors flex items-center gap-1 group"
                  >
                    {link.name}
                    <ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </a>
                ))}
              </div>
            </div>

            {/* Link Columns */}
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h3 className="text-sm font-medium text-white mb-6">{title}</h3>
                <ul className="space-y-4">
                  {links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.href}
                        {...(link.external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="text-sm text-white/40 hover:text-white transition-colors inline-flex items-center gap-2"
                      >
                        {link.name}
                        {link.badge && (
                          <span className="text-xs px-2 py-0.5 bg-white text-black rounded-full">
                            {link.badge}
                          </span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="py-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-sm text-white/30">
              &copy; 2026 Trident Security &mdash; a DeadScope Corporation company. All rights reserved.
            </p>
            <p className="text-xs text-white/20">
              Sunset imagery by{" "}
              <a
                href={LINKS.sunsetCredit}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/40 transition-colors"
              >
                mvdrer
              </a>
              , via the Roblox Developer Forum.
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm text-white/30">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
              All units operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
