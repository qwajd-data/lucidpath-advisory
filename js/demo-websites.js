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
    var quote = '<form id="quote-form" class="field-grid" novalidate><div class="demo-field"><label for="q-name">Name <span class="req">Required</span></label><input id="q-name" name="name" autocomplete="name" required aria-required="true" aria-describedby="quote-error"></div><div class="demo-field"><label for="q-need">What do you need?</label><select id="q-need"><option>AC repair</option><option>Heating check</option><option>New system consult</option></select></div><button class="btn btn-primary btn-sm" type="submit">Send sample quote request</button><p class="booking-error" id="quote-error" role="status"></p><p id="quote-done" hidden role="status">Sample request saved in this browser. The company is fictional.</p></form>';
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
    if (state.page === "reviews") {
      return "<h2>Reviews</h2><p>Synthetic sample notes for this fictional shop. These are not real customer reviews.</p><div class=\"site-cards\"><article><strong>Sample note · Montrose</strong><p>The technician explained the frozen coil in plain language and left the filter size on the invoice.</p></article><article><strong>Sample note · Heights</strong><p>The visit window moved, and a same-day text made the change easy to plan around.</p></article><article><strong>Sample note · West University</strong><p>The seasonal check covered the thermostat schedule and what to watch before the next heat wave.</p></article></div>";
    }
    if (state.page === "faq") {
      return "<h2>FAQ</h2><div class=\"site-cards\"><article><strong>When can a technician come?</strong><p>Sample windows are weekday mornings or afternoons. Same-week visits depend on the intake notes.</p></article><article><strong>What should I send before a consult?</strong><p>The system age, a photo of the thermostat, and whether the issue is no-cool, no-heat, or a strange noise.</p></article><article><strong>Do you offer seasonal checks?</strong><p>Yes. The sample shop books spring cooling checks and fall heating checks.</p></article></div>";
    }
    if (state.page === "tools") {
      return "<h2>Interactive quote tools</h2><p>Move the weekly-inquiry and close-rate controls beside this preview. The estimate stays in this browser and uses synthetic figures only.</p><p id=\"tools-calc-mirror\" class=\"excerpt\"></p>";
    }
    if (state.page === "book") {
      return "<h2>Book a visit</h2><p>Intake stays in this browser.</p><form id=\"book-form\" class=\"field-grid\"><div class=\"demo-field\"><label for=\"b-day\">Day</label><select id=\"b-day\"><option>Thursday</option><option>Friday</option><option>Saturday</option></select></div><div class=\"demo-field\"><label for=\"b-window\">Window</label><select id=\"b-window\"><option>Morning</option><option>Afternoon</option></select></div><button class=\"btn btn-primary btn-sm\" type=\"submit\">Save sample booking</button><p id=\"book-done\" hidden role=\"status\"></p></form>";
    }
    return "<h2>Contact and quote</h2><p>Tell the sample shop what failed.</p>" + quote;
  }

  function render(tier) {
    nav(tier);
    var html = pageHtml(tier);
    if (tier === "pro") {
      html += '<form class="qa-widget" id="site-qa-form"><strong>Ask the site</strong><p id="site-qa" aria-live="polite">Ask about hours or a repair visit.</p><label class="sr-only" for="site-qa-input">Ask the sample site</label><div class="qa-widget-row"><input id="site-qa-input" placeholder="Ask a question"><button class="btn btn-sm" type="submit">Ask</button></div></form>';
    }
    D.$("#site-page").innerHTML = html;
    if (tier === "pro" && state.page === "tools") updateCalc();
    D.$("#browser-url").textContent = "westheimer-climate.example/" + (state.page === "home" ? "" : state.page);
    var seo = {
      home: { title: "Westheimer Climate Co. · Same-week heating and cooling in Houston", desc: "Fictional Houston HVAC shop offering same-week heating and cooling visits." },
      services: { title: "Services · Westheimer Climate Co.", desc: "Repair, seasonal checks, and replacement consults for the sample HVAC shop." },
      repair: { title: "AC repair · Westheimer Climate Co.", desc: "No-cool calls, frozen coils, and thermostat faults for the fictional shop." },
      install: { title: "System install consults · Westheimer Climate Co.", desc: "Replacement consults with load notes kept on the sample intake form." },
      about: { title: "About the shop · Westheimer Climate Co.", desc: "A fictional neighborhood HVAC team used only in this demo." },
      areas: { title: "Service areas · Westheimer Climate Co.", desc: "Sample coverage for Montrose, the Heights, and West University." },
      reviews: { title: "Sample notes · Westheimer Climate Co.", desc: "Synthetic sample notes for the fictional shop. These are not real customer reviews." },
      faq: { title: "FAQ · Westheimer Climate Co.", desc: "Sample answers about visit windows, consult prep, and seasonal checks." },
      book: { title: "Book a visit · Westheimer Climate Co.", desc: "Sample intake for a weekday or Saturday visit window." },
      tools: { title: "Quote tools · Westheimer Climate Co.", desc: "Interactive sample calculator for weekly inquiries and close rate." },
      contact: { title: "Contact and quote · Westheimer Climate Co.", desc: "Sample quote form for AC repair, heating checks, or a new system consult." }
    };
    var meta = seo[state.page] || seo.home;
    if (D.$("#seo-title")) D.$("#seo-title").textContent = meta.title;
    if (D.$("#seo-desc")) D.$("#seo-desc").textContent = meta.desc;
  }

  function updateCalc() {
    var calls = Number(D.$("#calc-calls").value);
    var close = Number(D.$("#calc-close").value);
    D.$("#calc-calls-val").textContent = String(calls);
    D.$("#calc-close-val").textContent = close + "%";
    var jobs = Math.round(calls * (close / 100));
    var text = "At " + calls + " weekly inquiries and a " + close + "% sample close rate, the shop would book about " + jobs + " jobs. These figures are synthetic.";
    D.$("#calc-out").textContent = text;
    var mirror = D.$("#tools-calc-mirror");
    if (mirror) mirror.textContent = text;
  }

  function onTier(tier) {
    render(tier);
    if (tier === "pro") updateCalc();
  }

  function init() {
    var tiers = D.initTiers({
      packages: {
        starter: {
          timeline: "Starter · delivered in 3–4 days",
          items: [
            "Modern 1–5 page mobile-friendly site with a contact or quote form and basic SEO",
            "Can be built from an Instagram, Facebook, or LinkedIn page, with a mockup shown first",
            "You own the site, domain, and hosting accounts"
          ]
        },
        standard: {
          timeline: "Standard · delivered in 4–7 days",
          items: [
            "6–10 page custom site",
            "Online booking or intake forms",
            "Analytics and local SEO setup"
          ]
        },
        pro: {
          timeline: "Pro · delivered in about 1 week",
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
        var name = (D.$("#q-name").value || "").trim();
        var err = D.$("#quote-error");
        if (name.length < 2) {
          if (err) err.textContent = "Enter a name for the sample request.";
          D.$("#q-name").setAttribute("aria-invalid", "true");
          D.$("#q-name").focus();
          return;
        }
        if (err) err.textContent = "";
        D.$("#q-name").setAttribute("aria-invalid", "false");
        var need = D.$("#q-need") ? D.$("#q-need").value : "AC repair";
        D.$("#quote-done").hidden = false;
        D.$("#quote-done").textContent = "Sample request saved for " + name + " · " + need + ". The company is fictional.";
        logEvent("Submitted sample quote form · " + need);
      }
      if (event.target.id === "site-qa-form") {
        answerSiteQuestion();
      }
      if (event.target.id === "book-form") {
        var day = D.$("#b-day") ? D.$("#b-day").value : "Thursday";
        var windowName = D.$("#b-window") ? D.$("#b-window").value : "Morning";
        D.$("#book-done").hidden = false;
        D.$("#book-done").textContent = "Sample booking saved for " + day + " " + windowName.toLowerCase() + "." + (tiers.get() === "pro" ? " Calendar and CRM sync is shown beside the preview." : "");
        logEvent("Saved sample booking · " + day + " " + windowName);
        var crm = D.$("#crm-preview");
        if (crm && tiers.get() === "pro") {
          crm.textContent = "Next sample opening: " + day + " " + windowName.toLowerCase() + " · intake tagged from the Book form.";
        }
      }
    });
    function answerSiteQuestion() {
      var input = D.$("#site-qa-input");
      var q = ((input && input.value) || "").toLowerCase();
      var reply = "The sample shop can take a repair visit or a replacement consult. Use Book or Contact.";
      if (/hour|open/.test(q)) reply = "Sample hours: 7:30 AM to 6:00 PM, Monday through Saturday.";
      else if (/area|montrose|height|university/.test(q)) reply = "Sample coverage includes Montrose, the Heights, and West University.";
      else if (/repair|frozen|coil|no-cool|thermostat|no cool/.test(q)) reply = "Repair visits cover no-cool calls, frozen coils, and thermostat faults. A technician window is confirmed after intake.";
      else if (/install|replac|new system|consult/.test(q)) reply = "Replacement consults stay on the Install page. Load notes are collected on the intake form.";
      else if (/book|visit|window|saturday|thursday|friday/.test(q)) reply = "Sample booking windows are Thursday, Friday, or Saturday, morning or afternoon. Intake stays in this browser.";
      else if (/seasonal|spring|fall|check/.test(q)) reply = "The sample shop books spring cooling checks and fall heating checks.";
      D.$("#site-qa").textContent = reply;
      logEvent("Asked the sample site assistant");
    }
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
