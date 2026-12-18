import { useState, useMemo, useRef, useEffect } from "react";
import { apiFetch, N8N_WEBHOOK_BASE } from "./apiFetch";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  Bell,
  Printer,
  Banknote,
  Smartphone,
  Lock,
  Coffee,
  CupSoda,
  Sandwich,
  Cake,
  Check,
  LogOut,
  Utensils,
  Drumstick,
  Flame,
  GlassWater,
  X,
  User,
  Clock,
  ChevronDown,
  Timer,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { staffHash } from "./hash";
import { cartUsage, stockBlock, stockUseFor } from "./stock";

const STAFF_API_URL = `${N8N_WEBHOOK_BASE}/pos-staff`;
const STAFF_CACHE_KEY = "cafe-brewm-staff-cache";
const PRODUCTS_API_URL = `${N8N_WEBHOOK_BASE}/pos-products`;
const PRODUCTS_REFRESH_MS = 30000;
const CATEGORY_ICONS = {
  Espresso: Coffee, "Non-Coffee": CupSoda, Refreshers: GlassWater, Blended: CupSoda, "Iced Coffee": CupSoda,
  "Milk Tea": CupSoda, "Fruit Tea": GlassWater, Frappe: CupSoda, Pasta: Utensils, "Chicken Wings": Drumstick,
  Burger: Sandwich, Nachos: Flame, Waffle: Cake,
};
const CLOCKIN_URL = `${N8N_WEBHOOK_BASE}/pos-clockin`;
const CLOCKOUT_URL = `${N8N_WEBHOOK_BASE}/pos-clockout`;
const SHIFTS_API_URL = `${N8N_WEBHOOK_BASE}/pos-shifts`;
const SHIFT_KEY = "cafe-brewm-pos-shift";
const SESSION_LOG_URL = `${N8N_WEBHOOK_BASE}/pos-session-log`;

function logSession(type, name, action, token) {
  apiFetch(SESSION_LOG_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, name, action, token }),
  }).catch(() => {});
}

const PRODUCTS = [
  // Espresso
  { id: 1, name: "Americano", category: "Espresso", price: 100, icon: Coffee },
  { id: 2, name: "Cafe Latte", category: "Espresso", price: 120, icon: Coffee },
  { id: 3, name: "Spanish Latte", category: "Espresso", price: 140, icon: Coffee },
  { id: 4, name: "Mocha Cloud", category: "Espresso", price: 140, icon: Coffee },
  { id: 5, name: "Brown Sugar Ice Shake", category: "Espresso", price: 140, icon: Coffee },
  { id: 6, name: "Salted Caramel Ice Shaken", category: "Espresso", price: 140, icon: Coffee },
  { id: 7, name: "Pistachio Cream", category: "Espresso", price: 160, icon: Coffee },
  { id: 8, name: "Lotus Biscoff Cream", category: "Espresso", price: 170, icon: Coffee },
  { id: 9, name: "Barista Drink", category: "Espresso", price: 160, icon: Coffee },
  { id: 10, name: "Sea Salt Cream", category: "Espresso", price: 160, icon: Coffee },
  { id: 11, name: "Vanilla With Coffee Jelly", category: "Espresso", price: 160, icon: Coffee },
  { id: 12, name: "Black Forrest", category: "Espresso", price: 160, icon: Coffee },
  { id: 13, name: "Ca Phe Trung (Vietnamese)", category: "Espresso", price: 160, icon: Coffee },

  // Non-Coffee
  { id: 14, name: "Matcha Latte", category: "Non-Coffee", price: 140, icon: CupSoda },
  { id: 15, name: "Strawberry Milk", category: "Non-Coffee", price: 120, icon: CupSoda },
  { id: 16, name: "Blueberry Milk", category: "Non-Coffee", price: 120, icon: CupSoda },
  { id: 17, name: "Strawberry Matcha", category: "Non-Coffee", price: 160, icon: CupSoda },
  { id: 18, name: "Chocolate Strawberry", category: "Non-Coffee", price: 160, icon: CupSoda },
  { id: 19, name: "Milky White", category: "Non-Coffee", price: 120, icon: CupSoda },
  { id: 20, name: "Chocolate Milk", category: "Non-Coffee", price: 120, icon: CupSoda },

  // Refreshers (Mocktail)
  { id: 21, name: "Strawberry Lychee Mojito", category: "Refreshers", price: 130, icon: GlassWater },
  { id: 22, name: "Blue Lagoon", category: "Refreshers", price: 130, icon: GlassWater },
  { id: 23, name: "Blueberry Lime", category: "Refreshers", price: 130, icon: GlassWater },
  { id: 24, name: "Sunrise Mocktail", category: "Refreshers", price: 130, icon: GlassWater },

  // Blended - Coffee Based
  { id: 25, name: "Darko Choco Chips", category: "Blended", price: 170, icon: CupSoda },
  { id: 26, name: "Darko Blended", category: "Blended", price: 160, icon: CupSoda },
  { id: 27, name: "Lotus Biscoff Blended", category: "Blended", price: 190, icon: CupSoda },
  { id: 28, name: "Caramel Blended", category: "Blended", price: 160, icon: CupSoda },
  { id: 29, name: "Coffee Jelly Blended", category: "Blended", price: 170, icon: CupSoda },
  { id: 30, name: "Caramel Coffee Jelly", category: "Blended", price: 180, icon: CupSoda },

  // Blended - Non Coffee Based
  { id: 31, name: "Chocolate Chips Blended", category: "Blended", price: 150, icon: CupSoda },
  { id: 32, name: "Nutella Oreo", category: "Blended", price: 160, icon: CupSoda },
  { id: 33, name: "Strawberry Cheesecake", category: "Blended", price: 150, icon: CupSoda },
  { id: 34, name: "Strawberry Oreo", category: "Blended", price: 150, icon: CupSoda },
  { id: 35, name: "Matcha Cream Blended", category: "Blended", price: 160, icon: CupSoda },
  { id: 36, name: "Lotus Biscoff Creamcheese", category: "Blended", price: 190, icon: CupSoda },
  { id: 37, name: "Cookie n Cream Cheesecake", category: "Blended", price: 180, icon: CupSoda },
  { id: 38, name: "Caramel Cream Blended", category: "Blended", price: 140, icon: CupSoda },
  { id: 39, name: "Salted Caramel Cream", category: "Blended", price: 140, icon: CupSoda },

  // Pasta
  { id: 40, name: "Pesto Pasta", category: "Pasta", price: 160, icon: Utensils },
  { id: 41, name: "Creamy Bacon Mushroom", category: "Pasta", price: 160, icon: Utensils },
  { id: 42, name: "Spicy Spaghetti", category: "Pasta", price: 160, icon: Utensils },
  { id: 43, name: "Spanish Sardines", category: "Pasta", price: 160, icon: Utensils },

  // Chicken Wings
  { id: 44, name: "3pcs Chicken Wings w/ Rice", category: "Chicken Wings", price: 150, icon: Drumstick },
  { id: 45, name: "6pcs Chicken Wings (2 flavors)", category: "Chicken Wings", price: 250, icon: Drumstick },
  { id: 46, name: "9pcs Chicken Wings (3 flavors)", category: "Chicken Wings", price: 350, icon: Drumstick },

  // Burger
  { id: 47, name: "Burger With Fries", category: "Burger", price: 100, icon: Sandwich },
  { id: 48, name: "Cheese Burger With Fries", category: "Burger", price: 120, icon: Sandwich },
  { id: 49, name: "Egg Burger With Fries", category: "Burger", price: 120, icon: Sandwich },
  { id: 50, name: "Overload With Fries", category: "Burger", price: 150, icon: Sandwich },

  // Nachos
  { id: 51, name: "Cheesy Beef Nachos", category: "Nachos", price: 150, icon: Flame },
  { id: 52, name: "Cheesy Beef Fries", category: "Nachos", price: 150, icon: Flame },

  // Waffle
  { id: 53, name: "Plain Waffle", category: "Waffle", price: 110, icon: Cake },
  { id: 54, name: "Chocolate Waffle", category: "Waffle", price: 130, icon: Cake },
  { id: 55, name: "Strawberry Waffle", category: "Waffle", price: 130, icon: Cake },
  { id: 56, name: "Caramel Waffle", category: "Waffle", price: 130, icon: Cake },
  { id: 57, name: "Biscoff Waffle", category: "Waffle", price: 150, icon: Cake },

  // Iced Coffee
  { id: 59, name: "Cafe Mocha", category: "Iced Coffee", price: 49, icon: CupSoda },
  { id: 60, name: "Caramel Latte", category: "Iced Coffee", price: 49, icon: CupSoda },
  { id: 61, name: "Vanilla Latte", category: "Iced Coffee", price: 49, icon: CupSoda },

  // Milk Tea
  { id: 63, name: "Chocolate Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },
  { id: 64, name: "Wintermelon Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },
  { id: 65, name: "Taro Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },
  { id: 66, name: "Matcha Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },
  { id: 67, name: "Red Velvet Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },
  { id: 68, name: "Cheesecake Milk Tea", category: "Milk Tea", price: 49, icon: CupSoda },

  // Fruit Tea
  { id: 69, name: "Strawberry Fruit Tea", category: "Fruit Tea", price: 49, icon: GlassWater },
  { id: 70, name: "Lychee Fruit Tea", category: "Fruit Tea", price: 49, icon: GlassWater },
  { id: 71, name: "Lemon Fruit Tea", category: "Fruit Tea", price: 49, icon: GlassWater },
  { id: 72, name: "Kiwi Fruit Tea", category: "Fruit Tea", price: 49, icon: GlassWater },
  { id: 73, name: "Blueberry Fruit Tea", category: "Fruit Tea", price: 49, icon: GlassWater },

  // Frappe
  { id: 74, name: "Java Chips Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 75, name: "Mocha Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 76, name: "Caramel Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 77, name: "Vanilla Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 78, name: "Matcha Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 79, name: "Strawberry Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 80, name: "Cookies & Cream Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 81, name: "Red Velvet Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 82, name: "Taro Frappe", category: "Frappe", price: 69, icon: CupSoda },
  { id: 83, name: "Cheesecake Frappe", category: "Frappe", price: 69, icon: CupSoda },
].map((p) => ({
  ...p,
  image: `/products/${p.id}.jpg`,
}));

const CATEGORIES = [
  "All Items",
  "Espresso",
  "Non-Coffee",
  "Refreshers",
  "Blended",
  "Iced Coffee",
  "Milk Tea",
  "Fruit Tea",
  "Frappe",
  "Pasta",
  "Chicken Wings",
  "Burger",
  "Nachos",
  "Waffle",
];
const ORDER_TYPES = ["Pickup", "Delivery", "Dine In"];
const PAYMENT_METHODS = [
  { id: "cash", label: "Cash", name: "Cash", icon: Banknote },
  { id: "ewallet", label: "E-Wallet (GCash / Maya)", name: "E-Wallet", icon: Smartphone },
];
const SIZE_OPTIONS = [
  { label: "12oz", extra: 0 },
  { label: "16oz", extra: 20 },
  { label: "24oz", extra: 40 },
];
// Sizes a product is sold in, as { label, price }. Products added by the admin carry their own sizes and
// prices (none = one price, no size picker); the built-in menu uses SIZE_OPTIONS add-ons by category.
// The message shown when stockBlock() stops a sale.
function blockMessage(block) {
  if (block.notSetUp) return `${block.item} isn't set up in Inventory yet. Ask the admin to add its stock first.`;
  return `Not enough stock: ${block.item} is low (${block.left} ${block.unit} left).`;
}

// "With Fries" burgers: the staff picks the size of the fries. Same price for every size.
const FRIES_PRODUCT_IDS = [47, 48, 49, 50];
const FRIES_SIZES = ["Small", "Medium", "Large"];
const isFriesProduct = (p) => !p.custom && FRIES_PRODUCT_IDS.includes(p.id);

function sizeListFor(p) {
  if (isFriesProduct(p)) return FRIES_SIZES.map((label) => ({ label, price: p.price }));
  if (p.custom) return Array.isArray(p.sizes) ? p.sizes : [];
  if (TEMP_SIZE_CATEGORIES.includes(p.category) || SIZE_ONLY_CATEGORIES.includes(p.category)) {
    return SIZE_OPTIONS.map((s) => ({ label: s.label, price: p.price + s.extra }));
  }
  return [];
}
const TEMP_SIZE_CATEGORIES = ["Espresso"];
const SIZE_ONLY_CATEGORIES = ["Milk Tea", "Fruit Tea", "Iced Coffee", "Blended", "Frappe"];
const COST_MARGIN = 0.4; // estimated cost as a % of price, used for profit/loss reporting
const N8N_WEBHOOK_URL = `${N8N_WEBHOOK_BASE}/pos-order`;
const LEDGER_API_URL = `${N8N_WEBHOOK_BASE}/pos-ledger-data`;
const INVENTORY_API_URL = `${N8N_WEBHOOK_BASE}/pos-inventory`;
const INVENTORY_REFRESH_MS = 15000;
const PENDING_ORDERS_KEY = "cafe-brewm-pending-orders";
const LAST_ORDER_NUMBER_KEY = "cafe-brewm-last-order-number";
const PENDING_RETRY_MS = 20000;

function readPendingOrders() {
  try {
    const list = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writePendingOrders(list) {
  try {
    localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked — nothing more we can do locally.
  }
}

function readLastOrderNumber() {
  const n = Number(localStorage.getItem(LAST_ORDER_NUMBER_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Sends one order to n8n. Throws on failure; `err.retryable` is false only when the ledger
// explicitly rejected the order (retrying the same payload would be rejected again).
async function postOrder(payload) {
  let res;
  try {
    res = await apiFetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw Object.assign(new Error("Network error"), { retryable: true });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.message || `HTTP ${res.status}`), { retryable: true });
  if (!data?.success) throw Object.assign(new Error(data?.message || "Rejected by ledger"), { retryable: false });
  return data;
}

function money(n) {
  return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function staffCall(body) {
  let res;
  try {
    res = await apiFetch(STAFF_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error("Network error"), { network: true });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Object.assign(new Error("Server error"), { network: true });
  return data;
}

function readStaffCache() {
  try {
    return JSON.parse(localStorage.getItem(STAFF_CACHE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function StaffLoginScreen({ onLogin, initialMessage = "" }) {
  const [mode, setMode] = useState("login"); // login | register | password
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(initialMessage);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [onDuty, setOnDuty] = useState([]);

  useEffect(() => {
    apiFetch(SHIFTS_API_URL)
      .then((r) => r.json())
      .then((d) => {
        const active = (Array.isArray(d?.shifts) ? d.shifts : [])
          .filter((s) => s.status === "active")
          .map((s) => s.staffName);
        setOnDuty(active);
      })
      .catch(() => {});
  }, []);

  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setNewPassword("");
    setConfirm("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    const user = name.trim();
    setError("");
    setNotice("");

    if (mode === "register") {
      if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]{2,23}$/.test(user)) return setError("Username must be 3-24 letters or numbers.");
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (password !== confirm) return setError("The two passwords don't match.");
      setBusy(true);
      try {
        const data = await staffCall({ action: "register", name: user, hash: staffHash(user, password) });
        if (!data.success) return setError(data.message || "Couldn't create the account.");
        setPassword("");
        setConfirm("");
        setMode("login");
        setNotice(`Account created. Sign in as ${user}.`);
      } catch {
        setError("Can't reach the server. Check the internet and try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "password") {
      if (!user) return setError("Enter your username.");
      if (newPassword.length < 6) return setError("The new password must be at least 6 characters.");
      if (newPassword !== confirm) return setError("The two new passwords don't match.");
      setBusy(true);
      try {
        const data = await staffCall({ action: "password", name: user, oldHash: staffHash(user, password), newHash: staffHash(user, newPassword) });
        if (!data.success) return setError(data.message || "Couldn't change the password.");
        const cache = readStaffCache();
        delete cache[user.toLowerCase()];
        try {
          localStorage.setItem(STAFF_CACHE_KEY, JSON.stringify(cache));
        } catch {
          // ignore
        }
        setPassword("");
        setNewPassword("");
        setConfirm("");
        setMode("login");
        setNotice("Password changed. Sign in with your new password.");
      } catch {
        setError("Can't reach the server. Check the internet and try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    // login
    if (!user || !password) return setError("Enter your username and password.");
    const hash = staffHash(user, password);
    setBusy(true);
    try {
      const data = await staffCall({ action: "login", name: user, hash });
      if (!data.success) {
        if (data.disabled) {
          // A disabled account must not sign in offline on this device either.
          try {
            const cache = readStaffCache();
            delete cache[user.toLowerCase()];
            localStorage.setItem(STAFF_CACHE_KEY, JSON.stringify(cache));
          } catch {
            // ignore
          }
          return setError("This account is disabled. Please contact the admin.");
        }
        return setError("Incorrect username or password. Please try again.");
      }
      try {
        localStorage.setItem(STAFF_CACHE_KEY, JSON.stringify({ ...readStaffCache(), [data.name.toLowerCase()]: hash }));
      } catch {
        // ignore
      }
      onLogin(data.name, onDuty.some((n) => n.toLowerCase() === data.name.toLowerCase()));
    } catch (err) {
      // n8n unreachable: let a staff who has signed in on this device before keep working offline.
      const cached = readStaffCache()[user.toLowerCase()];
      if (err.network && cached && cached === hash) {
        onLogin(user, onDuty.some((n) => n.toLowerCase() === user.toLowerCase()));
      } else {
        setError(err.network ? "Can't reach the server, and this device hasn't signed you in before." : "Something went wrong. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:bg-white focus:ring-2 focus:ring-neutral-900/10";
  const title = mode === "register" ? "Create Account" : mode === "password" ? "Change Password" : "Staff Terminal Login";
  const submitLabel =
    mode === "register"
      ? "Create Account"
      : mode === "password"
        ? "Change Password"
        : onDuty.some((n) => n.toLowerCase() === name.trim().toLowerCase())
          ? "Sign in & Resume Shift"
          : "Sign in & Clock In";

  return (
    <div className="min-h-screen w-full bg-[#f8f9fa] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-7">
          <div className="relative mb-3.5">
            <BrandLogo size={80} />
            <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight font-display">Cafe Brewm POS</h1>
          <p className="text-xs text-neutral-500 font-medium tracking-wide uppercase mt-1">{title}</p>

          {mode === "login" && onDuty.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 animate-fade-in">
              <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mr-0.5">On duty now:</span>
              {onDuty.map((n) => (
                <span
                  key={n}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-neutral-200/80 bg-white shadow-xl shadow-neutral-200/40 p-7 space-y-4"
        >
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">Staff Username</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === "register" ? "Choose a username" : "e.g. Juan or Maria"}
              autoFocus
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
              {mode === "password" ? "Current Password" : "Password"}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={inputCls}
            />
          </div>
          {mode === "password" && (
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={inputCls}
              />
            </div>
          )}
          {mode !== "login" && (
            <div>
              <label className="text-xs font-semibold text-neutral-700 mb-1.5 block">
                {mode === "password" ? "Confirm New Password" : "Confirm Password"}
              </label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Type it again"
                className={inputCls}
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-600 font-medium">{error}</div>
          )}
          {notice && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-700 font-medium">{notice}</div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-neutral-900 hover:bg-black active:scale-[0.99] disabled:bg-neutral-400 text-white text-sm font-semibold py-3 transition-all shadow-sm"
          >
            {busy ? "Please wait…" : submitLabel}
          </button>

        </form>
      </div>
    </div>
  );
}

export default function PosApp() {
  const [authPhase, setAuthPhase] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SHIFT_KEY) || "null");
      return saved?.staffName ? "pos" : "login";
    } catch {
      return "login";
    }
  });
  const [currentStaff, setCurrentStaff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SHIFT_KEY) || "null")?.staffName || null;
    } catch {
      return null;
    }
  });
  const [clockInInfo, setClockInInfo] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SHIFT_KEY) || "null")?.clockInInfo || null;
    } catch {
      return null;
    }
  });
  const [clockOutInfo, setClockOutInfo] = useState(null);
  const [loginMessage, setLoginMessage] = useState("");
  const [clockBarActive, setClockBarActive] = useState(false);
  const [resumedShift, setResumedShift] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());

  const searchInputRef = useRef(null);

  // Live tick for the on-duty duration timer in the profile dropdown
  useEffect(() => {
    if (authPhase !== "pos") return;
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, [authPhase]);

  // The server's shift list is the source of truth: if this staff's shift was closed (for example the admin
  // logged them out in the Ledger), this device signs out too. Returns true / false, or null when it can't
  // tell (offline, slow or an unexpected reply), in which case the local session is kept.
  async function shiftStillActive(staff) {
    try {
      const res = await Promise.race([
        apiFetch(SHIFTS_API_URL).then((r) => r.json()),
        new Promise((resolve) => setTimeout(() => resolve(null), 6000)),
      ]);
      if (!Array.isArray(res?.shifts)) return null;
      return res.shifts.some((x) => x.staffName === staff && x.status === "active");
    } catch {
      return null;
    }
  }

  function endSessionClosedByAdmin() {
    localStorage.removeItem(SHIFT_KEY);
    setProfileOpen(false);
    setCart([]);
    setOrderStatus("idle");
    setLoginMessage("Your shift was closed by the admin. Please sign in again.");
    setCurrentStaff(null);
    setClockInInfo(null);
    setAuthPhase("login");
  }

  useEffect(() => {
    if (authPhase !== "pos" || !currentStaff) return;
    let cancelled = false;
    const check = async () => {
      if (document.visibilityState === "hidden") return;
      const active = await shiftStillActive(currentStaff);
      if (!cancelled && active === false) endSessionClosedByAdmin();
    };
    const id = setInterval(check, 10000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [authPhase, currentStaff]);

  // Keyboard shortcut for search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleStaffLogin(staffName) {
    setAuthPhase("loading");
    setClockBarActive(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setClockBarActive(true)));

    const sessionToken = crypto.randomUUID();
    logSession("staff", staffName, "login", sessionToken);

    // The server's active shift is the source of truth. If this staff already
    // has an active shift (e.g. logged in on another device/tab), resume it
    // instead of creating a duplicate one.
    const shiftsRes = await apiFetch(SHIFTS_API_URL)
      .then((r) => r.json())
      .catch(() => null);
    const activeShift = (Array.isArray(shiftsRes?.shifts) ? shiftsRes.shifts : []).find(
      (s) => s.staffName === staffName && s.status === "active"
    );

    let resolvedClockIn;
    if (activeShift) {
      setResumedShift(true);
      resolvedClockIn = {
        day: activeShift.dayIn,
        date: activeShift.dateIn,
        time: activeShift.timeIn,
        ts: activeShift.timeInTs
          ? new Date(activeShift.timeInTs.replace(" ", "T") + "Z").getTime()
          : null,
      };
    } else {
      setResumedShift(false);
      const [info] = await Promise.all([
        apiFetch(CLOCKIN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ staffName }),
        })
          .then((r) => r.json())
          .catch(() => null),
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);

      resolvedClockIn = info?.success
        ? { ...info, ts: Date.now() }
        : {
            ts: Date.now(),
            day: new Date().toLocaleDateString("en-US", { weekday: "long" }),
            date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
            time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          };
    }

    setLoginMessage("");
    setCurrentStaff(staffName);
    setClockInInfo(resolvedClockIn);
    localStorage.setItem(SHIFT_KEY, JSON.stringify({ staffName, clockInInfo: resolvedClockIn, sessionToken }));
    setAuthPhase("timein");

    setTimeout(() => setAuthPhase("pos"), resumedShift ? 1800 : 2600);
  }

  async function handleLogout() {
    setAuthPhase("loggingout");
    setClockBarActive(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setClockBarActive(true)));

    if (currentStaff) {
      const saved = JSON.parse(localStorage.getItem(SHIFT_KEY) || "null");
      logSession("staff", currentStaff, "logout", saved?.sessionToken);
    }

    const [outInfo] = await Promise.all([
      currentStaff
        ? apiFetch(CLOCKOUT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ staffName: currentStaff }),
          })
            .then((r) => r.json())
            .catch(() => null)
        : Promise.resolve(null),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);

    const now = new Date();
    const fallbackOut = {
      day: now.toLocaleDateString("en-US", { weekday: "long" }),
      date: now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      time: now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    };

    localStorage.removeItem(SHIFT_KEY);
    setClockOutInfo(outInfo?.success ? outInfo : fallbackOut);
    setAuthPhase("timeout");
  }

  function finishLogout() {
    setCurrentStaff(null);
    setClockInInfo(null);
    setClockOutInfo(null);
    setAuthPhase("login");
  }

  const [activeCategory, setActiveCategory] = useState("All Items");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [inventory, setInventory] = useState(null); // null = stock not loaded yet
  const [customProducts, setCustomProducts] = useState([]);
  const [orderType, setOrderType] = useState("Pickup");
  const [discountPct, setDiscountPct] = useState(0);
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [orderNumber, setOrderNumber] = useState(() => {
    const pendingMax = Math.max(0, ...readPendingOrders().map((o) => Number(o.orderNumber) || 0));
    return Math.max(readLastOrderNumber(), pendingMax) + 1;
  });
  const [pendingCount, setPendingCount] = useState(() => readPendingOrders().length);
  const flushingRef = useRef(false);
  const [orderStatus, setOrderStatus] = useState("idle"); // idle | loading | success
  const [barActive, setBarActive] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [toast, setToast] = useState(null);
  const [bellRing, setBellRing] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [variantModal, setVariantModal] = useState(null); // { product, temp, size }
  const [customItemModal, setCustomItemModal] = useState(false);
  const [customItemName, setCustomItemName] = useState("");
  const [customItemPrice, setCustomItemPrice] = useState("");
  const toastTimer = useRef(null);
  const bellTimer = useRef(null);
  const successTimer = useRef(null);

  function showToast(message, tone = "success") {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 4000);

    setNotifications((prev) => [
      { id: Date.now(), message, tone, time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) },
      ...prev,
    ].slice(0, 20));
    setUnreadCount((n) => n + 1);

    if (bellTimer.current) clearTimeout(bellTimer.current);
    setBellRing(true);
    bellTimer.current = setTimeout(() => setBellRing(false), 1200);
  }

  // Continue numbering after the highest order the ledger already has, so a page reload or a
  // second device doesn't restart at the same number.
  async function syncOrderNumber() {
    try {
      const data = await apiFetch(LEDGER_API_URL).then((r) => r.json());
      const orders = Array.isArray(data?.orders) ? data.orders : [];
      const serverMax = Math.max(0, ...orders.map((o) => Number(o.orderNumber) || 0));
      setOrderNumber((n) => Math.max(n, serverMax + 1));
    } catch {
      // Offline — keep the locally tracked number.
    }
  }

  // Re-sends orders that couldn't reach n8n, oldest first. Stops at the first order that still
  // fails with a retryable error so the original order sequence is preserved.
  async function flushPendingOrders() {
    if (flushingRef.current) return;
    const queue = readPendingOrders();
    if (queue.length === 0) return;
    flushingRef.current = true;
    let handled = 0;
    let synced = 0;
    try {
      for (const payload of queue) {
        try {
          await postOrder(payload);
          synced++;
        } catch (err) {
          if (err.retryable) break;
        }
        handled++;
      }
    } finally {
      // Orders queued while flushing were appended, so dropping the first `handled` entries is safe.
      const rest = readPendingOrders().slice(handled);
      writePendingOrders(rest);
      setPendingCount(rest.length);
      flushingRef.current = false;
    }
    if (synced > 0) showToast(`${synced} offline order${synced === 1 ? "" : "s"} synced to ledger`, "success");
  }

  useEffect(() => {
    syncOrderNumber();
    flushPendingOrders();
    const id = setInterval(flushPendingOrders, PENDING_RETRY_MS);
    window.addEventListener("online", flushPendingOrders);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", flushPendingOrders);
    };
  }, []);

  async function loadInventory() {
    try {
      const res = await apiFetch(INVENTORY_API_URL);
      const data = await res.json();
      if (Array.isArray(data?.items)) {
        setInventory(data.items);
        return data.items;
      }
    } catch {
      // Keep the last known stock; selling is never blocked just because stock couldn't be loaded.
    }
    return null;
  }

  useEffect(() => {
    if (authPhase !== "pos") return;
    loadInventory();
    const id = setInterval(loadInventory, INVENTORY_REFRESH_MS);
    return () => clearInterval(id);
  }, [authPhase]);

  async function loadCustomProducts() {
    try {
      const res = await apiFetch(PRODUCTS_API_URL);
      const data = await res.json();
      if (Array.isArray(data?.products)) {
        setCustomProducts(
          data.products.map((p) => {
            const sizes = (Array.isArray(p.sizes) ? p.sizes : [])
              .map((z) => ({ label: String(z.label || "").trim(), price: Number(z.price) || 0 }))
              .filter((z) => z.label && z.price > 0);
            return {
            id: p.id,
            name: p.name,
            category: p.category,
            sizes,
            price: sizes.length ? Math.min(...sizes.map((z) => z.price)) : Number(p.price) || 0,
            icon: CATEGORY_ICONS[p.category] || Coffee,
            image: p.image || `/products/${p.id}.jpg`, // no picture: the missing file falls back to the category icon
            custom: true,
            };
          })
        );
      }
    } catch {
      // Keep the products we already have.
    }
  }

  useEffect(() => {
    if (authPhase !== "pos") return;
    loadCustomProducts();
    const id = setInterval(loadCustomProducts, PRODUCTS_REFRESH_MS);
    return () => clearInterval(id);
  }, [authPhase]);

  // Built-in menu plus the products the admin added in the Ledger.
  const allProducts = useMemo(() => [...PRODUCTS, ...customProducts], [customProducts]);

  // Stock the cart already takes, so a product is blocked as soon as the cart would use up its stock.
  const cartUse = useMemo(() => cartUsage(cart, allProducts, inventory), [cart, allProducts, inventory]);

  const categoryCounts = useMemo(() => {
    const counts = { "All Items": allProducts.length };
    allProducts.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      const inCategory = activeCategory === "All Items" || p.category === activeCategory;
      const inQuery = p.name.toLowerCase().includes(query.trim().toLowerCase());
      return inCategory && inQuery;
    });
  }, [allProducts, activeCategory, query]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = subtotal * (discountPct / 100);
  const total = subtotal - discountAmount;
  const totalItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const shiftDurationLabel = useMemo(() => {
    if (!clockInInfo?.ts) return "—";
    const mins = Math.max(0, Math.floor((nowTick - clockInInfo.ts) / 60000));
    if (mins < 1) return "Just started";
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }, [clockInInfo, nowTick]);

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        { id: product.id, name: product.name, price: product.price, image: product.image, qty: 1, productId: product.productId, size: product.size },
      ];
    });
  }

  function changeQty(id, delta) {
    if (delta > 0) {
      const line = cart.find((i) => i.id === id);
      const product = line && allProducts.find((p) => p.id === line.productId);
      const block = product && stockBlock(product, line.size, inventory, cartUse);
      if (block) {
        showToast(blockMessage(block), "error");
        return;
      }
    }
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeItem(id) {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }

  function confirmVariant() {
    if (!variantModal) return;
    const { product, mode, temp, size } = variantModal;
    const sizeOption = sizeListFor(product).find((s) => s.label === size);
    const price = sizeOption ? sizeOption.price : product.price;
    const id = mode === "tempSize" ? `${product.id}-${temp}-${size}` : `${product.id}-${size}`;
    const name = isFriesProduct(product)
      ? `${product.name} (${size} fries)`
      : mode === "tempSize"
      ? `${product.name} (${temp}, ${size})`
      : `${product.name} (${size})`;
    const block = stockBlock(product, size, inventory, cartUse);
    if (block) {
      showToast(blockMessage(block), "error");
      return;
    }
    addToCart({ id, name, price, image: product.image, productId: product.id, size });
    setVariantModal(null);
  }

  function confirmCustomItem() {
    const name = customItemName.trim();
    const price = Number(customItemPrice);
    if (!name || !(price > 0)) return;
    addToCart({ id: `custom-${Date.now()}`, name, price });
    setCustomItemName("");
    setCustomItemPrice("");
    setCustomItemModal(false);
  }

  function clearCart() {
    setCart([]);
    setDiscountPct(0);
    setNote("");
  }

  async function sendToLedger(payload) {
    const label = `Order #${String(payload.orderNumber).padStart(4, "0")}`;
    try {
      const data = await postOrder(payload);
      return { text: data.message || `${label} synced to ledger!`, tone: "success" };
    } catch (err) {
      if (!err.retryable) {
        return { text: `${label} was rejected by the ledger: ${err.message}`, tone: "error" };
      }
      const queue = [...readPendingOrders(), payload];
      writePendingOrders(queue);
      setPendingCount(queue.length);
      return { text: `${label} saved offline — it will sync to the ledger automatically once n8n is reachable.`, tone: "error" };
    }
  }

  async function placeOrder() {
    if (cart.length === 0 || orderStatus !== "idle") return;

    // A staff member whose shift was closed (e.g. logged out by the admin) must not keep selling.
    if ((await shiftStillActive(currentStaff)) === false) {
      endSessionClosedByAdmin();
      return;
    }

    // If the stock hasn't loaded yet (just logged in, or the network blipped), load it now so this
    // order still deducts its ingredients.
    let stock = inventory;
    if (stock === null) stock = await loadInventory();

    const itemsCost = cart.reduce((sum, i) => sum + i.price * i.qty * COST_MARGIN, 0);
    const profit = (subtotal - itemsCost) * (1 - discountPct / 100);

    const payload = {
      // clientId lets n8n ignore a duplicate if a retry re-sends an order that already arrived;
      // placedAt keeps the real order time even when the order syncs later from the offline queue.
      clientId: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      placedAt: new Date().toISOString(),
      orderNumber,
      customerName: customerName.trim() || "Guest",
      items: cart.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
      subtotal,
      discountAmount,
      tax: 0,
      total,
      cost: itemsCost,
      profit,
      paymentMethod: PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.name || "Cash",
      orderType,
      note,
      staffName: currentStaff,
      // Inventory to deduct for this order; n8n applies it once, after the order is saved.
      stockUse: stockUseFor(cart, allProducts, stock),
    };

    setOrderStatus("loading");
    setBarActive(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setBarActive(true)));

    const [result] = await Promise.all([
      sendToLedger(payload),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);

    setCart([]);
    setDiscountPct(0);
    setNote("");
    setCustomerName("");
    try {
      localStorage.setItem(LAST_ORDER_NUMBER_KEY, String(payload.orderNumber));
    } catch {
      // Storage blocked — the ledger sync on next load still restores numbering.
    }
    setOrderNumber((n) => Math.max(n, payload.orderNumber + 1));
    if (payload.stockUse.length > 0) {
      setInventory((prev) =>
        (prev || []).map((it) => {
          const u = payload.stockUse.find((x) => x.name === it.name);
          return u ? { ...it, quantity: Math.max(0, Math.round((Number(it.quantity) - u.qty) * 10000) / 10000) } : it;
        })
      );
      setTimeout(loadInventory, 4000);
      setTimeout(loadInventory, 10000);
    }
    setOrderStatus("success");
    showToast(result.text, result.tone);

    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setOrderStatus("idle"), 2600);
  }

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (authPhase === "login") {
    return <StaffLoginScreen onLogin={handleStaffLogin} initialMessage={loginMessage} />;
  }

  if (authPhase === "timeout") {
    return (
      <div className="min-h-screen w-full bg-[#f8f9fa] flex items-center justify-center px-4">
        <div className="w-[340px] rounded-2xl border border-neutral-200/80 bg-white p-7 text-center shadow-xl shadow-neutral-200/40 animate-fade-in">
          <div className="mb-3 text-5xl animate-pop">👋</div>
          <h2 className="font-semibold text-xl text-neutral-900 font-display">Bye, {currentStaff}!</h2>
          <p className="text-xs text-neutral-500 mb-5 font-medium">Shift Summary & Clock Out</p>

          <div className="space-y-2.5 text-left mb-6">
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-3.5">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Time In</span>
              <p className="text-lg font-bold text-neutral-900 font-mono-num">{clockInInfo?.time}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{clockInInfo?.day}, {clockInInfo?.date}</p>
            </div>
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-3.5">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Time Out</span>
              <p className="text-lg font-bold text-neutral-900 font-mono-num">{clockOutInfo?.time}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{clockOutInfo?.day}, {clockOutInfo?.date}</p>
            </div>
          </div>

          <button
            onClick={finishLogout}
            className="w-full rounded-xl bg-neutral-900 hover:bg-black text-white text-sm font-semibold py-3 transition-all shadow-sm"
          >
            Return to Login Screen
          </button>
        </div>
      </div>
    );
  }

  if (authPhase === "loading" || authPhase === "timein" || authPhase === "loggingout") {
    return (
      <div className="min-h-screen w-full bg-[#f8f9fa] flex items-center justify-center px-4">
        <div className="w-[320px] rounded-2xl border border-neutral-200/80 bg-white p-7 text-center shadow-xl shadow-neutral-200/40 animate-fade-in">
          {authPhase === "loading" || authPhase === "loggingout" ? (
            <>
              <div className="text-5xl mb-4 animate-bounce">☕</div>
              <p className="font-semibold text-lg text-neutral-900 font-display mb-1">
                {authPhase === "loading" ? "Clocking in…" : "Clocking out…"}
              </p>
              <p className="text-xs text-neutral-500 mb-5">
                {authPhase === "loading" ? "Recording shift start with ledger" : "Recording shift end with ledger"}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full bg-neutral-900 rounded-full transition-[width] ease-linear"
                  style={{ width: clockBarActive ? "100%" : "0%", transitionDuration: "5000ms" }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="mb-3 text-5xl animate-pop">{resumedShift ? "🔄" : "☕"}</div>
              <p className="font-semibold text-xl text-neutral-900 font-display mb-2">
                {resumedShift ? "Shift Resumed" : "Shift Started"}
              </p>
              <p className="text-3xl font-bold text-neutral-900 font-mono-num">{clockInInfo?.time}</p>
              <p className="text-xs text-neutral-500 mt-1 font-medium">{clockInInfo?.day}, {clockInInfo?.date}</p>
              {resumedShift && (
                <p className="mt-2.5 mx-auto max-w-[240px] rounded-xl bg-amber-50 border border-amber-200/70 px-3 py-1.5 text-[11px] font-semibold text-amber-700">
                  Naka-time-in ka na kanina pa — itinuloy lang namin ang shift mo. Hindi ito nadoble.
                </p>
              )}
              <div className="mt-5 pt-4 border-t border-neutral-100">
                <p className="text-xs text-neutral-600 font-medium">Have a wonderful shift, <span className="font-bold text-neutral-900">{currentStaff}</span>!</p>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f8f9fa] text-neutral-900 flex flex-col antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="flex items-center gap-3 md:gap-4 px-4 sm:px-6 py-2.5">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <BrandLogo size={36} />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-base tracking-tight text-neutral-900">Cafe Brewm</span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                  POS
                </span>
              </div>
              <p className="text-[10px] text-neutral-400 leading-none hidden sm:block">Modern Terminal</p>
            </div>
          </div>

          {/* Search Bar with Shortcut hint */}
          <div className="flex-1 max-w-md relative hidden sm:block">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              ref={searchInputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products or drinks…"
              className="w-full rounded-xl border border-neutral-200/80 bg-neutral-50/70 pl-9 pr-14 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:bg-white focus:ring-2 focus:ring-neutral-900/10"
            />
            {query ? (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5 rounded"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-neutral-400 bg-white rounded border border-neutral-200 shadow-2xs">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Actions & Staff Header Area */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={clearCart}
              disabled={cart.length === 0}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-neutral-600 hover:text-neutral-900 hover:border-neutral-300 disabled:opacity-40 disabled:hover:border-neutral-200 text-xs font-semibold px-3 py-2 transition-all"
              title="Clear Cart"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Clear</span>
            </button>

            <button
              onClick={() => setCustomItemModal(true)}
              className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black active:scale-[0.98] text-white text-xs font-semibold px-3.5 py-2 transition-all shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Custom Item</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUnreadCount(0);
                }}
                className={`relative h-9 w-9 rounded-xl border flex items-center justify-center transition-all ${
                  bellRing
                    ? "border-neutral-900 text-neutral-900 bg-neutral-100 ring-2 ring-neutral-900/10"
                    : "border-neutral-200/80 bg-white text-neutral-600 hover:text-neutral-900 hover:border-neutral-300"
                }`}
                title="Notifications"
              >
                <Bell className={`h-4 w-4 ${bellRing ? "animate-bounce" : ""}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-neutral-900 text-[10px] font-bold text-white flex items-center justify-center leading-none ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-neutral-200 bg-white shadow-2xl z-30 overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider">Notifications</span>
                    <span className="text-[11px] text-neutral-400">{notifications.length} updates</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-neutral-100">
                    {notifications.length === 0 && (
                      <p className="px-4 py-8 text-center text-xs text-neutral-400">No recent notifications.</p>
                    )}
                    {notifications.map((n) => (
                      <div key={n.id} className="px-4 py-3 flex items-start gap-2.5 hover:bg-neutral-50/70 transition-colors">
                        <span className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${n.tone === "error" ? "bg-red-500" : "bg-emerald-500"}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-neutral-800 leading-snug">{n.message}</p>
                          <p className="text-[10px] text-neutral-400 mt-1 font-mono-num">{n.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Staff Profile Dropdown & Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-neutral-200/80">
              <div className="relative">
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  className={`flex items-center gap-2 py-1 px-2 rounded-xl border transition-all ${
                    profileOpen
                      ? "bg-white border-neutral-300 shadow-sm"
                      : "bg-neutral-100/80 border-neutral-200/60 hover:border-neutral-300"
                  }`}
                  title="Staff profile"
                >
                  <div className="relative">
                    <div className="h-6 w-6 rounded-lg bg-neutral-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {currentStaff?.[0]?.toUpperCase()}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-neutral-800">{currentStaff}</span>
                  <ChevronDown className={`h-3 w-3 text-neutral-400 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
                </button>

                {profileOpen && (
                  <>
                    {/* Invisible backdrop to close the dropdown */}
                    <div className="fixed inset-0 z-20" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-neutral-200 bg-white shadow-2xl z-30 overflow-hidden animate-pop">
                      {/* Profile header */}
                      <div className="p-4 border-b border-neutral-100 bg-gradient-to-b from-neutral-50 to-white">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded-2xl bg-neutral-900 text-white flex items-center justify-center text-lg font-bold shrink-0">
                            {currentStaff?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-neutral-900 truncate">{currentStaff}</p>
                            <span className="inline-flex items-center gap-1.5 mt-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              On Duty
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Shift details */}
                      <div className="p-3 space-y-2 border-b border-neutral-100">
                        <div className="flex items-center justify-between rounded-xl bg-neutral-50/70 border border-neutral-200/60 px-3 py-2">
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                            <Clock className="h-3.5 w-3.5" /> Time In
                          </span>
                          <span className="font-mono-num text-xs font-bold text-neutral-900">{clockInInfo?.time ?? "—"}</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-neutral-50/70 border border-neutral-200/60 px-3 py-2">
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                            <Timer className="h-3.5 w-3.5" /> On-duty duration
                          </span>
                          <span className="font-mono-num text-xs font-bold text-neutral-900">{shiftDurationLabel}</span>
                        </div>
                        <p className="text-[10px] text-neutral-400 font-medium px-1 leading-relaxed">
                          Naka-sync sa lahat ng device. Kung mag-logout ka sa ibang phone o PC, magsa-sign out din dito.
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="p-3">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-red-50 hover:bg-red-100/80 text-red-600 border border-red-200/60 text-xs font-semibold py-2.5 transition-colors"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Clock Out & Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-xl bg-red-50 hover:bg-red-100/80 text-red-600 border border-red-200/60 text-xs font-semibold px-2.5 py-2 transition-colors"
                title="Log out & Clock out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clock Out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search input */}
        <div className="sm:hidden px-4 pb-3 relative">
          <Search className="absolute left-7 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="w-full rounded-xl border border-neutral-200/80 bg-neutral-50 pl-9 pr-8 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-7 top-1/2 -translate-y-1/2 text-neutral-400 p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-col lg:flex-row flex-1">
        {/* Left / Center Section: Category Pills & Product Catalog */}
        <section className="flex-1 flex flex-col min-w-0 p-4 sm:p-6 space-y-4">
          {/* Horizontal Category Navigation Bar */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 p-2 shadow-sm">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                const count = categoryCounts[cat] || 0;
                return (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold rounded-xl px-3.5 py-2 transition-all whitespace-nowrap ${
                      isActive
                        ? "bg-neutral-900 text-white shadow-sm ring-1 ring-neutral-900"
                        : "bg-transparent text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/70"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono-num font-medium ${
                        isActive ? "bg-neutral-800 text-neutral-300" : "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Order Controls: Type, Discount, Note */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 p-3.5 shadow-sm flex flex-wrap items-center gap-3">
            {/* Order Type Pills */}
            <div className="flex items-center gap-1 bg-neutral-100/80 p-1 rounded-xl border border-neutral-200/60">
              {ORDER_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`text-xs font-semibold rounded-lg px-3 py-1.5 transition-all ${
                    orderType === t
                      ? "bg-white text-neutral-900 shadow-xs ring-1 ring-neutral-900/10"
                      : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Discount Select */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-neutral-500">Discount:</span>
              <select
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value))}
                className="rounded-xl border border-neutral-200 bg-neutral-50/60 text-xs font-semibold text-neutral-900 px-3 py-1.5 outline-none focus:border-neutral-900 focus:bg-white transition-all cursor-pointer"
              >
                <option value={0}>No Discount (0%)</option>
                <option value={5}>5% Senior / PWD</option>
                <option value={10}>10% Staff / VIP</option>
                <option value={15}>15% Promo</option>
              </select>
            </div>
          </div>

          {/* Product Grid Header */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-baseline gap-2">
              <h2 className="font-display text-lg font-bold text-neutral-900">{activeCategory}</h2>
              <span className="text-xs text-neutral-400 font-medium">
                ({filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"})
              </span>
            </div>
            {query && (
              <span className="text-xs text-neutral-500">
                Filtered by: <span className="font-semibold text-neutral-900">"{query}"</span>
              </span>
            )}
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-3.5">
            {filteredProducts.map((p) => {
              const Icon = p.icon;
              const hasTempSize = !p.custom && TEMP_SIZE_CATEGORIES.includes(p.category);
              const pSizes = sizeListFor(p);
              const hasSizeOnly = !hasTempSize && pSizes.length > 0;
              const hasVariants = hasTempSize || hasSizeOnly;

              // Calculate total qty of this product currently in cart
              const inCartQty = cart.reduce(
                (sum, item) =>
                  item.id === p.id || (typeof item.id === "string" && item.id.startsWith(`${p.id}-`))
                    ? sum + item.qty
                    : sum,
                0
              );

              const block = stockBlock(p, null, inventory, cartUse);

              return (
                <button
                  key={p.id}
                  disabled={!!block}
                  title={block ? (block.notSetUp ? "No ingredients set up in Inventory yet" : `${block.item} is low`) : undefined}
                  onClick={() => {
                    if (hasTempSize) {
                      setVariantModal({ product: p, mode: "tempSize", temp: "Hot", size: pSizes[0]?.label });
                    } else if (hasSizeOnly) {
                      setVariantModal({ product: p, mode: "sizeOnly", size: pSizes[0]?.label });
                    } else {
                      addToCart({ ...p, productId: p.id, size: null });
                    }
                  }}
                  className={`group relative text-left bg-white rounded-2xl border p-3.5 flex flex-col justify-between transition-all duration-200 ${
                    block
                      ? "cursor-not-allowed [&>*:not(.stock-badge)]:opacity-50 [&>*:not(.stock-badge)]:grayscale"
                      : "hover:shadow-md hover:border-neutral-300 active:scale-[0.99]"
                  } ${
                    inCartQty > 0
                      ? "border-neutral-900 ring-2 ring-neutral-900/10 shadow-sm"
                      : "border-neutral-200/80 shadow-2xs"
                  }`}
                >
                  {block && (
                    <span className="stock-badge absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold shadow-md">
                      <Lock className="h-3 w-3" />
                      {block.notSetUp ? "Not stocked yet" : block.left <= 0 ? "Out of stock" : "Low stock"}
                    </span>
                  )}

                  {/* Quantity In Cart Badge */}
                  {inCartQty > 0 && (
                    <span className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-full bg-neutral-900/90 backdrop-blur-xs text-white font-mono-num text-[11px] font-bold shadow-md animate-pop">
                      {inCartQty} in cart
                    </span>
                  )}

                  {/* Product Image Banner */}
                  <div className="relative w-full h-32 sm:h-36 rounded-xl overflow-hidden bg-neutral-100 mb-2.5 shadow-2xs">
                    <img
                      src={p.image}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const fb = e.currentTarget.parentElement?.querySelector(".fallback-icon");
                        if (fb) fb.classList.remove("hidden");
                      }}
                    />
                    <div className="fallback-icon hidden w-full h-full flex items-center justify-center bg-neutral-100 text-neutral-400">
                      <Icon className="h-8 w-8 text-neutral-600" strokeWidth={1.5} />
                    </div>
                    {/* Category indicator badge */}
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-medium text-white tracking-wide">
                      {p.category}
                    </span>
                  </div>

                  {/* Name & Variants */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <p className="font-semibold text-neutral-900 text-sm leading-snug line-clamp-2">
                        {p.name}
                      </p>
                      {hasVariants && (
                        <span className="inline-block mt-1 text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-1.5 py-0.2 rounded uppercase tracking-wider">
                          {hasTempSize ? "Sizes & Temp" : isFriesProduct(p) ? "Fries size" : "Sizes available"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price & Add Indicator */}
                  <div className="mt-3.5 pt-2.5 border-t border-neutral-100 flex items-center justify-between">
                    <div>
                      <span className="font-mono-num text-sm font-bold text-neutral-900">
                        ₱{money(p.price)}
                      </span>
                      {hasVariants && !isFriesProduct(p) && <span className="text-[10px] text-neutral-400 ml-1">{p.custom ? "from" : "base"}</span>}
                    </div>
                    <div
                      className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all ${
                        inCartQty > 0
                          ? "bg-neutral-900 text-white"
                          : block
                            ? "bg-neutral-100 text-neutral-400"
                            : "bg-neutral-100 text-neutral-600 group-hover:bg-neutral-900 group-hover:text-white"
                      }`}
                    >
                      {block ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-neutral-200/80">
                <Search className="mx-auto h-8 w-8 text-neutral-300 mb-2" />
                <p className="text-sm font-semibold text-neutral-700">No items found</p>
                <p className="text-xs text-neutral-400 mt-1">
                  No products matched “{query}” in {activeCategory}.
                </p>
                <button
                  onClick={() => {
                    setQuery("");
                    setActiveCategory("All Items");
                  }}
                  className="mt-3 px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: Cart & Order Receipt */}
        <aside className="lg:w-96 shrink-0 border-t lg:border-t-0 lg:border-l border-neutral-200/80 bg-white p-4 sm:p-5 flex flex-col lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)]">
          {/* Cart Header */}
          <div className="flex items-center justify-between pb-3.5 border-b border-neutral-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shadow-2xs">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-neutral-900">Current Order</h2>
                <p className="text-[11px] text-neutral-400 font-medium">
                  {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"} selected
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200/60 font-mono-num text-xs font-bold text-neutral-900">
                #{String(orderNumber).padStart(4, "0")}
              </span>
              <p className="text-[10px] text-neutral-400 mt-0.5">{today}</p>
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={flushPendingOrders}
                  title="Orders saved offline. Click to retry syncing now."
                  className="mt-1 inline-block px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-700 hover:bg-amber-100"
                >
                  {pendingCount} pending sync
                </button>
              )}
            </div>
          </div>

          {/* Customer Name Input */}
          <div className="mt-3.5 mb-2 shrink-0">
            <label className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
              Customer Name
            </label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Guest Customer (for ledger)"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 px-3.5 py-2 outline-none focus:border-neutral-900 focus:bg-white transition-all"
            />
          </div>

          {/* Cart Items List */}
          <div className="flex-1 min-h-[140px] space-y-2.5 my-2 overflow-y-auto custom-scrollbar pr-1">
            {cart.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center py-10 text-center text-neutral-400">
                <div className="h-12 w-12 rounded-2xl bg-neutral-100 flex items-center justify-center mb-2 text-neutral-300">
                  <Coffee className="h-6 w-6" />
                </div>
                <p className="text-xs font-semibold text-neutral-600">Cart is empty</p>
                <p className="text-[11px] text-neutral-400 max-w-[180px] mt-0.5">
                  Tap any item from the catalog to add it to the order.
                </p>
              </div>
            )}

            {cart.map((item) => (
              <div
                key={item.id}
                className="group rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-2.5 flex items-center justify-between gap-2.5 hover:border-neutral-300 hover:bg-neutral-50 transition-all"
              >
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-10 w-10 rounded-lg object-cover border border-neutral-200/60 shadow-2xs shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-neutral-900 leading-snug truncate">{item.name}</p>
                  <p className="font-mono-num text-[11px] font-bold text-neutral-600 mt-0.5">
                    ₱{money(item.price)}
                    {item.qty > 1 && (
                      <span className="text-neutral-400 font-normal ml-1">
                        (₱{money(item.price * item.qty)})
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => changeQty(item.id, -1)}
                    className="h-6 w-6 rounded-lg border border-neutral-200 bg-white flex items-center justify-center text-neutral-600 hover:border-neutral-900 hover:text-neutral-900 transition-colors shadow-2xs"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-mono-num text-xs font-bold w-5 text-center text-neutral-900">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => changeQty(item.id, 1)}
                    title="Add one more"
                    className="h-6 w-6 rounded-lg border border-neutral-200 bg-white flex items-center justify-center text-neutral-600 hover:border-neutral-900 hover:text-neutral-900 transition-colors shadow-2xs"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="h-6 w-6 ml-0.5 rounded-lg flex items-center justify-center text-neutral-400 hover:text-red-600 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing & Checkout Summary */}
          <div className="border-t border-dashed border-neutral-200 pt-3.5 space-y-1.5 shrink-0">
            <div className="flex justify-between text-xs text-neutral-500 font-medium">
              <span>Subtotal</span>
              <span className="font-mono-num font-semibold text-neutral-800">₱{money(subtotal)}</span>
            </div>

            {discountPct > 0 && (
              <div className="flex justify-between text-xs text-emerald-600 font-medium">
                <span>Discount ({discountPct}%)</span>
                <span className="font-mono-num font-semibold">-₱{money(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between items-baseline text-base font-bold pt-2 mt-2 border-t border-neutral-200">
              <span className="font-display text-neutral-900">Total Due</span>
              <span className="font-mono-num text-lg text-neutral-900 font-extrabold">₱{money(total)}</span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="mt-3.5 shrink-0">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">
              Payment Method
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2 px-3 text-xs font-semibold transition-all ${
                      active
                        ? "border-neutral-900 bg-neutral-900 text-white shadow-2xs"
                        : "border-neutral-200 bg-neutral-50/50 text-neutral-600 hover:border-neutral-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Client request / note */}
          <div className="mt-3.5 shrink-0">
            <label htmlFor="client-note" className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">
              Client Request / Note
            </label>
            <textarea
              id="client-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="e.g. less ice, no sugar, extra sauce, table number…"
              className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 px-3.5 py-2 outline-none focus:border-neutral-900 focus:bg-white transition-all"
            />
          </div>

          {/* Place Order CTA Button */}
          <button
            onClick={placeOrder}
            disabled={cart.length === 0 || orderStatus !== "idle"}
            className="mt-3.5 w-full rounded-xl bg-neutral-900 hover:bg-black active:scale-[0.99] disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-semibold text-sm py-3.5 transition-all shadow-md flex items-center justify-center gap-2 shrink-0"
          >
            {orderStatus === "loading" ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Processing Order…</span>
              </>
            ) : orderStatus === "success" ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span>Order Placed!</span>
              </>
            ) : (
              <>
                <span>Complete Order</span>
                <span className="font-mono-num text-neutral-400 font-normal">
                  (₱{money(total)})
                </span>
              </>
            )}
          </button>
        </aside>
      </div>

      {/* Add Custom Item Modal */}
      {customItemModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-neutral-900">Add Custom Item</h3>
              <button
                onClick={() => {
                  setCustomItemModal(false);
                  setCustomItemName("");
                  setCustomItemPrice("");
                }}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="text-xs font-semibold text-neutral-700 mb-1 block">Item Name</label>
            <input
              value={customItemName}
              onChange={(e) => setCustomItemName(e.target.value)}
              placeholder="e.g. Special Pastry, Extra Shot"
              autoFocus
              className="w-full mb-3.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 focus:bg-white"
            />

            <label className="text-xs font-semibold text-neutral-700 mb-1 block">Price (₱)</label>
            <input
              type="number"
              value={customItemPrice}
              onChange={(e) => setCustomItemPrice(e.target.value)}
              placeholder="0.00"
              className="w-full mb-5 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 focus:bg-white"
            />

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setCustomItemModal(false);
                  setCustomItemName("");
                  setCustomItemPrice("");
                }}
                className="flex-1 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 py-2.5 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmCustomItem}
                disabled={!customItemName.trim() || !(Number(customItemPrice) > 0)}
                className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-semibold py-2.5 transition-all shadow-xs"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Variant Selection Modal (Size / Temperature) */}
      {variantModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3.5 mb-4 pb-3.5 border-b border-neutral-100">
              {variantModal.product.image && (
                <img
                  src={variantModal.product.image}
                  alt={variantModal.product.name}
                  className="h-14 w-14 rounded-xl object-cover border border-neutral-200/80 shadow-2xs shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-bold text-neutral-900 truncate">{variantModal.product.name}</h3>
                <p className="text-xs text-neutral-400">{isFriesProduct(variantModal.product) ? "Select the size of the fries" : "Select drink temperature and size"}</p>
              </div>
              <button
                onClick={() => setVariantModal(null)}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded-lg shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {variantModal.mode === "tempSize" && (
              <div className="mb-4">
                <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2 block">
                  Temperature
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["Hot", "Iced"].map((t) => (
                    <button
                      key={t}
                      onClick={() => setVariantModal((v) => ({ ...v, temp: t }))}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                        variantModal.temp === t
                          ? "border-neutral-900 bg-neutral-900 text-white shadow-2xs"
                          : "border-neutral-200 bg-neutral-50/60 text-neutral-700 hover:border-neutral-300"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-5">
              <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2 block">
                {isFriesProduct(variantModal.product) ? "Fries size" : "Size"}
              </label>
              <div className={`grid gap-2 ${sizeListFor(variantModal.product).length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                {sizeListFor(variantModal.product).map((s) => {
                  const active = variantModal.size === s.label;
                  const sizeBlock = stockBlock(variantModal.product, s.label, inventory, cartUse);
                  return (
                    <button
                      key={s.label}
                      disabled={!!sizeBlock}
                      onClick={() => setVariantModal((v) => ({ ...v, size: s.label }))}
                      className={`rounded-xl border p-2.5 text-center transition-all ${
                        sizeBlock
                          ? "border-neutral-200 bg-neutral-100 text-neutral-400 cursor-not-allowed line-through"
                          : active
                          ? "border-neutral-900 bg-neutral-900 text-white shadow-2xs"
                          : "border-neutral-200 bg-neutral-50/60 text-neutral-700 hover:border-neutral-300"
                      }`}
                    >
                      <div className="text-xs font-bold inline-flex items-center justify-center gap-1">
                        {sizeBlock && <Lock className="h-3 w-3" />}
                        {s.label}
                      </div>
                      <div className={`font-mono-num text-[11px] font-semibold mt-0.5 ${active ? "text-neutral-300" : "text-neutral-500"}`}>
                        ₱{money(s.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setVariantModal(null)}
                className="flex-1 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 py-2.5 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmVariant}
                disabled={!!stockBlock(variantModal.product, variantModal.size, inventory, cartUse)}
                className="flex-1 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold py-2.5 transition-all shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Processing / Confirmation Modal */}
      {orderStatus !== "idle" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4 animate-fade-in">
          <div className="w-[320px] rounded-2xl border border-neutral-200 bg-white p-7 text-center shadow-2xl">
            {orderStatus === "loading" ? (
              <>
                <RefreshCw className="mx-auto mb-4 h-8 w-8 text-neutral-900 animate-spin" />
                <p className="font-display text-base font-bold text-neutral-900 mb-1">Syncing Order…</p>
                <p className="text-xs text-neutral-500 mb-5">Connecting to ledger and CRM webhook</p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full bg-neutral-900 rounded-full transition-[width] ease-linear"
                    style={{ width: barActive ? "100%" : "0%", transitionDuration: "5000ms" }}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="mb-3 text-5xl animate-pop">🎉</div>
                <h3 className="font-display text-xl font-bold text-neutral-900 mb-1">Order Complete!</h3>
                <p className="text-xs text-neutral-500 mb-1">Successfully recorded into ledger.</p>
                <p className="text-xs font-mono-num font-semibold text-neutral-400">Order #{String(orderNumber - 1).padStart(4, "0")}</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-16 right-5 z-50 max-w-sm rounded-2xl border px-4 py-3 shadow-xl flex items-start gap-2.5 backdrop-blur-md bg-white/95 animate-slide-in ${
            toast.tone === "error" ? "border-red-200 text-neutral-900" : "border-neutral-900 text-neutral-900"
          }`}
        >
          <div
            className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
              toast.tone === "error" ? "bg-red-500" : "bg-emerald-500"
            }`}
          />
          <p className="text-xs font-semibold leading-snug">{toast.message}</p>
        </div>
      )}
    </div>
  );
}
