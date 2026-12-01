(() => {
  "use strict";

  // Footer year
  const yearEl = document.getElementById("ano");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile nav toggle
  const toggle = document.querySelector(".nav-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  if (toggle && mobileNav) {
    const closeNav = () => {
      toggle.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    };

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      mobileNav.hidden = isOpen;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNav();
    });
  }

  // FAQ: keep only one panel open at a time on desktop-style single-focus reading
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  // Scroll reveal: fade+rise sections into view once. Elements are visible
  // by default (see styles.css) — this only ever ADDS a temporary hidden
  // state right before observing, and a hard timeout guarantees everything
  // ends up visible regardless of what happens with the observer. A broken
  // or missing reveal effect should never mean broken or missing content.
  try {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealEls = document.querySelectorAll(".reveal");

    if (revealEls.length && !prefersReducedMotion && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.remove("pre-reveal");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
      );

      revealEls.forEach((el) => {
        el.classList.add("pre-reveal");
        observer.observe(el);
      });

      // Safety net: no matter what goes wrong with the observer, nothing
      // stays hidden past this point.
      window.setTimeout(() => {
        revealEls.forEach((el) => el.classList.remove("pre-reveal"));
        observer.disconnect();
      }, 4000);
    }
  } catch (err) {
    document.querySelectorAll(".pre-reveal").forEach((el) => el.classList.remove("pre-reveal"));
  }
})();
