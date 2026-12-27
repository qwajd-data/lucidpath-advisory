/* AI Report Automation demo. Fictional Magnolia Ridge Home Health. Synthetic data only. */
(function () {
  "use strict";
  var D = window.LPDemo;
  var SOURCES = {
    ops: {
      name: "Weekly ops notes",
      text: "Week of Dec 14: 42 visits completed, 3 missed because of weather on the east side. Two nurses flagged delayed supply drops. Family callbacks averaged 11 minutes."
    },
    call: {
      name: "Call transcript",
      text: "Caller asked whether weekend coverage includes wound care. Scheduler confirmed Saturday mornings. Caller mentioned a delayed discharge packet from the hospital."
    },
    crm: {
      name: "CRM notes",
      text: "Account Magnolia East: referral partner asked for a Friday census. Two new physician offices requested intake packets. One stalled referral cited missing insurance notes."
    },
    tickets: {
      name: "Support tickets",
      text: "Ticket 1842: portal login loop for a family caregiver. Ticket 1849: visit window changed without a text. Ticket 1855: request for Spanish discharge instructions."
    },
    finance: {
      name: "Weekly financials",
      text: "Synthetic ledger: visit volume held steady, overtime clustered on Thursday evenings, supply variance rose after the weather delays. No client names in this extract."
    },
    survey: {
      name: "Family survey comments",
      text: "Comments mention kind nurses, two notes about late arrival windows, and one request for clearer medication lists after discharge."
    },
    field: {
      name: "Field visit notes",
      text: "Clinician notes: two homes needed a second wound-care kit. One visit started late after a gate code failed. Education on fall risk was completed at four homes."
    }
  };

  var TEMPLATES = {
    brief: "Executive Brief",
    ops: "Ops Digest",
    client: "Client Summary"
  };

  var THEMES = [
    { id: "timing", label: "Visit timing", sentiment: "mixed", weeks: [4, 5, 3, 6, 5, 4, 3, 4], excerpt: "Two families asked for tighter arrival windows after Thursday visits ran long." },
    { id: "supplies", label: "Supply delays", sentiment: "negative", weeks: [2, 3, 4, 5, 4, 3, 2, 2], excerpt: "East-side kits arrived a day late after the weather closure." },
    { id: "care", label: "Nurse communication", sentiment: "positive", weeks: [7, 8, 8, 7, 9, 8, 9, 9], excerpt: "Survey notes keep naming calm explanations during wound-care visits." },
    { id: "access", label: "Portal access", sentiment: "negative", weeks: [1, 2, 2, 3, 2, 4, 3, 2], excerpt: "Caregivers hit a login loop on the sample family portal." },
    { id: "language", label: "Language support", sentiment: "mixed", weeks: [1, 1, 2, 2, 3, 2, 3, 3], excerpt: "A ticket asked for Spanish discharge instructions after a Friday visit." }
  ];

  var state = { generating: false, lastText: "", theme: "timing", sentiment: "all" };

  function selectedSources(tier) {
    if (tier === "starter") {
      var pick = D.$("input[name='starter-source']:checked");
      return [pick ? pick.value : "ops"];
    }
    var max = tier === "pro" ? 5 : 3;
    var ids = D.$all("[data-source]:checked").map(function (el) { return el.getAttribute("data-source"); });
    return ids.slice(0, max);
  }

  function clearOutput() {
    state.lastText = "";
    var box = D.$("#report-output");
    if (box) box.hidden = true;
    var status = D.$("#gen-state");
    if (status) status.hidden = true;
  }

  function currentTemplate(tier) {
    if (tier === "starter") return "brief";
    var pick = D.$("input[name='template']:checked");
    return pick ? pick.value : "brief";
  }

  function capSources(tier) {
    var max = tier === "pro" ? 5 : tier === "standard" ? 3 : 1;
    var boxes = D.$all("[data-source]");
    var checked = 0;
    boxes.forEach(function (box) {
      if (box.checked) checked += 1;
    });
    boxes.forEach(function (box) {
      if (!box.checked) box.disabled = checked >= max;
      else box.disabled = false;
    });
    var note = D.$("#source-cap");
    if (note) note.textContent = "Select up to " + max + " source" + (max === 1 ? "" : "s") + ".";
  }

  function buildReport(tier) {
    var ids = selectedSources(tier);
    if (!ids.length) return "";
    var template = currentTemplate(tier);
    var bits = ids.map(function (id) { return SOURCES[id]; });
    var title = TEMPLATES[template];
    var lines = [];
    lines.push(title + " · Magnolia Ridge Home Health");
    lines.push("Synthetic sample report for a fictional Houston agency. Not a real patient record.");
    lines.push("");
    lines.push("Sources: " + bits.map(function (b) { return b.name; }).join(", "));
    lines.push("");
    if (template === "brief") {
      lines.push("What leadership should know");
      lines.push("Visit volume held, with weather misses on the east side and a handful of family callbacks about timing and portal access.");
      lines.push("");
      lines.push("Recommended next step");
      lines.push("Confirm weekend wound-care coverage in the scheduler script, and send a same-day text when a visit window moves.");
    } else if (template === "ops") {
      lines.push("Operations digest");
      bits.forEach(function (b) { lines.push("• " + b.name + ": " + b.text); });
      lines.push("");
      lines.push("Watch items: supply drops, portal login, and late Thursday starts.");
    } else {
      lines.push("Client-facing summary");
      lines.push("This week the sample agency completed scheduled visits, followed up on family questions, and logged two access issues for the portal team.");
      lines.push("Families asked for clearer arrival windows and discharge instructions. Those requests are queued for the next huddle.");
    }
    if (tier === "standard" || tier === "pro") {
      lines.push("");
      lines.push("Quality checks: brand voice matched, sources named, and no empty sections.");
    }
    if (tier === "pro") {
      lines.push("");
      lines.push("Theme snapshot: visit timing and nurse communication remain the loudest tags in the sample comments.");
      lines.push("Trend note: nurse communication mentions rose across the last four sample weeks.");
    }
    return lines.join("\n");
  }

  function renderOutput(text) {
    var box = D.$("#report-output");
    box.hidden = false;
    box.querySelector("[data-report-body]").textContent = text;
    state.lastText = text;
  }

  function generate(tier) {
    if (state.generating) return;
    var status = D.$("#gen-state");
    var btn = D.$("#generate-btn");
    if (!selectedSources(tier).length) {
      status.hidden = false;
      status.textContent = "Select at least one source before generating a report.";
      return;
    }
    state.generating = true;
    status.hidden = false;
    status.innerHTML = '<span class="spinner" aria-hidden="true"></span> Reading the sample sources…';
    btn.disabled = true;
    window.setTimeout(function () {
      renderOutput(buildReport(tier));
      renderQuality(tier);
      status.hidden = true;
      btn.disabled = false;
      state.generating = false;
      var live = D.$("#report-output");
      if (live) live.setAttribute("aria-live", "polite");
    }, 700);
  }

  function renderSchedule() {
    var cadence = D.$("#cadence") ? D.$("#cadence").value : "weekly";
    var target = D.$("#delivery") ? D.$("#delivery").value : "email";
    var preview = D.$("#schedule-preview");
    if (!preview) return;
    var when = cadence === "daily" ? "Every weekday at 7:15 AM CT" : "Mondays at 7:15 AM CT";
    var where = { email: "the leadership inbox", drive: "the Reports folder in Drive", sharepoint: "the Operations library in SharePoint" }[target];
    preview.textContent = when + ", deliver the selected template to " + where + ". This schedule is a preview in the browser.";
  }

  function renderThemes() {
    var list = D.$("#theme-list");
    if (!list) return;
    list.replaceChildren();
    THEMES.filter(function (t) {
      return state.sentiment === "all" || t.sentiment === state.sentiment;
    }).forEach(function (theme) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-item" + (state.theme === theme.id ? " is-on" : "");
      btn.setAttribute("aria-pressed", state.theme === theme.id ? "true" : "false");
      btn.innerHTML = "<strong>" + theme.label + "</strong><span>" + theme.sentiment + " · sample tag</span>";
      btn.addEventListener("click", function () {
        state.theme = theme.id;
        renderThemes();
      });
      list.appendChild(btn);
    });
    var visible = THEMES.filter(function (t) {
      return state.sentiment === "all" || t.sentiment === state.sentiment;
    });
    if (visible.length && visible.every(function (t) { return t.id !== state.theme; })) {
      state.theme = visible[0].id;
      return renderThemes();
    }
    var active = THEMES.filter(function (t) { return t.id === state.theme; })[0] || THEMES[0];
    D.$("#theme-excerpt").textContent = active.excerpt + " Synthetic excerpt from fictional family comments.";
    var svg = D.$("#theme-chart");
    D.lineChart(svg, [
      { values: active.weeks, color: "#0f766e" },
      { values: THEMES[2].weeks, color: "#475569" }
    ], { label: "Sample weekly mentions for " + active.label });
    svg.setAttribute("aria-label", "Sample weekly mentions for " + active.label);
    D.chartTable(svg, "Sample weekly mentions", ["Week", active.label, "Nurse communication"], active.weeks.map(function (v, i) {
      return ["Week " + (i + 1), String(v), String(THEMES[2].weeks[i])];
    }));
  }

  function renderQuality(tier) {
    var list = D.$("#quality-checks");
    if (!list || tier === "starter") return;
    list.replaceChildren();
    [
      "Brand voice matched to the sample style guide.",
      "Each selected source is named in the report.",
      "No empty sections in the generated output."
    ].forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
  }

  function onTier(tier) {
    capSources(tier);
    D.$("#generate-btn").textContent = tier === "starter" ? "Generate Brief" : "Generate report";
    renderSchedule();
    if (tier !== "starter") renderQuality(tier);
    if (tier === "pro") renderThemes();
    clearOutput();
  }

  function init() {
    var tiers = D.initTiers({
      packages: {
        starter: {
          timeline: "Starter · 3–5 days",
          items: [
            "One text source and one summary template",
            "Pilot pipeline with a prompt and style guide matched to your report voice",
            "Sample output review",
            "1 revision, documentation, and a 30-minute walkthrough"
          ]
        },
        standard: {
          timeline: "Standard · 1.5–2 weeks",
          items: [
            "Up to 3 sources and up to 3 templates",
            "Scheduled daily or weekly runs",
            "Output delivered to email, Drive, or SharePoint",
            "Quality checks, 2 revisions, and 1-hour training"
          ]
        },
        pro: {
          timeline: "Pro · 2–3 weeks",
          items: [
            "Up to 5 sources, plus theme and sentiment tagging",
            "Trend and theme extraction across time",
            "Simple review dashboard of themes",
            "30-day tuning and 2 training sessions"
          ]
        }
      },
      unlock: {
        starter: "This sample uses one text source and one executive brief.",
        standard: "This sample lets you pick up to three sources, three templates, a schedule, and quality checks.",
        pro: "This sample opens up to five sources and a theme review dashboard."
      },
      onChange: onTier
    });

    D.$all("[data-source]").forEach(function (box) {
      box.addEventListener("change", function () {
        capSources(tiers.get());
        clearOutput();
      });
    });
    D.$all("input[name='starter-source'], input[name='template']").forEach(function (input) {
      input.addEventListener("change", clearOutput);
    });
    D.$("#generate-btn").addEventListener("click", function () { generate(tiers.get()); });
    D.$("#copy-btn").addEventListener("click", function () {
      if (state.lastText) D.copyText(state.lastText, D.$("#copy-btn"));
    });
    ["cadence", "delivery"].forEach(function (id) {
      var el = D.$("#" + id);
      if (el) el.addEventListener("change", renderSchedule);
    });
    D.$all("[data-sentiment]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.sentiment = btn.getAttribute("data-sentiment");
        D.$all("[data-sentiment]").forEach(function (b) {
          b.classList.toggle("is-on", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderThemes();
      });
    });
    onTier(tiers.get());
  }

  init();
})();
