import { useRef, useState } from "react";
import { trackEvent } from "@utils/trackEvent";

type ViewMode = "app" | "schema";
type Tab = "home" | "browse" | "sell" | "community" | "product" | "chatbot";

interface Listing {
  id: number;
  title: string;
  price: number;
  category: string;
  seller: string;
  hall: string;
  image: string;
  hasAR: boolean;
  description: string;
}

const INITIAL_LISTINGS: Listing[] = [
  {
    id: 1,
    title: "Dyson Hair Dryer",
    price: 60,
    category: "Electronics",
    seller: "@linhpham183",
    hall: "Hall 6",
    image: "/assets/sandboxes/ntumart/dyson.webp",
    hasAR: true,
    description:
      "Lightly used for one semester, works perfectly. Meetup at Hall 6.",
  },
  {
    id: 2,
    title: "Mechanical Keyboard",
    price: 45,
    category: "Electronics",
    seller: "@kiwigan",
    hall: "Hall 11",
    image: "/assets/sandboxes/ntumart/Keyboard.jpg",
    hasAR: true,
    description:
      "Tactile switches, USB-C cable included. Moving out of hall end of sem.",
  },
  {
    id: 3,
    title: "Korean Textbook (LK9001)",
    price: 15,
    category: "Books & Notes",
    seller: "@marcus_ntu",
    hall: "Hall 2",
    image: "/assets/sandboxes/ntumart/KoreanTextbook.webp",
    hasAR: false,
    description: "Clean copy with minimal pencil notes. Meetup near Canteen 2.",
  },
  {
    id: 4,
    title: "Running Sneakers (US 9)",
    price: 38,
    category: "Footwear",
    seller: "@jiahui_eee",
    hall: "North Hill",
    image: "/assets/sandboxes/ntumart/UsedShoes.webp",
    hasAR: false,
    description:
      "Worn a few times, washed and sanitized. Self-collect at North Hill.",
  },
];

const CATEGORIES = ["All", "Electronics", "Books & Notes", "Footwear"];

const DB_TABLES = [
  {
    name: "USER",
    pk: "userID (INT AUTO_INCREMENT)",
    cols: [
      "username VARCHAR(50)",
      "telegramHandle VARCHAR(50)",
      "email VARCHAR(50) UNIQUE",
      "phone VARCHAR(20)",
      "password VARCHAR(255)",
      "address VARCHAR(100)",
      "profilePic VARCHAR(255)",
    ],
  },
  {
    name: "PRODUCT",
    pk: "productID (INT AUTO_INCREMENT)",
    cols: [
      "sellerID INT (→ USER.userID)",
      "name VARCHAR(50)",
      "description VARCHAR(250)",
      "price DECIMAL(6,2)",
      "quantity INT",
      "productPic..productPic4 VARCHAR(255)",
      "productLikes INT · category VARCHAR(50)",
    ],
  },
  {
    name: "INTEREST",
    pk: "interestID (INT AUTO_INCREMENT)",
    cols: [
      "userID INT UNIQUE (→ USER.userID)",
      "category1..category5 VARCHAR(50)",
    ],
  },
  {
    name: "FAVOURITE / REVIEWS",
    pk: "favouriteID / reviewID",
    cols: [
      "FAVOURITE(userID, productID, likes)",
      "REVIEWS(reviewerID, sellerID, stars ENUM, reviewDesc)",
    ],
  },
  {
    name: "CHAT & MESSAGE",
    pk: "chatID / messageID",
    cols: [
      "CHAT(userID_1, userID_2)",
      "MESSAGE(chatID → CHAT, message_text, timestamp)",
    ],
  },
  {
    name: "SERVICE & BOOKING",
    pk: "serviceID / bookingID",
    cols: [
      "SERVICE(hostID, title, fee, startTime, endTime, venue)",
      "BOOKING(userID, serviceID, productID, fee, bookingDate)",
    ],
  },
];

export default function NTUMartFlutterSandbox() {
  const [viewMode, setViewMode] = useState<ViewMode>("app");
  const tracked = useRef(false);
  const [tab, setTab] = useState<Tab>("home");
  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [selectedCat, setSelectedCat] = useState("All");
  const [search, setSearch] = useState("");
  const [activeProduct, setActiveProduct] = useState<Listing>(
    INITIAL_LISTINGS[0]
  );
  const [arMode, setArMode] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("25");
  const [newCat, setNewCat] = useState("Electronics");

  const [messages, setMessages] = useState([
    { author: "John", text: "Hello Roomie!" },
    {
      author: "Jack",
      text: "Selling my old table, anyone interested? @jack123",
    },
  ]);
  const [msgDraft, setMsgDraft] = useState("");

  const [chatLog, setChatLog] = useState([
    {
      from: "bot",
      text: "Hi there! I'm NTUMart's personal AI assistant. Ask me how to search products, list items, or use AR View.",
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
      image: "/assets/sandboxes/ntumart/Keyboard.jpg",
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
        "Tap Search on the bottom bar to browse and filter products by keyword.";
    } else if (lower.includes("list") || lower.includes("sell")) {
      reply =
        "Tap the green '+' button in the center of the bottom bar to upload up to 4 photos and publish your listing.";
    } else if (lower.includes("ar")) {
      reply =
        "Open any AR-enabled product (Dyson Hair Dryer or Mechanical Keyboard) and tap 'Launch AR View'.";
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
    <div
      onClickCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackEvent("sandbox_interacted", { sandbox: "ntumart" });
        }
      }}
      className="not-prose my-8 border border-skin-line bg-skin-card bg-opacity-25 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-skin-accent">
            1:1 Flutter UI &amp; MySQL Schema · github.com/garrysjh/NTUMart
          </div>
          <div className="font-serif text-base font-semibold text-skin-base">
            NTUMart App (Real Repo Assets + DIPSHOP.sql)
          </div>
        </div>
        <div className="flex gap-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setViewMode("app")}
            className={`border px-2.5 py-1 ${
              viewMode === "app"
                ? "border-skin-accent bg-skin-accent text-skin-inverted"
                : "border-skin-line bg-skin-fill hover:border-skin-accent"
            }`}
          >
            App UI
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
            MySQL Schema
          </button>
        </div>
      </div>

      {viewMode === "schema" ? (
        <div className="grid grid-cols-1 gap-3 border border-skin-line bg-skin-fill p-4 font-mono text-xs sm:grid-cols-2">
          {DB_TABLES.map(t => (
            <div key={t.name} className="border border-skin-line p-3">
              <div className="font-semibold text-skin-accent">{t.name}</div>
              <div className="mt-0.5 text-[11px] opacity-70">PK: {t.pk}</div>
              <ul className="mt-2 space-y-0.5 text-[11px] opacity-90">
                {t.cols.map(c => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="mx-auto max-w-sm overflow-hidden rounded-2xl border-2 border-[#3c4a3e] bg-white text-[#1a1a1a] shadow-md"
          style={{
            fontFamily:
              'Roboto, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            lineHeight: 1.4,
          }}
        >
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

          <div className="h-[420px] overflow-y-auto p-3.5">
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
                      className="overflow-hidden rounded-lg border border-[#e3e7e3] bg-[#fafbfa] text-left hover:border-[#5C795B]"
                    >
                      <div className="relative h-24 w-full bg-[#eef1ee]">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                        {item.hasAR && (
                          <span className="absolute right-1.5 top-1.5 rounded bg-[#5D7395] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            AR
                          </span>
                        )}
                      </div>
                      <div className="p-2">
                        <div className="text-[10px] font-medium text-[#5D7395]">
                          {item.hall}
                        </div>
                        <div className="truncate text-xs font-semibold">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-[#5C795B]">
                          ${item.price.toFixed(1)}
                        </div>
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
                      className="overflow-hidden rounded-lg border border-[#e3e7e3] text-left hover:border-[#5C795B]"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-20 w-full object-cover"
                      />
                      <div className="p-2">
                        <div className="truncate text-xs font-semibold">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-[#5C795B]">
                          ${item.price.toFixed(1)}
                        </div>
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
                <img
                  src={activeProduct.image}
                  alt={activeProduct.title}
                  className="h-36 w-full rounded-lg border border-[#e3e7e3] object-cover"
                />
                <div className="flex items-baseline justify-between">
                  <div className="text-sm font-bold">{activeProduct.title}</div>
                  <div className="text-sm font-bold text-[#5C795B]">
                    ${activeProduct.price.toFixed(2)}
                  </div>
                </div>
                <p className="text-[#444]">{activeProduct.description}</p>
                <div className="flex items-center gap-2.5 rounded border border-[#e3e7e3] bg-[#f8faf8] p-2.5 text-[11px]">
                  <img
                    src="/assets/sandboxes/ntumart/profilepic.png"
                    alt="Seller avatar"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-semibold">{activeProduct.seller}</div>
                    <div className="opacity-75">
                      Pickup: NTU {activeProduct.hall} · PayNow / PayLah! / Cash
                    </div>
                  </div>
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
                      <div className="mt-2 rounded border border-dashed border-[#5D7395] bg-[#eef2f7] p-2.5 text-[11px] text-[#2a3b52]">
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
      )}
    </div>
  );
}
