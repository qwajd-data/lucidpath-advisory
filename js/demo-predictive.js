/* Predictive ML & KPI dashboard demo. Fictional Lone Star Field Services. Synthetic data. */
(function () {
  "use strict";
  var D = window.LPDemo;

  var DATA = {
    all: {
      jobs: [42, 44, 41, 47, 49, 46, 51, 53],
      revenue: [86, 88, 84, 91, 94, 92, 97, 99],
      util: [71, 73, 70, 74, 76, 75, 78, 79],
      pipe: [18, 19, 17, 21, 22, 20, 23, 24]
    },
    north: {
      jobs: [14, 15, 13, 16, 17, 16, 18, 18],
      revenue: [28, 29, 27, 30, 31, 30, 32, 33],
      util: [68, 70, 67, 72, 73, 72, 75, 76],
      pipe: [6, 6, 5, 7, 8, 7, 8, 8]
    },
    gulf: {
      jobs: [16, 17, 16, 18, 19, 18, 20, 21],
      revenue: [34, 35, 33, 36, 37, 36, 38, 39],
      util: [74, 75, 73, 76, 78, 77, 80, 81],
      pipe: [7, 8, 7, 8, 9, 8, 9, 10]
    },
    hvac: {
      jobs: [22, 23, 21, 24, 25, 24, 26, 27],
      revenue: [44, 45, 43, 46, 48, 47, 49, 50],
      util: [72, 73, 71, 75, 76, 75, 78, 79],
      pipe: [9, 10, 9, 11, 11, 10, 12, 12]
    },
    plumbing: {
      jobs: [20, 21, 20, 23, 24, 22, 25, 26],
      revenue: [42, 43, 41, 45, 46, 45, 48, 49],
      util: [70, 72, 69, 73, 75, 74, 77, 78],
      pipe: [9, 9, 8, 10, 11, 10, 11, 12]
    },
    core: {
      jobs: [25, 26, 24, 27, 28, 27, 29, 30],
      revenue: [50, 51, 49, 53, 54, 53, 56, 57],
      util: [73, 74, 72, 75, 77, 76, 79, 80],
      pipe: [10, 11, 10, 12, 12, 11, 13, 13]
    },
    plus: {
      jobs: [17, 18, 17, 20, 21, 19, 22, 23],
      revenue: [36, 37, 35, 38, 40, 39, 41, 42],
      util: [69, 71, 68, 72, 74, 73, 76, 77],
      pipe: [8, 8, 7, 9, 10, 9, 10, 11]
    }
  };
  DATA.priority = DATA.plus;

  var FORECAST = {
    revenue: { hist: [84, 86, 88, 87, 91, 94, 92, 97], pred: [99, 101, 100, 104, 106, 107], actual: [98, 100, 102, 103, 105, 108], mape: "4.1%" },
    demand: { hist: [40, 42, 44, 43, 47, 49, 46, 51], pred: [52, 54, 53, 56, 57, 58], actual: [51, 53, 55, 54, 56, 59], mape: "3.6%" },
    churn: { hist: [6.4, 6.1, 6.3, 5.9, 5.8, 5.6, 5.7, 5.4], pred: [5.3, 5.2, 5.1, 5.0, 4.9, 4.8], actual: [5.4, 5.1, 5.2, 4.9, 5.0, 4.7], mape: "5.0%" }
  };

  var state = { tab: "overview", range: "8w", segment: "all", view: "kpi", target: "revenue", forecastSeg: "all", dash: "region" };

  function slice(values) {
    return state.range === "4w" ? values.slice(-4) : values;
  }

  function current() {
    return DATA[state.segment] || DATA.all;
  }

  function renderKpis() {
    var d = current();
    var jobs = slice(d.jobs);
    var rev = slice(d.revenue);
    var util = slice(d.util);
    var pipe = slice(d.pipe);
    D.$("#kpi-jobs").textContent = jobs[jobs.length - 1];
    D.$("#kpi-rev").textContent = rev[rev.length - 1];
    D.$("#kpi-util").textContent = util[util.length - 1] + "%";
    D.$("#kpi-pipe").textContent = pipe[pipe.length - 1];
    var svg = D.$("#kpi-chart");
    var weeks = state.range === "4w" ? ["W5", "W6", "W7", "W8"] : ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"];
    if (state.tab === "overview") {
      D.lineChart(svg, [{ values: rev, color: "#0f766e" }, { values: jobs, color: "#475569" }], { label: "Sample revenue index and completed jobs" });
      svg.setAttribute("aria-label", "Sample revenue index and completed jobs");
      D.chartTable(svg, "Sample revenue index and completed jobs", ["Week", "Revenue index", "Jobs closed"], weeks.map(function (w, i) {
        return [w, String(rev[i]), String(jobs[i])];
      }));
    } else if (state.tab === "pipeline") {
      D.lineChart(svg, [
        { values: rev, color: "#0f766e" },
        { values: pipe, color: "#d97706" }
      ], { label: "Sample revenue index and open pipeline" });
      svg.setAttribute("aria-label", "Sample revenue index and open pipeline");
      D.chartTable(svg, "Sample revenue index and open pipeline", ["Week", "Revenue index", "Open pipeline"], weeks.map(function (w, i) {
        return [w, String(rev[i]), String(pipe[i])];
      }));
    } else {
      D.lineChart(svg, [{ values: util, color: "#0f766e" }], { label: "Sample crew utilization" });
      svg.setAttribute("aria-label", "Sample crew utilization");
      D.chartTable(svg, "Sample crew utilization", ["Week", "Utilization"], weeks.map(function (w, i) {
        return [w, util[i] + "%"];
      }));
    }
  }

  function scaleForecast(pack) {
    var factor = { all: 1, north: 0.34, gulf: 0.4, hvac: 0.51 }[state.forecastSeg] || 1;
    var mapeBySeg = {
      revenue: { all: "4.1%", north: "4.6%", gulf: "3.8%", hvac: "4.4%" },
      demand: { all: "3.6%", north: "4.0%", gulf: "3.3%", hvac: "3.9%" },
      churn: { all: "5.0%", north: "5.4%", gulf: "4.7%", hvac: "5.2%" }
    };
    function scale(values) { return values.map(function (v) { return Math.round(v * factor * 10) / 10; }); }
    return {
      hist: scale(pack.hist),
      pred: scale(pack.pred),
      actual: scale(pack.actual),
      mape: (mapeBySeg[state.target] && mapeBySeg[state.target][state.forecastSeg]) || pack.mape
    };
  }

  function renderForecast() {
    var pack = scaleForecast(FORECAST[state.target]);
    var hist = pack.hist;
    var pred = pack.pred;
    var last = hist[hist.length - 1];
    var actualLine = hist.concat(pred.map(function () { return null; }));
    var forecastLine = hist.map(function () { return null; }).concat(pred);
    forecastLine[hist.length - 1] = last;
    var high = hist.map(function () { return null; }).concat(pred.map(function (v) { return v * 1.06; }));
    var low = hist.map(function () { return null; }).concat(pred.map(function (v) { return v * 0.94; }));
    high[hist.length - 1] = last;
    low[hist.length - 1] = last;
    var svg = D.$("#forecast-chart");
    D.lineChart(svg, [
      { values: actualLine, color: "#0f766e" },
      { values: forecastLine, color: "#d97706" }
    ], { bandHigh: high, bandLow: low, label: "Sample 90-day forecast for " + state.target });
    svg.setAttribute("aria-label", "Sample 90-day forecast for " + state.target + (state.forecastSeg === "all" ? "" : " · " + state.forecastSeg));
    D.chartTable(svg, "Sample 90-day forecast for " + state.target, ["Point", "Historical", "Forecast"], hist.map(function (v, i) {
      return ["H" + (i + 1), String(v), "—"];
    }).concat(pred.map(function (v, i) {
      return ["F" + (i + 1), "—", String(v)];
    })));
    D.$("#backtest-mape").textContent = pack.mape;
    var body = D.$("#backtest-body");
    body.replaceChildren();
    pack.pred.forEach(function (p, i) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>Holdout " + (i + 1) + "</td><td>" + pack.actual[i] + "</td><td>" + p + "</td>";
      body.appendChild(tr);
    });
  }

  function renderAlerts() {
    var slider = D.$("#util-threshold");
    if (!slider) return;
    var threshold = Number(slider.value);
    D.$("#util-threshold-val").textContent = threshold + "%";
    var util = current().util.slice(-1)[0];
    var list = D.$("#alert-list");
    list.replaceChildren();
    var item = document.createElement("li");
    if (util < threshold) {
      item.className = "alert-item";
      item.textContent = "Utilization is " + util + "%, below the " + threshold + "% rule. Sample alert for Lone Star Field Services.";
    } else {
      item.className = "alert-item is-clear";
      item.textContent = "Utilization is " + util + "%, at or above the " + threshold + "% rule. No sample alert.";
    }
    list.appendChild(item);
    var pipe = current().pipe.slice(-1)[0];
    var pipeRule = Number(D.$("#pipe-threshold").value);
    D.$("#pipe-threshold-val").textContent = String(pipeRule);
    var item2 = document.createElement("li");
    if (pipe < pipeRule) {
      item2.className = "alert-item";
      item2.textContent = "Open pipeline is " + pipe + ", below the " + pipeRule + " job rule.";
    } else {
      item2.className = "alert-item is-clear";
      item2.textContent = "Open pipeline is " + pipe + ", meeting the " + pipeRule + " job rule.";
    }
    list.appendChild(item2);
  }

  function setTab(name) {
    state.tab = name;
    D.$all("[data-dash-tab]").forEach(function (btn) {
      var on = btn.getAttribute("data-dash-tab") === name;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
    var panel = D.$("#dash-panel");
    if (panel) panel.setAttribute("aria-labelledby", "tab-" + name);
    renderKpis();
  }

  function syncPlusSegButtons() {
    D.$all("[data-plus-seg]").forEach(function (btn) {
      var on = btn.getAttribute("data-plus-seg") === state.segment;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function renderSegmentKpis() {
    var d = current();
    if (D.$("#seg-jobs")) D.$("#seg-jobs").textContent = d.jobs[d.jobs.length - 1];
    if (D.$("#seg-rev")) D.$("#seg-rev").textContent = d.revenue[d.revenue.length - 1];
    if (D.$("#seg-util")) D.$("#seg-util").textContent = d.util[d.util.length - 1] + "%";
    if (D.$("#seg-pipe")) D.$("#seg-pipe").textContent = d.pipe[d.pipe.length - 1];
    syncPlusSegButtons();
  }

  function showView(tier) {
    var allowed = { starter: ["kpi"], standard: ["kpi", "forecast"], pro: ["kpi", "forecast", "segments", "alerts"] }[tier] || ["kpi"];
    if (allowed.indexOf(state.view) === -1) state.view = "kpi";
    ["kpi", "forecast", "segments", "alerts"].forEach(function (name) {
      var panel = D.$("#view-" + name);
      if (panel) panel.hidden = state.view !== name;
    });
    D.$all("[data-view]").forEach(function (btn) {
      var name = btn.getAttribute("data-view");
      if (btn.hasAttribute("data-min-tier")) {
        btn.hidden = D.tierRank(tier) < D.tierRank(btn.getAttribute("data-min-tier"));
      } else {
        btn.hidden = allowed.indexOf(name) === -1;
      }
      btn.setAttribute("aria-pressed", name === state.view ? "true" : "false");
    });
  }

  function renderPipeline(tier) {
    var sources = D.$("#source-status");
    var pipeline = D.$("#pipeline-status");
    var refresh = D.$("#refresh-status");
    if (tier === "starter") {
      if (sources) sources.textContent = "Sources: sample warehouse and dispatch export.";
      if (pipeline) pipeline.hidden = true;
      if (refresh) refresh.textContent = "Scheduled refresh: last run 6:00 AM CT. Next run tomorrow 6:00 AM CT.";
    } else if (tier === "standard") {
      if (sources) sources.textContent = "Sources: sample warehouse, dispatch export, CRM extract, and weekly spreadsheet.";
      if (pipeline) {
        pipeline.hidden = false;
        pipeline.textContent = "Data cleaning pipeline: missing weeks filled, region names standardized, and duplicate jobs removed.";
      }
      if (refresh) refresh.textContent = "Scheduled refresh: last run 6:00 AM CT. Next run tomorrow 6:00 AM CT.";
    } else {
      if (sources) sources.textContent = "Sources: warehouse, dispatch, CRM, spreadsheet, and field checklist extracts.";
      if (pipeline) {
        pipeline.hidden = false;
        pipeline.textContent = "Automated data pipeline last completed at 6:00 AM CT. Forecast refresh is scheduled with the KPI run.";
      }
      if (refresh) refresh.textContent = "Automated refresh: last run 6:00 AM CT. Next run tomorrow 6:00 AM CT.";
    }
  }

  function onTier(tier) {
    if (tier === "starter") {
      state.view = "kpi";
      state.forecastSeg = "all";
    }
    if (tier !== "pro") {
      state.forecastSeg = "all";
      if (["hvac", "plumbing", "core", "priority", "plus"].indexOf(state.segment) !== -1) {
        state.segment = "all";
        if (D.$("#segment")) D.$("#segment").value = "all";
      }
      syncPlusSegButtons();
    }
    showView(tier);
    renderPipeline(tier);
    renderKpis();
    if (tier !== "starter") renderForecast();
    if (tier === "pro") {
      renderSegmentKpis();
      renderAlerts();
    }
    var lead = D.$("#forecast-lead");
    if (lead) {
      lead.textContent = tier === "pro"
        ? "Forecasting across multiple segments, with an accuracy back-test and automated refresh."
        : "One forecasting model with an accuracy back-test on a holdout slice.";
    }
  }

  function init() {
    var tiers = D.initTiers({
      packages: {
        starter: {
          timeline: "Starter · 3–5 days",
          items: [
            "Up to 2 data sources",
            "1 dashboard with up to 3 pages",
            "KPI design workshop",
            "Scheduled refresh"
          ]
        },
        standard: {
          timeline: "Standard · 1.5–2 weeks",
          items: [
            "Up to 4 data sources and up to 2 dashboards",
            "Data cleaning pipeline",
            "One forecasting model with an accuracy back-test",
            "2 revisions and 1-hour training"
          ]
        },
        pro: {
          timeline: "Pro · 2.5–3 weeks",
          items: [
            "Multiple sources and up to 4 dashboards",
            "Automated data pipeline",
            "Forecasting across multiple segments",
            "Automated forecast refresh and KPI threshold alerts"
          ]
        }
      },
      unlock: {
        starter: "This sample is one KPI dashboard with three pages, two sources, and a scheduled refresh.",
        standard: "This sample adds a second dashboard, a cleaning pipeline, and one back-tested forecast.",
        pro: "This sample opens four dashboards, segment forecasts, automated refresh, and KPI threshold alerts."
      },
      onChange: onTier
    });

    D.$all("[data-dash-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { setTab(btn.getAttribute("data-dash-tab")); });
    });
    var tablist = D.$(".tab-row");
    if (tablist) {
      tablist.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        var tabs = D.$all("[data-dash-tab]");
        var i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        event.preventDefault();
        var dir = event.key === "ArrowRight" ? 1 : tabs.length - 1;
        var next = tabs[(i + dir) % tabs.length];
        setTab(next.getAttribute("data-dash-tab"));
        next.focus();
      });
    }
    D.$("#range").addEventListener("change", function () {
      state.range = D.$("#range").value;
      renderKpis();
    });
    D.$("#segment").addEventListener("change", function () {
      state.segment = D.$("#segment").value;
      renderKpis();
      if (tiers.get() === "pro") {
        renderAlerts();
        renderSegmentKpis();
      }
    });
    D.$all("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.view = btn.getAttribute("data-view");
        showView(tiers.get());
        if (state.view === "forecast") renderForecast();
        if (state.view === "segments") renderSegmentKpis();
        if (state.view === "alerts") renderAlerts();
      });
    });
    D.$all("[data-forecast-seg]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.forecastSeg = btn.getAttribute("data-forecast-seg");
        D.$all("[data-forecast-seg]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderForecast();
      });
    });
    D.$all("[data-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.target = btn.getAttribute("data-target");
        D.$all("[data-target]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderForecast();
      });
    });
    D.$all("[data-plus-seg]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.segment = btn.getAttribute("data-plus-seg");
        if (D.$("#segment").querySelector('option[value="' + state.segment + '"]')) {
          D.$("#segment").value = state.segment;
        }
        renderSegmentKpis();
        renderKpis();
        renderAlerts();
      });
    });
    ["util-threshold", "pipe-threshold"].forEach(function (id) {
      var el = D.$("#" + id);
      if (el) el.addEventListener("input", renderAlerts);
    });
    D.$("#refresh-btn").addEventListener("click", function () {
      var tier = tiers.get();
      D.$("#refresh-status").textContent = tier === "pro"
        ? "Automated refresh just ran across the sample sources. Next scheduled run: tomorrow 6:00 AM CT."
        : "Refreshed just now from the sample sources. Next scheduled run: tomorrow 6:00 AM CT.";
    });
    setTab("overview");
    onTier(tiers.get());
  }

  init();
})();
