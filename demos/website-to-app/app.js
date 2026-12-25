/* Bayou Oak Family Dental — interactive Website-to-App demo.
   Fictional Houston clinic. All state stays in this browser. No network calls. */
(function () {
  "use strict";

  var HOURS = {
    Sun: null,
    Mon: [7.5, 17],
    Tue: [7.5, 17],
    Wed: [7.5, 17],
    Thu: [7.5, 17],
    Fri: [7.5, 13],
    Sat: [8, 12]
  };
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DAY_LONG = {
    Sun: "Sunday", Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday",
    Thu: "Thursday", Fri: "Friday", Sat: "Saturday"
  };

  var CHIPS = [
    { label: "Hours", ask: "What are your hours?" },
    { label: "Insurance", ask: "Do you take my insurance?" },
    { label: "Parking", ask: "Where do I park?" },
    { label: "Emergency", ask: "I have a toothache. Can I come in today?" },
    { label: "Cleaning", ask: "How long is a cleaning?" },
    { label: "Whitening", ask: "Do you offer whitening?" }
  ];

  var SOURCE = "Bayou Oak sample guide";
  var KB = [
    {
      id: "emergency",
      keys: ["toothache", "tooth ache", "emergency", "same day", "come in today", "cracked", "knocked", "swelling", "broken tooth", "hurts", "hurt", "aching", "pain", "urgent", "walk in", "abscess", "bleeding"],
      text: "Yes. Call (713) 555-0186 and ask for a same-day visit — the sample schedule holds time for toothaches, cracked teeth, and swellings. If a tooth is knocked out, keep it moist in milk or your own saliva and come in as soon as you can. Trouble breathing, or swelling that is spreading, belongs in an emergency room. This is general demo information, not medical advice."
    },
    {
      id: "whitening",
      keys: ["whiten", "whitening", "bleach", "bleaching", "trays", "shade"],
      text: "Yes — in-office whitening and take-home trays. Book a whitening consult first. Whitening isn’t a fit with untreated cavities or very sensitive teeth, and the consult is a shade check and a conversation, not the treatment itself."
    },
    {
      id: "cleaning",
      keys: ["cleaning", "cleanings", "hygiene", "hygienist", "prophy", "six month", "6 month", "checkup", "check up"],
      text: "A routine adult cleaning and exam is about 60 minutes. New patients should arrive 15 minutes early. Most people are due every six months, and the app can preview the recall reminder that would nudge you when that time comes."
    },
    {
      id: "insurance",
      keys: ["insurance", "insure", "delta", "cigna", "metlife", "aetna", "guardian", "ppo", "medicaid", "hmo", "coverage", "dental plan"],
      text: "In this sample, Bayou Oak accepts most PPO plans — Delta Dental, Cigna, MetLife, Aetna, and Guardian — and files the claim for you. Medicaid and HMO plans are not accepted. A coordinator would confirm benefits before a real visit. This isn’t a coverage quote."
    },
    {
      id: "parking",
      keys: ["parking", "park", "garage"],
      text: "Park free in the lot behind the building. The entrance is off Bayou Oak Lane, and the elevator in the lobby goes to suite 200. The address is fictional and exists only in this demo."
    },
    {
      id: "kids",
      keys: ["child", "children", "kid", "kids", "pediatric", "toddler", "baby", "first tooth"],
      text: "The sample practice sees children from the first tooth through the teen years. A first visit is a knee-to-knee look and a gentle cleaning if the child is ready, and a parent stays in the room. Ask for a child cleaning on the Book tab."
    },
    {
      id: "payment",
      keys: ["payment", "cost", "price", "how much", "hsa", "copay", "out of pocket"],
      text: "Sample policy: estimated patient portions are collected at the visit, and PPO insurance is billed for the rest. Cards and HSA cards are welcome. This demo doesn’t take payment."
    },
    {
      id: "cancel",
      keys: ["cancel", "cancellation", "reschedule", "no show", "late policy"],
      text: "Sample policy: please give 24 hours’ notice to change or cancel. Call (713) 555-0186. This demo can’t change a real appointment, because none exist."
    },
    {
      id: "new",
      keys: ["new patient", "first visit", "first time", "new to the"],
      text: "A first visit is a new-patient exam. Arrive 15 minutes early with a photo ID and, if you use insurance, the card. Treatment comes after that exam. You can request it on the Book tab."
    },
    {
      id: "doctors",
      keys: ["doctor", "dentist", "vasquez", "shah", "provider", "who will i see"],
      text: "The sample roster is Dr. Elena Vasquez and Dr. Priya Shah. Both are fictional. A real app would show who you’re scheduled with once the clinic confirms."
    },
    {
      id: "hours",
      keys: ["hour", "hours", "open", "opening", "close", "closing", "closed", "saturday", "sunday", "weekend", "what time"],
      text: "Monday through Thursday we’re open 7:30 AM to 5:00 PM. Friday is 7:30 AM to 1:00 PM, Saturday 8:00 AM to noon, and Sunday we’re closed. Hours follow America/Chicago. This is sample information for a fictional clinic."
    },
    {
      id: "location",
      keys: ["address", "located", "location", "where are you", "where is the", "directions", "heights", "suite"],
      text: "Bayou Oak Family Dental is a fictional practice at 2100 Bayou Oak Lane, Suite 200, Houston, TX 77008, in the Heights. The sample notes put a free lot behind the building. Please don’t navigate there — the address isn’t real."
    },
    {
      id: "booking",
      keys: ["book", "booking", "appointment", "schedule", "reserve"],
      text: "Open the Book tab, choose a service, a preferred day and time, and a name and phone number. The request stays in this browser and can drop a sample reminder on the phone. A real build would send it to the clinic’s calendar."
    }
  ];

  var GREETING = {
    text: "Hi — I can answer from Bayou Oak’s sample notes: hours, insurance, parking, same-day visits, cleanings, and whitening. I’m not a dentist, and this isn’t medical advice.",
    source: SOURCE
  };
  var FALLBACK = {
    text: "I don’t have that in the sample notes. I can help with hours, insurance, parking, same-day visits, cleanings, and whitening — or you can call (713) 555-0186. This assistant is scripted for the demo, not a dentist, and not medical advice.",
    source: SOURCE
  };

  var seq = 1;
  var state = {
    tab: "home",
    notes: [{
      id: "n0",
      kind: "recall",
      title: "Time for a cleaning",
      body: "Jordan Hale is due for a six-month visit. This sample reminder was already on the phone.",
      at: Date.now() - 1000 * 60 * 60 * 26,
      unread: true
    }],
    appointments: [],
    lastNoteId: "n0",
    pushTimer: 0,
    dialogReturn: null,
    thinking: false,
    latestRequest: null
  };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var screenRoot = document.getElementById("screen-root");
  var thread = document.getElementById("thread");
  var live = document.getElementById("live");

  function houstonParts(date) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date || new Date());
    var get = function (type) {
      var found = parts.find(function (p) { return p.type === type; });
      return found ? found.value : "";
    };
    var hour = Number(get("hour"));
    if (hour === 24) hour = 0;
    return {
      weekday: get("weekday"),
      hour: hour,
      minute: Number(get("minute")),
      iso: get("year") + "-" + get("month") + "-" + get("day")
    };
  }

  function addDays(iso, n) {
    var bits = iso.split("-").map(Number);
    var dt = new Date(bits[0], bits[1] - 1, bits[2]);
    dt.setDate(dt.getDate() + n);
    var mm = String(dt.getMonth() + 1).padStart(2, "0");
    var dd = String(dt.getDate()).padStart(2, "0");
    return dt.getFullYear() + "-" + mm + "-" + dd;
  }

  function weekdayOfISO(iso) {
    var bits = iso.split("-").map(Number);
    return DAYS[new Date(bits[0], bits[1] - 1, bits[2]).getDay()];
  }

  function nextWeekday(target) {
    var iso = houstonParts().iso;
    var bits = iso.split("-").map(Number);
    var dt = new Date(bits[0], bits[1] - 1, bits[2]);
    var add = (target - dt.getDay() + 7) % 7;
    if (add === 0) add = 7;
    dt.setDate(dt.getDate() + add);
    var mm = String(dt.getMonth() + 1).padStart(2, "0");
    var dd = String(dt.getDate()).padStart(2, "0");
    return dt.getFullYear() + "-" + mm + "-" + dd;
  }

  function labelTime(t) {
    var h = Math.floor(t);
    var m = Math.round((t - h) * 60);
    var ampm = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + ":" + String(m).padStart(2, "0") + " " + ampm;
  }

  function valueTime(t) {
    var h = Math.floor(t);
    var m = Math.round((t - h) * 60);
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function formatTimeValue(hhmm) {
    var bits = hhmm.split(":").map(Number);
    var h = bits[0];
    var m = bits[1];
    var ampm = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + ":" + String(m).padStart(2, "0") + " " + ampm;
  }

  function formatISO(iso) {
    var bits = iso.split("-").map(Number);
    return new Date(bits[0], bits[1] - 1, bits[2]).toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric"
    });
  }

  function norm(s) {
    return " " + String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }

  function hasKey(hay, key) {
    var needle = " " + key.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    return hay.indexOf(needle) !== -1;
  }

  function findAnswer(raw) {
    var inner = norm(raw).trim();
    if (/^(hi|hello|hey|thanks|thank you|good morning|good afternoon|good evening|howdy|help|what can you do|what do you know)$/.test(inner)) {
      return GREETING;
    }
    var hay = norm(raw);
    var best = null;
    var bestScore = 0;
    KB.forEach(function (item) {
      var score = 0;
      item.keys.forEach(function (key) {
        if (hasKey(hay, key)) {
          var n = key.replace(/[^a-z0-9]/g, "").length;
          score += n >= 8 ? 3 : n >= 4 ? 2 : 1;
        }
      });
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    });
    if (!best) return FALLBACK;
    return { text: best.text, source: SOURCE };
  }

  function announce(text) {
    live.textContent = "";
    window.setTimeout(function () { live.textContent = text; }, 30);
  }

  function svgIcon(id) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + id);
    svg.appendChild(use);
    return svg;
  }

  function updateClock() {
    var label = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date());
    document.getElementById("status-time").textContent = label;
    var status = statusNow();
    var pill = document.getElementById("open-pill");
    document.getElementById("open-text").textContent = status.text;
    pill.classList.toggle("is-closed", !status.open);
    var today = houstonParts().weekday;
    document.querySelectorAll("#hours [data-days]").forEach(function (row) {
      row.classList.toggle("is-today", row.getAttribute("data-days").split(" ").indexOf(today) !== -1);
    });
  }

  function statusNow() {
    var p = houstonParts();
    var span = HOURS[p.weekday];
    var now = p.hour + p.minute / 60;
    if (span && now >= span[0] && now < span[1]) {
      return { open: true, text: "Open · closes " + labelTime(span[1]) };
    }
    if (span && now < span[0]) {
      return { open: false, text: "Closed · opens " + labelTime(span[0]) };
    }
    var idx = DAYS.indexOf(p.weekday);
    for (var i = 1; i <= 7; i++) {
      var name = DAYS[(idx + i) % 7];
      if (HOURS[name]) {
        return { open: false, text: "Closed · opens " + DAY_LONG[name] + " " + labelTime(HOURS[name][0]) };
      }
    }
    return { open: false, text: "Closed" };
  }

  function syncTone() {
    var homeScroll = document.getElementById("home-scroll");
    var onHero = state.tab === "home" && homeScroll.scrollTop < 28;
    screenRoot.classList.toggle("tone-light", onHero);
  }

  function setTab(name, writeHash) {
    if (["home", "book", "ask", "alerts"].indexOf(name) === -1) name = "home";
    state.tab = name;
    document.querySelectorAll(".screen").forEach(function (screen) {
      var on = screen.getAttribute("data-tab") === name;
      screen.hidden = !on;
      screen.classList.toggle("is-active", on);
    });
    document.querySelectorAll(".tab").forEach(function (tab) {
      var on = tab.getAttribute("data-tab") === name;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    syncTone();
    if (name === "ask") thread.scrollTop = thread.scrollHeight;
    if (writeHash && location.hash !== "#" + name) {
      history.replaceState(null, "", "#" + name);
    }
  }

  function slotsFor(iso) {
    var span = HOURS[weekdayOfISO(iso)];
    if (!span) return [];
    var out = [];
    for (var t = span[0]; t <= span[1] - 0.5 + 1e-6; t += 0.5) out.push(Math.round(t * 2) / 2);
    return out;
  }

  function rebuildTimes() {
    var date = document.getElementById("date").value;
    var time = document.getElementById("time");
    var prev = time.value;
    var today = houstonParts().iso;
    time.replaceChildren();
    var placeholder = new Option("Choose a time", "");
    time.add(placeholder);
    if (!date) {
      time.disabled = true;
      placeholder.textContent = "Pick a date first";
      return;
    }
    if (date < today) {
      time.disabled = true;
      placeholder.textContent = "That day has passed";
      return;
    }
    var slots = slotsFor(date);
    var usable = slots;
    if (date === today) {
      var p = houstonParts();
      var now = p.hour + p.minute / 60;
      usable = slots.filter(function (t) { return t > now + 0.25; });
    }
    if (!usable.length) {
      time.disabled = true;
      placeholder.textContent = slots.length ? "No times left today" : "Closed that day";
      return;
    }
    time.disabled = false;
    usable.forEach(function (t) { time.add(new Option(labelTime(t), valueTime(t))); });
    if ([].some.call(time.options, function (o) { return o.value === prev; })) time.value = prev;
  }

  function setErr(name, msg) {
    var field = document.getElementById("field-" + name);
    var err = document.getElementById("err-" + name);
    if (!field || !err) return;
    err.textContent = msg || "";
    field.classList.toggle("invalid", Boolean(msg));
    var input = field.querySelector("input, select, textarea");
    if (input) {
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err && err.id) input.setAttribute("aria-describedby", err.id);
    }
  }

  function clearErrors() {
    ["svc", "date", "time", "name", "phone", "email"].forEach(function (name) { setErr(name, ""); });
  }

  function showForm() {
    document.getElementById("confirm").hidden = true;
    var form = document.getElementById("book-form");
    form.hidden = false;
    form.reset();
    rebuildTimes();
    clearErrors();
  }

  function soonest() {
    var today = houstonParts().iso;
    return state.appointments
      .filter(function (a) { return a.date >= today; })
      .sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); })[0] || null;
  }

  function renderNext() {
    var card = document.getElementById("next-visit");
    var next = soonest();
    if (!next) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    document.getElementById("next-when").textContent = formatISO(next.date) + " · " + formatTimeValue(next.time);
    document.getElementById("next-what").textContent = next.service + " · " + next.name;
  }

  function renderAppointments() {
    var list = document.getElementById("appt-list");
    list.replaceChildren();
    if (!state.appointments.length) {
      var empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "No visits on this phone yet.";
      list.appendChild(empty);
      renderNext();
      return;
    }
    var ordered = state.appointments.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    ordered.forEach(function (appt) {
      var li = document.createElement("li");
      li.className = "appt";
      var when = document.createElement("div");
      when.className = "appt-when";
      when.textContent = formatISO(appt.date) + " · " + formatTimeValue(appt.time);
      var main = document.createElement("div");
      main.className = "appt-main";
      main.textContent = appt.service;
      var who = document.createElement("div");
      who.className = "appt-who";
      who.textContent = appt.name;
      var tag = document.createElement("em");
      tag.className = "tag" + (appt.seed ? "" : " fresh");
      tag.textContent = appt.seed ? "Sample" : "Just added";
      li.append(when, main, who, tag);
      list.appendChild(li);
    });
    renderNext();
  }

  function relTime(ts) {
    var s = Math.round((Date.now() - ts) / 1000);
    if (s < 45) return "now";
    if (s < 3600) return Math.round(s / 60) + "m";
    if (s < 86400) return Math.round(s / 3600) + "h";
    return Math.round(s / 86400) + "d";
  }

  function noteIcon(kind) {
    if (kind === "appt" || kind === "request") return "i-cal";
    if (kind === "update") return "i-info";
    return "i-bell";
  }

  function renderNotes() {
    var list = document.getElementById("alert-list");
    list.replaceChildren();
    var unread = 0;
    state.notes.forEach(function (note) {
      if (note.unread) unread += 1;
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "note" + (note.unread ? " unread" : "");
      btn.setAttribute("data-kind", note.kind);
      var ic = document.createElement("span");
      ic.className = "note-ic";
      ic.appendChild(svgIcon(noteIcon(note.kind)));
      var copy = document.createElement("span");
      var top = document.createElement("span");
      top.className = "note-top";
      var title = document.createElement("strong");
      title.textContent = note.title;
      var time = document.createElement("span");
      time.textContent = relTime(note.at);
      top.append(title, time);
      var body = document.createElement("span");
      body.className = "note-body";
      body.textContent = note.body;
      copy.append(top, body);
      btn.append(ic, copy);
      btn.addEventListener("click", function () {
        note.unread = false;
        renderNotes();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
    var badge = document.getElementById("alert-badge");
    badge.hidden = unread === 0;
    badge.textContent = unread > 9 ? "9+" : String(unread);
    document.getElementById("mark-read").hidden = unread === 0;
  }

  function hideBanner() {
    document.getElementById("push").hidden = true;
    screenRoot.classList.remove("has-push");
    clearTimeout(state.pushTimer);
  }

  function showBanner(note) {
    var push = document.getElementById("push");
    document.getElementById("push-title").textContent = note.title;
    document.getElementById("push-body").textContent = note.body;
    document.getElementById("push-time").textContent = "now";
    screenRoot.classList.add("has-push");
    push.hidden = false;
    push.classList.remove("is-on");
    void push.offsetWidth;
    push.classList.add("is-on");
    clearTimeout(state.pushTimer);
    state.pushTimer = window.setTimeout(hideBanner, reduceMotion ? 8000 : 5600);
  }

  function addNote(partial) {
    var note = {
      id: "n" + (++seq),
      kind: partial.kind || "update",
      title: partial.title,
      body: partial.body,
      at: Date.now(),
      unread: true
    };
    state.notes.unshift(note);
    state.lastNoteId = note.id;
    renderNotes();
    showBanner(note);
    document.getElementById("push-log").textContent = note.title + " landed on the phone.";
    announce(note.title + ". " + note.body);
    return note;
  }

  function appointmentReminderBody() {
    var next = soonest();
    if (!next) {
      return "Cleaning & exam tomorrow at 9:30 AM with Dr. Elena Vasquez. This reminder is simulated.";
    }
    return next.service + " on " + formatISO(next.date) + " at " + formatTimeValue(next.time) + " for " + next.name + ". This reminder is simulated.";
  }

  function firePush(key) {
    if (key === "appt") {
      addNote({
        kind: "appt",
        title: "Appointment tomorrow",
        body: appointmentReminderBody()
      });
      return;
    }
    if (key === "recall") {
      addNote({
        kind: "recall",
        title: "Time for a cleaning",
        body: "It’s been six months since Jordan Hale’s last cleaning. This recall is simulated."
      });
      return;
    }
    if (key === "update") {
      addNote({
        kind: "update",
        title: "Holiday hours",
        body: "Bayou Oak is closed Monday, December 28, for the holiday week. The emergency line stays on the recording. This is a sample notice."
      });
    }
  }

  function openBook(service) {
    if (!document.getElementById("confirm").hidden) showForm();
    if (service) document.getElementById("svc").value = service;
    setTab("book", true);
  }

  function validate() {
    clearErrors();
    var ok = true;
    var first = null;
    function fail(name, msg) {
      setErr(name, msg);
      ok = false;
      if (!first) first = document.getElementById("field-" + name).querySelector("input, select, textarea");
    }
    var svc = document.getElementById("svc").value;
    var date = document.getElementById("date").value;
    var time = document.getElementById("time").value;
    var name = document.getElementById("pname").value.trim();
    var phone = document.getElementById("phone").value;
    var email = document.getElementById("email").value.trim();
    var today = houstonParts().iso;
    var max = addDays(today, 120);
    if (!svc) fail("svc", "Choose a service.");
    if (!date) fail("date", "Choose a preferred date.");
    else if (date < today) fail("date", "That day has already passed.");
    else if (date > max) fail("date", "Pick a day in the next four months.");
    else if (!HOURS[weekdayOfISO(date)]) fail("date", "Bayou Oak is closed that day. Pick a Monday through Saturday.");
    if (!document.getElementById("err-date").textContent) {
      if (!time) fail("time", document.getElementById("time").disabled ? "No open times that day. Try another date." : "Choose a preferred time.");
    }
    if (name.length < 2 || !/[a-z]/i.test(name)) fail("name", "Enter the patient’s name.");
    var digits = (phone.match(/\d/g) || []).join("");
    if (digits.length < 10 || digits.length > 15) fail("phone", "Enter a 10-digit mobile number. 555 numbers are fine — this is a demo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("email", "Enter an email like you@example.com.");
    if (!ok && first) first.focus();
    return ok;
  }

  function onBook(event) {
    event.preventDefault();
    if (!validate()) return;
    var appt = {
      id: "a" + (++seq),
      service: document.getElementById("svc").value,
      date: document.getElementById("date").value,
      time: document.getElementById("time").value,
      name: document.getElementById("pname").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      email: document.getElementById("email").value.trim(),
      note: document.getElementById("note").value.trim(),
      createdAt: Date.now(),
      seed: false
    };
    state.appointments.unshift(appt);
    state.latestRequest = appt;
    renderAppointments();
    document.getElementById("confirm-detail").textContent =
      appt.service + " · " + formatISO(appt.date) + " at " + formatTimeValue(appt.time) + " · " + appt.name;
    document.getElementById("book-form").hidden = true;
    document.getElementById("confirm").hidden = false;
    document.querySelector("#screen-book .screen-scroll").scrollTop = 0;
    addNote({
      kind: "request",
      title: "Request received",
      body: appt.name + " · " + appt.service + " · " + formatISO(appt.date) + " at " + formatTimeValue(appt.time) + ". Saved on this phone only."
    });
  }

  function addMessage(role, text, source) {
    var row = document.createElement("div");
    row.className = "msg " + (role === "user" ? "msg-user" : "msg-bot");
    var bubble = document.createElement("div");
    bubble.className = "bubble";
    var p = document.createElement("p");
    p.textContent = text;
    bubble.appendChild(p);
    if (source && role !== "user") {
      var s = document.createElement("span");
      s.className = "src";
      s.textContent = "Source: " + source;
      bubble.appendChild(s);
    }
    row.appendChild(bubble);
    thread.appendChild(row);
    thread.scrollTop = thread.scrollHeight;
  }

  function askQuestion(raw) {
    var text = String(raw || "").trim().slice(0, 500);
    if (!text || state.thinking) return;
    state.thinking = true;
    addMessage("user", text);
    document.getElementById("ask-input").value = "";
    var typing = document.createElement("div");
    typing.className = "msg msg-bot";
    typing.id = "typing";
    typing.innerHTML = '<div class="bubble"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr-only">Answering</span></div>';
    if (!reduceMotion) {
      thread.appendChild(typing);
      thread.scrollTop = thread.scrollHeight;
    }
    window.setTimeout(function () {
      var node = document.getElementById("typing");
      if (node) node.remove();
      var found = findAnswer(text);
      addMessage("bot", found.text, found.source);
      announce(found.text);
      state.thinking = false;
    }, reduceMotion ? 0 : 420);
  }

  function openDialog(title, body, returnTo) {
    document.getElementById("dialog-title").textContent = title;
    document.getElementById("dialog-body").textContent = body;
    var dialog = document.getElementById("dialog");
    dialog.hidden = false;
    state.dialogReturn = returnTo || document.activeElement;
    document.getElementById("dialog-close").focus();
  }

  function closeDialog() {
    document.getElementById("dialog").hidden = true;
    if (state.dialogReturn && state.dialogReturn.focus) state.dialogReturn.focus();
  }

  function init() {
    state.appointments.push({
      id: "a0",
      service: "Cleaning & exam",
      date: nextWeekday(4),
      time: "09:30",
      name: "Jordan Hale",
      phone: "(713) 555-0142",
      email: "jordan.hale@example.com",
      note: "Sample patient",
      createdAt: Date.now() - 86400000 * 3,
      seed: true
    });

    var today = houstonParts().iso;
    var dateInput = document.getElementById("date");
    dateInput.min = today;
    dateInput.max = addDays(today, 120);
    rebuildTimes();
    renderAppointments();
    renderNotes();
    updateClock();

    CHIPS.forEach(function (chip) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = chip.label;
      b.addEventListener("click", function () {
        setTab("ask", true);
        askQuestion(chip.ask);
      });
      document.getElementById("chips").appendChild(b);
    });
    addMessage("bot", GREETING.text, GREETING.source);

    document.querySelector(".tabbar").addEventListener("click", function (event) {
      var tab = event.target.closest(".tab");
      if (!tab) return;
      setTab(tab.getAttribute("data-tab"), true);
    });
    document.querySelector(".tabbar").addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var tabs = [].slice.call(document.querySelectorAll(".tab"));
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      event.preventDefault();
      var dir = event.key === "ArrowRight" ? 1 : tabs.length - 1;
      var next = tabs[(i + dir) % tabs.length];
      setTab(next.getAttribute("data-tab"), true);
      next.focus({ preventScroll: true });
    });

    document.getElementById("home-scroll").addEventListener("scroll", syncTone, { passive: true });
    document.getElementById("qa-book").addEventListener("click", function () { openBook(); });
    document.getElementById("next-book").addEventListener("click", function () { openBook(); });
    document.getElementById("qa-ask").addEventListener("click", function () { setTab("ask", true); });
    document.getElementById("qa-call").addEventListener("click", function () {
      openDialog(
        "Call the clinic",
        "(713) 555-0186\n\nThis number is fictional — it uses the 555 exchange. A published app would open the phone dialer.",
        document.getElementById("qa-call")
      );
    });
    document.getElementById("qa-dir").addEventListener("click", function () {
      openDialog(
        "Directions",
        "2100 Bayou Oak Lane, Suite 200\nHouston, TX 77008\n\nFree lot behind the building, entrance on Bayou Oak Lane. The elevator in the lobby goes to suite 200.\n\nThis address is fictional and exists only in the demo.",
        document.getElementById("qa-dir")
      );
    });
    document.getElementById("service-list").addEventListener("click", function (event) {
      var btn = event.target.closest(".svc");
      if (!btn) return;
      openBook(btn.getAttribute("data-service"));
    });
    document.getElementById("book-form").addEventListener("submit", onBook);
    document.getElementById("date").addEventListener("change", function () {
      rebuildTimes();
      setErr("date", "");
      setErr("time", "");
    });
    ["svc", "time", "pname", "phone", "email"].forEach(function (id) {
      var el = document.getElementById(id === "pname" ? "pname" : id);
      el.addEventListener("input", function () {
        var map = { svc: "svc", time: "time", pname: "name", phone: "phone", email: "email" };
        setErr(map[id], "");
      });
    });
    document.getElementById("confirm-again").addEventListener("click", showForm);
    document.getElementById("confirm-remind").addEventListener("click", function () {
      var appt = state.latestRequest;
      if (!appt) return;
      addNote({
        kind: "appt",
        title: "Appointment reminder",
        body: appt.service + " for " + appt.name + " on " + formatISO(appt.date) + " at " + formatTimeValue(appt.time) + ". This reminder is simulated."
      });
    });
    document.getElementById("ask-form").addEventListener("submit", function (event) {
      event.preventDefault();
      askQuestion(document.getElementById("ask-input").value);
    });
    document.getElementById("mark-read").addEventListener("click", function () {
      state.notes.forEach(function (note) { note.unread = false; });
      renderNotes();
    });
    document.getElementById("push").addEventListener("click", function () {
      hideBanner();
      var note = state.notes.find(function (n) { return n.id === state.lastNoteId; });
      if (note) note.unread = false;
      renderNotes();
      setTab("alerts", true);
    });
    document.getElementById("dialog-close").addEventListener("click", closeDialog);
    document.getElementById("dialog").addEventListener("click", function (event) {
      if (event.target.id === "dialog") closeDialog();
    });
    document.addEventListener("keydown", function (event) {
      var dialog = document.getElementById("dialog");
      if (dialog.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeDialog();
        return;
      }
      if (event.key !== "Tab") return;
      var nodes = Array.prototype.slice.call(dialog.querySelectorAll("button, [href], input, select, textarea"));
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
    document.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-push]");
      if (!btn) return;
      firePush(btn.getAttribute("data-push"));
      btn.classList.add("is-sent");
      window.setTimeout(function () { btn.classList.remove("is-sent"); }, 700);
    });

    var hash = (location.hash || "").replace("#", "");
    if (["home", "book", "ask", "alerts"].indexOf(hash) !== -1) setTab(hash, false);
    window.setInterval(updateClock, 15000);
  }

  init();
})();
