import { useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type RailKey = "domestic_card" | "intl_card" | "paynow";

const RAILS: Record<
  RailKey,
  {
    label: string;
    mdrPct: number;
    fixedFee: number;
    fxSpreadBps: number;
    settlement: string;
  }
> = {
  domestic_card: {
    label: "Domestic Card (SG)",
    mdrPct: 3.4,
    fixedFee: 0.5,
    fxSpreadBps: 0,
    settlement: "T+2 business days",
  },
  intl_card: {
    label: "Cross-Border Card (FX)",
    mdrPct: 3.9,
    fixedFee: 0.5,
    fxSpreadBps: 200,
    settlement: "T+3 business days",
  },
  paynow: {
    label: "PayNow QR (FAST)",
    mdrPct: 0.8,
    fixedFee: 0,
    fxSpreadBps: 0,
    settlement: "T+1 business day",
  },
};

export default function SettlementFeeCalculator() {
  const [amount, setAmount] = useState<number>(150);
  const [rail, setRail] = useState<RailKey>("domestic_card");
  const [monthlyTxns, setMonthlyTxns] = useState<number>(500);
  const tracked = useRef(false);

  const cfg = RAILS[rail];
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const safeTxns =
    Number.isFinite(monthlyTxns) && monthlyTxns > 0 ? monthlyTxns : 0;

  const mdrFee = safeAmount * (cfg.mdrPct / 100);
  const fxFee = safeAmount * (cfg.fxSpreadBps / 10000);
  const totalFee = mdrFee + cfg.fixedFee + fxFee;
  const netPayout = Math.max(0, safeAmount - totalFee);
  const effectiveRate = safeAmount > 0 ? (totalFee / safeAmount) * 100 : 0;
  const monthlyFees = totalFee * safeTxns;

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "fee_calc" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-30 p-4 text-skin-base sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-skin-line pb-3">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Interactive simulator · illustrative rates
          </div>
          <div className="font-serif text-lg font-semibold text-skin-base">
            Merchant Settlement &amp; FX Fee Estimator
          </div>
        </div>
        <span className="font-mono text-xs opacity-70">{cfg.settlement}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block font-mono text-xs">
          <span className="opacity-75">Order amount (SGD)</span>
          <input
            type="number"
            min={1}
            step={10}
            value={amount}
            onChange={e => setAmount(Number(e.target.value))}
            className="mt-1 block w-full border border-skin-line bg-skin-fill px-2.5 py-1.5 font-mono text-sm text-skin-base focus:border-skin-accent focus:outline-none"
          />
        </label>

        <label className="block font-mono text-xs">
          <span className="opacity-75">Payment rail</span>
          <select
            value={rail}
            onChange={e => setRail(e.target.value as RailKey)}
            className="mt-1 block w-full border border-skin-line bg-skin-fill px-2.5 py-1.5 font-mono text-sm text-skin-base focus:border-skin-accent focus:outline-none"
          >
            {(Object.keys(RAILS) as RailKey[]).map(k => (
              <option key={k} value={k}>
                {RAILS[k].label}
              </option>
            ))}
          </select>
        </label>

        <label className="block font-mono text-xs">
          <span className="opacity-75">Monthly volume (txns)</span>
          <input
            type="number"
            min={1}
            step={50}
            value={monthlyTxns}
            onChange={e => setMonthlyTxns(Number(e.target.value))}
            className="mt-1 block w-full border border-skin-line bg-skin-fill px-2.5 py-1.5 font-mono text-sm text-skin-base focus:border-skin-accent focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border border-skin-line bg-skin-fill p-3.5 font-mono sm:grid-cols-4">
        <div>
          <div className="text-[11px] opacity-70">Net payout / txn</div>
          <div className="mt-1 text-base font-semibold text-skin-accent">
            S${netPayout.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[11px] opacity-70">Total fee / txn</div>
          <div className="mt-1 text-base font-semibold">
            S${totalFee.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[11px] opacity-70">Effective take-rate</div>
          <div className="mt-1 text-base font-semibold">
            {effectiveRate.toFixed(2)}%
          </div>
        </div>
        <div>
          <div className="text-[11px] opacity-70">Est. monthly fees</div>
          <div className="mt-1 text-base font-semibold">
            S$
            {monthlyFees.toLocaleString("en-SG", {
              maximumFractionDigits: 0,
            })}
          </div>
        </div>
      </div>

      <div className="mt-2 font-mono text-[11px] opacity-70">
        Breakdown: {cfg.mdrPct}% MDR (S${mdrFee.toFixed(2)}) + S$
        {cfg.fixedFee.toFixed(2)} fixed
        {cfg.fxSpreadBps > 0
          ? ` + ${(cfg.fxSpreadBps / 100).toFixed(1)}% FX spread (S$${fxFee.toFixed(2)})`
          : ""}
        .
      </div>
    </div>
  );
}
