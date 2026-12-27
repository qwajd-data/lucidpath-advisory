/* Client intake.
   Posts to the same FormSubmit endpoint as js/booking.js so replies
   reach qaseem@lucidpathadvisory.com. Only the selected service's
   answers are included. No prices or internal tier names. */
(function () {
  "use strict";

  var FORM_ENDPOINT = "https://formsubmit.co/ajax/qaseem@lucidpathadvisory.com";
  var CONTACT_EMAIL = "qaseem@lucidpathadvisory.com";
  var STEP_LABELS = ["Contact", "Service", "Details", "Context"];

  var ICONS = {
    report: "M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm8 1.5V8h4.5L14 3.5ZM7 11h10v2H7v-2Zm0 4h10v2H7v-2Zm0 4h6v2H7v-2Z",
    chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5v2h10V9H7Zm0 4v2h7v-2H7Z",
    bars: "M4 20V10h4v10H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4ZM2 21h20v1H2v-1Z",
    phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1 3v12h6V5H9Zm2 14.2h2V21h-2v-1.8Z",
    site: "M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-5v2h2v2H7v-2h2v-2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4h12v7H6V7Z",
    shield: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1 14-3.5-3.5 1.4-1.4L11 13.2l4.6-4.6 1.4 1.4L11 16Z"
  };

  var SECURITY_TRACKS = {
    founders: "AI App Security Audit",
    webpage: "Webpage & Web App Security Audit",
    lockdown: "Small Business — Security Audit & Roadmap",
    opsec: "Personal OpSec Audit & Action Plan",
    monthly: "Monthly check-ups"
  };

  var SERVICES = [
    {
      id: "report-automation",
      name: "AI Report Automation",
      blurb: "Automated recurring summaries, reporting pipelines, and theme tracking",
      icon: ICONS.report,
      questions: [
        {
          id: "sources",
          label: "How many distinct input sources feed your report today (e.g., emails, transcripts, PDFs, survey exports, tickets)?",
          type: "choice",
          required: true,
          options: ["1 source", "2–3 sources", "4–5 sources", "More than 5 / not sure"]
        },
        {
          id: "templates",
          label: "How many separate report templates or audience versions do you need?",
          type: "choice",
          required: true,
          options: ["1 template", "2–3 templates", "4+ templates"]
        },
        {
          id: "delivery",
          label: "How should reports run and be delivered?",
          type: "choice",
          required: true,
          options: [
            "On-demand / manual run",
            "Scheduled daily or weekly to Email",
            "Scheduled to Google Drive or SharePoint",
            "Not sure yet"
          ]
        },
        {
          id: "trends",
          label: "Do you need trend tracking, theme/sentiment tagging, or a review dashboard over time?",
          type: "choice",
          required: true,
          options: [
            "No — just clean reports",
            "Yes — trend & sentiment tracking + review dashboard",
            "Nice to have"
          ]
        },
        {
          id: "samples",
          label: "Do you have 2–3 sample past reports we can use to match your exact voice and format?",
          type: "choice",
          required: true,
          options: ["Yes, ready to share", "We can pull examples", "Starting from scratch"]
        }
      ]
    },
    {
      id: "private-ai",
      name: "Private AI Assistant",
      blurb: "Private Q&A over company documents and structured data inside your own accounts",
      icon: ICONS.chat,
      questions: [
        {
          id: "library",
          label: "Roughly how many documents should the assistant search, and where do they live today?",
          type: "choice-text",
          required: true,
          detailLabel: "Where do these documents live today?",
          detailPlaceholder: "SharePoint, Google Drive, a shared folder, Notion…",
          detailError: "Say where the documents live today.",
          options: ["Up to ~50 docs", "50–250 docs", "250+ docs across multiple libraries"]
        },
        {
          id: "structured",
          label: "Should it only answer from documents, or also query structured data (SQL, CRM exports, spreadsheets)?",
          type: "choice",
          required: true,
          options: [
            "Documents only",
            "Documents + 1 structured data source",
            "Documents + 2–3 data sources"
          ]
        },
        {
          id: "access",
          label: "Do different teams need role-based access controls so users only see cleared documents?",
          type: "choice",
          required: true,
          options: [
            "No — one shared access level",
            "Yes — role-based permissions needed",
            "Not sure yet"
          ]
        },
        {
          id: "summaries",
          label: "Do leadership users also want automated executive summaries generated from reports?",
          type: "choice",
          required: true,
          options: ["No", "Yes", "Maybe later"]
        },
        {
          id: "weekly",
          label: "What are 2–3 real questions your team asks every week that you want the assistant to answer accurately?",
          type: "textarea",
          required: true,
          placeholder: "One question per line works well.",
          detailError: "Share a few real questions your team asks."
        }
      ]
    },
    {
      id: "ml-dashboard",
      name: "Predictive ML & KPI Dashboard",
      blurb: "Executive KPI dashboards, data pipelines, and forecasting models",
      icon: ICONS.bars,
      questions: [
        {
          id: "systems",
          label: "Which systems hold your data today, and how many sources total?",
          type: "choice-text",
          required: true,
          detailLabel: "Name the tools or systems",
          detailPlaceholder: "Excel, SQL, QuickBooks, CRM…",
          detailError: "Name the tools or systems that hold the data.",
          options: ["1–2 sources", "3–4 sources", "5+ sources"]
        },
        {
          id: "cleanliness",
          label: "How clean is the historical data right now?",
          type: "choice",
          required: true,
          options: [
            "Ready to chart",
            "Needs some cleanup / standardization",
            "Messy — needs an automated cleaning pipeline"
          ]
        },
        {
          id: "forecast",
          label: "Do you need historical KPI tracking only, or predictive forecasting (demand, revenue, churn, costs)?",
          type: "choice",
          required: true,
          options: [
            "KPI dashboard only",
            "KPIs + 1 forecasting model",
            "KPIs + multi-segment forecasting & threshold alerts"
          ]
        },
        {
          id: "dashboards",
          label: "How many distinct dashboard views/audiences do you need, and how often should data refresh?",
          type: "choice",
          required: true,
          options: ["1 dashboard (1–3 pages)", "2 dashboards", "3–4 dashboards"]
        },
        {
          id: "history",
          label: "How much historical data do you have available?",
          type: "choice",
          required: true,
          options: ["Less than 12 months", "1–2 years", "2+ years", "Not sure"]
        }
      ]
    },
    {
      id: "web-to-app",
      name: "Website to App",
      blurb: "Turn your site or social presence into a branded iOS & Android app",
      icon: ICONS.phone,
      questions: [
        {
          id: "origin",
          label: "What are we building the app from?",
          type: "choice-text",
          required: true,
          detailLabel: "Website URL or social handle",
          detailPlaceholder: "https://… or @handle",
          detailError: "Add the website URL or social handle.",
          detailOptionalChoice: "Starting from scratch",
          options: [
            "Existing live website",
            "Instagram / Facebook / LinkedIn page",
            "Starting from scratch"
          ]
        },
        {
          id: "capabilities",
          label: "What should users be able to do inside the app?",
          type: "choice",
          required: true,
          options: [
            "Branded content + push notifications",
            "Add booking or ordering + AI assistant",
            "Add loyalty/rewards, custom features & usage dashboard"
          ]
        },
        {
          id: "booking-tool",
          label: "If you want booking or ordering, which tool/POS/calendar do you already use?",
          type: "text",
          required: false,
          placeholder: "Calendly, Square, Toast, Google Calendar…"
        },
        {
          id: "stores",
          label: "Do you already have Apple Developer and Google Play accounts under your business?",
          type: "choice",
          required: true,
          options: ["Yes, both", "One of them", "Neither yet — need guidance"]
        },
        {
          id: "must-haves",
          label: "Any must-have features or example apps you like?",
          type: "textarea",
          required: false,
          placeholder: "Optional. Name a feature or an app whose feel you like."
        }
      ]
    },
    {
      id: "business-websites",
      name: "Business Websites",
      blurb: "Modern custom business website with booking, intake, or AI tools",
      icon: ICONS.site,
      questions: [
        {
          id: "origin",
          label: "Are we modernizing an existing site or building from scratch / your social pages?",
          type: "choice-text",
          required: true,
          detailLabel: "Current URL or social handle",
          detailPlaceholder: "https://… or @handle",
          detailError: "Add the current URL or social handle.",
          detailOptionalChoice: "Starting from scratch",
          options: [
            "Redesigning an existing site",
            "Building from Instagram / Facebook / LinkedIn",
            "Starting from scratch"
          ]
        },
        {
          id: "pages",
          label: "Roughly how many pages do you need?",
          type: "choice",
          required: true,
          options: ["1–5 pages", "6–10 pages", "10+ pages / full custom"]
        },
        {
          id: "capabilities",
          label: "What should visitors be able to do on the site?",
          type: "choice",
          required: true,
          options: [
            "Simple contact or quote form",
            "Online booking or conditional intake forms + local SEO",
            "Built-in AI Q&A assistant, CRM/calendar sync, or interactive tools"
          ]
        },
        {
          id: "domain",
          label: "Do you already own your domain and hosting?",
          type: "choice",
          required: true,
          options: ["Yes, both", "Domain only", "Need help setting up"]
        },
        {
          id: "references",
          label: "Share 1–2 reference websites whose layout or navigation you love",
          type: "text",
          required: false,
          placeholder: "Optional. A URL, or a short note about the layout."
        }
      ]
    },
    {
      id: "security-audit",
      name: "Security Audit & Roadmap",
      blurb: "AI app and webpage audits, small-business roadmaps, personal OpSec action plans, and monthly check-ups",
      icon: ICONS.shield,
      questions: [
        {
          id: "track",
          label: "Which security track should we scope?",
          type: "choice",
          required: true,
          options: [
            "AI App Security Audit",
            "Webpage & Web App Security Audit",
            "Small Business — Security Audit & Roadmap",
            "Personal OpSec Audit & Action Plan",
            "Monthly check-ups",
            "More than one track"
          ]
        },
        {
          id: "timing",
          label: "Is this a one-time review, or do you also want monthly re-checks as things change?",
          type: "choice",
          required: true,
          options: [
            "One-time audit and roadmap",
            "One-time audit plus monthly check-ups",
            "Monthly check-ups only",
            "Not sure yet"
          ]
        },
        {
          id: "surface",
          label: "What should we look at first?",
          type: "choice-text",
          required: true,
          detailLabel: "Name the app, accounts, or systems",
          detailPlaceholder: "App or site URL, email/admin tools, or the accounts that matter most",
          detailError: "Name the app, site, accounts, or systems to review.",
          options: [
            "An AI app or agent before launch or after an update",
            "A webpage or web app, including forms, logins, and hosting",
            "Small-business email, banking, payroll, and staff logins",
            "Personal email, financial, and social accounts",
            "A mix of the above"
          ]
        },
        {
          id: "concern",
          label: "What is the main concern right now?",
          type: "choice",
          required: true,
          options: [
            "Prompt injection, exposed model keys, or AI agent permissions",
            "Webpage secrets, auth, headers, forms, or HTTPS and email authentication",
            "Exposed secrets, API keys, or open customer data",
            "Auth, permissions, or leftover staff logins",
            "Passwords, 2FA, backups, or SIM-swap risk",
            "Public personal data or a recent scare",
            "A general check before something ships"
          ]
        },
        {
          id: "access",
          label: "Can you share read-only access, screenshots, or a walkthrough when we start?",
          type: "choice",
          required: true,
          options: [
            "Yes, we can share read-only access or a walkthrough",
            "We can share screenshots and a call",
            "Need guidance on what to prepare"
          ]
        }
      ]
    }
  ];

  var form = document.getElementById("intake-form");
  if (!form) return;

  var wizard = document.getElementById("intake-wizard");
  var intro = document.getElementById("intake-intro");
  var successView = document.getElementById("intake-success");
  var errorView = document.getElementById("intake-error");
  var questionFields = document.getElementById("question-fields");
  var serviceList = document.getElementById("service-list");
  var backBtn = document.getElementById("intake-back");
  var nextBtn = document.getElementById("intake-next");
  var submitBtn = document.getElementById("intake-submit");
  var live = document.getElementById("intake-live");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    step: 1,
    maxStep: 1,
    serviceId: "",
    renderedServiceId: "",
    trackHint: "",
    answers: {},
    submitting: false,
    summaryText: "",
    subject: "",
    startedAt: Date.now()
  };
  var MIN_FILL_MS = 4000;
  var MIN_RESUBMIT_MS = 20000;

  function serviceById(id) {
    for (var i = 0; i < SERVICES.length; i += 1) {
      if (SERVICES[i].id === id) return SERVICES[i];
    }
    return null;
  }

  function domId(serviceId, qid) {
    return "q-" + serviceId + "-" + qid;
  }

  function oneLine(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  }

  function digitsOnly(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function announce(message) {
    if (live) live.textContent = message;
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function iconSpan(path) {
    var wrap = el("span", "offer-icon");
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"></path></svg>';
    return wrap;
  }

  function flag(required) {
    var span = el("span", required ? "req" : "opt");
    span.textContent = required ? "(required)" : "(optional)";
    return span;
  }

  function paintWithin(root) {
    if (!root) return;
    var cards = root.querySelectorAll(".choice, .service-card");
    Array.prototype.forEach.call(cards, function (card) {
      var input = card.querySelector('input[type="radio"]');
      card.classList.toggle("is-selected", !!(input && input.checked));
    });
  }

  function clearGroup(group) {
    if (!group) return;
    group.removeAttribute("aria-invalid");
    Array.prototype.forEach.call(group.querySelectorAll("[aria-invalid]"), function (node) {
      node.setAttribute("aria-invalid", "false");
    });
    var err = group.querySelector(".field-error");
    if (err) err.textContent = "";
  }

  function setFieldError(inputId, message) {
    var input = document.getElementById(inputId);
    var err = document.getElementById(inputId + "-error");
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
    if (err) err.textContent = message || "";
    return message ? input : null;
  }

  function setGroupError(group, message) {
    if (!group) return;
    var err = group.querySelector(".field-error");
    if (!message) {
      clearGroup(group);
      return;
    }
    group.setAttribute("aria-invalid", "true");
    if (err) err.textContent = message;
  }

  function selectedChoice(fs) {
    var selected = fs.querySelector('input[type="radio"]:checked');
    return selected ? selected.value : "";
  }

  function readAnswer(fs) {
    var detail = fs.querySelector(".detail-input");
    return {
      choice: selectedChoice(fs),
      text: detail ? detail.value.trim() : ""
    };
  }

  function formatAnswer(question, answer) {
    if (question.type === "choice") return answer.choice;
    if (question.type === "text" || question.type === "textarea") return answer.text;
    if (answer.choice && answer.text) return answer.choice + " — " + answer.text;
    return answer.choice || answer.text;
  }

  function detailRequired(fs) {
    var mode = fs.dataset.detailMode;
    if (mode === "always") return true;
    if (mode === "unless") {
      var choice = selectedChoice(fs);
      return !choice || choice !== fs.dataset.detailOptional;
    }
    return false;
  }

  function syncDetail(fs) {
    var input = fs.querySelector(".detail-input");
    var mode = fs.dataset.detailMode;
    if (!input || (mode !== "always" && mode !== "unless")) return;
    var required = detailRequired(fs);
    input.required = required;
    input.setAttribute("aria-required", required ? "true" : "false");
    var mark = fs.querySelector(".detail-flag");
    if (mark) {
      mark.className = required ? "detail-flag req" : "detail-flag opt";
      mark.textContent = required ? "(required)" : "(optional)";
    }
  }

  function saveCurrentAnswers() {
    var service = serviceById(state.renderedServiceId);
    if (!service) return;
    var bucket = {};
    service.questions.forEach(function (question) {
      var fs = document.getElementById(domId(service.id, question.id));
      if (!fs) return;
      bucket[question.id] = readAnswer(fs);
    });
    state.answers[service.id] = bucket;
  }

  function renderQuestions(service) {
    questionFields.replaceChildren();
    var cached = state.answers[service.id] || {};
    document.getElementById("questions-title").textContent = service.name;
    document.getElementById("questions-lead").textContent = "Five questions for " + service.name + ".";
    service.questions.forEach(function (question, index) {
      var saved = cached[question.id] || {};
      if (service.id === "security-audit" && question.id === "track" && !saved.choice && state.trackHint) {
        saved = { choice: state.trackHint, text: "" };
      }
      questionFields.appendChild(renderQuestion(service, question, index, saved));
    });
  }

  function renderQuestion(service, question, index, saved) {
    var id = domId(service.id, question.id);
    var errorId = id + "-error";
    var isChoice = question.type === "choice" || question.type === "choice-text";
    var fs = el(isChoice ? "fieldset" : "div", "choice-set");
    fs.id = id;
    fs.dataset.questionId = question.id;
    fs.setAttribute("aria-describedby", errorId);

    if (isChoice) {
      var legend = document.createElement("legend");
      legend.appendChild(document.createTextNode(question.label + " "));
      legend.appendChild(flag(question.required));
      fs.appendChild(legend);

      var choices = el("div", "choices");
      question.options.forEach(function (option, optionIndex) {
        var label = el("label", "choice");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = service.id + "-" + question.id;
        input.value = option;
        input.id = id + "-opt-" + optionIndex;
        if (question.required) input.required = true;
        input.setAttribute("aria-describedby", errorId);
        if (saved.choice === option) input.checked = true;
        var text = document.createElement("span");
        text.textContent = option;
        label.appendChild(input);
        label.appendChild(text);
        choices.appendChild(label);
      });
      fs.appendChild(choices);
    }

    if (question.type === "choice-text") {
      fs.dataset.detailMode = question.detailOptionalChoice ? "unless" : "always";
      if (question.detailOptionalChoice) fs.dataset.detailOptional = question.detailOptionalChoice;
      fs.appendChild(detailControl(id, errorId, question, saved.text || "", false));
    } else if (question.type === "text" || question.type === "textarea") {
      fs.dataset.detailMode = "never";
      fs.appendChild(detailControl(id, errorId, question, saved.text || "", question.type === "textarea"));
    }

    var err = el("p", "field-error");
    err.id = errorId;
    fs.appendChild(err);
    paintWithin(fs);
    syncDetail(fs);
    return fs;
  }

  function detailControl(id, errorId, question, value, multiline) {
    var wrap = el("div", "field detail-field");
    var label = document.createElement("label");
    var inputId = id + "-detail";
    label.htmlFor = inputId;
    label.appendChild(document.createTextNode((question.detailLabel || question.label) + " "));
    var mark = flag(!!question.required && question.type !== "choice-text");
    mark.classList.add("detail-flag");
    if (question.type === "choice-text") {
      mark.className = "detail-flag opt";
      mark.textContent = "(optional)";
    }
    label.appendChild(mark);
    var input = document.createElement(multiline ? "textarea" : "input");
    input.className = "detail-input";
    input.id = inputId;
    if (!multiline) input.type = "text";
    if (multiline) input.rows = 5;
    input.maxLength = multiline ? 2000 : 180;
    input.placeholder = question.placeholder || question.detailPlaceholder || "";
    input.setAttribute("aria-describedby", errorId);
    if (question.type !== "choice-text" && question.required) {
      input.required = true;
      input.setAttribute("aria-required", "true");
    }
    if (value) input.value = value;
    wrap.appendChild(label);
    wrap.appendChild(input);
    return wrap;
  }

  function renderServiceCards(selectedId) {
    serviceList.replaceChildren();
    SERVICES.forEach(function (service) {
      var label = el("label", "service-card");
      label.setAttribute("data-service", service.id);
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "service";
      input.value = service.id;
      input.required = true;
      if (service.id === selectedId) input.checked = true;
      var copy = el("span", "service-copy");
      var name = el("span", "service-name");
      name.textContent = service.name;
      var blurb = el("span", "service-blurb");
      blurb.textContent = service.blurb;
      copy.appendChild(name);
      copy.appendChild(blurb);
      label.appendChild(iconSpan(service.icon));
      label.appendChild(copy);
      label.appendChild(input);
      serviceList.appendChild(label);
    });
    paintWithin(serviceList);
  }

  function writeServiceParam(id) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      url.searchParams.set("service", id);
      window.history.replaceState(null, "", url);
    } catch (err) {
      return;
    }
  }

  function updatePreselect() {
    var note = document.getElementById("preselect-note");
    var service = serviceById(state.serviceId);
    if (!service) {
      note.hidden = true;
      note.textContent = "";
      return;
    }
    note.hidden = false;
    note.textContent = service.id === "security-audit"
      ? "Selected service: " + service.name + ". You can change it on the next step. Personal requests can use your name as the company."
      : "Selected service: " + service.name + ". You can change it on the next step.";
  }

  function selectService(id) {
    if (!serviceById(id)) return;
    if (id === state.serviceId && state.renderedServiceId === id) {
      writeServiceParam(id);
      updatePreselect();
      return;
    }
    saveCurrentAnswers();
    state.serviceId = id;
    state.renderedServiceId = id;
    renderQuestions(serviceById(id));
    writeServiceParam(id);
    updatePreselect();
  }

  function showStep(step, fromUser) {
    state.step = step;
    if (step > state.maxStep) state.maxStep = step;
    Array.prototype.forEach.call(form.querySelectorAll("[data-step]"), function (section) {
      section.hidden = Number(section.getAttribute("data-step")) !== step;
    });
    backBtn.hidden = step === 1;
    nextBtn.hidden = step === 4;
    submitBtn.hidden = step !== 4;
    updateProgress();
    if (!fromUser) return;
    var heading = form.querySelector('[data-step="' + step + '"] .step-title');
    if (heading) heading.focus();
    var card = document.getElementById("intake-card");
    if (card && card.scrollIntoView) {
      card.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    }
    if (heading) announce("Step " + step + " of 4. " + heading.textContent);
  }

  function updateProgress() {
    for (var i = 1; i <= 4; i += 1) {
      var btn = document.getElementById("step-btn-" + i);
      var status = "not started";
      btn.classList.toggle("is-complete", i < state.step);
      btn.disabled = i > state.maxStep;
      if (i === state.step) {
        btn.setAttribute("aria-current", "step");
        status = "current";
      } else {
        btn.removeAttribute("aria-current");
        if (i < state.step) status = "completed";
      }
      btn.setAttribute("aria-label", i + " " + STEP_LABELS[i - 1] + ", step " + i + " of 4, " + status);
    }
  }

  function validateContact() {
    var first = null;
    function fail(id, message) {
      var node = setFieldError(id, message);
      if (node && !first) first = node;
    }
    var name = oneLine(document.getElementById("intake-name").value);
    var email = document.getElementById("intake-email").value.trim();
    var company = oneLine(document.getElementById("intake-company").value);
    var phone = document.getElementById("intake-phone").value.trim();
    fail("intake-name", name.length >= 2 ? "" : "Enter your full name.");
    fail("intake-email", isValidEmail(email) ? "" : "Enter a valid work email.");
    fail("intake-company", company ? "" : "Enter your company name.");
    setFieldError("intake-role", "");
    if (phone && digitsOnly(phone).length < 7) {
      fail("intake-phone", "Enter a phone number we can reach, or leave this blank.");
    } else {
      setFieldError("intake-phone", "");
    }
    return first;
  }

  function validateService() {
    var block = document.getElementById("service-block");
    if (!state.serviceId || !serviceById(state.serviceId)) {
      setGroupError(block, "Choose a service to continue.");
      var radio = serviceList.querySelector('input[type="radio"]');
      return radio || block;
    }
    clearGroup(block);
    return null;
  }

  function validateQuestions() {
    var service = serviceById(state.serviceId);
    if (!service) return validateService();
    if (!document.getElementById(domId(service.id, service.questions[0].id))) {
      renderQuestions(service);
    }
    var first = null;
    service.questions.forEach(function (question) {
      var fs = document.getElementById(domId(service.id, question.id));
      if (!fs) return;
      syncDetail(fs);
      var problem = questionProblem(question, fs);
      if (!problem) {
        clearGroup(fs);
        return;
      }
      setGroupError(fs, problem.message);
      var target = fs.querySelector(problem.focus) || fs.querySelector("input, textarea");
      if (target) target.setAttribute("aria-invalid", "true");
      if (!first) first = target || fs;
    });
    return first;
  }

  function questionProblem(question, fs) {
    var answer = readAnswer(fs);
    if ((question.type === "choice" || question.type === "choice-text") && question.required && !answer.choice) {
      return { message: "Choose one option.", focus: 'input[type="radio"]' };
    }
    if (question.type === "choice-text" && detailRequired(fs) && !answer.text) {
      return { message: question.detailError || "Add a short detail.", focus: ".detail-input" };
    }
    if ((question.type === "text" || question.type === "textarea") && question.required && !answer.text) {
      return { message: question.detailError || "Add a short answer.", focus: ".detail-input" };
    }
    return null;
  }

  function validateContext() {
    var first = null;
    var goal = document.getElementById("intake-goal").value.trim();
    var goalNode = setFieldError("intake-goal", goal ? "" : "Describe the bottleneck or goal that made you reach out.");
    if (goalNode) first = goalNode;
    var timeline = form.querySelector('input[name="timeline"]:checked');
    var timelineBlock = document.getElementById("timeline-block");
    if (!timeline) {
      setGroupError(timelineBlock, "Choose a target timeline.");
      if (!first) first = timelineBlock.querySelector('input[type="radio"]') || timelineBlock;
    } else {
      clearGroup(timelineBlock);
    }
    return first;
  }

  function validateStep(step, shouldFocus) {
    if (shouldFocus === undefined) shouldFocus = true;
    var invalid = null;
    if (step === 1) invalid = validateContact();
    else if (step === 2) invalid = validateService();
    else if (step === 3) invalid = validateQuestions();
    else if (step === 4) invalid = validateContext();
    if (!invalid) return true;
    if (shouldFocus && typeof invalid.focus === "function") invalid.focus();
    if (shouldFocus) announce("Please complete the required fields.");
    return false;
  }

  function validateThrough(target) {
    var step = state.step;
    while (step < target) {
      if (!validateStep(step, false)) {
        if (state.step !== step) showStep(step, false);
        validateStep(step, true);
        return false;
      }
      step += 1;
    }
    return true;
  }

  function goNext() {
    if (!validateStep(state.step)) return;
    if (state.step < 4) showStep(state.step + 1, true);
  }

  function goBack() {
    if (state.step > 1) showStep(state.step - 1, true);
  }

  function blank(value) {
    return value ? value : "—";
  }

  function collectPayload() {
    var service = serviceById(state.serviceId);
    var timeline = form.querySelector('input[name="timeline"]:checked');
    var questions = service.questions.map(function (question) {
      var fs = document.getElementById(domId(service.id, question.id));
      var answer = fs ? readAnswer(fs) : { choice: "", text: "" };
      return {
        label: question.label,
        value: formatAnswer(question, answer)
      };
    });
    return {
      name: oneLine(document.getElementById("intake-name").value),
      email: document.getElementById("intake-email").value.trim(),
      company: oneLine(document.getElementById("intake-company").value),
      role: oneLine(document.getElementById("intake-role").value),
      phone: document.getElementById("intake-phone").value.trim(),
      serviceId: service.id,
      serviceName: service.name,
      questions: questions,
      goal: document.getElementById("intake-goal").value.trim(),
      timeline: timeline ? timeline.value : "",
      compliance: oneLine(document.getElementById("intake-compliance").value),
      win: oneLine(document.getElementById("intake-win").value),
      honey: document.getElementById("intake-honey").value
    };
  }

  function summaryText(data) {
    var lines = [
      "Lucid Path Intake — " + data.serviceName + " — " + data.company,
      "",
      "Full name: " + data.name,
      "Work email: " + data.email,
      "Company name: " + data.company,
      "Role / title: " + blank(data.role),
      "Phone: " + blank(data.phone),
      "",
      "Service: " + data.serviceName,
      ""
    ];
    data.questions.forEach(function (question, index) {
      lines.push((index + 1) + ". " + question.label);
      lines.push(blank(question.value));
      lines.push("");
    });
    lines.push("What bottleneck or goal made you reach out right now?");
    lines.push(data.goal);
    lines.push("");
    lines.push("Target timeline: " + data.timeline);
    lines.push("Any data residency, compliance, or account-ownership requirements?");
    lines.push(blank(data.compliance));
    lines.push("");
    lines.push("What does a clear win look like 30 days after launch?");
    lines.push(blank(data.win));
    return lines.join("\n");
  }

  function subjectLine(data) {
    return "Lucid Path Intake — " + data.serviceName + " — " + data.company;
  }

  function mailtoHref(subject, body) {
    return "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function addSummaryRow(dl, term, value) {
    var wrap = el("div");
    var dt = document.createElement("dt");
    dt.textContent = term;
    var dd = document.createElement("dd");
    dd.textContent = blank(value);
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  function renderSummary(data) {
    var dl = el("dl", "summary");
    addSummaryRow(dl, "Full name", data.name);
    addSummaryRow(dl, "Work email", data.email);
    addSummaryRow(dl, "Company", data.company);
    addSummaryRow(dl, "Role / title", data.role);
    addSummaryRow(dl, "Phone", data.phone);
    addSummaryRow(dl, "Service", data.serviceName);
    data.questions.forEach(function (question, index) {
      addSummaryRow(dl, (index + 1) + ". " + question.label, question.value);
    });
    addSummaryRow(dl, "Bottleneck or goal", data.goal);
    addSummaryRow(dl, "Target timeline", data.timeline);
    addSummaryRow(dl, "Compliance or ownership", data.compliance);
    addSummaryRow(dl, "Win 30 days after launch", data.win);
    var mount = document.getElementById("summary-mount");
    mount.replaceChildren(dl);
  }

  function showSuccess(data) {
    state.summaryText = summaryText(data);
    state.subject = subjectLine(data);
    renderSummary(data);
    document.getElementById("success-lead").textContent =
      "Thanks, " + data.name.split(" ")[0] + ". Qaseem has your " + data.serviceName + " intake for " + data.company + " and will reply by email.";
    document.getElementById("copy-status").textContent = "";
    document.getElementById("copy-summary").textContent = "Copy summary";
    intro.hidden = true;
    wizard.hidden = true;
    errorView.hidden = true;
    successView.hidden = false;
    announce("Intake received for " + data.company + ".");
    document.getElementById("success-title").focus();
  }

  function showError(data) {
    state.summaryText = summaryText(data);
    state.subject = subjectLine(data);
    document.getElementById("intake-mailto").href = mailtoHref(state.subject, state.summaryText);
    intro.hidden = true;
    wizard.hidden = true;
    successView.hidden = true;
    errorView.hidden = false;
    announce("The online form could not be sent. Use the email link so the answers are not lost.");
    document.getElementById("error-title").focus();
  }

  function setSubmitting(on) {
    state.submitting = on;
    submitBtn.disabled = on;
    form.setAttribute("aria-busy", on ? "true" : "false");
    document.getElementById("intake-submit-label").textContent = on ? "Sending…" : "Send intake";
  }

  function submissionBody(data) {
    var body = {
      _subject: subjectLine(data),
      _template: "table",
      _captcha: "false",
      _replyto: data.email,
      _honey: data.honey,
      "Full name": data.name,
      "Work email": data.email,
      "Company name": data.company,
      "Role / title": blank(data.role),
      "Phone": blank(data.phone),
      "Service": data.serviceName
    };
    data.questions.forEach(function (question) {
      body[question.label] = blank(question.value);
    });
    body["What bottleneck or goal made you reach out right now?"] = data.goal;
    body["Target timeline"] = data.timeline;
    body["Any data residency, compliance, or account-ownership requirements?"] = blank(data.compliance);
    body["What does a clear win look like 30 days after launch?"] = blank(data.win);
    return body;
  }

  function sendIntake(data) {
    setSubmitting(true);
    window.fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(submissionBody(data))
    }).then(function (res) {
      if (!res.ok) throw new Error("FormSubmit " + res.status);
      return res.json().catch(function () { return {}; });
    }).then(function (result) {
      if (result && (result.success === "false" || result.success === false)) {
        throw new Error(result.message || "FormSubmit rejected the request");
      }
      try { sessionStorage.setItem("lp-intake-sent", String(Date.now())); } catch (err) {}
      showSuccess(data);
    }).catch(function () {
      showError(data);
    }).then(function () {
      setSubmitting(false);
    });
  }

  function copySummary() {
    var text = state.summaryText;
    var status = document.getElementById("copy-status");
    var button = document.getElementById("copy-summary");
    function markCopied() {
      status.textContent = "Summary copied.";
      button.textContent = "Copied";
      window.setTimeout(function () {
        if (button.textContent === "Copied") button.textContent = "Copy summary";
      }, 2000);
    }
    function fallbackCopy() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      area.remove();
      if (ok) {
        markCopied();
        return;
      }
      var mount = document.getElementById("summary-mount");
      if (mount && window.getSelection && document.createRange) {
        var range = document.createRange();
        range.selectNodeContents(mount);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = "Clipboard blocked. The summary is selected so you can copy it.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied, fallbackCopy);
      return;
    }
    fallbackCopy();
  }

  function initialServiceId() {
    try {
      var params = new URLSearchParams(window.location.search);
      var requested = String(params.get("service") || "").trim().toLowerCase();
      return serviceById(requested) ? requested : "";
    } catch (err) {
      return "";
    }
  }

  function initialTrackHint() {
    try {
      var params = new URLSearchParams(window.location.search);
      var requested = String(params.get("track") || "").trim().toLowerCase();
      return SECURITY_TRACKS[requested] || "";
    } catch (err) {
      return "";
    }
  }

  form.addEventListener("input", function (event) {
    var group = event.target.closest(".choice-set");
    if (group) {
      clearGroup(group);
      return;
    }
    var field = event.target.closest(".field");
    if (!field) return;
    var input = field.querySelector("input, textarea");
    var err = field.querySelector(".field-error");
    if (input) input.setAttribute("aria-invalid", "false");
    if (err) err.textContent = "";
  });

  form.addEventListener("change", function (event) {
    var card = event.target.closest(".choice, .service-card");
    if (card && card.parentElement) paintWithin(card.parentElement);
    if (event.target.name === "service") {
      selectService(event.target.value);
      clearGroup(document.getElementById("service-block"));
      return;
    }
    var group = event.target.closest(".choice-set");
    if (!group) return;
    syncDetail(group);
    clearGroup(group);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (state.submitting) return;
    if (document.getElementById("intake-honey").value) return;
    if (state.step < 4) {
      goNext();
      return;
    }
    if (Date.now() - state.startedAt < MIN_FILL_MS) {
      announce("Please take a moment to review your answers, then send again.");
      return;
    }
    try {
      var lastSent = Number(sessionStorage.getItem("lp-intake-sent") || "0");
      if (lastSent && Date.now() - lastSent < MIN_RESUBMIT_MS) {
        announce("An intake was just sent. Wait a few seconds before sending another.");
        return;
      }
    } catch (err) {}
    if (!validateThrough(4) || !validateStep(4)) return;
    sendIntake(collectPayload());
  });

  nextBtn.addEventListener("click", goNext);
  backBtn.addEventListener("click", goBack);

  for (var step = 1; step <= 4; step += 1) {
    document.getElementById("step-btn-" + step).addEventListener("click", function (event) {
      var target = Number(event.currentTarget.getAttribute("data-step-target"));
      if (event.currentTarget.disabled || target === state.step) return;
      if (target > state.step && !validateThrough(target)) return;
      showStep(target, true);
    });
  }

  document.getElementById("copy-summary").addEventListener("click", copySummary);
  document.getElementById("intake-retry").addEventListener("click", function () {
    errorView.hidden = true;
    intro.hidden = false;
    wizard.hidden = false;
    showStep(4, false);
    announce("Back on the form. You can send the intake again.");
    submitBtn.focus();
  });

  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  var initial = initialServiceId();
  state.trackHint = initialTrackHint();
  renderServiceCards(initial);
  if (initial) selectService(initial);
  showStep(1, false);
})();
