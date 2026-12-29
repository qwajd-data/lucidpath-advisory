/* Invoice chasing rules. Runs in the browser and in Node tests. */
(function (root) {
  "use strict";

  var COLUMNS = [
    "invoice_id", "customer", "contact_name", "contact_email", "amount", "amount_paid",
    "due_date", "last_contact_date", "last_contact_note", "contact_count", "disputed",
    "promise_date", "promise_note"
  ];
  var DEFAULT_AS_OF = "2026-12-29";
  var LARGE_BALANCE_CENTS = 500000;
  var PERSON_DAYS = 46;
  var FINAL_DAYS = 31;
  var FIRM_DAYS = 15;
  var MAX_AUTO_CONTACTS = 3;
  var SENDER = "Harbor & Pine Millwork";

  function fail(message) {
    var err = new Error(message);
    err.userMessage = message;
    throw err;
  }

  function dollarsFromCents(cents) {
    var sign = cents < 0 ? "-" : "";
    var abs = Math.abs(cents);
    var whole = Math.floor(abs / 100);
    var frac = String(abs % 100).padStart(2, "0");
    return sign + whole + "." + frac;
  }

  function formatMoney(cents) {
    var sign = cents < 0 ? "-" : "";
    var abs = Math.abs(cents);
    var whole = Math.floor(abs / 100).toLocaleString("en-US");
    var frac = String(abs % 100).padStart(2, "0");
    return sign + "$" + whole + "." + frac;
  }

  function parseCsv(text) {
    if (text == null) fail("The file could not be read.");
    var src = String(text).replace(/^\uFEFF/, "");
    if (!src.trim()) fail("The file is empty.");
    var rows = [];
    var row = [];
    var field = "";
    var i = 0;
    var inQuotes = false;
    while (i < src.length) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i += 1;
          continue;
        }
        field += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inQuotes = true;
        i += 1;
        continue;
      }
      if (ch === ",") {
        row.push(field);
        field = "";
        i += 1;
        continue;
      }
      if (ch === "\n" || ch === "\r") {
        row.push(field);
        field = "";
        if (row.some(function (cell) { return String(cell).trim() !== ""; })) rows.push(row);
        row = [];
        if (ch === "\r" && src[i + 1] === "\n") i += 2;
        else i += 1;
        continue;
      }
      field += ch;
      i += 1;
    }
    if (inQuotes) fail("The file has an unclosed quote.");
    row.push(field);
    if (row.some(function (cell) { return String(cell).trim() !== ""; })) rows.push(row);
    if (!rows.length) fail("The file is empty.");
    return rows;
  }

  function normalizeHeader(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, "_");
  }

  function tableFromCsv(text) {
    var rows = parseCsv(text);
    var headers = rows[0].map(normalizeHeader);
    var missing = COLUMNS.filter(function (col) { return headers.indexOf(col) === -1; });
    if (missing.length) {
      fail("The invoice list is missing required column" + (missing.length > 1 ? "s" : "") + ": " + missing.join(", ") + ".");
    }
    if (rows.length < 2) fail("The invoice list has column headers but no data rows.");
    return rows.slice(1).map(function (cells, idx) {
      var rec = { _row: idx + 2 };
      headers.forEach(function (h, i) {
        rec[h] = cells[i] == null ? "" : String(cells[i]).trim();
      });
      return rec;
    });
  }

  function parseMoney(raw, row, allowBlank) {
    var text = String(raw == null ? "" : raw).trim();
    if (!text) {
      if (allowBlank) return 0;
      fail("Invoice list row " + row + " has an empty amount.");
    }
    var negative = false;
    if (/^\(.*\)$/.test(text)) {
      negative = true;
      text = text.slice(1, -1).trim();
    }
    text = text.replace(/[$,\s]/g, "");
    if (text.charAt(0) === "-") {
      negative = true;
      text = text.slice(1);
    }
    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
      fail("Invoice list row " + row + " has an amount that is not a valid dollar value: " + raw + ".");
    }
    var parts = text.split(".");
    var cents = parseInt(parts[0], 10) * 100 + parseInt((parts[1] || "0").padEnd(2, "0"), 10);
    if (negative) cents = -cents;
    if (cents < 0) fail("Invoice list row " + row + " has a negative amount.");
    return cents;
  }

  function parseDate(raw, row, label, allowBlank) {
    var text = String(raw || "").trim();
    if (!text) {
      if (allowBlank) return "";
      fail("Invoice list row " + row + " is missing " + label + ".");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      fail("Invoice list row " + row + " has a " + label + " that is not YYYY-MM-DD: " + raw + ".");
    }
    var parts = text.split("-");
    var utc = Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    var check = new Date(utc);
    if (check.getUTCFullYear() !== parseInt(parts[0], 10) ||
        check.getUTCMonth() !== parseInt(parts[1], 10) - 1 ||
        check.getUTCDate() !== parseInt(parts[2], 10)) {
      fail("Invoice list row " + row + " has an invalid " + label + ": " + raw + ".");
    }
    return text;
  }

  function parseCount(raw, row) {
    var text = String(raw == null ? "" : raw).trim();
    if (!text) return 0;
    if (!/^\d+$/.test(text)) fail("Invoice list row " + row + " has a contact_count that is not a whole number.");
    return parseInt(text, 10);
  }

  function parseYesNo(raw) {
    var text = String(raw || "").trim().toLowerCase();
    return text === "yes" || text === "y" || text === "true" || text === "1" || text === "disputed";
  }

  function utcDay(iso) {
    var parts = iso.split("-");
    return Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  }

  function daysBetween(fromIso, toIso) {
    return Math.round((utcDay(toIso) - utcDay(fromIso)) / 86400000);
  }

  function formatDay(iso) {
    if (!iso) return "";
    var parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var month = months[parseInt(parts[1], 10) - 1] || parts[1];
    return month + " " + parseInt(parts[2], 10) + ", " + parts[0];
  }

  function firstName(full) {
    var text = String(full || "").trim();
    if (!text) return "";
    return text.split(/\s+/)[0];
  }

  function greeting(invoice) {
    var name = firstName(invoice.contactName);
    return name ? "Hello " + name + "," : "Hello,";
  }

  function parseInvoices(text) {
    var seen = {};
    return tableFromCsv(text).map(function (rec) {
      if (!rec.invoice_id) fail("Invoice list row " + rec._row + " is missing invoice_id.");
      if (!rec.customer) fail("Invoice list row " + rec._row + " is missing customer.");
      if (seen[rec.invoice_id]) fail("Invoice list has a duplicate invoice_id: " + rec.invoice_id + ".");
      seen[rec.invoice_id] = true;
      var amountCents = parseMoney(rec.amount, rec._row, false);
      var paidCents = parseMoney(rec.amount_paid, rec._row, true);
      if (paidCents > amountCents) {
        fail("Invoice list row " + rec._row + " has amount_paid greater than amount.");
      }
      return {
        invoiceId: rec.invoice_id,
        customer: rec.customer,
        contactName: rec.contact_name,
        contactEmail: rec.contact_email,
        amountCents: amountCents,
        paidCents: paidCents,
        remainingCents: amountCents - paidCents,
        dueDate: parseDate(rec.due_date, rec._row, "due_date", false),
        lastContactDate: parseDate(rec.last_contact_date, rec._row, "last_contact_date", true),
        lastContactNote: rec.last_contact_note,
        contactCount: parseCount(rec.contact_count, rec._row),
        disputed: parseYesNo(rec.disputed),
        promiseDate: parseDate(rec.promise_date, rec._row, "promise_date", true),
        promiseNote: rec.promise_note,
        row: rec._row
      };
    });
  }

  function personReasons(invoice, asOf) {
    var reasons = [];
    var days = daysBetween(invoice.dueDate, asOf);
    if (invoice.disputed) {
      reasons.push("The invoice is marked disputed" +
        (invoice.lastContactNote ? ": " + invoice.lastContactNote : "") + ".");
    }
    if (invoice.paidCents > 0 && invoice.remainingCents > 0) {
      reasons.push("A partial payment of " + formatMoney(invoice.paidCents) +
        " is on file, so " + formatMoney(invoice.remainingCents) + " remains.");
    }
    if (invoice.promiseDate || invoice.promiseNote) {
      if (invoice.promiseDate && invoice.promiseDate >= asOf) {
        reasons.push("The customer promised to pay on " + formatDay(invoice.promiseDate) +
          (invoice.promiseNote ? " (" + invoice.promiseNote + ")" : "") + ".");
      } else if (invoice.promiseDate && invoice.promiseDate < asOf) {
        reasons.push("The customer promised to pay on " + formatDay(invoice.promiseDate) +
          ", and that date has passed without payment" +
          (invoice.promiseNote ? " (" + invoice.promiseNote + ")" : "") + ".");
      } else {
        reasons.push("The customer left a payment promise: " + invoice.promiseNote + ".");
      }
    }
    if (invoice.remainingCents >= LARGE_BALANCE_CENTS) {
      reasons.push("The remaining balance of " + formatMoney(invoice.remainingCents) +
        " is at or above the " + formatMoney(LARGE_BALANCE_CENTS) + " review threshold.");
    }
    if (days >= PERSON_DAYS) {
      reasons.push("The invoice is " + days + " days overdue, which is past the automated reminder window.");
    }
    if (invoice.contactCount >= MAX_AUTO_CONTACTS) {
      reasons.push("The customer has already been contacted " + invoice.contactCount +
        " times, so another automated email is not the next step.");
    }
    return reasons;
  }

  function classify(invoice, asOf) {
    var days = daysBetween(invoice.dueDate, asOf);
    invoice.daysOverdue = days;
    if (invoice.remainingCents <= 0) {
      return {
        stage: "not_overdue",
        stageLabel: "Paid",
        needsPerson: false,
        reason: "The invoice is paid in full, so no reminder is drafted."
      };
    }
    if (days <= 0) {
      return {
        stage: "not_overdue",
        stageLabel: "Not overdue",
        needsPerson: false,
        reason: days === 0
          ? "The due date is today, so the invoice is not overdue yet."
          : "The due date is " + formatDay(invoice.dueDate) + ", so the invoice is not overdue yet."
      };
    }
    var flags = personReasons(invoice, asOf);
    if (flags.length) {
      return {
        stage: "person",
        stageLabel: "Hand to a person",
        needsPerson: true,
        reason: flags.join(" ")
      };
    }
    if (days >= FINAL_DAYS) {
      return {
        stage: "final",
        stageLabel: "Final notice",
        needsPerson: false,
        reason: "The invoice is " + days + " days overdue, and " + invoice.contactCount +
          " prior contact" + (invoice.contactCount === 1 ? "" : "s") +
          " " + (invoice.contactCount === 1 ? "is" : "are") + " on file."
      };
    }
    if (days >= FIRM_DAYS || invoice.contactCount >= 1) {
      var firmWhy = days >= FIRM_DAYS
        ? "The invoice is " + days + " days overdue."
        : "The invoice is " + days + " days overdue, and a reminder was already sent" +
          (invoice.lastContactDate ? " on " + formatDay(invoice.lastContactDate) : "") + ".";
      return {
        stage: "firm",
        stageLabel: "Firm follow-up",
        needsPerson: false,
        reason: firmWhy
      };
    }
    return {
      stage: "friendly",
      stageLabel: "Friendly reminder",
      needsPerson: false,
      reason: "The invoice is " + days + " days overdue, and no reminder has been sent yet."
    };
  }

  function paymentSentence() {
    return "You can pay from the payment link in the original invoice email. If that link is hard to find, reply to this note and we will send it again.";
  }

  function draftEmail(invoice, decision) {
    if (decision.stage === "not_overdue") {
      return { subject: "", body: "" };
    }
    var amount = formatMoney(invoice.remainingCents);
    var due = formatDay(invoice.dueDate);
    var days = invoice.daysOverdue;
    var hello = greeting(invoice);
    var signoff = "Thank you,\n" + SENDER;
    var subject;
    var body;

    if (decision.stage === "friendly") {
      subject = "Invoice " + invoice.invoiceId + " for " + amount + ", due " + due;
      body = hello + "\n\n" +
        "This is a friendly reminder that invoice " + invoice.invoiceId + " for " + invoice.customer +
        " is still open. The amount due is " + amount + ", and the due date was " + due + ".\n\n" +
        paymentSentence() + "\n\n" + signoff;
    } else if (decision.stage === "firm") {
      subject = "Follow-up on invoice " + invoice.invoiceId + " for " + amount;
      body = hello + "\n\n" +
        "Invoice " + invoice.invoiceId + " for " + invoice.customer + " is now " + days +
        " days past due. The amount due is " + amount + ", originally due " + due + ".";
      if (invoice.lastContactDate) {
        body += " We last wrote on " + formatDay(invoice.lastContactDate) +
          (invoice.lastContactNote ? " (" + invoice.lastContactNote + ")" : "") + ".";
      }
      body += "\n\nPlease pay the open balance this week. " + paymentSentence() + "\n\n" + signoff;
    } else if (decision.stage === "final") {
      subject = "Final notice for invoice " + invoice.invoiceId + " for " + amount;
      body = hello + "\n\n" +
        "This is a final notice for invoice " + invoice.invoiceId + " for " + invoice.customer +
        ". The remaining balance is " + amount + ". The invoice was due " + due +
        ", and it is now " + days + " days overdue.";
      if (invoice.contactCount) {
        body += " We have already contacted " + invoice.customer + " " + invoice.contactCount +
          " time" + (invoice.contactCount === 1 ? "" : "s") + ".";
      }
      body += "\n\nPlease pay within five business days, or reply with a payment date. " +
        paymentSentence() + "\n\n" + signoff;
    } else {
      subject = "Please review invoice " + invoice.invoiceId + " for " + invoice.customer;
      body = hello + "\n\n" +
        "I am writing about invoice " + invoice.invoiceId + " for " + invoice.customer +
        ". The remaining balance is " + amount + ", and the due date was " + due +
        ". This invoice needs a person to follow up rather than an automated reminder.\n\n" +
        decision.reason + "\n\n" +
        "If the balance is ready to pay, " + paymentSentence().charAt(0).toLowerCase() +
        paymentSentence().slice(1) + "\n\n" + signoff;
    }
    return { subject: subject, body: body };
  }

  function runChase(input) {
    var asOf = input.asOf || DEFAULT_AS_OF;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) fail("The as-of date must be YYYY-MM-DD.");
    var invoices = parseInvoices(input.invoiceText);
    var items = invoices.map(function (invoice) {
      var decision = classify(invoice, asOf);
      var draft = draftEmail(invoice, decision);
      return {
        invoiceId: invoice.invoiceId,
        customer: invoice.customer,
        contactName: invoice.contactName,
        contactEmail: invoice.contactEmail,
        amountCents: invoice.amountCents,
        paidCents: invoice.paidCents,
        remainingCents: invoice.remainingCents,
        dueDate: invoice.dueDate,
        daysOverdue: invoice.daysOverdue,
        lastContactDate: invoice.lastContactDate,
        lastContactNote: invoice.lastContactNote,
        contactCount: invoice.contactCount,
        disputed: invoice.disputed,
        promiseDate: invoice.promiseDate,
        promiseNote: invoice.promiseNote,
        stage: decision.stage,
        stageLabel: decision.stageLabel,
        needsPerson: decision.needsPerson,
        reason: decision.reason,
        subject: draft.subject,
        body: draft.body,
        originalSubject: draft.subject,
        originalBody: draft.body,
        queueStatus: decision.stage === "not_overdue" ? "held" : "pending",
        edited: false
      };
    });
    var state = {
      asOf: asOf,
      sourceLabel: input.sourceLabel || "Uploaded invoice list",
      invoices: invoices,
      items: items,
      log: []
    };
    state.totals = computeTotals(state);
    addLog(state, "Loaded " + items.length + " invoice" + (items.length === 1 ? "" : "s") +
      " from " + state.sourceLabel + ". Nothing has been sent.");
    return state;
  }

  function computeTotals(state) {
    var counts = { friendly: 0, firm: 0, final: 0, person: 0, not_overdue: 0 };
    var remaining = 0;
    var pending = 0;
    var approved = 0;
    var skipped = 0;
    state.items.forEach(function (item) {
      counts[item.stage] = (counts[item.stage] || 0) + 1;
      if (item.stage !== "not_overdue") remaining += item.remainingCents;
      if (item.queueStatus === "pending") pending += 1;
      if (item.queueStatus === "approved") approved += 1;
      if (item.queueStatus === "skipped") skipped += 1;
    });
    return {
      invoiceCount: state.items.length,
      remainingCents: remaining,
      friendly: counts.friendly,
      firm: counts.firm,
      finalNotice: counts.final,
      person: counts.person,
      notOverdue: counts.not_overdue,
      pending: pending,
      approved: approved,
      skipped: skipped
    };
  }

  function addLog(state, text) {
    state.log.unshift({
      at: state.log.length + 1,
      text: text
    });
  }

  function findItem(state, invoiceId) {
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].invoiceId === invoiceId) return state.items[i];
    }
    return null;
  }

  function approveItem(state, invoiceId) {
    var item = findItem(state, invoiceId);
    if (!item) fail("That invoice is no longer on the list.");
    if (item.queueStatus === "held") fail("That invoice is not in the review queue.");
    item.queueStatus = "approved";
    state.totals = computeTotals(state);
    addLog(state, "Approved the draft for " + item.invoiceId + " (" + item.customer + "). Nothing was sent.");
    return state;
  }

  function skipItem(state, invoiceId) {
    var item = findItem(state, invoiceId);
    if (!item) fail("That invoice is no longer on the list.");
    if (item.queueStatus === "held") fail("That invoice is not in the review queue.");
    item.queueStatus = "skipped";
    state.totals = computeTotals(state);
    addLog(state, "Skipped " + item.invoiceId + " (" + item.customer + ").");
    return state;
  }

  function editItem(state, invoiceId, subject, body) {
    var item = findItem(state, invoiceId);
    if (!item) fail("That invoice is no longer on the list.");
    if (item.queueStatus === "held") fail("That invoice is not in the review queue.");
    var nextSubject = String(subject == null ? "" : subject).trim();
    var nextBody = String(body == null ? "" : body).trim();
    if (!nextSubject) fail("The draft needs a subject.");
    if (!nextBody) fail("The draft needs a message.");
    item.subject = nextSubject;
    item.body = nextBody;
    item.edited = nextSubject !== item.originalSubject || nextBody !== item.originalBody;
    if (item.queueStatus === "approved" || item.queueStatus === "skipped") {
      item.queueStatus = "pending";
    }
    state.totals = computeTotals(state);
    addLog(state, "Edited the draft for " + item.invoiceId + " (" + item.customer + "). It is back in the review queue.");
    return state;
  }

  function csvEscape(value) {
    var text = String(value == null ? "" : value);
    if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function toCsv(headers, rows) {
    var lines = [headers.join(",")];
    rows.forEach(function (row) {
      lines.push(headers.map(function (h) { return csvEscape(row[h]); }).join(","));
    });
    return lines.join("\n") + "\n";
  }

  function queueCsv(state) {
    return toCsv(
      [
        "invoice_id", "customer", "contact_name", "contact_email", "amount", "amount_paid",
        "remaining", "due_date", "days_overdue", "stage", "reason", "needs_person",
        "queue_status", "edited", "email_subject", "email_body"
      ],
      state.items.map(function (item) {
        return {
          invoice_id: item.invoiceId,
          customer: item.customer,
          contact_name: item.contactName,
          contact_email: item.contactEmail,
          amount: dollarsFromCents(item.amountCents),
          amount_paid: dollarsFromCents(item.paidCents),
          remaining: dollarsFromCents(item.remainingCents),
          due_date: item.dueDate,
          days_overdue: item.daysOverdue,
          stage: item.stageLabel,
          reason: item.reason,
          needs_person: item.needsPerson ? "yes" : "no",
          queue_status: item.queueStatus,
          edited: item.edited ? "yes" : "no",
          email_subject: item.subject,
          email_body: item.body
        };
      })
    );
  }

  root.InvoiceChase = {
    COLUMNS: COLUMNS,
    DEFAULT_AS_OF: DEFAULT_AS_OF,
    LARGE_BALANCE_CENTS: LARGE_BALANCE_CENTS,
    parseCsv: parseCsv,
    parseInvoices: parseInvoices,
    runChase: runChase,
    approveItem: approveItem,
    skipItem: skipItem,
    editItem: editItem,
    queueCsv: queueCsv,
    formatMoney: formatMoney,
    formatDay: formatDay,
    dollarsFromCents: dollarsFromCents,
    computeTotals: computeTotals
  };
})(typeof window !== "undefined" ? window : globalThis);
