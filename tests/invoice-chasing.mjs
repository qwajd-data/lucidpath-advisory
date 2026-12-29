/**
 * Verify invoice chasing rules against the sample accounts-receivable list.
 * Run: node tests/invoice-chasing.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLE = path.join(ROOT, "demos/invoice-chasing/sample/ar_invoices.csv");

vm.runInThisContext(fs.readFileSync(path.join(ROOT, "demos/invoice-chasing/chase.js"), "utf8"));

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function expectError(fn, snippet) {
  let threw = false;
  try { fn(); } catch (err) {
    threw = true;
    assert(String(err.userMessage || err.message).includes(snippet), "error text: " + (err.userMessage || err.message));
  }
  assert(threw, "expected error containing " + snippet);
}

const invoiceText = fs.readFileSync(SAMPLE, "utf8");
const state = InvoiceChase.runChase({
  invoiceText,
  asOf: "2026-12-29",
  sourceLabel: "the sample accounts-receivable list"
});

assert(state.items.length === 16, "expected 16 sample invoices");
assert(state.totals.friendly === 2, "friendly count: " + state.totals.friendly);
assert(state.totals.firm === 3, "firm count: " + state.totals.firm);
assert(state.totals.finalNotice === 3, "final count: " + state.totals.finalNotice);
assert(state.totals.person === 8, "person count: " + state.totals.person);
assert(state.totals.pending === 16, "all overdue invoices start in the queue");

const byId = Object.fromEntries(state.items.map((item) => [item.invoiceId, item]));
assert(byId["INV-2401"].stage === "friendly", "INV-2401 friendly");
assert(/no reminder has been sent/.test(byId["INV-2401"].reason), "INV-2401 reason");
assert(byId["INV-2402"].stage === "firm", "INV-2402 firm after prior reminder");
assert(byId["INV-2403"].stage === "firm", "INV-2403 firm by days");
assert(byId["INV-2404"].stage === "final", "INV-2404 final");
assert(byId["INV-2405"].stage === "person", "INV-2405 too overdue");
assert(/46 or more|past the automated/.test(byId["INV-2405"].reason), "INV-2405 reason");
assert(byId["INV-2406"].stage === "person", "INV-2406 large balance");
assert(/\$5,000/.test(byId["INV-2406"].reason), "INV-2406 large-balance reason");
assert(byId["INV-2407"].stage === "person", "INV-2407 disputed");
assert(/disputed/.test(byId["INV-2407"].reason), "INV-2407 reason");
assert(byId["INV-2408"].stage === "person", "INV-2408 partial");
assert(/partial payment/i.test(byId["INV-2408"].reason), "INV-2408 reason");
assert(byId["INV-2408"].remainingCents === 190000, "INV-2408 remaining");
assert(byId["INV-2409"].stage === "person", "INV-2409 open promise");
assert(/promised to pay/.test(byId["INV-2409"].reason), "INV-2409 reason");
assert(byId["INV-2413"].stage === "person", "INV-2413 too many contacts");
assert(byId["INV-2414"].stage === "person", "INV-2414 broken promise");
assert(/date has passed/.test(byId["INV-2414"].reason), "INV-2414 reason");
assert(byId["INV-2416"].stage === "firm", "INV-2416 firm at 15 days");

state.items.forEach((item) => {
  assert(item.subject && item.body, item.invoiceId + " is missing a draft");
  assert(!/\[[^\]]+\]/.test(item.subject + item.body), item.invoiceId + " has a bracket placeholder");
  assert(item.body.includes(item.customer), item.invoiceId + " draft missing customer");
  assert(item.body.includes(item.invoiceId), item.invoiceId + " draft missing invoice number");
  assert(/payment link in the original invoice email/.test(item.body), item.invoiceId + " draft missing payment-link wording");
});

InvoiceChase.approveItem(state, "INV-2401");
assert(byId["INV-2401"].queueStatus === "approved", "approve");
assert(state.totals.approved === 1, "approved total");
assert(/Nothing was sent/.test(state.log[0].text), "approve log");
InvoiceChase.skipItem(state, "INV-2402");
assert(byId["INV-2402"].queueStatus === "skipped", "skip");
InvoiceChase.editItem(state, "INV-2403", "Updated subject for INV-2403", byId["INV-2403"].body + "\n\nPlease confirm receipt.");
assert(byId["INV-2403"].edited === true, "edit flag");
assert(byId["INV-2403"].queueStatus === "pending", "edit returns item to pending");

const csv = InvoiceChase.queueCsv(state);
assert(csv.includes("INV-2401"), "queue csv");
assert(csv.includes("Approved") || csv.includes("approved"), "queue csv status");

expectError(() => InvoiceChase.parseInvoices(""), "empty");
expectError(() => InvoiceChase.parseInvoices("foo,bar\n1,2\n"), "missing required column");
expectError(
  () => InvoiceChase.parseInvoices(
    "invoice_id,customer,contact_name,contact_email,amount,amount_paid,due_date,last_contact_date,last_contact_note,contact_count,disputed,promise_date,promise_note\nINV-1,Test,Pat,pat@example.com,abc,0,2026-12-01,,,0,no,,\n"
  ),
  "not a valid dollar value"
);

const uploaded = InvoiceChase.runChase({
  invoiceText: [
    "invoice_id,customer,contact_name,contact_email,amount,amount_paid,due_date,last_contact_date,last_contact_note,contact_count,disputed,promise_date,promise_note",
    "INV-9001,Northside Bakery,Riley Cho,riley@northside.example,320.00,0.00,2026-12-21,,,0,no,,",
    "INV-9002,Northside Bakery,Riley Cho,riley@northside.example,9100.00,0.00,2026-12-10,,,0,no,,"
  ].join("\n"),
  asOf: "2026-12-29",
  sourceLabel: "upload.csv"
});
assert(uploaded.items[0].stage === "friendly", "uploaded friendly");
assert(uploaded.items[1].stage === "person", "uploaded large balance");

console.log("invoice-chasing tests passed");
