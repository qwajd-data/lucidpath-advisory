/* AI Report Automation demo. Fictional Magnolia Ridge Home Health. Synthetic data only. */
(function () {
  "use strict";
  var D = window.LPDemo;
  var SOURCES = {
    ops: {
      name: "Weekly ops notes",
      text: "Week of Dec 14: 42 visits completed, 3 missed because of weather on the east side. Two nurses flagged delayed supply drops. Family callbacks averaged 11 minutes.",
      briefKnow: "Ops notes show 42 completed visits and 3 weather misses on the east side. Two nurses flagged late supply drops, and family callbacks averaged 11 minutes.",
      briefNext: "Rebuild the east-side supply drop for the missed homes and keep a weather callback list for Monday huddle.",
      opsWatch: "Weather misses, delayed east-side kits, and 11-minute family callbacks.",
      client: "This week the sample agency completed 42 visits. Three east-side visits moved because of weather, and nurses followed up with those families.",
      theme: "Visit timing and supply delays are the loudest tags in the weekly ops notes."
    },
    call: {
      name: "Call transcript",
      text: "Caller asked whether weekend coverage includes wound care. Scheduler confirmed Saturday mornings. Caller mentioned a delayed discharge packet from the hospital.",
      briefKnow: "A caller asked whether weekend coverage includes wound care. The scheduler confirmed Saturday mornings, and the caller also flagged a delayed hospital discharge packet.",
      briefNext: "Add weekend wound-care coverage to the scheduler script and chase the delayed discharge packet with the referring hospital.",
      opsWatch: "Saturday wound-care coverage and the delayed hospital discharge packet.",
      client: "A family called about weekend wound care. Saturday morning coverage is available, and the office is following up on a delayed hospital discharge packet.",
      theme: "The call transcript centers on weekend wound-care access and a delayed discharge packet."
    },
    crm: {
      name: "CRM notes",
      text: "Account Magnolia East: referral partner asked for a Friday census. Two new physician offices requested intake packets. One stalled referral cited missing insurance notes.",
      briefKnow: "CRM notes show Magnolia East’s referral partner asking for a Friday census. Two physician offices requested intake packets, and one referral stalled on missing insurance notes.",
      briefNext: "Send the Friday census to Magnolia East, mail the two intake packets, and collect the missing insurance notes on the stalled referral.",
      opsWatch: "Friday census request, two intake-packet asks, and one stalled referral.",
      client: "Referral partners asked for a Friday census, and two new physician offices requested intake packets. One referral is waiting on insurance notes.",
      theme: "CRM notes highlight referral follow-up and stalled intake paperwork."
    },
    tickets: {
      name: "Support tickets",
      text: "Ticket 1842: portal login loop for a family caregiver. Ticket 1849: visit window changed without a text. Ticket 1855: request for Spanish discharge instructions.",
      briefKnow: "Support logged a family-portal login loop, a visit window that changed without a text, and a request for Spanish discharge instructions.",
      briefNext: "Clear the portal login loop, send a same-day text when a visit window moves, and queue Spanish discharge instructions.",
      opsWatch: "Portal login loop, unannounced window change, and Spanish discharge instructions.",
      client: "Families reported a portal login loop and a visit-window change that arrived without a text. One household asked for Spanish discharge instructions.",
      theme: "Support tickets point to portal access, visit-window texts, and language support."
    },
    finance: {
      name: "Weekly financials",
      text: "Synthetic ledger: visit volume held steady, overtime clustered on Thursday evenings, supply variance rose after the weather delays. No client names in this extract.",
      briefKnow: "The synthetic ledger shows steady visit volume, overtime clustered on Thursday evenings, and a supply variance after the weather delays. No client names appear in this extract.",
      briefNext: "Review Thursday-evening overtime with scheduling and match the supply variance to the weather-delayed kits.",
      opsWatch: "Thursday-evening overtime and supply variance after the weather delays.",
      client: "Visit volume held steady this week. The office is reviewing Thursday-evening staffing and supply use after the weather delays.",
      theme: "The ledger excerpt flags Thursday overtime and supply variance, without client names."
    },
    survey: {
      name: "Family survey comments",
      text: "Comments mention kind nurses, two notes about late arrival windows, and one request for clearer medication lists after discharge.",
      briefKnow: "Family survey comments praise kind nurses, note two late arrival windows, and ask for clearer medication lists after discharge.",
      briefNext: "Keep the nurse-communication examples in the next huddle and tighten the two late arrival windows named in the survey.",
      opsWatch: "Two late arrival windows and one request for a clearer medication list.",
      client: "Families described kind nurses, asked for tighter arrival windows, and requested clearer medication lists after discharge.",
      theme: "Survey comments stay positive on nurse communication and mixed on visit timing."
    },
    field: {
      name: "Field visit notes",
      text: "Clinician notes: two homes needed a second wound-care kit. One visit started late after a gate code failed. Education on fall risk was completed at four homes.",
      briefKnow: "Field notes show two homes that needed a second wound-care kit, one late start after a failed gate code, and fall-risk education completed at four homes.",
      briefNext: "Restock second wound-care kits for those two homes and confirm gate codes before the next visit window.",
      opsWatch: "Second wound-care kits, a failed gate code, and fall-risk education at four homes.",
      client: "Clinicians completed fall-risk education at four homes. Two homes needed an extra wound-care kit, and one visit started late after a gate-code issue.",
      theme: "Field notes focus on wound-care kits, arrival delays, and fall-risk education."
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
    var allowed = tier === "pro" ? ["crm", "tickets", "finance", "survey", "field"] : ["crm", "tickets", "finance"];
    var ids = D.$all("[data-source]:checked").map(function (el) { return el.getAttribute("data-source"); }).filter(function (id) {
      return allowed.indexOf(id) !== -1;
    });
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
    var allowed = tier === "pro" ? ["crm", "tickets", "finance", "survey", "field"] : ["crm", "tickets", "finance"];
    var boxes = D.$all("[data-source]");
    boxes.forEach(function (box) {
      if (allowed.indexOf(box.getAttribute("data-source")) === -1) box.checked = false;
    });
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

  function sourceList(ids) {
    return ids.map(function (id) { return SOURCES[id]; });
  }

  function joinSentences(parts) {
    return parts.filter(Boolean).join(" ");
  }

  function buildReport(tier) {
    var ids = selectedSources(tier);
    if (!ids.length) return "";
    var template = currentTemplate(tier);
    var bits = sourceList(ids);
    var title = TEMPLATES[template];
    var lines = [];
    lines.push(title + " · Magnolia Ridge Home Health");
    lines.push("Synthetic sample report for a fictional Houston agency. Not a real patient record.");
    lines.push("");
    lines.push("Sources: " + bits.map(function (b) { return b.name; }).join(", "));
    lines.push("");
    if (template === "brief") {
      lines.push("What leadership should know");
      bits.forEach(function (b) { lines.push(b.briefKnow); });
      if (bits.length > 1) {
        lines.push("Taken together, these " + bits.length + " sources point leadership at " + bits.map(function (b) { return b.name.toLowerCase(); }).join(", ") + ".");
      }
      lines.push("");
      lines.push("Recommended next step");
      bits.forEach(function (b) { lines.push(b.briefNext); });
    } else if (template === "ops") {
      lines.push("Operations digest");
      bits.forEach(function (b) { lines.push("• " + b.name + ": " + b.text); });
      lines.push("");
      lines.push("Watch items: " + bits.map(function (b) { return b.opsWatch; }).join(" "));
    } else {
      lines.push("Client-facing summary");
      bits.forEach(function (b) { lines.push(b.client); });
      lines.push("These notes stay in plain language for families and referral partners. Internal ticket numbers and ledger labels stay out of this summary.");
    }
    lines.push("");
    lines.push("Source excerpts");
    bits.forEach(function (b) { lines.push(b.name + ": " + b.text); });
    if (tier === "standard" || tier === "pro") {
      lines.push("");
      lines.push("Quality checks: brand voice matched, " + bits.map(function (b) { return b.name; }).join(", ") + " named, and no empty sections.");
    }
    if (tier === "pro") {
      lines.push("");
      lines.push("Theme snapshot: " + joinSentences(bits.map(function (b) { return b.theme; })));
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
    var names = selectedSources(tier).map(function (id) { return SOURCES[id] && SOURCES[id].name; }).filter(Boolean);
    [
      "Brand voice matched to the sample style guide.",
      names.length ? "Named sources: " + names.join(", ") + "." : "Each selected source is named in the report.",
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
        starter: "Starter generates one executive brief from the source you pick.",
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
