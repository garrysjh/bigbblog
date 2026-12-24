import { useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

const FIGMA_EMBED_URL =
  "https://embed.figma.com/proto/5VYRg1OdmzuIKvDK8x01Fy/no-more-koi?node-id=318-562&scaling=scale-down&content-scaling=fixed&page-id=245%3A62&starting-point-node-id=316%3A543&embed-host=share";

const FIGMA_PROTO_URL =
  "https://www.figma.com/proto/5VYRg1OdmzuIKvDK8x01Fy/no-more-koi?node-id=318-562&scaling=scale-down&content-scaling=fixed&page-id=245%3A62&starting-point-node-id=316%3A543";

const STATIC_SCREENS = [
  { label: "1. Landing", src: "/assets/sandboxes/koi/proto2landing.png" },
  { label: "2. Main Menu", src: "/assets/sandboxes/koi/proto2main.png" },
  { label: "3. Size & Temp", src: "/assets/sandboxes/koi/proto2drinksize.png" },
  { label: "4. Toppings", src: "/assets/sandboxes/koi/proto2toppings.png" },
];

export default function KoiFigmaSandbox() {
  const [viewMode, setViewMode] = useState<"live" | "screens">("live");
  const [screenIdx, setScreenIdx] = useState(0);
  const tracked = useRef(false);

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "koi_figma" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-25 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Live Figma prototype · 1:1 navigable embed
          </div>
          <div className="font-serif text-base font-semibold text-skin-base">
            KOI Self-Ordering Kiosk Prototype
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => setViewMode("live")}
            className={`border px-2.5 py-1 ${
              viewMode === "live"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            Live Figma Prototype
          </button>
          <button
            type="button"
            onClick={() => setViewMode("screens")}
            className={`border px-2.5 py-1 ${
              viewMode === "screens"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            Static Screens
          </button>
          <a
            href={FIGMA_PROTO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-skin-line bg-skin-fill px-2.5 py-1 text-skin-accent underline decoration-1 underline-offset-4 hover:border-skin-accent"
          >
            Fullscreen ↗
          </a>
        </div>
      </div>

      {viewMode === "live" ? (
        <div className="overflow-hidden border border-skin-line bg-[#1e1e1e]">
          {/* Security best practice (JS-URL-002): prevent referrer leakage to third-party embed origin */}
          <iframe
            title="KOI Self-Ordering Kiosk Interactive Figma Prototype"
            src={FIGMA_EMBED_URL}
            className="h-[640px] w-full border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div className="mx-auto max-w-md border border-skin-line bg-skin-fill p-3 text-center">
          <div className="mb-2 flex flex-wrap justify-center gap-1.5 font-mono text-xs">
            {STATIC_SCREENS.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setScreenIdx(idx)}
                className={`border px-2 py-1 ${
                  screenIdx === idx
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line hover:border-skin-accent"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <img
            src={STATIC_SCREENS[screenIdx].src}
            alt={STATIC_SCREENS[screenIdx].label}
            className="mx-auto max-h-[540px] w-auto border border-skin-line object-contain"
          />
        </div>
      )}
    </div>
  );
}
