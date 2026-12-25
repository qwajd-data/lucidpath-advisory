/* Portfolio site behaviour: config-driven links and mobile nav. */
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
  var mobileNav = window.matchMedia("(max-width: 959.98px)");
  function navFocusable() {
    if (!toggle || !nav) return [];
    return [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll("a[href], button:not([disabled])")));
  }
  function setNavInert(closedOnMobile) {
    if (!nav) return;
    if (closedOnMobile) nav.setAttribute("inert", "");
    else nav.removeAttribute("inert");
  }
  function closeNav() {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    setNavInert(mobileNav.matches);
  }
  function openNav() {
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    nav.classList.add("is-open");
    document.body.classList.add("nav-open");
    setNavInert(false);
    var first = nav.querySelector("a[href]");
    if (first) first.focus();
  }
  if (toggle && nav) {
    setNavInert(mobileNav.matches);
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      if (open) closeNav();
      else openNav();
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        closeNav();
        toggle.focus();
        return;
      }
      if (e.key !== "Tab") return;
      var nodes = navFocusable();
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    mobileNav.addEventListener("change", function () {
      closeNav();
      setNavInert(mobileNav.matches);
    });
  }

  var skip = document.querySelector(".skip-link");
  var main = document.getElementById("main");
  if (skip && main) {
    skip.addEventListener("click", function () {
      window.setTimeout(function () { main.focus(); }, 0);
    });
  }

  /* ---- Header shadow on scroll ---- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Footer year ---- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
