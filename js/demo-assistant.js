/* Private AI Assistant demo. Fictional Harborline Logistics. Synthetic data only. */
(function () {
  "use strict";
  var D = window.LPDemo;

  var DOCS = [
    { id: "handbook", title: "Employee Handbook", lib: "people", text: "Harborline staff follow a 24-hour notice rule for shift swaps. Overtime needs a dispatcher sign-off. This handbook is sample text for a fictional company." },
    { id: "onboard", title: "Onboarding SOP", lib: "people", text: "New dispatchers shadow a lead for five shifts, then take a radio check. Badge access is requested on day one. Sample SOP only." },
    { id: "comply", title: "Compliance Checklist", lib: "ops", text: "Before a hazmat lane opens, confirm placards, driver endorsement, and the spill kit. Escalate a missing kit to Operations the same day." },
    { id: "escalate", title: "Escalation Policy", lib: "ops", text: "If an account is more than 14 days overdue, Operations notifies Finance and pauses new premium pickups until the account is reviewed." },
    { id: "safety", title: "Yard Safety Brief", lib: "ops", text: "High-vis vests are required past the yellow line. Report a near miss before the end of the shift." },
    { id: "invoice", title: "Invoice Handling Guide", lib: "finance", text: "Finance matches each invoice to a bill of lading. Disputed charges stay in review and are not sent to collections during the first 10 days." },
    { id: "credit", title: "Credit Hold Rules", lib: "finance", text: "A credit hold starts after two missed cycles. Executives can lift a hold for a named account after Finance records the reason." },
    { id: "privacy", title: "Data Handling Note", lib: "people", text: "Customer phone numbers stay in the dispatch system. Staff do not paste account lists into personal email." }
  ];
  for (var i = 9; i <= 50; i++) {
    DOCS.push({
      id: "doc-" + i,
      title: "Harborline procedure " + i,
      lib: i % 3 === 0 ? "finance" : i % 2 === 0 ? "ops" : "people",
      text: "Sample procedure " + i + " for the fictional Harborline library. It covers a routine checklist item and points staff back to the handbook."
    });
  }

  var ACCOUNTS = [
    { id: "HL-104", name: "Bayou Packing", status: "current", days: 0, lane: "Gulf" },
    { id: "HL-118", name: "Red Oak Foods", status: "overdue", days: 18, lane: "East" },
    { id: "HL-122", name: "Northline Clinic Supply", status: "overdue", days: 21, lane: "North" },
    { id: "HL-131", name: "Cedar Wharf", status: "watch", days: 9, lane: "Gulf" },
    { id: "HL-140", name: "Market Street Grocers", status: "current", days: 0, lane: "East" },
    { id: "HL-151", name: "Pine Yard Metals", status: "overdue", days: 16, lane: "North" }
  ];

  var ROLE_ACCESS = {
    executive: { libs: ["people", "ops", "finance"], data: true, label: "Executive" },
    operations: { libs: ["people", "ops"], data: true, label: "Operations" },
    finance: { libs: ["people", "finance"], data: true, label: "Finance" }
  };

  var state = { role: "executive", filter: "all", log: [] };
  var citeOpener = null;
  var citeOpenerId = null;

  function allowedDoc(doc, tier) {
    if (tier !== "pro") return true;
    return ROLE_ACCESS[state.role].libs.indexOf(doc.lib) !== -1;
  }

  function addLog(text) {
    state.log.unshift(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + " · " + text);
    state.log = state.log.slice(0, 12);
    var list = D.$("#usage-log");
    if (!list) return;
    list.replaceChildren();
    state.log.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
  }

  function addMsg(role, html) {
    var thread = D.$("#chat-thread");
    var row = document.createElement("div");
    row.className = "msg " + (role === "user" ? "msg-user" : "msg-bot");
    var bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = html;
    row.appendChild(bubble);
    thread.appendChild(row);
    thread.scrollTop = thread.scrollHeight;
  }

  function citeButton(doc) {
    return '<button type="button" class="cite" data-doc="' + doc.id + '">' + doc.title + "</button>";
  }

  function openDoc(id, opener) {
    var doc = DOCS.filter(function (d) { return d.id === id; })[0];
    if (!doc) return;
    var drawer = D.$("#doc-drawer");
    citeOpener = opener || citeOpener;
    citeOpenerId = id;
    drawer.hidden = false;
    D.$("#doc-title").textContent = doc.title;
    D.$("#doc-body").textContent = doc.text;
    var closeBtn = D.$("#doc-close");
    if (closeBtn) closeBtn.focus();
    else D.$("#doc-title").focus();
  }

  function restoreCiteFocus() {
    var target = citeOpener;
    if (!target || !document.contains(target)) {
      target = citeOpenerId ? document.querySelector('[data-doc="' + citeOpenerId + '"]') : null;
    }
    if (target && typeof target.focus === "function") target.focus();
  }

  function closeDoc() {
    var drawer = D.$("#doc-drawer");
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    restoreCiteFocus();
  }

  var STOP = {
    a: 1, an: 1, the: 1, is: 1, are: 1, was: 1, were: 1, be: 1, to: 1, of: 1, in: 1, on: 1,
    for: 1, and: 1, or: 1, what: 1, how: 1, does: 1, do: 1, did: 1, which: 1, who: 1,
    about: 1, your: 1, you: 1, me: 1, my: 1, with: 1, from: 1, that: 1, this: 1, it: 1
  };

  function tokens(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(function (word) {
      return word.length > 2 && !STOP[word];
    });
  }

  function hasWord(hay, word) {
    var bag = " " + String(hay || "").toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
    var needle = " " + word + " ";
    if (bag.indexOf(needle) !== -1) return true;
    if (word.length > 3 && bag.indexOf(" " + word + "s ") !== -1) return true;
    if (word.slice(-1) === "s" && bag.indexOf(" " + word.slice(0, -1) + " ") !== -1) return true;
    return false;
  }

  function searchDocs(query, tier) {
    var q = String(query || "").toLowerCase().trim();
    var words = tokens(query);
    return DOCS.filter(function (doc) {
      return allowedDoc(doc, tier);
    }).map(function (doc) {
      var hay = (doc.title + " " + doc.text).toLowerCase();
      var title = doc.title.toLowerCase();
      var score = 0;
      if (q && hay.indexOf(q) !== -1) score += 8;
      words.forEach(function (word) {
        if (hasWord(hay, word)) score += word.length >= 6 ? 3 : 2;
        if (hasWord(title, word)) score += 2;
      });
      return { doc: doc, score: score };
    }).filter(function (row) {
      return row.score >= 4;
    }).sort(function (a, b) {
      return b.score - a.score;
    }).map(function (row) {
      return row.doc;
    });
  }

  function renderTable() {
    var body = D.$("#crm-body");
    if (!body) return;
    body.replaceChildren();
    ACCOUNTS.filter(function (row) {
      return state.filter === "all" || row.status === state.filter;
    }).forEach(function (row) {
      var tr = document.createElement("tr");
      var tag = row.status === "overdue" ? "tag-overdue" : row.status === "watch" ? "tag-watch" : "tag-ok";
      tr.innerHTML = "<td>" + row.id + "</td><td>" + row.name + "</td><td>" + row.lane + "</td><td><span class=\"tag-pill " + tag + "\">" + row.status + (row.days ? " · " + row.days + " days" : "") + "</span></td>";
      body.appendChild(tr);
    });
  }

  function namedAccount(query) {
    var q = String(query || "").toLowerCase();
    return ACCOUNTS.filter(function (row) {
      return q.indexOf(row.name.toLowerCase()) !== -1 || q.indexOf(row.id.toLowerCase()) !== -1;
    })[0] || null;
  }

  function showAccountFilter(status) {
    state.filter = status;
    D.$all("[data-filter]").forEach(function (btn) {
      var on = btn.getAttribute("data-filter") === status;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderTable();
  }

  function financeRestricted(tier) {
    return tier === "pro" && ROLE_ACCESS[state.role].libs.indexOf("finance") === -1;
  }

  function opsRestricted(tier) {
    return tier === "pro" && ROLE_ACCESS[state.role].libs.indexOf("ops") === -1;
  }

  function answer(raw, tier) {
    var q = raw.toLowerCase();
    var wantsCredit = /credit hold|lift a hold|hold rules|credit-hold/.test(q);
    var wantsOverdue = /overdue|past due|collections/.test(q);
    var wantsWatch = /\bwatch\b/.test(q);
    var wantsCurrent = /\bcurrent\b/.test(q) && /account/.test(q);
    var wantsInvoiceDoc = /invoice handling|invoice guide|bill of lading|disputed charge/.test(q);
    var wantsSafety = /yard safety|high-vis|near miss|yellow line/.test(q);
    var wantsAccounts = /overdue|past due|account|crm|collections|invoice aging/.test(q);
    var account = namedAccount(raw);

    if (wantsCredit) {
      if (financeRestricted(tier) || (tier === "pro" && state.role === "operations")) {
        addMsg("bot", "Credit-hold rules are limited to Finance and Executive in this sample. Operations does not receive that document.");
        addLog("Restricted credit-hold lookup");
        return;
      }
      var credit = DOCS.filter(function (d) { return d.id === "credit"; })[0];
      addMsg("bot", credit.text + " Source: " + citeButton(credit) + ".");
      addLog("Answered from Credit Hold Rules");
      return;
    }

    if (tier === "pro" && (wantsOverdue || wantsAccounts) && financeRestricted(tier) && state.role === "operations") {
      addMsg("bot", "Operations can see the dispatch side of an account, but invoice aging sits with Finance. Switch to Finance or Executive to open that source. Sample restriction for this fictional company.");
      addLog("Restricted overdue lookup for Operations");
      return;
    }
    if (tier === "pro" && wantsInvoiceDoc && financeRestricted(tier)) {
      addMsg("bot", "Invoice handling sits in the Finance library. Switch to Finance or Executive to open that guide. Sample restriction for this fictional company.");
      addLog("Restricted invoice-guide lookup");
      return;
    }
    if (tier === "pro" && wantsSafety && opsRestricted(tier)) {
      addMsg("bot", "Yard safety notes sit in the Operations library. Switch to Operations or Executive to open that brief. Sample restriction for this fictional company.");
      addLog("Restricted yard-safety lookup");
      return;
    }

    if (tier === "starter" && wantsAccounts && !wantsInvoiceDoc) {
      addMsg("bot", "Account lookup sits in the Standard sample, which connects one structured data source. This Starter view answers from the document library only. Try a handbook, SOP, invoice-handling, or checklist question.");
      addLog("Starter view kept the question on documents");
      return;
    }

    if ((tier === "standard" || tier === "pro") && account) {
      var statusLine = account.status === "current" ? "current" : account.status + (account.days ? " · " + account.days + " days" : "");
      showAccountFilter(account.status);
      if (D.$("#query-box")) {
        D.$("#query-box").hidden = false;
        D.$("#query-box").textContent = "SELECT account_id, name, lane, status, days_overdue\nFROM sample_invoices\nWHERE account_id = '" + account.id + "';";
      }
      addMsg("bot", account.name + " (" + account.id + ") is on the " + account.lane + " lane and is " + statusLine + ". This lookup uses the sample invoice table for the fictional company.");
      addLog("Account lookup · " + account.name);
      return;
    }

    if ((tier === "standard" || tier === "pro") && wantsOverdue) {
      var overdue = ACCOUNTS.filter(function (a) { return a.status === "overdue"; });
      var citeDoc = DOCS.filter(function (d) { return d.id === (opsRestricted(tier) ? "invoice" : "escalate"); })[0];
      var policyLine = opsRestricted(tier)
        ? " Finance holds disputed invoices for the first 10 days while the account is reviewed."
        : " The escalation policy says to notify Finance after 14 days and pause premium pickups.";
      D.$("#query-box").hidden = false;
      D.$("#query-box").textContent = "SELECT account_id, name, days_overdue\nFROM sample_invoices\nWHERE status = 'overdue'\nORDER BY days_overdue DESC;";
      showAccountFilter("overdue");
      addMsg("bot", overdue.length + " sample accounts are overdue: " + overdue.map(function (a) { return a.name + " (" + a.days + " days)"; }).join(", ") + "." + policyLine + " Source: " + citeButton(citeDoc) + ".");
      addLog("Hybrid question · overdue accounts + escalation policy");
      return;
    }

    if ((tier === "standard" || tier === "pro") && wantsWatch) {
      var watch = ACCOUNTS.filter(function (a) { return a.status === "watch"; });
      showAccountFilter("watch");
      if (D.$("#query-box")) {
        D.$("#query-box").hidden = false;
        D.$("#query-box").textContent = "SELECT account_id, name, days_overdue\nFROM sample_invoices\nWHERE status = 'watch';";
      }
      addMsg("bot", watch.length + " sample account is on watch: " + watch.map(function (a) { return a.name + " (" + a.days + " days, " + a.lane + " lane)"; }).join(", ") + ". Watch status is synthetic sample data.");
      addLog("Structured question · watch accounts");
      return;
    }

    if ((tier === "standard" || tier === "pro") && wantsCurrent) {
      var current = ACCOUNTS.filter(function (a) { return a.status === "current"; });
      showAccountFilter("current");
      if (D.$("#query-box")) {
        D.$("#query-box").hidden = false;
        D.$("#query-box").textContent = "SELECT account_id, name, lane\nFROM sample_invoices\nWHERE status = 'current';";
      }
      addMsg("bot", current.length + " sample accounts are current: " + current.map(function (a) { return a.name + " (" + a.lane + " lane)"; }).join(", ") + ". Current status is synthetic sample data.");
      addLog("Structured question · current accounts");
      return;
    }

    var hits = searchDocs(raw, tier);
    if (!hits.length) {
      var fallback = DOCS.filter(function (d) { return allowedDoc(d, tier); })[0];
      addMsg("bot", "I could not match that in the sample library you can open. Try a handbook, SOP, or checklist question. Closest open document: " + citeButton(fallback) + ".");
      addLog("No match for “" + raw + "”");
      return;
    }
    var top = hits[0];
    addMsg("bot", top.text + " Source: " + citeButton(top) + ".");
    addLog("Answered from " + top.title);
  }

  function ask(text, tier) {
    var q = String(text || "").trim();
    if (!q) return;
    addMsg("user", q.replace(/</g, "&lt;"));
    D.$("#ask-input").value = "";
    window.setTimeout(function () { answer(q, tier); }, 280);
  }

  function renderLibrary(tier) {
    var list = D.$("#doc-results");
    if (!list) return;
    var q = (D.$("#doc-search").value || "").trim().toLowerCase();
    list.replaceChildren();
    DOCS.filter(function (doc) {
      if (!allowedDoc(doc, tier)) return false;
      if (!q) {
        var featured = ["handbook", "onboard", "comply", "escalate", "safety", "invoice", "credit", "privacy"];
        return featured.indexOf(doc.id) !== -1;
      }
      return (doc.title + " " + doc.text).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 8).forEach(function (doc) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cite";
      btn.setAttribute("data-doc", doc.id);
      btn.textContent = doc.title;
      li.appendChild(btn);
      list.appendChild(li);
    });
    if (!list.childElementCount) {
      var empty = document.createElement("li");
      empty.textContent = q
        ? "No documents match that keyword in the libraries this role can open."
        : "No sample documents are open for this role.";
      list.appendChild(empty);
    }
    var visible = DOCS.filter(function (d) { return allowedDoc(d, tier); }).length;
    D.$("#lib-count").textContent = tier === "pro"
      ? "3 sample libraries · " + visible + " documents in view for this role"
      : visible + " sample documents in view";
  }

  function onTier(tier) {
    renderLibrary(tier);
    renderTable();
    if (tier !== "pro") state.role = "executive";
    var roleNote = D.$("#role-note");
    if (roleNote) {
      roleNote.textContent = "Signed in as " + ROLE_ACCESS[state.role].label + ". Libraries: " + ROLE_ACCESS[state.role].libs.join(", ") + ".";
    }
    var sourceAccess = {
      executive: ["invoices", "dispatch", "inventory"],
      operations: ["dispatch", "inventory"],
      finance: ["invoices"]
    };
    var allowed = tier === "pro" ? sourceAccess[state.role] : ["invoices"];
    D.$all("[data-source-tab]").forEach(function (btn) {
      var name = btn.getAttribute("data-source-tab");
      btn.hidden = allowed.indexOf(name) === -1;
    });
    var first = allowed[0];
    ["invoices", "dispatch", "inventory"].forEach(function (key) {
      var panel = D.$("#source-" + key);
      if (panel) panel.hidden = key !== first;
    });
    D.$all("[data-source-tab]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-source-tab") === first ? "true" : "false");
    });
  }

  function init() {
    var tiers = D.initTiers({
      packages: {
        starter: {
          timeline: "Starter · 1 week",
          items: [
            "Up to about 50 documents",
            "One interface, as a web chat or an internal page",
            "Answer citations",
            "Test set of 20 questions"
          ]
        },
        standard: {
          timeline: "Standard · 1.5–2 weeks",
          items: [
            "Document library plus 1 structured data source, such as SQL, a CRM export, or spreadsheets",
            "Natural-language queries on structured data",
            "Test set of 50 questions",
            "Usage logging"
          ]
        },
        pro: {
          timeline: "Pro · 2.5–3 weeks",
          items: [
            "Multiple document libraries plus up to 3 data sources",
            "Role-based access",
            "Executive-summary generation from reports",
            "Monitoring and 30-day optimization"
          ]
        }
      },
      unlock: {
        starter: "This sample is a private chat over 50 documents, with citations and a 20-question test set.",
        standard: "This sample adds one structured data source, natural-language account questions, a 50-question test set, and a usage log.",
        pro: "This sample adds role-based libraries, up to three data sources, an executive summary, and monitoring."
      },
      onChange: onTier
    });

    addMsg("bot", "Ask about the Harborline sample handbook, onboarding SOP, or compliance checklist. Every answer cites a document. This company is fictional.");
    D.$("#ask-form").addEventListener("submit", function (event) {
      event.preventDefault();
      ask(D.$("#ask-input").value, tiers.get());
    });
    D.$all("[data-prompt]").forEach(function (btn) {
      btn.addEventListener("click", function () { ask(btn.getAttribute("data-prompt"), tiers.get()); });
    });
    D.$("#doc-search").addEventListener("input", function () { renderLibrary(tiers.get()); });
    document.addEventListener("click", function (event) {
      var cite = event.target.closest("[data-doc]");
      if (cite) openDoc(cite.getAttribute("data-doc"), cite);
    });
    var closeBtn = D.$("#doc-close");
    if (closeBtn) closeBtn.addEventListener("click", closeDoc);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeDoc();
    });
    D.$all("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-filter");
        D.$all("[data-filter]").forEach(function (b) {
          b.classList.toggle("is-on", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderTable();
      });
    });
    D.$all("[data-role]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.role = btn.getAttribute("data-role");
        D.$all("[data-role]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        onTier(tiers.get());
        addLog("Role switched to " + ROLE_ACCESS[state.role].label);
      });
    });
    D.$all("[data-source-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-source-tab");
        D.$all("[data-source-tab]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        ["invoices", "dispatch", "inventory"].forEach(function (key) {
          var panel = D.$("#source-" + key);
          if (panel) panel.hidden = key !== name;
        });
        addLog("Opened " + name + " source");
      });
    });
    var summaryBtn = D.$("#exec-summary");
    if (summaryBtn) {
      summaryBtn.addEventListener("click", function () {
        if (tiers.get() === "pro" && state.role !== "executive") {
          D.$("#exec-output").hidden = false;
          D.$("#exec-output").textContent = "Executive summaries are limited to the Executive role in this sample.";
          return;
        }
        D.$("#exec-output").hidden = false;
        D.$("#exec-output").textContent = "Harborline sample summary for the Executive role: Red Oak Foods is 18 days overdue, Northline Clinic Supply is 21 days overdue, and Pine Yard Metals is 16 days overdue. Cedar Wharf is on watch at 9 days. The escalation policy asks Operations to pause premium pickups after 14 days, and Finance still holds disputed invoices for the first 10 days. Synthetic figures for a fictional company.";
        addLog("Executive summary generated");
      });
    }
    onTier(tiers.get());
  }

  init();
})();
