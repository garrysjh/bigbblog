import { useState } from "react";

type Screen = "home" | "customize" | "checkout";

interface Drink {
  id: string;
  name: string;
  category: string;
  price: number;
}

interface CartItem {
  drink: string;
  sizeTemp: string;
  ice: string;
  sugar: string;
  topping: string;
  toppingLevel: string;
  price: number;
}

const CATEGORIES = [
  "Recommended",
  "Milk Tea",
  "Macchiato",
  "Flavored Tea",
  "Healthy",
];

const DRINKS: Drink[] = [
  {
    id: "gbmt",
    name: "Golden Bubble Milk Tea",
    category: "Recommended",
    price: 4.8,
  },
  { id: "om", name: "Oolong Macchiato", category: "Macchiato", price: 4.3 },
  { id: "ml", name: "Uji Matcha Latte", category: "Recommended", price: 5.2 },
  { id: "bmt", name: "Black Tea Latte", category: "Milk Tea", price: 4.6 },
  {
    id: "hygt",
    name: "Honey Yuzu Green Tea",
    category: "Flavored Tea",
    price: 4.8,
  },
  { id: "gt", name: "Four Seasons Oolong", category: "Healthy", price: 3.4 },
];

const SIZE_TEMPS = [
  { label: "Hot M", delta: 0 },
  { label: "Cold M", delta: 0 },
  { label: "Cold L", delta: 1.1 },
];

const ICE_LEVELS = ["Normal Ice", "Less Ice", "No Ice"];
const SUGAR_LEVELS = ["0%", "25%", "50%", "70%", "100%"];
const TOPPINGS = [
  { label: "No Toppings", delta: 0 },
  { label: "Golden Bubble", delta: 1.0 },
  { label: "Ai Yu Jelly", delta: 1.0 },
  { label: "Grass Jelly", delta: 1.0 },
  { label: "Aloe Vera", delta: 1.0 },
  { label: "Coffee Jelly", delta: 1.0 },
];
const TOPPING_LEVELS = ["DOUBLE", "NORMAL", "LESS", "LITTLE"];
const STEPS = ["Size & Temp", "Ice", "Sugar", "Toppings", "Review"];

export default function KoiFigmaSandbox() {
  const [viewMode, setViewMode] = useState<"interactive" | "figma">(
    "interactive"
  );
  const [figmaIdx, setFigmaIdx] = useState(0);
  const [screen, setScreen] = useState<Screen>("home");
  const [activeCategory, setActiveCategory] = useState("Recommended");
  const [drink, setDrink] = useState<Drink>(DRINKS[0]);
  const [step, setStep] = useState(1);
  const [sizeTemp, setSizeTemp] = useState(SIZE_TEMPS[1]);
  const [ice, setIce] = useState("Normal Ice");
  const [sugar, setSugar] = useState("50%");
  const [topping, setTopping] = useState(TOPPINGS[1]);
  const [toppingLevel, setToppingLevel] = useState("NORMAL");
  const [cart, setCart] = useState<CartItem[]>([]);

  const itemPrice = drink.price + sizeTemp.delta + topping.delta;
  const cartTotal = cart.reduce((sum, i) => sum + i.price, 0);

  function startDrink(d: Drink) {
    setDrink(d);
    setStep(1);
    setSizeTemp(SIZE_TEMPS[1]);
    setIce("Normal Ice");
    setSugar("50%");
    setTopping(TOPPINGS[1]);
    setToppingLevel("NORMAL");
    setScreen("customize");
  }

  function addToCart() {
    setCart(prev => [
      ...prev,
      {
        drink: drink.name,
        sizeTemp: sizeTemp.label,
        ice: sizeTemp.label.startsWith("Hot") ? "Hot" : ice,
        sugar,
        topping: topping.label,
        toppingLevel: topping.label === "No Toppings" ? "" : toppingLevel,
        price: itemPrice,
      },
    ]);
    setScreen("home");
  }

  const visibleDrinks = DRINKS.filter(
    d => activeCategory === "Recommended" || d.category === activeCategory
  );

  return (
    <div className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-25 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            1:1 Figma prototype port · real KOI Figma assets
          </div>
          <div className="font-serif text-base font-semibold text-skin-base">
            5-Step Kiosk Customizer &amp; Persistent Cart
          </div>
        </div>
        <div className="flex gap-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setViewMode("interactive")}
            className={`border px-2.5 py-1 ${
              viewMode === "interactive"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            Interactive Kiosk
          </button>
          <button
            type="button"
            onClick={() => setViewMode("figma")}
            className={`border px-2.5 py-1 ${
              viewMode === "figma"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            Figma 1:1 Screens
          </button>
        </div>
      </div>

      {viewMode === "figma" ? (
        <div className="mx-auto max-w-md border border-skin-line bg-skin-fill p-3 text-center">
          <div className="mb-2 flex flex-wrap justify-center gap-1.5 font-mono text-xs">
            {[
              {
                label: "1. Landing",
                src: "/assets/sandboxes/koi/proto2landing.png",
              },
              {
                label: "2. Main Menu",
                src: "/assets/sandboxes/koi/proto2main.png",
              },
              {
                label: "3. Size & Temp",
                src: "/assets/sandboxes/koi/proto2drinksize.png",
              },
              {
                label: "4. Toppings",
                src: "/assets/sandboxes/koi/proto2toppings.png",
              },
            ].map((s, idx) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setFigmaIdx(idx)}
                className={`border px-2 py-1 ${
                  figmaIdx === idx
                    ? "border-skin-accent bg-skin-accent text-skin-inverted"
                    : "border-skin-line hover:border-skin-accent"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <img
            src={
              [
                "/assets/sandboxes/koi/proto2landing.png",
                "/assets/sandboxes/koi/proto2main.png",
                "/assets/sandboxes/koi/proto2drinksize.png",
                "/assets/sandboxes/koi/proto2toppings.png",
              ][figmaIdx]
            }
            alt="KOI Figma Prototype Screen"
            className="mx-auto max-h-[520px] w-auto border border-skin-line object-contain"
          />
        </div>
      ) : (
        /* Kiosk Frame faithfully matching Figma #FAE5C8 + #E65100 palette */
        <div
          className="mx-auto max-w-md overflow-hidden rounded-lg border-2 border-[#d49b54] shadow-md"
          style={{
            backgroundColor: "#FAE5C8",
            color: "#2b1d0e",
            fontFamily:
              'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            lineHeight: 1.4,
          }}
        >
          {/* Top KOI gradient bar */}
          <div
            className="flex items-center justify-between px-4 py-2.5 text-sm font-bold"
            style={{
              background: "linear-gradient(180deg, #f8c27a 0%, #ea8a2e 100%)",
            }}
          >
            <button
              type="button"
              onClick={() => setScreen("home")}
              className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-[#d95800] shadow-sm"
            >
              Home
            </button>
            <span className="tracking-wide text-[#2b1d0e]">KOI Thé</span>
            <span className="text-xs font-semibold text-[#2b1d0e]">
              Cart ({cart.length})
            </span>
          </div>

          {/* HOME SCREEN */}
          {screen === "home" && (
            <div className="p-4">
              <div className="mb-3 overflow-hidden rounded-lg border border-[#e3b882]">
                <img
                  src="/assets/sandboxes/koi/uji-matcha-banner.png"
                  alt="KOI Uji Matcha Series Figma banner"
                  className="w-full object-cover"
                />
              </div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-transform active:scale-95"
                    style={{
                      background:
                        activeCategory === cat
                          ? "linear-gradient(180deg, #f59c42 0%, #e06a10 100%)"
                          : "#f7d4a8",
                      color: activeCategory === cat ? "#fff" : "#3a2410",
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {visibleDrinks.map(d => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => startDrink(d)}
                    className="rounded-lg border border-[#e3b882] bg-[#fff5e6] p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#e65100]"
                  >
                    <div className="text-xs font-bold leading-snug">
                      {d.name}
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#c94a00]">
                      $ {d.price.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[10px] opacity-70">
                      Tap to customize →
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5-STEP CUSTOMIZER SCREEN */}
          {screen === "customize" && (
            <div className="p-4">
              {/* Stepper matching designsystem.png */}
              <div className="mb-4 flex items-center justify-between gap-1">
                {STEPS.map((label, idx) => {
                  const n = idx + 1;
                  const active = n === step;
                  const done = n < step;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setStep(n)}
                      className="flex flex-1 flex-col items-center text-center"
                    >
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: active
                            ? "#E65100"
                            : done
                              ? "#f29d4b"
                              : "#f7ecd9",
                          color: active || done ? "#fff" : "#5a3d20",
                        }}
                      >
                        {n}
                      </span>
                      <span className="mt-1 text-[9px] font-semibold leading-tight text-[#8a3b00]">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Drink header + real Figma cup + live orange summary box */}
              <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-[#e08b36] bg-[#f8a956]/25 p-2.5">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/assets/sandboxes/koi/golden-bubble-cup.png"
                    alt={drink.name}
                    className="h-20 w-auto rounded object-contain"
                  />
                  <div>
                    <div className="text-xs font-bold leading-snug">
                      {drink.name}
                    </div>
                    <div className="mt-1 text-base font-extrabold text-[#b84200]">
                      $ {itemPrice.toFixed(2)}
                    </div>
                  </div>
                </div>
                <ul className="space-y-0.5 rounded border border-[#2b1d0e]/30 bg-[#f59c42] px-2.5 py-1.5 text-[10px] font-semibold text-[#1f1307]">
                  <li>• {sizeTemp.label}</li>
                  <li>• {sizeTemp.label.startsWith("Hot") ? "Hot" : ice}</li>
                  <li>• {sugar} Sugar</li>
                  <li>
                    • {topping.label}
                    {topping.label !== "No Toppings"
                      ? ` (${toppingLevel})`
                      : ""}
                  </li>
                </ul>
              </div>

              {step === 1 && (
                <div className="grid grid-cols-3 gap-2">
                  {SIZE_TEMPS.map(st => (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => setSizeTemp(st)}
                      className="rounded-lg border px-2 py-3 text-center text-xs font-bold shadow-sm"
                      style={{
                        background:
                          sizeTemp.label === st.label
                            ? "linear-gradient(180deg, #f5b16d 0%, #ea8a2e 100%)"
                            : "#ffeed6",
                        borderColor:
                          sizeTemp.label === st.label ? "#c94a00" : "#e3b882",
                      }}
                    >
                      <div>{st.label}</div>
                      {st.delta > 0 && (
                        <div className="mt-0.5 text-[10px]">
                          +${st.delta.toFixed(2)}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-3 gap-2">
                  {ICE_LEVELS.map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setIce(lvl)}
                      className="rounded-lg border px-2 py-3 text-xs font-bold shadow-sm"
                      style={{
                        background:
                          ice === lvl
                            ? "linear-gradient(180deg, #f5b16d 0%, #ea8a2e 100%)"
                            : "#ffeed6",
                        borderColor: ice === lvl ? "#c94a00" : "#e3b882",
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-5 gap-1.5">
                  {SUGAR_LEVELS.map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSugar(lvl)}
                      className="rounded-lg border py-2.5 text-xs font-bold shadow-sm"
                      style={{
                        background:
                          sugar === lvl
                            ? "linear-gradient(180deg, #f5b16d 0%, #ea8a2e 100%)"
                            : "#ffeed6",
                        borderColor: sugar === lvl ? "#c94a00" : "#e3b882",
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {TOPPINGS.map(t => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => setTopping(t)}
                        className="rounded-lg border px-2 py-2 text-center text-[11px] font-bold shadow-sm"
                        style={{
                          background:
                            topping.label === t.label
                              ? "linear-gradient(180deg, #f5b16d 0%, #ea8a2e 100%)"
                              : "#ffeed6",
                          borderColor:
                            topping.label === t.label ? "#c94a00" : "#e3b882",
                        }}
                      >
                        <div>
                          {t.label === "No Toppings"
                            ? "✕ No Toppings"
                            : t.label}
                        </div>
                        {t.delta > 0 && (
                          <div className="text-[10px] opacity-80">
                            +${t.delta.toFixed(1)}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                  {topping.label !== "No Toppings" && (
                    <div className="flex items-center justify-between gap-1 rounded bg-[#e88a2e]/25 p-1.5">
                      <span className="px-1 text-[10px] font-bold">
                        Portion:
                      </span>
                      {TOPPING_LEVELS.map(lvl => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setToppingLevel(lvl)}
                          className="rounded px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor:
                              toppingLevel === lvl ? "#E65100" : "#fff5e6",
                            color: toppingLevel === lvl ? "#fff" : "#3a2410",
                          }}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {step === 5 && (
                <div className="rounded-lg border border-[#e3b882] bg-[#fff5e6] p-3 text-xs">
                  <div className="font-bold">
                    Ready to add to your order tray:
                  </div>
                  <div className="mt-1">
                    {drink.name} — {sizeTemp.label}, {sugar} sugar,{" "}
                    {topping.label}
                    {topping.label !== "No Toppings"
                      ? ` (${toppingLevel})`
                      : ""}
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    step === 1 ? setScreen("home") : setStep(step - 1)
                  }
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#c94a00] shadow-sm"
                >
                  {step === 1 ? "Cancel" : "← Back"}
                </button>
                {step < 5 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step + 1)}
                    className="rounded-full bg-[#E65100] px-4 py-1.5 text-xs font-bold text-white shadow-sm"
                  >
                    Proceed →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={addToCart}
                    className="rounded-full bg-[#E65100] px-4 py-1.5 text-xs font-bold text-white shadow-sm"
                  >
                    Add to Cart ($ {itemPrice.toFixed(2)})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CHECKOUT SCREEN (Non-destructive Back!) */}
          {screen === "checkout" && (
            <div className="p-4">
              <div className="mb-2 text-sm font-bold">Order Summary</div>
              {cart.length === 0 ? (
                <p className="text-xs opacity-75">Your cart is empty.</p>
              ) : (
                <ul className="space-y-2">
                  {cart.map((it, idx) => (
                    <li
                      key={`${it.drink}-${idx}`}
                      className="flex items-start justify-between rounded bg-[#fff5e6] p-2.5 text-xs"
                    >
                      <div>
                        <div className="font-bold">
                          {it.drink} ({it.sizeTemp})
                        </div>
                        <div className="text-[11px] opacity-75">
                          {it.ice} · {it.sugar} sugar · {it.topping}
                          {it.toppingLevel ? ` (${it.toppingLevel})` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 font-bold">
                        <span>${it.price.toFixed(2)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCart(prev => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#c94a00]"
                        >
                          ✕
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen("home")}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#c94a00] shadow-sm"
                >
                  ← Back (Preserves Cart)
                </button>
                <span className="text-sm font-bold">
                  Total: ${cartTotal.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Persistent bottom orange Cart Bar matching proto2main.png */}
          <div
            className="flex items-center justify-between border-t border-[#d48b35] px-4 py-2.5"
            style={{
              background: "linear-gradient(180deg, #f8b86a 0%, #e8892c 100%)",
            }}
          >
            <div className="text-xs font-bold">
              CART · {cart.length} {cart.length === 1 ? "drink" : "drinks"}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold">
                TOTAL: ${cartTotal.toFixed(2)}
              </span>
              <button
                type="button"
                onClick={() => setScreen("checkout")}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#c94a00] shadow-sm"
              >
                Confirm Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
