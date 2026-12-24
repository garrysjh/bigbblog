import { useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type ViewMode = "ui" | "schema";

interface Product {
  handle: string;
  title: string;
  price: number;
  variants: string[];
  tag: string;
  swatch: string;
}

interface CartLine {
  key: string;
  title: string;
  size: string;
  price: number;
  qty: number;
  swatch: string;
}

const CATALOG: Product[] = [
  {
    handle: "structured-linen-blazer",
    title: "Structured Linen Blazer",
    price: 128,
    variants: ["XS", "S", "M", "L"],
    tag: "Outerwear",
    swatch: "#d6cfc2",
  },
  {
    handle: "pleated-midi-skirt",
    title: "Pleated Midi Skirt",
    price: 78,
    variants: ["XS", "S", "M"],
    tag: "Bottoms",
    swatch: "#262626",
  },
  {
    handle: "ribbed-knit-camisole",
    title: "Ribbed Knit Camisole",
    price: 49,
    variants: ["S", "M", "L"],
    tag: "Tops",
    swatch: "#ece6dc",
  },
  {
    handle: "tailored-wide-trouser",
    title: "Tailored Wide Trouser",
    price: 94,
    variants: ["XS", "S", "M", "L"],
    tag: "Bottoms",
    swatch: "#4a4e54",
  },
];

const GRAPHQL_ENTITIES = [
  {
    entity: "Collection",
    fields: [
      "id: ID!",
      "handle: String!",
      "title: String!",
      "products(first: Int): ProductConnection",
    ],
  },
  {
    entity: "Product",
    fields: [
      "id: ID!",
      "handle: String!",
      "title: String!",
      "variants(first: Int): ProductVariantConnection",
    ],
  },
  {
    entity: "ProductVariant",
    fields: [
      "id: ID!",
      "availableForSale: Boolean!",
      "selectedOptions: [SelectedOption!]!",
      "price: MoneyV2!",
    ],
  },
  {
    entity: "Cart & CartLine",
    fields: [
      "id: ID!",
      "checkoutUrl: URL!",
      "totalQuantity: Int!",
      "lines: CartLineConnection",
      "discountCodes: [CartDiscountCode!]",
    ],
  },
];

function GarmentPreview({ title, swatch }: { title: string; swatch: string }) {
  return (
    <div
      className="flex h-28 w-full items-center justify-center border-b border-[#ececec]"
      style={{ backgroundColor: "#f7f6f4" }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 90" className="h-20 w-24">
        <path
          d="M36 16 L48 12 Q60 20 72 12 L84 16 L96 34 L82 40 L76 30 L76 78 L44 78 L44 30 L38 40 L24 34 Z"
          fill={swatch}
          stroke="#111"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <text
          x="60"
          y="87"
          textAnchor="middle"
          fontSize="7"
          fill="#666"
          fontFamily="system-ui, sans-serif"
        >
          {title.split(" ").slice(-1)[0].toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

export default function HydrogenStorefrontSandbox() {
  const [viewMode, setViewMode] = useState<ViewMode>("ui");
  const tracked = useRef(false);
  const [aside, setAside] = useState<"none" | "cart" | "search">("none");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({
    "structured-linen-blazer": "S",
    "pleated-midi-skirt": "S",
    "ribbed-knit-camisole": "M",
    "tailored-wide-trouser": "M",
  });
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discountInput, setDiscountInput] = useState("");
  const [discountApplied, setDiscountApplied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [lastOp, setLastOp] = useState(
    `query RecommendedProducts($country: CountryCode) {\n  products(first: 4, sortKey: UPDATED_AT) {\n    nodes { id title handle priceRange { minVariantPrice { amount } } }\n  }\n}`
  );

  const subtotal = cart.reduce((s, l) => s + l.price * l.qty, 0);
  const total = discountApplied ? subtotal * 0.9 : subtotal;
  const totalQty = cart.reduce((s, l) => s + l.qty, 0);

  function addLine(p: Product) {
    const size = selectedSizes[p.handle] ?? p.variants[0];
    const key = `${p.handle}:${size}`;
    setCart(prev => {
      const existing = prev.find(i => i.key === key);
      if (existing) {
        return prev.map(i => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        { key, title: p.title, size, price: p.price, qty: 1, swatch: p.swatch },
      ];
    });
    setLastOp(
      `mutation cartLinesAdd($lines: [CartLineInput!]!) {\n  cartLinesAdd(cartId: "gid://shopify/Cart/oxygen-edge", lines: [{ merchandiseId: "${key}", quantity: 1 }]) {\n    cart { totalQuantity cost { subtotalAmount { amount currencyCode } } }\n  }\n}`
    );
    setAside("cart");
  }

  function updateQty(key: string, delta: number) {
    setCart(prev =>
      prev
        .map(l => (l.key === key ? { ...l, qty: l.qty + delta } : l))
        .filter(l => l.qty > 0)
    );
  }

  const searchResults = CATALOG.filter(p =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "hydrogen" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-25 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            1:1 Hydrogen + Remix UI &amp; GraphQL Schema · app/components/
          </div>
          <div className="font-serif text-base font-semibold text-skin-base">
            Headless Storefront (Grid, Slide-Over Aside, Storefront Schema)
          </div>
        </div>
        <div className="flex gap-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setViewMode("ui")}
            className={`border px-2.5 py-1 ${
              viewMode === "ui"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            Storefront UI
          </button>
          <button
            type="button"
            onClick={() => setViewMode("schema")}
            className={`border px-2.5 py-1 ${
              viewMode === "schema"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            GraphQL Model
          </button>
        </div>
      </div>

      {viewMode === "schema" ? (
        <div className="grid grid-cols-1 gap-3 border border-skin-line bg-skin-fill p-4 font-mono text-xs sm:grid-cols-2">
          {GRAPHQL_ENTITIES.map(g => (
            <div key={g.entity} className="border border-skin-line p-3">
              <div className="font-semibold text-skin-accent">
                type {g.entity}
              </div>
              <ul className="mt-2 space-y-0.5 text-[11px] opacity-90">
                {g.fields.map(f => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="relative overflow-hidden border border-[#222] bg-white text-black"
          style={{
            fontFamily:
              'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif',
            lineHeight: 1.45,
          }}
        >
          <div className="flex h-12 items-center justify-between border-b border-black px-4 text-xs">
            <div className="flex items-center gap-4">
              <span className="font-bold tracking-widest uppercase">
                ATELIER
              </span>
              <span className="hidden opacity-65 sm:inline">Collections</span>
              <span className="hidden opacity-65 sm:inline">New Arrivals</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setAside(aside === "search" ? "none" : "search")}
                className="underline-offset-4 hover:underline"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setAside(aside === "cart" ? "none" : "cart")}
                className="font-semibold underline-offset-4 hover:underline"
              >
                Cart ({totalQty})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
            {CATALOG.map(p => (
              <div
                key={p.handle}
                className="flex flex-col justify-between overflow-hidden border border-[#e5e5e5]"
              >
                <GarmentPreview title={p.title} swatch={p.swatch} />
                <div className="p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-sm font-semibold">{p.title}</div>
                    <div className="text-xs font-medium">S${p.price}</div>
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-60">
                    /products/{p.handle}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1">
                      {p.variants.map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() =>
                            setSelectedSizes(prev => ({
                              ...prev,
                              [p.handle]: v,
                            }))
                          }
                          className={`border px-2 py-0.5 text-[11px] font-medium ${
                            selectedSizes[p.handle] === v
                              ? "border-black bg-black text-white"
                              : "border-[#ccc] hover:border-black"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addLine(p)}
                      className="border border-black bg-black px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white hover:text-black"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#e5e5e5] bg-[#fafafa] px-4 py-3">
            <div className="mb-1 font-mono text-[10px] uppercase tracking-wider opacity-60">
              Last Storefront API GraphQL Operation (@shopify/hydrogen-codegen)
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#111]">
              <code>{lastOp}</code>
            </pre>
          </div>

          {aside !== "none" && (
            <div className="absolute inset-0 z-10 flex justify-end bg-black/25">
              <div className="flex h-full w-full max-w-xs flex-col border-l border-black bg-white shadow-xl">
                <div className="flex h-12 items-center justify-between border-b border-black px-4">
                  <span className="text-xs font-bold uppercase tracking-wide">
                    {aside === "cart" ? "Cart" : "Predictive Search"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAside("none")}
                    className="text-sm font-bold"
                    aria-label="Close drawer"
                  >
                    ✕
                  </button>
                </div>

                {aside === "search" && (
                  <div className="flex-1 overflow-y-auto p-4 text-xs">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => {
                        setSearchQuery(e.target.value);
                        setLastOp(
                          `query PredictiveSearch($query: String!) {\n  predictiveSearch(query: "${e.target.value}", limit: 4) {\n    products { id title handle }\n  }\n}`
                        );
                      }}
                      placeholder="Search catalog..."
                      className="mb-3 w-full border border-black px-2.5 py-1.5 text-xs"
                    />
                    <ul className="space-y-2">
                      {searchResults.map(p => (
                        <li
                          key={p.handle}
                          className="flex items-center justify-between border-b border-[#eee] pb-2"
                        >
                          <div>
                            <div className="font-semibold">{p.title}</div>
                            <div className="text-[11px] opacity-60">
                              S${p.price}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addLine(p)}
                            className="border border-black px-2 py-0.5 text-[11px]"
                          >
                            + Add
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aside === "cart" && (
                  <div className="flex flex-1 flex-col justify-between overflow-y-auto p-4 text-xs">
                    {cart.length === 0 ? (
                      <p className="opacity-65">Your cart is empty.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {cart.map(line => (
                          <li
                            key={line.key}
                            className="flex items-start justify-between border-b border-[#eee] pb-2"
                          >
                            <div className="flex items-start gap-2">
                              <span
                                className="mt-0.5 inline-block h-7 w-7 flex-none border border-[#ddd]"
                                style={{ backgroundColor: line.swatch }}
                              />
                              <div>
                                <div className="font-semibold">
                                  {line.title} ({line.size})
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-[11px]">
                                  <button
                                    type="button"
                                    onClick={() => updateQty(line.key, -1)}
                                    className="border border-[#ccc] px-1.5"
                                  >
                                    -
                                  </button>
                                  <span>{line.qty}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateQty(line.key, 1)}
                                    className="border border-[#ccc] px-1.5"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                            <span>S${(line.price * line.qty).toFixed(2)}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 border-t border-black pt-3">
                      <div className="mb-2 flex gap-1.5">
                        <input
                          type="text"
                          value={discountInput}
                          onChange={e => setDiscountInput(e.target.value)}
                          placeholder="Try code: SAVE10"
                          className="w-full border border-[#ccc] px-2 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDiscountApplied(
                              discountInput.trim().toUpperCase() === "SAVE10"
                            )
                          }
                          className="border border-black px-2 py-1 text-[11px]"
                        >
                          Apply
                        </button>
                      </div>
                      <div className="flex justify-between text-xs font-bold">
                        <span>Subtotal</span>
                        <span>S${total.toFixed(2)}</span>
                      </div>
                      {discountApplied && (
                        <div className="mt-0.5 text-[10px] text-green-700">
                          SAVE10 applied (−10%)
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
