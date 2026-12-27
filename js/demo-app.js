/* Website to App demo. Fictional Lumen & Leaf Studio. Synthetic data only. */
(function () {
  "use strict";
  var D = window.LPDemo;
  var state = {
    tab: "home",
    service: "Glow facial",
    day: "Thu",
    slot: "10:30 AM",
    booked: false,
    points: 180,
    redeemed: false
  };

  var TABS = {
    starter: ["home", "services", "alerts"],
    standard: ["home", "services", "book", "ask"],
    pro: ["home", "services", "book", "ask", "rewards"]
  };

  var SERVICES = {
    "Glow facial": {
      length: "50 minutes",
      detail: "A sample hydration facial. Arrive with a clean face. The studio holds one late opening on Thursday evenings."
    },
    "Restorative massage": {
      length: "60 minutes",
      detail: "A sample full-body massage in a quiet recovery room. Ask for a firmer or lighter pressure note at booking."
    },
    "Scalp ritual": {
      length: "40 minutes",
      detail: "A sample scalp treatment with a short rest afterward. This is the perk named on the rewards card at 240 points."
    }
  };

  function setPush(title, body) {
    var banner = D.$("#phone-push");
    banner.hidden = false;
    D.$("#push-title").textContent = title;
    D.$("#push-body").textContent = body;
    window.setTimeout(function () { banner.hidden = true; }, 4200);
  }

  function renderTabs(tier) {
    var tabs = TABS[tier] || TABS.starter;
    if (tabs.indexOf(state.tab) === -1) state.tab = "home";
    var bar = D.$("#phone-tabs");
    bar.replaceChildren();
    tabs.forEach(function (name) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "app-tab-" + name;
      btn.setAttribute("role", "tab");
      btn.setAttribute("data-app-tab", name);
      btn.setAttribute("aria-selected", name === state.tab ? "true" : "false");
      btn.setAttribute("aria-controls", "phone-body");
      btn.tabIndex = name === state.tab ? 0 : -1;
      btn.textContent = name.charAt(0).toUpperCase() + name.slice(1);
      bar.appendChild(btn);
    });
    renderScreen();
  }

  function renderScreen() {
    var body = D.$("#phone-body");
    body.setAttribute("role", "tabpanel");
    body.setAttribute("aria-labelledby", "app-tab-" + state.tab);
    if (state.tab === "home") {
      body.innerHTML = '<div class="app-hero"><p>Montrose · sample studio</p><h2>Lumen &amp; Leaf</h2><p>Skin, massage, and quiet recovery rooms.</p></div><div class="app-sheet"><article class="app-card"><h3>Today</h3><p>Open 9:00 AM – 7:00 PM. Walk-ins waitlisted after 4:00 PM.</p></article><article class="app-card"><h3>Member note</h3><p>This studio is fictional. The app is a browser demo.</p></article></div>';
    } else if (state.tab === "services") {
      body.innerHTML = '<div class="app-sheet"><h2 style="font-family:Fraunces,serif;padding-top:.4rem">Services</h2><p class="app-pick-note" id="svc-pick-note" role="status"></p><p class="app-pick-detail" id="svc-pick-detail"></p><button type="button" class="app-svc" data-pick="Glow facial"><strong>Glow facial</strong><span>50 minutes · sample menu</span></button><button type="button" class="app-svc" data-pick="Restorative massage"><strong>Restorative massage</strong><span>60 minutes</span></button><button type="button" class="app-svc" data-pick="Scalp ritual"><strong>Scalp ritual</strong><span>40 minutes</span></button></div>';
      markPickedService();
    } else if (state.tab === "book") {
      body.innerHTML = '<div class="app-sheet"><h2 style="font-family:Fraunces,serif">Book</h2><p style="font-size:.8rem;color:#57534e">Pick a service, day, and time. Saved on this phone only.</p><p id="svc-slots-label" style="margin-top:.6rem;font-size:.75rem;font-weight:700">Service</p><div class="slot-grid" id="svc-slots" role="group" aria-labelledby="svc-slots-label"></div><p id="day-slots-label" style="margin-top:.6rem;font-size:.75rem;font-weight:700">Day</p><div class="slot-grid" id="day-slots" role="group" aria-labelledby="day-slots-label"></div><p id="time-slots-label" style="margin-top:.6rem;font-size:.75rem;font-weight:700">Time</p><div class="slot-grid" id="time-slots" role="group" aria-labelledby="time-slots-label"></div><button type="button" class="app-btn" id="confirm-book">Confirm booking</button><p id="book-confirm" role="status" style="margin-top:.5rem;font-size:.8rem"></p></div>';
      fillSlots();
      if (state.booked) {
        D.$("#book-confirm").textContent = "Saved: " + state.service + " · " + state.day + " · " + state.slot + ". " + (SERVICES[state.service] ? SERVICES[state.service].detail : "") + " Nothing was sent to a server.";
      }
    } else if (state.tab === "ask") {
      body.innerHTML = '<div class="app-sheet"><h2 style="font-family:Fraunces,serif">Concierge</h2><p style="font-size:.8rem;color:#57534e">Answers from the sample studio notes.</p><div class="slot-grid"><button type="button" data-ask="hours">Hours</button><button type="button" data-ask="parking">Parking</button><button type="button" data-ask="cancel">Cancel</button></div><p id="ask-answer" style="margin-top:.7rem;font-size:.82rem;color:#44403c">Ask a sample question.</p></div>';
    } else if (state.tab === "rewards") {
      var canRedeem = state.points >= 80;
      body.innerHTML = '<div class="app-sheet"><h2 style="font-family:Fraunces,serif">Rewards</h2><p style="font-size:.8rem">Sample wallet · ' + state.points + ' points</p><div class="loyalty-bar" aria-hidden="true"><span style="width:' + Math.min(100, state.points / 3) + '%"></span></div><article class="app-card"><h3>Next perk</h3><p>Complimentary scalp add-on at 240 points.</p></article><button type="button" class="app-btn" id="redeem-btn"' + (canRedeem ? "" : " disabled") + ">" + (canRedeem ? "Redeem 80 points" : "Need 80 points to redeem") + "</button><p id=\"redeem-note\" role=\"status\" style=\"margin-top:.5rem;font-size:.8rem\">" + (state.redeemed ? "Sample perk redeemed. Points stay on this phone." : "") + "</p></div>";
    } else if (state.tab === "alerts") {
      body.innerHTML = '<div class="app-sheet"><h2 style="font-family:Fraunces,serif">Alerts</h2><article class="app-card"><h3>Studio note</h3><p>Thursday evenings now include a later massage slot. Sample notice.</p></article></div>';
    }
  }

  function markPickedService() {
    D.$all("[data-pick]").forEach(function (btn) {
      var on = btn.getAttribute("data-pick") === state.service;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var note = D.$("#svc-pick-note");
    var detail = D.$("#svc-pick-detail");
    var info = SERVICES[state.service] || SERVICES["Glow facial"];
    if (note) note.textContent = "Selected: " + state.service + " · " + info.length + ".";
    if (detail) detail.textContent = info.detail;
  }

  function fillSlots() {
    var svc = D.$("#svc-slots");
    var days = D.$("#day-slots");
    var times = D.$("#time-slots");
    if (!svc || !days || !times) return;
    svc.replaceChildren();
    days.replaceChildren();
    times.replaceChildren();
    ["Glow facial", "Restorative massage", "Scalp ritual"].forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.className = state.service === name ? "is-on" : "";
      b.setAttribute("aria-pressed", state.service === name ? "true" : "false");
      b.addEventListener("click", function () { state.service = name; fillSlots(); });
      svc.appendChild(b);
    });
    ["Thu", "Fri", "Sat"].forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.className = state.day === name ? "is-on" : "";
      b.setAttribute("aria-pressed", state.day === name ? "true" : "false");
      b.addEventListener("click", function () { state.day = name; fillSlots(); });
      days.appendChild(b);
    });
    ["10:30 AM", "1:00 PM", "4:30 PM"].forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.className = state.slot === name ? "is-on" : "";
      b.setAttribute("aria-pressed", state.slot === name ? "true" : "false");
      b.addEventListener("click", function () { state.slot = name; fillSlots(); });
      times.appendChild(b);
    });
  }

  function onTier(tier) {
    var banner = D.$("#phone-push");
    if (banner) banner.hidden = true;
    renderTabs(tier);
    var cap = D.$("#cap-copy");
    if (tier === "starter") cap.textContent = "Branded iPhone and Android sample app with push notifications. The client owns the app and the store accounts.";
    if (tier === "standard") cap.textContent = "Everything in Starter, plus booking connected to the tools the studio already uses, and the in-app assistant.";
    if (tier === "pro") cap.textContent = "Everything in Standard, plus loyalty rewards, a custom member feature, and a simple dashboard of app usage.";
  }

  function init() {
    var tiers = D.initTiers({
      defaultTier: "starter",
      packages: {
        starter: {
          timeline: "Starter · built in 1–1.5 weeks",
          items: [
            "Your site rebuilt as an iPhone and Android app with your branding and push notifications",
            "Submitted to both stores",
            "Can also be built straight from an Instagram, Facebook, or LinkedIn page",
            "You own the app and the store accounts"
          ]
        },
        standard: {
          timeline: "Standard · everything in Starter, plus",
          items: [
            "Booking or ordering connected to the tools you already use",
            "The AI assistant"
          ]
        },
        pro: {
          timeline: "Pro · everything in Standard, plus",
          items: [
            "Loyalty or rewards",
            "Custom features",
            "A simple dashboard of app usage"
          ]
        }
      },
      unlock: {
        starter: "This sample shows the branded studio app and a test push notification.",
        standard: "This sample adds booking and the in-app assistant.",
        pro: "This sample adds rewards and an owner usage dashboard."
      },
      onChange: onTier
    });

    D.$("#phone-tabs").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-app-tab]");
      if (!btn) return;
      state.tab = btn.getAttribute("data-app-tab");
      renderTabs(tiers.get());
    });
    D.$("#phone-tabs").addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var tabs = D.$all("[data-app-tab]");
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      event.preventDefault();
      var dir = event.key === "ArrowRight" ? 1 : tabs.length - 1;
      var next = tabs[(i + dir) % tabs.length];
      state.tab = next.getAttribute("data-app-tab");
      renderTabs(tiers.get());
      var focused = D.$("#app-tab-" + state.tab);
      if (focused) focused.focus();
    });
    D.$("#phone-body").addEventListener("click", function (event) {
      var pick = event.target.closest("[data-pick]");
      if (pick) {
        state.service = pick.getAttribute("data-pick");
        if ((TABS[tiers.get()] || []).indexOf("book") !== -1) {
          state.tab = "book";
          renderTabs(tiers.get());
        } else {
          markPickedService();
        }
      }
      if (event.target.id === "confirm-book") {
        state.booked = true;
        var confirm = D.$("#book-confirm");
        confirm.setAttribute("role", "status");
        confirm.textContent = "Saved: " + state.service + " · " + state.day + " · " + state.slot + ". " + (SERVICES[state.service] ? SERVICES[state.service].detail : "") + " Nothing was sent to a server.";
        setPush("Booking saved", state.service + " on " + state.day + " at " + state.slot + ". " + (SERVICES[state.service] ? SERVICES[state.service].length : "") + ".");
      }
      var ask = event.target.closest("[data-ask]");
      if (ask) {
        var map = {
          hours: "The sample studio is open 9:00 AM to 7:00 PM, Tuesday through Saturday.",
          parking: "Use the small lot behind the fictional Montrose building. Do not navigate there.",
          cancel: "Sample policy: change a visit up to 12 hours ahead in the Book tab."
        };
        var answer = D.$("#ask-answer");
        answer.setAttribute("aria-live", "polite");
        answer.textContent = map[ask.getAttribute("data-ask")];
      }
      if (event.target.id === "redeem-btn") {
        if (state.points < 80) return;
        state.points -= 80;
        state.redeemed = true;
        renderScreen();
      }
    });
    D.$("#send-push").addEventListener("click", function () {
      var info = SERVICES[state.service] || SERVICES["Glow facial"];
      setPush("Lumen & Leaf", "Your " + state.service.toLowerCase() + " still has one sample opening. " + info.detail);
    });
    onTier(tiers.get());
  }

  init();
})();
