/* Business Websites demo. Fictional Westheimer Climate Co. Synthetic data only. */
(function () {
  "use strict";
  var D = window.LPDemo;
  var state = { page: "home", viewport: "desktop", events: [] };

  var PAGES = {
    starter: ["home", "services", "about", "contact"],
    standard: ["home", "services", "repair", "install", "about", "areas", "reviews", "faq", "book", "contact"],
    pro: ["home", "services", "repair", "install", "about", "areas", "reviews", "faq", "book", "tools", "contact"]
  };

  function logEvent(text) {
    state.events.unshift(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + " · " + text);
    state.events = state.events.slice(0, 10);
    var list = D.$("#event-feed");
    if (!list) return;
    list.replaceChildren();
    state.events.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
  }

  function nav(tier) {
    var pages = PAGES[tier] || PAGES.starter;
    if (pages.indexOf(state.page) === -1) state.page = "home";
    var labels = {
      home: "Home", services: "Services", about: "About", contact: "Contact",
      repair: "Repair", install: "Install", areas: "Areas", book: "Book",
      reviews: "Reviews", faq: "FAQ", tools: "Quote tools"
    };
    var html = "<strong>Westheimer Climate</strong>";
    D.$("#site-nav-mini").setAttribute("aria-label", "Sample site");
    pages.forEach(function (page) {
      html += '<button type="button" data-site-page="' + page + '"' + (page === state.page ? ' aria-current="page"' : "") + ">" + labels[page] + "</button>";
    });
    D.$("#site-nav-mini").innerHTML = html;
  }

  function pageHtml(tier) {
    var quote = '<form id="quote-form" class="field-grid"><div class="demo-field"><label for="q-name">Name <span class="req">Required</span></label><input id="q-name" name="name" autocomplete="name" required aria-required="true"></div><div class="demo-field"><label for="q-need">What do you need?</label><select id="q-need"><option>AC repair</option><option>Heating check</option><option>New system consult</option></select></div><button class="btn btn-primary btn-sm" type="submit">Send sample quote request</button><p id="quote-done" hidden role="status">Sample request saved in this browser. The company is fictional.</p></form>';
    if (state.page === "home") {
      return "<h2>Same-week heating and cooling in Houston</h2><p>Westheimer Climate Co. is a fictional shop used for this sample site.</p><div class=\"site-cards\"><button type=\"button\" data-site-page=\"services\">See services</button><button type=\"button\" data-site-page=\"contact\">Request a quote</button></div>";
    }
    if (state.page === "services") {
      var extra = tier === "starter" ? "" : '<button type="button" data-site-page="repair">Repair details</button><button type="button" data-site-page="install">Install details</button>';
      return "<h2>Services</h2><p>Repair, seasonal checks, and replacement consults.</p><div class=\"site-cards\"><article>AC repair</article><article>Heating checks</article>" + extra + "</div>";
    }
    if (state.page === "repair") return "<h2>Repair</h2><p>Sample page for no-cool calls, frozen coils, and thermostat faults. A technician window is confirmed after intake.</p>";
    if (state.page === "install") return "<h2>Install</h2><p>Sample page for replacement consults. Load notes stay on the intake form.</p>";
    if (state.page === "about") return "<h2>About the shop</h2><p>A fictional neighborhood HVAC team used only in this demo. No real license or address is claimed.</p>";
    if (state.page === "areas") return "<h2>Service areas</h2><p>Sample coverage: Montrose, Heights, and West University. These neighborhoods are named only as demo geography.</p>";
    if (state.page === "reviews") return "<h2>Reviews</h2><p>Sample comments from fictional customers. These notes stay in the demo.</p>";
    if (state.page === "faq") return "<h2>FAQ</h2><p>Sample answers about visit windows, seasonal checks, and what to send before a consult.</p>";
    if (state.page === "tools") return "<h2>Interactive quote tools</h2><p>Use the calculator beside the preview to estimate sample weekly jobs. Figures stay in this browser.</p>";
    if (state.page === "book") {
      return "<h2>Book a visit</h2><p>Intake stays in this browser.</p><form id=\"book-form\" class=\"field-grid\"><div class=\"demo-field\"><label for=\"b-day\">Day</label><select id=\"b-day\"><option>Thursday</option><option>Friday</option><option>Saturday</option></select></div><div class=\"demo-field\"><label for=\"b-window\">Window</label><select id=\"b-window\"><option>Morning</option><option>Afternoon</option></select></div><button class=\"btn btn-primary btn-sm\" type=\"submit\">Save sample booking</button><p id=\"book-done\" hidden role=\"status\">Sample booking saved." + (tier === "pro" ? " Calendar and CRM sync is shown beside the preview." : "") + "</p></form>";
    }
    return "<h2>Contact and quote</h2><p>Tell the sample shop what failed.</p>" + quote;
  }

  function render(tier) {
    nav(tier);
    var html = pageHtml(tier);
    if (tier === "pro") {
      html += '<div class="qa-widget"><strong>Ask the site</strong><p id="site-qa" aria-live="polite">Ask about hours or a repair visit.</p><label class="sr-only" for="site-qa-input">Ask the sample site</label><input id="site-qa-input" placeholder="Ask a question"></div>';
    }
    D.$("#site-page").innerHTML = html;
    D.$("#browser-url").textContent = "westheimer-climate.example/" + (state.page === "home" ? "" : state.page);
    D.$("#seo-title").textContent = "Westheimer Climate Co. · " + state.page;
    D.$("#seo-desc").textContent = "Sample local page for a fictional Houston HVAC shop. " + state.page + ".";
  }

  function updateCalc() {
    var calls = Number(D.$("#calc-calls").value);
    var close = Number(D.$("#calc-close").value);
    D.$("#calc-calls-val").textContent = String(calls);
    D.$("#calc-close-val").textContent = close + "%";
    var jobs = Math.round(calls * (close / 100));
    D.$("#calc-out").textContent = "At " + calls + " weekly inquiries and a " + close + "% sample close rate, the shop would book about " + jobs + " jobs. These figures are synthetic.";
  }

  function onTier(tier) {
    render(tier);
    if (tier === "pro") updateCalc();
  }

  function init() {
    var tiers = D.initTiers({
      packages: {
        starter: {
          timeline: "Starter · delivered in about 1 week",
          items: [
            "Modern 1–5 page mobile-friendly site with a contact or quote form and basic SEO",
            "Can be built from an Instagram, Facebook, or LinkedIn page, with a mockup shown first",
            "You own the site, domain, and hosting accounts"
          ]
        },
        standard: {
          timeline: "Standard · delivered in 1–2 weeks",
          items: [
            "6–10 page custom site",
            "Online booking or intake forms",
            "Analytics and local SEO setup"
          ]
        },
        pro: {
          timeline: "Pro · delivered in about 2 weeks",
          items: [
            "Full custom site with a built-in AI Q&A assistant",
            "Calendar or CRM integration",
            "Interactive quote or client tools"
          ]
        }
      },
      unlock: {
        starter: "This sample is a four-page site with a quote form and basic SEO.",
        standard: "This sample opens a ten-page site with booking, analytics, and local SEO.",
        pro: "This sample adds the on-site assistant, calendar and CRM preview, and quote tools."
      },
      onChange: onTier
    });

    D.$("#site-nav-mini").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-site-page]");
      if (!btn) return;
      state.page = btn.getAttribute("data-site-page");
      logEvent("Opened " + state.page);
      render(tiers.get());
    });
    D.$("#site-page").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-site-page]");
      if (!btn) return;
      state.page = btn.getAttribute("data-site-page");
      logEvent("Clicked through to " + state.page);
      render(tiers.get());
    });
    D.$("#site-page").addEventListener("submit", function (event) {
      event.preventDefault();
      if (event.target.id === "quote-form") {
        D.$("#quote-done").hidden = false;
        logEvent("Submitted sample quote form");
      }
      if (event.target.id === "book-form") {
        D.$("#book-done").hidden = false;
        logEvent("Saved sample booking intake");
      }
    });
    D.$("#site-page").addEventListener("keydown", function (event) {
      if (event.key === "Enter" && event.target.id === "site-qa-input") {
        event.preventDefault();
        var q = event.target.value.toLowerCase();
        D.$("#site-qa").textContent = /hour|open/.test(q)
          ? "Sample hours: 7:30 AM to 6:00 PM, Monday through Saturday."
          : "The sample shop can take a repair visit or a replacement consult. Use Book or Contact.";
        logEvent("Asked the sample site assistant");
      }
    });
    D.$all("[data-viewport]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.viewport = btn.getAttribute("data-viewport");
        D.$("#browser-view").classList.toggle("is-mobile", state.viewport === "mobile");
        D.$all("[data-viewport]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        logEvent("Switched preview to " + state.viewport);
      });
    });
    ["calc-calls", "calc-close"].forEach(function (id) {
      var el = D.$("#" + id);
      if (el) el.addEventListener("input", updateCalc);
    });
    onTier(tiers.get());
  }

  init();
})();
