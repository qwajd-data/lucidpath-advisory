/* Payout matching engine. Runs in the browser and in Node tests. */
(function (root) {
  "use strict";

  var STRIPE_COLUMNS = ["payout_id", "arrival_date", "type", "txn_id", "txn_date", "amount", "fee", "description", "customer", "invoice_ref"];
  var INVOICE_COLUMNS = ["invoice_id", "customer", "invoice_date", "amount", "balance", "status", "memo"];
  var BANK_COLUMNS = ["deposit_id", "date", "amount", "description", "method"];

  function fail(message) {
    var err = new Error(message);
    err.userMessage = message;
    throw err;
  }

  function centsFromDollars(value) {
    return Math.round(value * 100);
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

  function tableFromCsv(text, required, label) {
    var rows = parseCsv(text);
    var headers = rows[0].map(normalizeHeader);
    var missing = required.filter(function (col) { return headers.indexOf(col) === -1; });
    if (missing.length) {
      fail(label + " is missing required column" + (missing.length > 1 ? "s" : "") + ": " + missing.join(", ") + ".");
    }
    if (rows.length < 2) fail(label + " has column headers but no data rows.");
    return rows.slice(1).map(function (cells, idx) {
      var rec = { _row: idx + 2 };
      headers.forEach(function (h, i) {
        rec[h] = cells[i] == null ? "" : String(cells[i]).trim();
      });
      return rec;
    });
  }

  function parseMoney(raw, label, row, allowNegative) {
    var text = String(raw == null ? "" : raw).trim();
    if (!text) fail(label + " row " + row + " has an empty amount.");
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
      fail(label + " row " + row + " has an amount that is not a valid dollar value: " + raw + ".");
    }
    var parts = text.split(".");
    var cents = parseInt(parts[0], 10) * 100 + parseInt((parts[1] || "0").padEnd(2, "0"), 10);
    if (negative) cents = -cents;
    if (!allowNegative && cents < 0) {
      fail(label + " row " + row + " has a negative amount.");
    }
    return cents;
  }

  function parseDate(raw, label, row) {
    var text = String(raw || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      fail(label + " row " + row + " has a date that is not YYYY-MM-DD: " + (raw || "(blank)") + ".");
    }
    return text;
  }

  function normalizeName(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  function invoiceRefs(text) {
    var found = String(text || "").toUpperCase().match(/INV-\d+/g);
    return found ? found.filter(function (id, i, arr) { return arr.indexOf(id) === i; }) : [];
  }

  function namesMatch(a, b) {
    var left = normalizeName(a);
    var right = normalizeName(b);
    if (!left || !right) return false;
    if (left === right) return true;
    if (left.indexOf(right) !== -1 || right.indexOf(left) !== -1) return true;
    var leftTokens = left.split(" ").filter(function (t) { return t.length > 2; });
    var rightTokens = right.split(" ").filter(function (t) { return t.length > 2; });
    if (!leftTokens.length || !rightTokens.length) return false;
    return leftTokens.every(function (t) { return rightTokens.indexOf(t) !== -1; }) ||
      rightTokens.every(function (t) { return leftTokens.indexOf(t) !== -1; });
  }

  function descriptionHasName(description, customer) {
    var desc = normalizeName(description);
    var name = normalizeName(customer);
    if (!desc || !name) return false;
    if (desc.indexOf(name) !== -1) return true;
    var tokens = name.split(" ").filter(function (t) { return t.length > 2; });
    return tokens.length > 0 && tokens.every(function (t) { return desc.indexOf(t) !== -1; });
  }

  function parseStripe(text) {
    return tableFromCsv(text, STRIPE_COLUMNS, "Stripe payout activity").map(function (rec) {
      var type = rec.type.toLowerCase();
      if (["charge", "refund", "payout", "fee"].indexOf(type) === -1) {
        fail("Stripe payout activity row " + rec._row + " has an unknown type: " + rec.type + ".");
      }
      if (!rec.payout_id) fail("Stripe payout activity row " + rec._row + " is missing payout_id.");
      if (!rec.txn_id) fail("Stripe payout activity row " + rec._row + " is missing txn_id.");
      return {
        payoutId: rec.payout_id,
        arrivalDate: parseDate(rec.arrival_date, "Stripe payout activity", rec._row),
        type: type,
        txnId: rec.txn_id,
        txnDate: parseDate(rec.txn_date, "Stripe payout activity", rec._row),
        amountCents: parseMoney(rec.amount, "Stripe payout activity", rec._row, true),
        feeCents: parseMoney(rec.fee || "0", "Stripe payout activity", rec._row, false),
        description: rec.description,
        customer: rec.customer,
        invoiceRef: rec.invoice_ref,
        chargeId: rec.charge_id || "",
        row: rec._row
      };
    });
  }

  function parseInvoices(text) {
    return tableFromCsv(text, INVOICE_COLUMNS, "QuickBooks invoice list").map(function (rec) {
      if (!rec.invoice_id) fail("QuickBooks invoice list row " + rec._row + " is missing invoice_id.");
      if (!rec.customer) fail("QuickBooks invoice list row " + rec._row + " is missing customer.");
      return {
        invoiceId: rec.invoice_id,
        customer: rec.customer,
        invoiceDate: parseDate(rec.invoice_date, "QuickBooks invoice list", rec._row),
        amountCents: parseMoney(rec.amount, "QuickBooks invoice list", rec._row, false),
        balanceCents: parseMoney(rec.balance, "QuickBooks invoice list", rec._row, false),
        status: rec.status,
        memo: rec.memo,
        row: rec._row
      };
    });
  }

  function parseBank(text) {
    return tableFromCsv(text, BANK_COLUMNS, "Bank deposits").map(function (rec) {
      if (!rec.deposit_id) fail("Bank deposits row " + rec._row + " is missing deposit_id.");
      var method = (rec.method || "other").toLowerCase();
      return {
        depositId: rec.deposit_id,
        date: parseDate(rec.date, "Bank deposits", rec._row),
        amountCents: parseMoney(rec.amount, "Bank deposits", rec._row, false),
        description: rec.description,
        method: method,
        row: rec._row
      };
    });
  }

  function groupPayouts(stripeRows) {
    var map = {};
    var order = [];
    stripeRows.forEach(function (row) {
      if (!map[row.payoutId]) {
        map[row.payoutId] = {
          payoutId: row.payoutId,
          arrivalDate: row.arrivalDate,
          charges: [],
          refunds: [],
          fees: [],
          payoutRow: null
        };
        order.push(row.payoutId);
      }
      var group = map[row.payoutId];
      if (row.type === "charge") group.charges.push(row);
      else if (row.type === "refund") group.refunds.push(row);
      else if (row.type === "fee") group.fees.push(row);
      else if (row.type === "payout") group.payoutRow = row;
    });
    return order.map(function (id) {
      var group = map[id];
      var chargeTotal = group.charges.reduce(function (sum, row) { return sum + row.amountCents; }, 0);
      var refundTotal = group.refunds.reduce(function (sum, row) { return sum + Math.abs(row.amountCents); }, 0);
      var feeTotal = group.charges.reduce(function (sum, row) { return sum + row.feeCents; }, 0) +
        group.fees.reduce(function (sum, row) { return sum + (row.feeCents || Math.abs(row.amountCents)); }, 0);
      var computedNet = chargeTotal - feeTotal - refundTotal;
      var statedNet = group.payoutRow ? group.payoutRow.amountCents : computedNet;
      return {
        payoutId: group.payoutId,
        arrivalDate: group.arrivalDate,
        charges: group.charges,
        refunds: group.refunds,
        extraFees: group.fees,
        chargeTotalCents: chargeTotal,
        feeTotalCents: feeTotal,
        refundTotalCents: refundTotal,
        computedNetCents: computedNet,
        statedNetCents: statedNet,
        netMatches: computedNet === statedNet
      };
    });
  }

  function remainingMap(invoices) {
    var map = {};
    invoices.forEach(function (inv) {
      map[inv.invoiceId] = inv.amountCents;
    });
    return map;
  }

  function openInvoices(invoices, remaining) {
    return invoices.filter(function (inv) { return remaining[inv.invoiceId] > 0; });
  }

  function findInvoice(invoices, id) {
    for (var i = 0; i < invoices.length; i++) {
      if (invoices[i].invoiceId === id) return invoices[i];
    }
    return null;
  }

  function applyMatch(remaining, invoiceIds, amountCents) {
    var left = amountCents;
    invoiceIds.forEach(function (id) {
      if (left <= 0) return;
      var take = Math.min(remaining[id] || 0, left);
      remaining[id] -= take;
      left -= take;
    });
    return amountCents - left;
  }

  function uniqueByAmount(invoices, remaining, amountCents) {
    return openInvoices(invoices, remaining).filter(function (inv) {
      return remaining[inv.invoiceId] === amountCents;
    });
  }

  function combinationsOfTwo(invoices, remaining, amountCents, customer) {
    var pool = openInvoices(invoices, remaining).filter(function (inv) {
      return !customer || namesMatch(inv.customer, customer);
    });
    var hits = [];
    for (var i = 0; i < pool.length; i++) {
      for (var j = i + 1; j < pool.length; j++) {
        var sum = remaining[pool[i].invoiceId] + remaining[pool[j].invoiceId];
        if (sum === amountCents) hits.push([pool[i], pool[j]]);
      }
    }
    return hits;
  }

  function matchPayment(payment, invoices, remaining) {
    var refs = invoiceRefs([payment.invoiceRef, payment.description].join(" "));
    var amount = payment.amountCents;
    var open = openInvoices(invoices, remaining);

    if (refs.length) {
      var refInvoices = refs.map(function (id) { return findInvoice(invoices, id); }).filter(Boolean);
      if (refInvoices.length === refs.length) {
        var refSum = refInvoices.reduce(function (sum, inv) { return sum + remaining[inv.invoiceId]; }, 0);
        var originalSum = refInvoices.reduce(function (sum, inv) { return sum + inv.amountCents; }, 0);
        if (refSum === amount || originalSum === amount) {
          var sameAmountNote = "";
          if (refs.length === 1) {
            var twins = invoices.filter(function (inv) {
              return inv.invoiceId !== refs[0] && inv.amountCents === amount;
            });
            if (twins.length) {
              sameAmountNote = " " + twins.map(function (inv) { return inv.invoiceId; }).join(", ") +
                " has the same amount; the invoice number on the payment settles it.";
            }
          }
          return {
            status: "matched",
            invoiceIds: refs,
            confidence: "high",
            reason: (refs.length === 1
              ? "Invoice " + refs[0] + " is named on the payment, and the amount equals the invoice."
              : "Invoices " + refs.join(" and ") + " are named on the payment, and the amounts add up to " + formatMoney(amount) + ".") + sameAmountNote
          };
        }
        if (refs.length === 1 && amount < (remaining[refs[0]] || refInvoices[0].amountCents)) {
          return {
            status: "review",
            invoiceIds: refs,
            confidence: "low",
            reason: "The payment names " + refs[0] + ", but " + formatMoney(amount) + " is less than the invoice amount of " + formatMoney(refInvoices[0].amountCents) + "."
          };
        }
      }
    }

    var nameHits = open.filter(function (inv) {
      return namesMatch(inv.customer, payment.customer) && remaining[inv.invoiceId] === amount;
    });
    if (nameHits.length === 1) {
      var sameAmount = invoices.filter(function (inv) { return inv.amountCents === amount; });
      var reason = "Customer name " + payment.customer + " and amount " + formatMoney(amount) + " match " + nameHits[0].invoiceId + ".";
      if (sameAmount.length > 1) {
        reason = "Two invoices share the amount " + formatMoney(amount) + " (" +
          sameAmount.map(function (inv) { return inv.invoiceId; }).join(", ") +
          "). Customer name " + payment.customer + " identifies " + nameHits[0].invoiceId + " (" + nameHits[0].customer + ").";
      }
      return { status: "matched", invoiceIds: [nameHits[0].invoiceId], confidence: "high", reason: reason };
    }

    var comboHits = combinationsOfTwo(invoices, remaining, amount, payment.customer);
    if (comboHits.length === 1) {
      var ids = comboHits[0].map(function (inv) { return inv.invoiceId; });
      return {
        status: "matched",
        invoiceIds: ids,
        confidence: "high",
        reason: "One payment of " + formatMoney(amount) + " equals " + ids[0] + " plus " + ids[1] + " for " + comboHits[0][0].customer + "."
      };
    }

    var descHits = open.filter(function (inv) {
      return descriptionHasName(payment.description, inv.customer) && remaining[inv.invoiceId] === amount;
    });
    if (descHits.length === 1) {
      return {
        status: "matched",
        invoiceIds: [descHits[0].invoiceId],
        confidence: "high",
        reason: "Bank description names " + descHits[0].customer + ", and the deposit equals " + descHits[0].invoiceId + "."
      };
    }

    var partialName = open.filter(function (inv) {
      return namesMatch(inv.customer, payment.customer) && amount < remaining[inv.invoiceId];
    });
    if (partialName.length === 1) {
      var inv = partialName[0];
      var qbNote = String(inv.status).toLowerCase() === "paid"
        ? " QuickBooks lists " + inv.invoiceId + " as Paid for " + formatMoney(inv.amountCents) + "."
        : "";
      return {
        status: "review",
        invoiceIds: [inv.invoiceId],
        confidence: "low",
        reason: "Partial payment: " + formatMoney(amount) + " from " + payment.customer + " toward " + inv.invoiceId + " (" + formatMoney(inv.amountCents) + ")." + qbNote
      };
    }

    var amountHits = uniqueByAmount(invoices, remaining, amount);
    if (amountHits.length === 1 && !payment.customer) {
      return {
        status: "review",
        invoiceIds: [amountHits[0].invoiceId],
        confidence: "low",
        reason: "Amount " + formatMoney(amount) + " matches " + amountHits[0].invoiceId + ", but the payment has no customer name to confirm it."
      };
    }
    if (amountHits.length > 1) {
      return {
        status: "review",
        invoiceIds: amountHits.map(function (inv) { return inv.invoiceId; }),
        confidence: "low",
        reason: "Amount " + formatMoney(amount) + " matches more than one invoice (" + amountHits.map(function (inv) { return inv.invoiceId; }).join(", ") + "), and the customer name does not settle it."
      };
    }
    if (amountHits.length === 1 && payment.customer && !namesMatch(amountHits[0].customer, payment.customer)) {
      return {
        status: "review",
        invoiceIds: [amountHits[0].invoiceId],
        confidence: "low",
        reason: "Amount " + formatMoney(amount) + " matches " + amountHits[0].invoiceId + ", but the customer on the payment is " + payment.customer + " and the invoice customer is " + amountHits[0].customer + "."
      };
    }

    return {
      status: "review",
      invoiceIds: [],
      confidence: "none",
      reason: payment.source === "stripe"
        ? "No invoice matches this payment of " + formatMoney(amount) + (payment.customer ? " from " + payment.customer : "") + "."
        : "Bank deposit of " + formatMoney(amount) + " has no matching invoice" + (payment.description ? " (" + payment.description + ")" : "") + "."
    };
  }

  function matchPayoutDeposit(payout, deposits, used) {
    var byId = deposits.filter(function (dep) {
      return !used[dep.depositId] && dep.description.toUpperCase().indexOf(payout.payoutId.toUpperCase()) !== -1;
    });
    if (byId.length === 1 && byId[0].amountCents === payout.computedNetCents) {
      return {
        deposit: byId[0],
        reason: "Bank deposit " + byId[0].depositId + " names " + payout.payoutId + " and equals the payout net of " + formatMoney(payout.computedNetCents) + "."
      };
    }
    var byAmount = deposits.filter(function (dep) {
      return !used[dep.depositId] && dep.method === "stripe" && dep.amountCents === payout.computedNetCents;
    });
    if (byAmount.length === 1) {
      return {
        deposit: byAmount[0],
        reason: "Bank deposit " + byAmount[0].depositId + " equals the payout net of " + formatMoney(payout.computedNetCents) + "."
      };
    }
    return null;
  }

  function runMatch(input) {
    var stripeRows = parseStripe(input.stripeText);
    var invoices = parseInvoices(input.invoiceText);
    var deposits = parseBank(input.bankText);
    var payouts = groupPayouts(stripeRows);
    payouts.forEach(function (payout) {
      if (!payout.charges.length && !payout.refunds.length) {
        fail("Payout " + payout.payoutId + " has no charges or refunds.");
      }
      if (!payout.netMatches) {
        fail("Payout " + payout.payoutId + " net " + formatMoney(payout.statedNetCents) + " does not equal charges minus fees minus refunds (" + formatMoney(payout.computedNetCents) + ").");
      }
    });

    var usedDeposits = {};
    payouts.forEach(function (payout) {
      var hit = matchPayoutDeposit(payout, deposits, usedDeposits);
      if (hit) {
        usedDeposits[hit.deposit.depositId] = true;
        payout.bankDeposit = hit.deposit;
        payout.bankReason = hit.reason;
        payout.bankDifferenceCents = hit.deposit.amountCents - payout.computedNetCents;
      } else {
        payout.bankDeposit = null;
        payout.bankReason = "No bank deposit equals this payout net of " + formatMoney(payout.computedNetCents) + ".";
        payout.bankDifferenceCents = null;
      }
    });

    var remaining = remainingMap(invoices);
    var payments = [];
    payouts.forEach(function (payout) {
      payout.charges.forEach(function (charge) {
        payments.push({
          paymentId: charge.txnId,
          source: "stripe",
          date: charge.txnDate,
          amountCents: charge.amountCents,
          description: charge.description,
          customer: charge.customer,
          invoiceRef: charge.invoiceRef,
          payoutId: payout.payoutId
        });
      });
    });
    deposits.forEach(function (dep) {
      if (usedDeposits[dep.depositId]) return;
      if (dep.method === "stripe") return;
      payments.push({
        paymentId: dep.depositId,
        source: dep.method,
        date: dep.date,
        amountCents: dep.amountCents,
        description: dep.description,
        customer: "",
        invoiceRef: "",
        payoutId: ""
      });
    });

    var matches = [];
    var review = [];
    payments.forEach(function (payment) {
      var result = matchPayment(payment, invoices, remaining);
      var item = {
        paymentId: payment.paymentId,
        source: payment.source,
        date: payment.date,
        amountCents: payment.amountCents,
        description: payment.description,
        customer: payment.customer,
        payoutId: payment.payoutId,
        invoiceIds: result.invoiceIds.slice(),
        suggestedInvoiceIds: result.invoiceIds.slice(),
        reason: result.reason,
        confidence: result.confidence,
        status: result.status,
        appliedCents: 0
      };
      if (result.status === "matched") {
        item.appliedCents = applyMatch(remaining, result.invoiceIds, payment.amountCents);
        matches.push(item);
      } else {
        review.push(item);
      }
    });

    payouts.forEach(function (payout) {
      payout.refunds.forEach(function (refund) {
        var original = refund.chargeId;
        var linked = matches.concat(review).filter(function (item) { return item.paymentId === original; })[0];
        var invoiceIds = linked ? linked.invoiceIds.slice() : invoiceRefs(refund.invoiceRef + " " + refund.description);
        review.push({
          paymentId: refund.txnId,
          source: "refund",
          date: refund.txnDate,
          amountCents: refund.amountCents,
          description: refund.description,
          customer: refund.customer,
          payoutId: payout.payoutId,
          invoiceIds: invoiceIds,
          suggestedInvoiceIds: invoiceIds,
          reason: "Refund of " + formatMoney(Math.abs(refund.amountCents)) +
            (original ? " for charge " + original : "") +
            (invoiceIds.length ? ". QuickBooks still lists " + invoiceIds.join(", ") + " as Paid." : "."),
          confidence: invoiceIds.length ? "low" : "none",
          status: "review",
          appliedCents: 0,
          chargeId: original
        });
      });
    });

    deposits.forEach(function (dep) {
      if (usedDeposits[dep.depositId]) return;
      var already = review.concat(matches).some(function (item) { return item.paymentId === dep.depositId; });
      if (already) return;
      review.push({
        paymentId: dep.depositId,
        source: dep.method,
        date: dep.date,
        amountCents: dep.amountCents,
        description: dep.description,
        customer: "",
        payoutId: "",
        invoiceIds: [],
        suggestedInvoiceIds: [],
        reason: "Bank deposit " + dep.depositId + " of " + formatMoney(dep.amountCents) + " has no matching invoice or Stripe payout.",
        confidence: "none",
        status: "review",
        appliedCents: 0
      });
    });

    var state = {
      invoices: invoices,
      deposits: deposits,
      payouts: payouts,
      payments: payments,
      matches: matches,
      review: review,
      remaining: remaining
    };
    state.totals = computeTotals(state);
    return state;
  }

  function computeTotals(state) {
    var bank = state.deposits.reduce(function (sum, dep) { return sum + dep.amountCents; }, 0);
    var payoutNet = state.payouts.reduce(function (sum, p) { return sum + p.computedNetCents; }, 0);
    var fees = state.payouts.reduce(function (sum, p) { return sum + p.feeTotalCents; }, 0);
    var refunds = state.payouts.reduce(function (sum, p) { return sum + p.refundTotalCents; }, 0);
    var charges = state.payouts.reduce(function (sum, p) { return sum + p.chargeTotalCents; }, 0);
    var matched = state.matches.reduce(function (sum, item) {
      return item.source === "refund" ? sum : sum + item.appliedCents;
    }, 0);
    var refundsLinked = state.matches.reduce(function (sum, item) {
      return item.source === "refund" ? sum + Math.abs(item.amountCents) : sum;
    }, 0);
    var otherDeposits = state.deposits.reduce(function (sum, dep) {
      return dep.method === "stripe" ? sum : sum + dep.amountCents;
    }, 0);
    var pending = state.review.filter(function (item) { return item.status === "review"; });
    var unmatched = state.review.filter(function (item) { return item.status === "unmatched"; });
    var reviewAmount = pending.reduce(function (sum, item) { return sum + Math.abs(item.amountCents); }, 0);
    var unmatchedAmount = unmatched.reduce(function (sum, item) { return sum + Math.abs(item.amountCents); }, 0);
    var invoiceTotal = state.invoices.reduce(function (sum, inv) { return sum + inv.amountCents; }, 0);
    var invoiceOpen = state.invoices.reduce(function (sum, inv) { return sum + (state.remaining[inv.invoiceId] || 0); }, 0);
    return {
      bankCents: bank,
      payoutNetCents: payoutNet,
      otherDepositCents: otherDeposits,
      feeCents: fees,
      refundCents: refunds,
      refundsLinkedCents: refundsLinked,
      chargeCents: charges,
      matchedCents: matched,
      reviewCount: pending.length,
      reviewCents: reviewAmount,
      unmatchedCount: unmatched.length,
      unmatchedCents: unmatchedAmount,
      invoiceTotalCents: invoiceTotal,
      invoiceOpenCents: invoiceOpen,
      matchedCount: state.matches.length
    };
  }

  function rebuildRemaining(state) {
    var remaining = remainingMap(state.invoices);
    state.matches.forEach(function (item) {
      if (item.source === "refund") return;
      item.appliedCents = applyMatch(remaining, item.invoiceIds, item.amountCents);
    });
    state.matches.forEach(function (item) {
      if (item.source !== "refund") return;
      var left = Math.abs(item.amountCents);
      item.invoiceIds.forEach(function (id) {
        if (left <= 0) return;
        var inv = findInvoice(state.invoices, id);
        if (!inv) return;
        var room = inv.amountCents - (remaining[id] || 0);
        var put = Math.min(room, left);
        remaining[id] = (remaining[id] || 0) + put;
        left -= put;
      });
      item.appliedCents = Math.abs(item.amountCents) - left;
    });
    state.remaining = remaining;
    state.totals = computeTotals(state);
  }

  function findReview(state, paymentId) {
    for (var i = 0; i < state.review.length; i++) {
      if (state.review[i].paymentId === paymentId) return state.review[i];
    }
    return null;
  }

  function approveSuggested(state, paymentId) {
    var item = findReview(state, paymentId);
    if (!item) fail("That review item is no longer on the list.");
    if (!item.suggestedInvoiceIds.length) fail("There is no suggested invoice to approve.");
    if (item.source !== "refund") {
      var open = item.suggestedInvoiceIds.reduce(function (sum, id) { return sum + (state.remaining[id] || 0); }, 0);
      if (open <= 0) fail("Those invoices have no open amount left.");
    }
    item.invoiceIds = item.suggestedInvoiceIds.slice();
    item.status = "approved";
    item.reason = item.reason + " Approved by the reviewer.";
    state.review = state.review.filter(function (row) { return row.paymentId !== paymentId; });
    state.matches.push(item);
    rebuildRemaining(state);
    return state;
  }

  function assignInvoices(state, paymentId, invoiceIds) {
    var item = findReview(state, paymentId);
    if (!item) fail("That review item is no longer on the list.");
    var ids = (invoiceIds || []).filter(Boolean);
    if (!ids.length) fail("Choose at least one invoice.");
    ids.forEach(function (id) {
      if (!findInvoice(state.invoices, id)) fail("Invoice " + id + " is not on the list.");
    });
    if (item.source !== "refund") {
      var open = ids.reduce(function (sum, id) { return sum + (state.remaining[id] || 0); }, 0);
      if (open <= 0) fail("Those invoices have no open amount left. Choose an invoice that still has a balance.");
    }
    item.invoiceIds = ids;
    item.status = "manual";
    item.reason = "Reviewer matched this payment to " + ids.join(" and ") + ".";
    state.review = state.review.filter(function (row) { return row.paymentId !== paymentId; });
    state.matches.push(item);
    rebuildRemaining(state);
    return state;
  }

  function leaveUnmatched(state, paymentId) {
    var item = findReview(state, paymentId);
    if (!item) fail("That review item is no longer on the list.");
    item.status = "unmatched";
    item.invoiceIds = [];
    item.appliedCents = 0;
    item.reason = item.reason + " Left unmatched by the reviewer.";
    rebuildRemaining(state);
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

  function matchedCsv(state) {
    return toCsv(
      ["payment_id", "date", "source", "customer", "description", "amount", "invoice_ids", "applied_amount", "reason", "status"],
      state.matches.map(function (item) {
        return {
          payment_id: item.paymentId,
          date: item.date,
          source: item.source,
          customer: item.customer,
          description: item.description,
          amount: dollarsFromCents(item.amountCents),
          invoice_ids: item.invoiceIds.join(" "),
          applied_amount: dollarsFromCents(item.appliedCents),
          reason: item.reason,
          status: item.status
        };
      })
    );
  }

  function reviewCsv(state) {
    return toCsv(
      ["payment_id", "date", "source", "customer", "description", "amount", "suggested_invoices", "reason", "status"],
      state.review.map(function (item) {
        return {
          payment_id: item.paymentId,
          date: item.date,
          source: item.source,
          customer: item.customer,
          description: item.description,
          amount: dollarsFromCents(item.amountCents),
          suggested_invoices: item.suggestedInvoiceIds.join(" "),
          reason: item.reason,
          status: item.status
        };
      })
    );
  }

  root.PayoutMatch = {
    STRIPE_COLUMNS: STRIPE_COLUMNS,
    INVOICE_COLUMNS: INVOICE_COLUMNS,
    BANK_COLUMNS: BANK_COLUMNS,
    parseCsv: parseCsv,
    parseStripe: parseStripe,
    parseInvoices: parseInvoices,
    parseBank: parseBank,
    runMatch: runMatch,
    approveSuggested: approveSuggested,
    assignInvoices: assignInvoices,
    leaveUnmatched: leaveUnmatched,
    matchedCsv: matchedCsv,
    reviewCsv: reviewCsv,
    formatMoney: formatMoney,
    dollarsFromCents: dollarsFromCents,
    computeTotals: computeTotals
  };
})(typeof window !== "undefined" ? window : globalThis);
