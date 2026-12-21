/* Portfolio site behaviour: config-driven links, mobile nav, scroll reveal. */
(function () {
  "use strict";

  /* Old single-page hashes still land on the right page. */
  var legacyPages = {
    services: "services.html",
    demos: "demos.html",
    founder: "about.html",
    industries: "industries.html",
    contact: "contact.html",
    "website-to-app": "services.html#website-to-app",
    "business-websites": "services.html#business-websites"
  };
  var hashKey = (window.location.hash || "").replace(/^#/, "");
  var pathName = window.location.pathname || "";
  var onHome = /\/index\.html$/.test(pathName) || /\/$/.test(pathName);
  if (onHome && legacyPages[hashKey]) {
    window.location.replace(legacyPages[hashKey]);
    return;
  }

  var cfg = window.SITE_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function isPlaceholder(url) {
    return !url || url === "#" || url.trim() === "";
  }

  /* ---- LinkedIn links from config ---- */
  if (!isPlaceholder(cfg.LINKEDIN_URL)) {
    document.querySelectorAll('[data-config-href="LINKEDIN_URL"]').forEach(function (a) {
      a.setAttribute("href", cfg.LINKEDIN_URL);
    });
  }

  /* ---- Demo "Launch demo" buttons from config ---- */
  var demoUrls = cfg.DEMO_URLS || {};
  document.querySelectorAll("[data-demo-link]").forEach(function (a) {
    var key = a.getAttribute("data-demo-link");
    var url = demoUrls[key];
    if (isPlaceholder(url)) {
      a.setAttribute("href", "#");
      a.setAttribute("aria-disabled", "true");
      a.classList.add("is-pending");
      a.setAttribute("title", "Demo link coming soon");
      var note = document.createElement("span");
      note.className = "pending-note";
      note.textContent = "Demo link coming soon";
      a.insertAdjacentElement("afterend", note);
      a.addEventListener("click", function (e) {
        e.preventDefault();
      });
    } else {
      a.setAttribute("href", url);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
  });

  /* ---- Mobile nav ---- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function closeNav() {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      if (open) {
        closeNav();
      } else {
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close menu");
        nav.classList.add("is-open");
        document.body.classList.add("nav-open");
      }
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 960px)").addEventListener("change", closeNav);
  }

  /* ---- Header shadow on scroll ---- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Reveal on scroll ---- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el, i) {
      // small stagger for siblings in grids
      el.style.setProperty("--reveal-delay", (i % 3) * 70 + "ms");
      io.observe(el);
    });
  }

  /* ---- Footer year ---- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
