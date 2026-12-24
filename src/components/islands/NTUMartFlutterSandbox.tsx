import { useState } from "react";

type Tab = "home" | "browse" | "sell" | "community" | "product" | "chatbot";

interface Listing {
  id: number;
  title: string;
  price: number;
  category: string;
  seller: string;
  hall: string;
  hasAR: boolean;
  description: string;
}

const INITIAL_LISTINGS: Listing[] = [
  {
    id: 1,
    title: "Waterbottle (Unused)",
    price: 12,
    category: "Home Decor",
    seller: "@kiwigan",
    hall: "Hall 6",
    hasAR: true,
    description:
      "Waterbottle, unused out of the box. Selling because I have extra.",
  },
  {
    id: 2,
    title: "Dyson Hair Dryer",
    price: 60,
    category: "Electronics",
    seller: "@linhpham183",
    hall: "Hall 6",
    hasAR: false,
    description:
      "Lightly used for one semester, works perfectly. Meetup at Hall 6.",
  },
  {
    id: 3,
    title: "Standing Fan",
    price: 40,
    category: "Electronics",
    seller: "@marcus_ntu",
    hall: "Hall 11",
    hasAR: true,
    description:
      "Moving out of hall. Includes ARCore preview to check desk clearance.",
  },
  {
    id: 4,
    title: "Man Coat (M)",
    price: 70,
    category: "Men's Fashion",
    seller: "@linhpham183",
    hall: "Hall 2",
    hasAR: false,
    description: "Worn once for presentation. Clean condition.",
  },
];

const CATEGORIES = [
  "All",
  "Electronics",
  "Home Decor",
  "Men's Fashion",
  "Books & Notes",
];

export default function NTUMartFlutterSandbox() {
  const [tab, setTab] = useState<Tab>("home");
  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [selectedCat, setSelectedCat] = useState("All");
  const [search, setSearch] = useState("");
  const [activeProduct, setActiveProduct] = useState<Listing>(
    INITIAL_LISTINGS[0]
  );
  const [arMode, setArMode] = useState(false);

  // Sell form state
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("25");
  const [newCat, setNewCat] = useState("Electronics");

  // Community board state
  const [messages, setMessages] = useState([
    { author: "John", text: "Hello Roomie!" },
    {
      author: "Jack",
      text: "Selling my old table, anyone interested? @jack123",
    },
  ]);
  const [msgDraft, setMsgDraft] = useState("");

  // DialogFlow chatbot state
  const [chatLog, setChatLog] = useState([
    {
      from: "bot",
      text: "Hi there! I'm NTUMart's personal AI assistant. Ask me how to search products, list items, or find your hall message board.",
    },
  ]);
  const [chatInput, setChatInput] = useState("");

  function openProduct(item: Listing) {
    setActiveProduct(item);
    setArMode(false);
    setTab("product");
  }

  function handleListSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: Listing = {
      id: Date.now(),
      title: newTitle.trim(),
      price: Number(newPrice) || 10,
      category: newCat,
      seller: "@garry_ntu",
      hall: "Hall 6",
      hasAR: false,
      description: "Listed via NTUMart Flutter client.",
    };
    setListings(prev => [created, ...prev]);
    setNewTitle("");
    openProduct(created);
  }

  function handleChatSend(prompt?: string) {
    const q = (prompt ?? chatInput).trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply =
      "Try asking 'How do I search?', 'How do I list an item?', or 'Where is AR View?'";
    if (lower.includes("search")) {
      reply =
        "Tap the Search icon on the bottom navigation bar to browse and filter products by keyword.";
    } else if (lower.includes("list") || lower.includes("sell")) {
      reply =
        "Tap the green '+' button in the center of the bottom bar to upload up to 4 photos and publish your listing.";
    } else if (lower.includes("ar")) {
      reply =
        "Open any AR-enabled product (like Waterbottle or Standing Fan) and tap 'AR View' to place a 3D model via ARCore.";
    }
    setChatLog(prev => [
      ...prev,
      { from: "user", text: q },
      { from: "bot", text: reply },
    ]);
    setChatInput("");
  }

  const filtered = listings.filter(
    l =>
      (selectedCat === "All" || l.category === selectedCat) &&
      l.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-25 p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            Interactive Flutter UI port · CustomTheme (#5C795B / #5D7395)
          </div>
          <div className="font-serif text-base font-semibold text-skin-base">
            NTUMart Mobile App (Home, DialogFlow Bot, Sell, Community &amp; AR
            View)
          </div>
        </div>
        <span className="font-mono text-xs opacity-70">
          Flutter + Spring Boot
        </span>
      </div>

      {/* Phone shell using real CustomTheme colors from theme.dart */}
      <div
        className="mx-auto max-w-sm overflow-hidden rounded-2xl border-2 border-[#3c4a3e] bg-white text-[#1a1a1a] shadow-md"
        style={{
          fontFamily:
            'Roboto, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          lineHeight: 1.4,
        }}
      >
        {/* Top AppBar */}
        <div
          className="flex items-center justify-between px-4 py-3 text-white"
          style={{
            background: "linear-gradient(90deg, #5C795B 0%, #5D7395 100%)",
          }}
        >
          <span className="text-sm font-bold tracking-wide">NTUMart</span>
          <button
            type="button"
            onClick={() => setTab(tab === "chatbot" ? "home" : "chatbot")}
            className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/30"
          >
            {tab === "chatbot" ? "Close Bot" : "AI Chatbot"}
          </button>
        </div>

        {/* Viewport */}
        <div className="h-[390px] overflow-y-auto p-3.5">
          {tab === "home" && (
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCat(c)}
                    className="whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    style={{
                      backgroundColor:
                        selectedCat === c ? "#5C795B" : "#f4f6f4",
                      color: selectedCat === c ? "#fff" : "#222",
                      borderColor: selectedCat === c ? "#5C795B" : "#d8dfd8",
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="text-xs font-bold text-[#333]">
                Suggested Products
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {filtered.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openProduct(item)}
                    className="rounded-lg border border-[#e3e7e3] bg-[#fafbfa] p-2.5 text-left hover:border-[#5C795B]"
                  >
                    <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-[#5D7395]">
                      <span>{item.hall}</span>
                      {item.hasAR && (
                        <span className="rounded bg-[#5D7395] px-1 text-white">
                          AR
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold leading-snug">
                      {item.title}
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#5C795B]">
                      ${item.price.toFixed(1)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "browse" && (
            <div className="space-y-3">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search for a product..."
                className="w-full rounded-lg border border-[#cfd6cf] px-3 py-2 text-xs focus:border-[#5C795B] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                {filtered.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openProduct(item)}
                    className="rounded-lg border border-[#e3e7e3] p-2.5 text-left hover:border-[#5C795B]"
                  >
                    <div className="text-xs font-semibold">{item.title}</div>
                    <div className="mt-1 text-xs font-semibold text-[#5C795B]">
                      ${item.price.toFixed(1)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "sell" && (
            <form onSubmit={handleListSubmit} className="space-y-2.5 text-xs">
              <div className="font-bold">Add Listing Details</div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map(n => (
                  <div
                    key={n}
                    className="flex h-12 items-center justify-center rounded border border-dashed border-[#9aa89a] bg-[#f4f6f4] text-[11px] font-medium text-[#5C795B]"
                  >
                    + Photo {n}
                  </div>
                ))}
              </div>
              <input
                type="text"
                required
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="Item title (e.g. IKEA Study Lamp)"
                className="w-full rounded border border-[#cfd6cf] px-2.5 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newCat}
                  onChange={e => setNewCat(e.target.value)}
                  className="rounded border border-[#cfd6cf] px-2 py-1.5"
                >
                  {CATEGORIES.filter(c => c !== "All").map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={newPrice}
                  onChange={e => setNewPrice(e.target.value)}
                  placeholder="Price (SGD)"
                  className="rounded border border-[#cfd6cf] px-2.5 py-1.5"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-md py-2 font-semibold text-white"
                style={{ backgroundColor: "#5D7395" }}
              >
                List It!
              </button>
            </form>
          )}

          {tab === "community" && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-[#5C795B]">
                Stories from Hall 6 · Level 34 Message Board
              </div>
              <div className="space-y-2">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className="rounded border border-[#dce2dc] bg-[#f8faf8] p-2.5"
                  >
                    <div className="font-bold">{m.author}</div>
                    <div className="mt-0.5 text-[#333]">{m.text}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={msgDraft}
                  onChange={e => setMsgDraft(e.target.value)}
                  placeholder="Post to Level 34 board..."
                  className="w-full rounded border border-[#cfd6cf] px-2 py-1.5"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!msgDraft.trim()) return;
                    setMessages(prev => [
                      ...prev,
                      { author: "You", text: msgDraft.trim() },
                    ]);
                    setMsgDraft("");
                  }}
                  className="rounded px-3 py-1.5 font-semibold text-white"
                  style={{ backgroundColor: "#5C795B" }}
                >
                  Post
                </button>
              </div>
            </div>
          )}

          {tab === "product" && (
            <div className="space-y-3 text-xs">
              <div className="flex items-baseline justify-between">
                <div className="text-sm font-bold">{activeProduct.title}</div>
                <div className="text-sm font-bold text-[#5C795B]">
                  ${activeProduct.price.toFixed(2)}
                </div>
              </div>
              <p className="text-[#444]">{activeProduct.description}</p>
              <div className="rounded border border-[#e3e7e3] bg-[#f8faf8] p-2.5 text-[11px] leading-relaxed">
                <div>Seller: {activeProduct.seller}</div>
                <div>Pickup: NTU {activeProduct.hall} (Google Maps Pin)</div>
                <div>Payment: Cash, PayNow, PayLah!</div>
              </div>
              {activeProduct.hasAR && (
                <div>
                  <button
                    type="button"
                    onClick={() => setArMode(!arMode)}
                    className="w-full rounded-md py-2 font-semibold text-white"
                    style={{ backgroundColor: "#5D7395" }}
                  >
                    {arMode ? "Close ARCore View" : "Launch AR View (ARCore)"}
                  </button>
                  {arMode && (
                    <div className="mt-2 rounded border border-dashed border-[#5D7395] bg-[#eef2f7] p-2.5 font-mono text-[11px] text-[#2a3b52]">
                      [ARCore Session] 3D Web Object anchored · Add / Remove
                      Local or Web Object
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === "chatbot" && (
            <div className="flex h-full flex-col justify-between gap-2 text-xs">
              <div className="space-y-2 overflow-y-auto">
                {chatLog.map((c, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg p-2.5 ${
                      c.from === "user"
                        ? "ml-6 bg-[#5D7395] text-white"
                        : "mr-6 bg-[#f0f3f0] text-[#222]"
                    }`}
                  >
                    {c.text}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-1">
                  {["How do I search?", "Where is AR View?"].map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleChatSend(q)}
                      className="rounded-full border border-[#cfd6cf] px-2 py-0.5 text-[10px] hover:border-[#5C795B]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Ask DialogFlow assistant..."
                    className="w-full rounded border border-[#cfd6cf] px-2 py-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleChatSend()}
                    className="rounded px-3 py-1 font-semibold text-white"
                    style={{ backgroundColor: "#5D7395" }}
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Flutter Navigation Bar */}
        <div className="grid grid-cols-4 items-center border-t border-[#e3e7e3] bg-white py-2 text-center text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setTab("home")}
            className={
              tab === "home" ? "font-bold text-[#5C795B]" : "opacity-65"
            }
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setTab("browse")}
            className={
              tab === "browse" ? "font-bold text-[#5C795B]" : "opacity-65"
            }
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => setTab("sell")}
            className="mx-auto flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: "#5C795B" }}
            aria-label="Sell item"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setTab("community")}
            className={
              tab === "community" ? "font-bold text-[#5C795B]" : "opacity-65"
            }
          >
            Hall
          </button>
        </div>
      </div>
    </div>
  );
}
