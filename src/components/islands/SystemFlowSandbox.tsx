import { useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

interface FlowNode {
  id: string;
  step: string;
  label: string;
  actor: string;
  latency: string;
  summary: string;
  payload: string;
  failureMode: string;
  retryLogic: string;
}

const NODES: FlowNode[] = [
  {
    id: "auth",
    step: "01",
    label: "Authorization",
    actor: "Gateway → Card Network → Issuer",
    latency: "180–450 ms",
    summary:
      "Places a temporary hold on the cardholder's available balance after 3DS/risk checks without moving funds yet.",
    payload: `{
  "idempotency_key": "ord_9481_auth_v1",
  "amount": 12800,
  "currency": "SGD",
  "capture_method": "manual",
  "payment_method": "pm_card_visa_4242"
}`,
    failureMode:
      "Gateway times out waiting on issuer ISO 8583 response; client does not know if the hold succeeded.",
    retryLogic:
      "Retry with the exact same idempotency_key (exponential backoff, max 3 attempts) or query GET /payment_intents/:id before prompting the customer again.",
  },
  {
    id: "capture",
    step: "02",
    label: "Capture",
    actor: "Merchant Backend → Gateway",
    latency: "120–300 ms",
    summary:
      "Commits the authorized amount (full or partial) into the clearing batch once inventory or fulfillment is confirmed.",
    payload: `{
  "payment_intent_id": "pi_3Qx89a",
  "amount_to_capture": 12800,
  "idempotency_key": "ord_9481_cap_v1"
}`,
    failureMode:
      "Auth hold expired (typically 7 days for Visa/Mastercard) or capture exceeds authorized amount.",
    retryLogic:
      "Do not blindly retry 4xx business errors (auth_expired). Route to dead-letter queue and trigger a re-authorization or customer payment link.",
  },
  {
    id: "webhook",
    step: "03",
    label: "Webhook Dispatch",
    actor: "Gateway → Merchant Webhook Endpoint",
    latency: "Async (1–15 s)",
    summary:
      "Asynchronous source of truth confirming payment_intent.succeeded or charge.dispute.created even if the user closed their browser.",
    payload: `{
  "id": "evt_1Qx89b2e",
  "type": "payment_intent.succeeded",
  "created": 1735034400,
  "data": { "id": "pi_3Qx89a", "status": "succeeded", "amount_received": 12800 }
}`,
    failureMode:
      "Duplicate webhook delivery (at-least-once) or out-of-order events (succeeded arrives before created).",
    retryLogic:
      "Verify HMAC signature (raw body + timestamp window), return HTTP 200 within 3s, enqueue to worker, and deduplicate on evt_id in a unique DB constraint.",
  },
  {
    id: "ledger",
    step: "04",
    label: "Idempotent Ledger",
    actor: "Merchant Worker → Double-Entry DB",
    latency: "15–40 ms",
    summary:
      "Records immutable debit/credit journal entries keyed by event_id so order fulfillment and accounting never double-credit.",
    payload: `{
  "journal_id": "jrn_88210",
  "source_event_id": "evt_1Qx89b2e",
  "entries": [
    { "account": "gateway_receivable", "debit": 12800 },
    { "account": "merchant_revenue", "credit": 12352 },
    { "account": "processing_fee_expense", "credit": 448 }
  ]
}`,
    failureMode:
      "Worker crashes after marking order paid but before writing ledger entries, leaving ops and finance out of sync.",
    retryLogic:
      "Wrap order state transition + ledger insert + processed_events(evt_id) inside one ACID transaction; use ON CONFLICT DO NOTHING for safe replays.",
  },
  {
    id: "settlement",
    step: "05",
    label: "T+N Settlement & Recon",
    actor: "Acquirer → Merchant Bank Account",
    latency: "T+1 to T+3 days",
    summary:
      "Acquirer nets captures, refunds, chargebacks, and MDR fees into a single bank payout accompanied by a reconciliation file.",
    payload: `{
  "payout_id": "po_20261224_sg",
  "gross_captured": 482000,
  "refunds": -12800,
  "fees_mdr": -16420,
  "net_payout": 452780,
  "currency": "SGD"
}`,
    failureMode:
      "Bank payout differs from internal ledger due to FX spread, unrecorded chargeback, or timezone cutoff mismatch.",
    retryLogic:
      "Run automated nightly 3-way reconciliation (Gateway payout report vs. Internal ledger vs. Bank statement); alert finance ops on any variance > 0.",
  },
];

export default function SystemFlowSandbox() {
  const [selectedId, setSelectedId] = useState<string>(NODES[0].id);
  const tracked = useRef(false);
  const active = NODES.find(n => n.id === selectedId) ?? NODES[0];

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "payment_flow" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-30 p-4 text-skin-base sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-skin-line pb-3">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Interactive system flow · click any stage
          </div>
          <div className="font-serif text-lg font-semibold text-skin-base">
            Payment Gateway &amp; Settlement Lifecycle
          </div>
        </div>
        <span className="font-mono text-xs opacity-70">{active.latency}</span>
      </div>

      <div
        role="tablist"
        aria-label="Payment lifecycle stages"
        className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {NODES.map(node => {
          const isSelected = node.id === active.id;
          return (
            <button
              key={node.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedId(node.id)}
              className={`border px-2.5 py-2 text-left font-mono text-xs transition-colors ${
                isSelected
                  ? "border-skin-accent bg-skin-accent text-skin-inverted"
                  : "border-skin-line bg-skin-fill text-skin-base hover:border-skin-accent"
              }`}
            >
              <div className="opacity-75">{node.step}</div>
              <div className="mt-0.5 font-medium">{node.label}</div>
            </button>
          );
        })}
      </div>

      <div className="space-y-4 border border-skin-line bg-skin-fill p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-serif text-base font-semibold text-skin-base">
            {active.step}. {active.label}
          </div>
          <div className="font-mono text-xs opacity-70">{active.actor}</div>
        </div>

        <p className="text-sm leading-relaxed opacity-90">{active.summary}</p>

        <div>
          <div className="mb-1 font-mono text-xs opacity-70">
            Payload schema
          </div>
          <pre className="overflow-x-auto border border-skin-line bg-skin-card bg-opacity-40 p-3 font-mono text-xs leading-relaxed text-skin-base">
            <code>{active.payload}</code>
          </pre>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="border-l-2 border-skin-line pl-3">
            <div className="font-mono text-xs font-semibold opacity-80">
              Common failure mode
            </div>
            <p className="mt-1 text-xs leading-relaxed opacity-85">
              {active.failureMode}
            </p>
          </div>
          <div className="border-l-2 border-skin-accent pl-3">
            <div className="font-mono text-xs font-semibold text-skin-accent">
              Retry &amp; idempotency strategy
            </div>
            <p className="mt-1 text-xs leading-relaxed opacity-85">
              {active.retryLogic}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
