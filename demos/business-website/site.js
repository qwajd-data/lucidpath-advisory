/* Clearwater Tax & Advisory — shared navigation and office Q&A */
(function () {
  "use strict";

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var backdrop = document.querySelector(".nav-backdrop");
  var mobileNav = window.matchMedia("(max-width: 900px)");
  var lastNavFocus = null;

  function navFocusable() {
    if (!toggle || !nav) return [];
    return [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll("a[href], button:not([disabled])")));
  }

  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    if (backdrop) {
      backdrop.classList.toggle("is-open", open);
      backdrop.hidden = !open;
    }
    document.body.classList.toggle("nav-open", open);
    if (mobileNav.matches && !open) nav.setAttribute("inert", "");
    else nav.removeAttribute("inert");
    if (open) {
      var header = document.querySelector(".site-header");
      var top = header ? Math.ceil(header.getBoundingClientRect().bottom) + 12 : 96;
      nav.style.paddingTop = top + "px";
      lastNavFocus = document.activeElement;
      var first = nav.querySelector("a[href]");
      if (first) first.focus();
    } else if (lastNavFocus && typeof lastNavFocus.focus === "function") {
      lastNavFocus.focus();
    }
  }

  if (toggle && nav) {
    if (mobileNav.matches) nav.setAttribute("inert", "");
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });
    if (backdrop) backdrop.addEventListener("click", function () { setNav(false); });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNav(false);
    });
    document.addEventListener("keydown", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        setNav(false);
        return;
      }
      if (event.key !== "Tab") return;
      var nodes = navFocusable();
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    mobileNav.addEventListener("change", function () {
      setNav(false);
      if (mobileNav.matches) nav.setAttribute("inert", "");
      else nav.removeAttribute("inert");
    });
  }

  var skip = document.querySelector(".skip-link");
  var main = document.getElementById("main");
  if (skip && main) {
    skip.addEventListener("click", function () {
      window.setTimeout(function () { main.focus(); }, 0);
    });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  var FACTS = {
    hours: "The office is open Monday through Thursday, 8:30 a.m. to 5:30 p.m., and Friday, 8:30 a.m. to 3:00 p.m. Central Time. We are closed Saturday and Sunday.",
    areas: "We work with households and owner-operated businesses across Greater Houston, including Montrose, the Heights, West University, Bellaire, Sugar Land, Katy, and The Woodlands. Meetings can be in the office or by video.",
    services: "Clearwater prepares individual and business tax returns, keeps monthly books, plans estimated payments, and helps with IRS or Texas notices. Start with a consult if you are unsure which engagement fits.",
    book: "You can request a consult on the Book page. Pick a weekday, choose a time, and share a phone number. The office confirms the visit by phone or email. Same-week openings are often available outside peak filing weeks.",
    address: "The sample office is at 1840 Clearwater Court, Suite 410, Houston, TX 77019. Street parking is on Clearwater Court, and the garage entrance is on the west side of the building.",
    contact: "Call (713) 555-0184 or write to hello@clearwatertax.example. For a scheduled conversation, use the Book page.",
    docs: "Bring photo ID, last year’s return if you have it, W-2s and 1099s, and a list of estimated payments already made. Business clients should also bring a year-to-date profit and loss and bank statements.",
    real: "Clearwater Tax & Advisory is a fictional firm. This website is a sample, and the address, phone number, and staff names are synthetic."
  };

  function answer(question) {
    var q = String(question || "").toLowerCase();
    if (!q.trim()) return "Ask about hours, services, service areas, documents, or booking a consult.";
    if (/real|fictional|sample|fake|demo/.test(q)) return FACTS.real;
    if (/hour|open|close|weekend|saturday|sunday|friday/.test(q)) return FACTS.hours;
    if (/area|houston|montrose|height|bellaire|katy|woodland|sugar|where do you|serve/.test(q)) return FACTS.areas;
    if (/address|park|suite|located|office|direction/.test(q)) return FACTS.address;
    if (/book|appoint|consult|schedul|slot|visit|calendar/.test(q)) return FACTS.book;
    if (/document|bring|w-2|1099|paperwork|need to/.test(q)) return FACTS.docs;
    if (/phone|email|call|contact|reach/.test(q)) return FACTS.contact;
    if (/service|tax|bookkeep|return|irs|notice|estimate|payroll|entity|llc|s-corp|individual|business/.test(q)) return FACTS.services;
    if (/price|cost|fee|how much|quote|estimate/.test(q)) {
      return "Fee ranges depend on the engagement. The Book page has an instant estimate for individual returns, business returns, monthly books, and planning sessions. A consult confirms the scope before any work begins.";
    }
    return "I can help with hours, services, Greater Houston service areas, documents to bring, and how to book a consult. For a specific tax question, request a consult so a preparer can look at your facts.";
  }

  function mountAssistant() {
    if (document.querySelector(".qa-launch")) return;

    var launch = document.createElement("button");
    launch.type = "button";
    launch.className = "qa-launch";
    launch.setAttribute("aria-expanded", "false");
    launch.setAttribute("aria-controls", "qa-panel");
    launch.innerHTML = "<span aria-hidden='true'>Ask</span><span>Office Q&amp;A</span>";

    var panel = document.createElement("section");
    panel.className = "qa-panel";
    panel.id = "qa-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "qa-title");
    panel.hidden = true;
    panel.innerHTML =
      "<div class='qa-head'>" +
        "<div><h2 id='qa-title'>Ask the office</h2><p>Hours, services, areas, and scheduling.</p></div>" +
        "<button type='button' class='qa-close' aria-label='Close assistant'>×</button>" +
      "</div>" +
      "<div class='qa-log' id='qa-log' role='log' aria-live='polite' aria-relevant='additions'></div>" +
      "<div class='qa-suggest'>" +
        "<button type='button' data-q='What are your hours?'>Hours</button>" +
        "<button type='button' data-q='What services do you offer?'>Services</button>" +
        "<button type='button' data-q='Which areas do you serve?'>Service areas</button>" +
        "<button type='button' data-q='How do I book a consult?'>Booking</button>" +
      "</div>" +
      "<form class='qa-form' id='qa-form'>" +
        "<label class='sr-only' for='qa-input'>Ask a question</label>" +
        "<input id='qa-input' name='q' autocomplete='off' placeholder='Ask about hours or booking'>" +
        "<button type='submit'>Send</button>" +
      "</form>";

    document.body.appendChild(launch);
    document.body.appendChild(panel);

    var log = panel.querySelector("#qa-log");
    var form = panel.querySelector("#qa-form");
    var input = panel.querySelector("#qa-input");
    var lastFocus = null;

    function add(text, who) {
      var msg = document.createElement("p");
      msg.className = "qa-msg " + who;
      msg.textContent = text;
      log.appendChild(msg);
      log.scrollTop = log.scrollHeight;
    }

    function focusable() {
      return Array.prototype.slice.call(
        panel.querySelectorAll("button, input, [href], textarea, select")
      ).filter(function (el) { return !el.disabled; });
    }

    function setOpen(open) {
      panel.classList.toggle("is-open", open);
      panel.hidden = !open;
      launch.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        lastFocus = document.activeElement;
        if (!log.childElementCount) {
          add("Hi — I can answer from the office notes: hours, services, service areas, documents, and booking.", "bot");
        }
        input.focus();
      } else if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      } else {
        launch.focus();
      }
    }

    function ask(text) {
      var q = String(text || "").trim();
      if (!q) return;
      add(q, "user");
      add(answer(q), "bot");
    }

    launch.addEventListener("click", function () {
      setOpen(!panel.classList.contains("is-open"));
    });
    panel.querySelector(".qa-close").addEventListener("click", function () { setOpen(false); });
    panel.querySelector(".qa-suggest").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-q]");
      if (btn) ask(btn.getAttribute("data-q"));
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      ask(input.value);
      input.value = "";
    });
    document.addEventListener("keydown", function (event) {
      if (!panel.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      var nodes = focusable();
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  mountAssistant();
})();
