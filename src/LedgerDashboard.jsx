import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { apiFetch, N8N_WEBHOOK_BASE } from "./apiFetch";
import { recipeGuide, STOCK_CATALOG, STOCK_CATEGORIES, STOCK_UNITS, PRODUCT_CATEGORIES, normName } from "./stock";
import BrandLogo from "./BrandLogo";
import { staffHash } from "./hash";
import {
  Search,
  Download,
  Upload,
  RefreshCw,
  Filter,
  ArrowUpDown,
  Users,
  Receipt,
  TrendingUp,
  TrendingDown,
  Wallet,
  Package,
  LogOut,
  Plus,
  X,
  Trash2,
  AlertTriangle,
  LayoutGrid,
  UserCheck,
  MessageCircle,
  Send,
  Lock,
  User,
  Coffee,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Eye,
  Banknote,
  Clock3,
  Award,
  ReceiptText,
  CalendarDays,
  RotateCcw,
  History as HistoryIcon,
} from "lucide-react";

const INVENTORY_API_URL = `${N8N_WEBHOOK_BASE}/pos-inventory`;
const PRODUCTS_API_URL = `${N8N_WEBHOOK_BASE}/pos-products`;
const PRODUCT_ADD_URL = `${N8N_WEBHOOK_BASE}/pos-product-add`;
const PRODUCT_DELETE_URL = `${N8N_WEBHOOK_BASE}/pos-product-delete`;
const STAFF_API_URL = `${N8N_WEBHOOK_BASE}/pos-staff`;
const HISTORY_URL = `${N8N_WEBHOOK_BASE}/pos-history`;
const HISTORY_LOG_URL = `${N8N_WEBHOOK_BASE}/pos-history-log`;
const HISTORY_MARK_URL = `${N8N_WEBHOOK_BASE}/pos-history-mark`;
const INVENTORY_DELETE_URL = `${N8N_WEBHOOK_BASE}/pos-inventory-delete`;
const SHIFTS_API_URL = `${N8N_WEBHOOK_BASE}/pos-shifts`;
const CLOCKOUT_URL = `${N8N_WEBHOOK_BASE}/pos-clockout`;
const RESET_API_URL = `${N8N_WEBHOOK_BASE}/pos-reset-data`;
const ORDER_API_URL = `${N8N_WEBHOOK_BASE}/pos-order`;
const SHIFT_IMPORT_URL = `${N8N_WEBHOOK_BASE}/pos-shift-import`;

const LEDGER_API_URL = `${N8N_WEBHOOK_BASE}/pos-ledger-data`;
const EXPENSES_API_URL = `${N8N_WEBHOOK_BASE}/pos-expenses`;
const ADMIN_USERNAME = "admincaffe";
const ADMIN_PASSWORD = "caffeprox12";
const AUTH_KEY = "cafe-brewm-ledger-auth";
const SESSION_LOG_URL = `${N8N_WEBHOOK_BASE}/pos-session-log`;
const AI_ASSISTANT_URL = `${N8N_WEBHOOK_BASE}/ai-assistant`;

function logSession(type, name, action, token) {
  apiFetch(SESSION_LOG_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, name, action, token }),
  }).catch(() => {});
}

// Sophisticated modern color palette for charts & breakdowns
const DONUT_COLORS = ["#18181b", "#b45309", "#059669", "#2563eb", "#7c3aed", "#d97706", "#e11d48", "#64748b"];

// Older orders were saved as "cash"; e-wallet orders as "E-Wallet" (also accepts GCash/Maya spellings).
function payLabel(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (!v) return "Other";
  if (/wallet|gcash|maya|paymaya/.test(v)) return "E-Wallet";
  if (v === "cash" || v.startsWith("cash")) return "Cash";
  return String(raw).trim();
}

function peso(n) {
  return (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function monthLabel(ym) {
  if (!ym) return "";
  const [y, m] = ym.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function parseItems(itemsStr) {
  if (!itemsStr) return [];
  return itemsStr
    .split(",")
    .map((chunk) => chunk.trim())
    .map((chunk) => {
      const match = chunk.match(/^(.*)\s+x(\d+)$/);
      if (!match) return null;
      return { name: match[1].trim(), qty: Number(match[2]) };
    })
    .filter(Boolean);
}

const COLUMNS = [
  { key: "orderNumber", label: "Order #" },
  { key: "customer", label: "Customer" },
  { key: "staff", label: "Staff" },
  { key: "items", label: "Items" },
  { key: "paymentMethod", label: "Payment" },
  { key: "orderType", label: "Order Type" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "total", label: "Total" },
];

function hourLabel(h) {
  if (h === 0) return "12 AM";
  if (h < 12) return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

function compactPeso(n) {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return peso(v);
}

function todayManila() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

function rowKey(o) {
  return `${o.orderNumber}|${o.date}|${o.time}`;
}

let toastSeq = 0;

function ToastStack({ toasts, onDismiss }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-xl animate-slide-in ${
            t.type === "error"
              ? "border-rose-200/80 bg-rose-50/95 text-rose-700"
              : t.type === "info"
                ? "border-neutral-200/80 bg-white/95 text-neutral-700"
                : "border-emerald-200/80 bg-emerald-50/95 text-emerald-700"
          }`}
        >
          {t.type === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <p className="text-xs font-semibold leading-relaxed flex-1">{t.message}</p>
          <button onClick={() => onDismiss(t.id)} className="shrink-0 opacity-50 hover:opacity-100 transition-opacity">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const notify = (message, type = "success") => {
    const id = ++toastSeq;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3400);
  };
  return { toasts, notify, dismiss };
}

const AUTO_REFRESH_MS = 15000;

// Keeps a tab close to real time: re-runs `refresh` silently on an interval and whenever the
// browser tab becomes visible again. Paused while the tab is hidden to avoid wasted requests.
function useAutoRefresh(refresh, intervalMs = AUTO_REFRESH_MS) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(() => {
    function tick() {
      if (document.visibilityState === "visible") refreshRef.current({ silent: true });
    }
    const id = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [intervalMs]);
}

function useEscKey(active, onClose) {
  useEffect(() => {
    if (!active) return;
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose]);
}

function TableSkeleton({ rows = 8, cols = 8 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="animate-pulse" style={{ animationDelay: `${r * 60}ms` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-3.5 py-3.5">
              <div className="h-3 rounded-full bg-neutral-100" style={{ width: `${45 + ((r * 13 + c * 29) % 50)}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function KpiSkeleton({ count = 5 }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle animate-pulse">
          <div className="h-2.5 w-16 rounded-full bg-neutral-100 mb-3" />
          <div className="h-6 w-20 rounded-lg bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

function OrderDetailModal({ order, onClose }) {
  useEscKey(true, onClose);
  const items = parseItems(order.items);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white shadow-2xl overflow-hidden animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-neutral-50/60">
          <div>
            <p className="font-mono-num text-sm font-bold text-neutral-900">Order #{order.orderNumber}</p>
            <p className="text-[11px] text-neutral-400 font-medium">
              {order.day ? `${order.day}, ` : ""}
              {order.date} • {order.time}
            </p>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-800 p-1.5 rounded-xl hover:bg-neutral-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-full bg-neutral-900 text-white text-sm font-bold flex items-center justify-center shrink-0">
              {(order.customer || "G").charAt(0).toUpperCase()}
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold text-neutral-900">{order.customer || "Guest"}</p>
              <p className="text-[11px] text-neutral-400">Served by {order.staff || "—"}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-700 px-2 py-0.5 font-medium text-[11px] capitalize">
                {payLabel(order.paymentMethod)}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium text-[11px] ${
                  order.orderType === "Dine-in" ? "bg-amber-50 text-amber-800 border border-amber-200/60" : "bg-stone-100 text-stone-700"
                }`}
              >
                {order.orderType}
              </span>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">Items Ordered</p>
            {items.length === 0 ? (
              <p className="text-xs text-neutral-400">{order.items || "No items recorded."}</p>
            ) : (
              <div className="rounded-2xl border border-neutral-200/80 divide-y divide-neutral-100">
                {items.map((it) => (
                  <div key={it.name} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-xs font-semibold text-neutral-800">{it.name}</span>
                    <span className="font-mono-num text-xs font-bold text-neutral-500">x{it.qty}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-neutral-50/80 border border-neutral-200/60 px-4 py-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500 font-medium">Subtotal</span>
              <span className="font-mono-num font-semibold text-neutral-800">₱{peso(order.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500 font-medium">Discount</span>
              <span className="font-mono-num font-semibold text-neutral-800">−₱{peso(order.discount)}</span>
            </div>
            {Number(order.tax) > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-500 font-medium">Tax (5%)</span>
                <span className="font-mono-num font-semibold text-neutral-800">₱{peso(order.tax)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-neutral-200/70">
              <span className="text-neutral-900 font-bold">Total</span>
              <span className="font-mono-num text-sm font-bold text-neutral-900">₱{peso(order.total)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500 font-medium">Est. Profit</span>
              <span className={`font-mono-num font-bold ${Number(order.profit) >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                ₱{peso(order.profit)}
              </span>
            </div>
          </div>

          {order.note && (
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/60 px-4 py-3">
              <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1">Note</p>
              <p className="text-xs text-neutral-700 leading-relaxed">{order.note}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniDonut({ data, centerValue, centerLabel, formatValue }) {
  const fmt = formatValue || ((v) => v);
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = 45;
  const circumference = 2 * Math.PI * r;
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0 flex items-center justify-center">
        <svg width="124" height="124" viewBox="0 0 120 120">
          <g transform="rotate(-90 60 60)">
            {total === 0 ? (
              <circle cx="60" cy="60" r={r} fill="none" stroke="#f4f4f5" strokeWidth="15" />
            ) : (
              data.map((d) => {
                const pct = (d.value / total) * 100;
                const dash = (pct / 100) * circumference;
                const el = (
                  <circle
                    key={d.name}
                    cx="60"
                    cy="60"
                    r={r}
                    fill="none"
                    stroke={d.color}
                    strokeWidth="15"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-((cumulative / 100) * circumference)}
                    strokeLinecap="round"
                    className="transition-all duration-500"
                  />
                );
                cumulative += pct;
                return el;
              })
            )}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-1">
          <span className="font-mono-num text-sm font-bold text-neutral-900 tracking-tight">{centerValue}</span>
          {centerLabel && <span className="text-[10px] uppercase font-semibold tracking-wider text-neutral-400">{centerLabel}</span>}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {data.map((d) => (
          <div key={d.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate">
              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-neutral-600 font-medium truncate">{d.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num font-semibold text-neutral-800">{fmt(d.value)}</span>
              <span className="text-[11px] text-neutral-400 w-8 text-right font-mono-num">
                {total ? ((d.value / total) * 100).toFixed(0) : 0}%
              </span>
            </div>
          </div>
        ))}
        {data.length === 0 && <p className="text-xs text-neutral-400 py-3 text-center">No data yet</p>}
      </div>
    </div>
  );
}

function SalesTrendChart({ data }) {
  const width = 640;
  const height = 180;
  const padding = 20;
  const max = Math.max(1, ...data.map((d) => d.revenue));

  const points = data.map((d, idx) => {
    const x = data.length > 1 ? padding + (idx / (data.length - 1)) * (width - padding * 2) : width / 2;
    const y = height - padding - (d.revenue / max) * (height - padding * 2.2);
    return { x, y };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padding} L ${points[0].x.toFixed(1)} ${height - padding} Z`
      : "";

  if (data.length === 0) {
    return <p className="text-sm text-neutral-400 py-14 text-center">No sales data yet.</p>;
  }

  if (data.length === 1) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <p className="font-mono-num text-2xl font-bold text-neutral-900">₱{peso(data[0].revenue)}</p>
        <p className="text-xs text-neutral-500 mt-1 font-medium">Total sales for {data[0].label}</p>
        <p className="text-xs text-neutral-400 mt-2">
          Trend graph activates automatically as more days are logged.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden">
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
        <defs>
          <linearGradient id="salesTrendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18181b" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#18181b" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {areaPath && <path d={areaPath} fill="url(#salesTrendGradient)" />}
        <path d={linePath} fill="none" stroke="#18181b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#18181b" strokeWidth="2" />
          </g>
        ))}
        {data.map((d, idx) => (
          <text
            key={d.date}
            x={points[idx].x}
            y={height - 2}
            textAnchor="middle"
            className="fill-neutral-400 font-mono-num"
            style={{ fontSize: 9, fontWeight: 500 }}
          >
            {d.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

function OverviewTab() {
  const [orders, setOrders] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true);
    // On a silent background refresh, a failed request keeps the data already on screen.
    const fetchList = (url, fallback) =>
      apiFetch(url).then((r) => r.json()).catch(() => (silent ? null : fallback));
    try {
      const [ordersRes, shiftsRes, inventoryRes] = await Promise.all([
        fetchList(LEDGER_API_URL, { orders: [] }),
        fetchList(SHIFTS_API_URL, { shifts: [] }),
        fetchList(INVENTORY_API_URL, { items: [] }),
      ]);
      if (ordersRes) setOrders(Array.isArray(ordersRes.orders) ? ordersRes.orders : []);
      if (shiftsRes) setShifts(Array.isArray(shiftsRes.shifts) ? shiftsRes.shifts : []);
      if (inventoryRes) setInventory(Array.isArray(inventoryRes.items) ? inventoryRes.items : []);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  const orderTypeBreakdown = useMemo(() => {
    const tally = new Map();
    for (const o of orders) {
      const key = (o.orderType || "Other").trim() || "Other";
      tally.set(key, (tally.get(key) || 0) + 1);
    }
    return Array.from(tally.entries())
      .map(([name, value], idx) => ({ name, value, color: DONUT_COLORS[idx % DONUT_COLORS.length] }))
      .sort((a, b) => b.value - a.value);
  }, [orders]);

  const customerBreakdown = useMemo(() => {
    const counts = new Map();
    for (const o of orders) {
      const name = o.customer || "Guest";
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    let newCustomers = 0;
    let returning = 0;
    for (const c of counts.values()) {
      if (c > 1) returning += 1;
      else newCustomers += 1;
    }
    return [
      { name: "New Customers", value: newCustomers, color: "#18181b" },
      { name: "Returning", value: returning, color: "#b45309" },
    ];
  }, [orders]);

  const weeklyVolume = useMemo(() => {
    const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const tally = new Map(order.map((d) => [d, 0]));
    for (const o of orders) {
      if (tally.has(o.day)) tally.set(o.day, tally.get(o.day) + 1);
    }
    const max = Math.max(1, ...tally.values());
    return order.map((day) => ({ day, count: tally.get(day) || 0, pct: (tally.get(day) / max) * 100 }));
  }, [orders]);

  const staffSales = useMemo(() => {
    const tally = new Map();
    for (const o of orders) {
      const key = o.staff || "Unknown";
      tally.set(key, (tally.get(key) || 0) + (Number(o.total) || 0));
    }
    const max = Math.max(1, ...tally.values());
    return Array.from(tally.entries())
      .map(([name, total], idx) => ({ name, total, pct: (total / max) * 100, color: DONUT_COLORS[idx % DONUT_COLORS.length] }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [orders]);

  const lowStockItems = useMemo(
    () => inventory.filter((it) => Number(it.quantity) <= Number(it.lowStockThreshold)),
    [inventory]
  );

  const onDuty = useMemo(() => shifts.filter((s) => s.status === "active"), [shifts]);

  const salesTrend = useMemo(() => {
    const tally = new Map();
    for (const o of orders) {
      if (!o.date) continue;
      tally.set(o.date, (tally.get(o.date) || 0) + (Number(o.total) || 0));
    }
    const sortedDates = Array.from(tally.keys()).sort();
    return sortedDates.slice(-7).map((d) => {
      const parts = d.split("-");
      const label = parts.length === 3 ? `${parts[1]}/${parts[2]}` : d;
      return { date: d, label, revenue: tally.get(d) };
    });
  }, [orders]);

  // Recent Activity starts fresh every store day (Manila). Earlier days are kept under "History".
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  const [showActivityHistory, setShowActivityHistory] = useState(false);
  const recentCustomers = useMemo(() => {
    return orders.filter((o) => o.date === todayKey).slice(-12).reverse();
  }, [orders, todayKey]);
  const activityHistory = useMemo(() => {
    const byDate = new Map();
    for (const o of orders) {
      if (!o.date || o.date >= todayKey) continue;
      if (!byDate.has(o.date)) byDate.set(o.date, []);
      byDate.get(o.date).push(o);
    }
    return Array.from(byDate.entries())
      .sort((x, y) => (x[0] < y[0] ? 1 : -1))
      .map(([date, list]) => ({
        date,
        count: list.length,
        total: list.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
        orders: [...list].reverse(),
      }));
  }, [orders, todayKey]);

  const topCustomers = useMemo(() => {
    const tally = new Map();
    for (const o of orders) {
      const name = o.customer || "Guest";
      const cur = tally.get(name) || { name, visits: 0, total: 0, last: "" };
      cur.visits += 1;
      cur.total += Number(o.total) || 0;
      if (o.date && o.date > cur.last) cur.last = o.date;
      tally.set(name, cur);
    }
    const avgOf = (c) => (c.visits ? c.total / c.visits : 0);
    return Array.from(tally.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
      .map((c) => ({ ...c, avg: avgOf(c) }));
  }, [orders]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top row: Sales trend */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 tracking-tight">Sales Trend (Last 7 Active Days)</h3>
            <p className="text-xs text-neutral-400">Daily gross revenue trajectory</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="text-neutral-400 hover:text-neutral-800 transition-colors p-1 rounded-lg"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <SalesTrendChart data={salesTrend} />
      </div>

      {/* Donut row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">Order Types Breakdown</h3>
          <p className="text-xs text-neutral-400 mb-4">Dine-in vs. Take-out distributions</p>
          <MiniDonut data={orderTypeBreakdown} centerValue={orders.length} centerLabel="orders" />
        </div>
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">Customer Retention</h3>
          <p className="text-xs text-neutral-400 mb-4">New vs. Returning customer ratio</p>
          <MiniDonut
            data={customerBreakdown}
            centerValue={`${customerBreakdown[1] ? Math.round((customerBreakdown[1].value / Math.max(1, customerBreakdown[0].value + customerBreakdown[1].value)) * 100) : 0}%`}
            centerLabel="returning"
          />
        </div>
      </div>

      {/* Funnel + stage distribution row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">Weekly Order Volume</h3>
          <p className="text-xs text-neutral-400 mb-4">Orders count by day of week</p>
          <div className="space-y-2.5">
            {weeklyVolume.map((d) => (
              <div key={d.day} className="flex items-center gap-3">
                <span className="text-xs font-medium text-neutral-500 w-24 shrink-0">{d.day}</span>
                <div className="flex-1 h-4 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(d.pct, d.count ? 10 : 0)}%`, backgroundColor: "#18181b" }}
                  />
                </div>
                <span className="font-mono-num text-xs font-semibold text-neutral-700 w-10 text-right shrink-0">{d.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">Sales by Staff</h3>
          <p className="text-xs text-neutral-400 mb-4">Revenue handled per barista/cashier</p>
          <div className="space-y-2.5">
            {staffSales.length === 0 && <p className="text-xs text-neutral-400 py-8 text-center">No records logged yet.</p>}
            {staffSales.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <span className="text-xs font-medium text-neutral-600 w-24 shrink-0 truncate">{s.name}</span>
                <div className="flex-1 h-4 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(s.pct, 6)}%`, backgroundColor: s.color }}
                  />
                </div>
                <span className="font-mono-num text-xs font-semibold text-neutral-900 w-24 text-right shrink-0">₱{peso(s.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actions + tasks row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Low Stock Alerts
            </h3>
            {lowStockItems.length > 0 && (
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 border border-rose-100">
                {lowStockItems.length} items
              </span>
            )}
          </div>
          {lowStockItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 py-8 text-center">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-medium text-neutral-600">All inventory items are adequately stocked</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              {lowStockItems.map((it) => (
                <div key={it.name} className="flex items-center justify-between rounded-xl bg-amber-50/60 border border-amber-100/80 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-neutral-900">{it.name}</p>
                    <p className="text-[11px] text-neutral-500">{it.category}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md">
                    {it.quantity} {it.unit} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-600" /> Staff Currently On Duty
            </h3>
            {onDuty.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {onDuty.length} Active
              </span>
            )}
          </div>
          {onDuty.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 py-8 text-center">
              <Clock className="h-5 w-5 text-neutral-400 mx-auto mb-2" />
              <p className="text-xs font-medium text-neutral-500">No staff members clocked in right now.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              {onDuty.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-emerald-50/60 border border-emerald-100/80 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-neutral-900">{s.staffName}</p>
                    <p className="text-[11px] text-neutral-500">Clocked in: {s.timeIn}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                    {s.orderCount} orders
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Customers Leaderboard */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600" /> Top Customers
            </h3>
            <p className="text-xs text-neutral-400">Leaderboard by total spending</p>
          </div>
        </div>
        {topCustomers.length === 0 ? (
          <p className="text-xs text-neutral-400 py-8 text-center">No customer data yet.</p>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
            {topCustomers.map((c, idx) => (
              <div
                key={c.name}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors ${
                  idx === 0 ? "bg-amber-50/70 border border-amber-200/60" : "bg-neutral-50/60 border border-neutral-200/60"
                }`}
              >
                <span
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    idx === 0 ? "bg-amber-500 text-white" : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-neutral-900 truncate">{c.name}</p>
                  <p className="text-[11px] text-neutral-400">
                    {c.visits} visit{c.visits !== 1 ? "s" : ""} • avg ₱{peso(c.avg)} • last {c.last || "—"}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-neutral-900 shrink-0">₱{peso(c.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Orders Cards */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-1">Recent Activity</h3>
            <p className="text-xs text-neutral-400">Today's transactions. This starts fresh every time the store opens.</p>
          </div>
          <button
            onClick={() => setShowActivityHistory((v) => !v)}
            className="shrink-0 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3 py-1.5 hover:bg-neutral-50 shadow-sm transition-all"
          >
            {showActivityHistory ? "Hide history" : `History${activityHistory.length ? ` (${activityHistory.length} day${activityHistory.length !== 1 ? "s" : ""})` : ""}`}
          </button>
        </div>
        {recentCustomers.length === 0 ? (
          <p className="text-xs text-neutral-400 py-8 text-center">No orders yet today.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {recentCustomers.map((o) => (
              <ActivityCard key={o.orderNumber + o.date + o.time} o={o} />
            ))}
          </div>
        )}
        {showActivityHistory && (
          <div className="mt-5 pt-4 border-t border-neutral-100 space-y-4 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
            {activityHistory.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4 text-center">No earlier activity yet.</p>
            ) : (
              activityHistory.map((day) => (
                <div key={day.date}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                    {day.date} • {day.count} order{day.count !== 1 ? "s" : ""} • ₱{peso(day.total)}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                    {day.orders.map((o) => (
                      <ActivityCard key={o.orderNumber + o.date + o.time} o={o} />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityCard({ o }) {
  return (
    <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/50 p-3 hover:border-neutral-300 transition-all">
      <div className="flex items-center gap-2 mb-2">
        <span className="h-7 w-7 rounded-full bg-neutral-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
          {(o.customer || "G").charAt(0).toUpperCase()}
        </span>
        <div className="truncate">
          <p className="text-xs font-semibold text-neutral-900 truncate">{o.customer || "Guest"}</p>
          <p className="text-[10px] text-neutral-400">#{o.orderNumber}</p>
        </div>
      </div>
      <div className="flex items-baseline justify-between mt-2 pt-2 border-t border-neutral-200/60">
        <span className="text-[10px] text-neutral-400">{o.time}</span>
        <span className="font-mono-num text-xs font-bold text-neutral-900">₱{peso(o.total)}</span>
      </div>
    </div>
  );
}

function buildBusinessSummary(orders, shifts, inventory, expenses) {
  const totalRevenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const totalProfit = orders.reduce((s, o) => s + (Number(o.profit) || 0), 0);
  const totalExpenses = (expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const netProfit = totalProfit - totalExpenses;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  const todayOrders = orders.filter((o) => o.date === today);
  const todayRevenue = todayOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const todayProfit = todayOrders.reduce((s, o) => s + (Number(o.profit) || 0), 0);

  const mostRecentDate = orders.reduce((max, o) => (o.date && o.date > max ? o.date : max), "");
  const mostRecentOrders = mostRecentDate ? orders.filter((o) => o.date === mostRecentDate) : [];
  const mostRecentRevenue = mostRecentOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const mostRecentProfit = mostRecentOrders.reduce((s, o) => s + (Number(o.profit) || 0), 0);

  const tally = new Map();
  for (const o of orders) {
    for (const it of parseItems(o.items)) {
      tally.set(it.name, (tally.get(it.name) || 0) + it.qty);
    }
  }
  const topProducts = Array.from(tally.entries())
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const staffTally = new Map();
  for (const o of orders) {
    const key = o.staff || "Unknown";
    staffTally.set(key, (staffTally.get(key) || 0) + (Number(o.total) || 0));
  }
  const salesPerStaff = Array.from(staffTally.entries()).map(([name, total]) => ({ name, total }));

  const lowStock = inventory.filter((it) => Number(it.quantity) <= Number(it.lowStockThreshold));
  const onDuty = shifts.filter((s) => s.status === "active").map((s) => s.staffName);

  const expenseTally = new Map();
  for (const e of expenses || []) {
    const key = e.category || "Misc";
    expenseTally.set(key, (expenseTally.get(key) || 0) + (Number(e.amount) || 0));
  }
  const expensesByCategory = Array.from(expenseTally.entries())
    .map(([name, total]) => ({ name, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total);

  return {
    todayDate: today,
    totalOrders: orders.length,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netProfit: Math.round(netProfit * 100) / 100,
    expensesByCategory,
    todayOrders: todayOrders.length,
    todayRevenue: Math.round(todayRevenue * 100) / 100,
    todayProfit: Math.round(todayProfit * 100) / 100,
    mostRecentDateWithOrders: mostRecentDate || null,
    mostRecentDateRevenue: Math.round(mostRecentRevenue * 100) / 100,
    mostRecentDateProfit: Math.round(mostRecentProfit * 100) / 100,
    topProducts,
    salesPerStaff,
    lowStockItems: lowStock.map((it) => ({ name: it.name, quantity: it.quantity, unit: it.unit })),
    staffOnDuty: onDuty,
  };
}

function FloatingChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Ask the AI with one automatic retry — transient connection blips
  // shouldn't surface as a dead-end error to the user.
  async function askAI(text, summary) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await apiFetch(AI_ASSISTANT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, context: summary }),
        });
        const data = await res.json().catch(() => null);
        if (data?.reply) return data.reply;
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          continue;
        }
        return `Paumanhin, hindi nasagot ang tanong mo ngayon (HTTP ${res.status}). Subukan muli.`;
      } catch {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          continue;
        }
        return "May problema sa koneksyon — hindi na-contact ang AI. I-check ang internet at subukan muli.";
      }
    }
  }

  async function sendMessage(textToSend) {
    const text = (textToSend || input).trim();
    if (!text || sending) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setSending(true);
    try {
      const [ordersRes, shiftsRes, inventoryRes, expensesRes] = await Promise.all([
        apiFetch(LEDGER_API_URL).then((r) => r.json()).catch(() => ({ orders: [] })),
        apiFetch(SHIFTS_API_URL).then((r) => r.json()).catch(() => ({ shifts: [] })),
        apiFetch(INVENTORY_API_URL).then((r) => r.json()).catch(() => ({ items: [] })),
        apiFetch(EXPENSES_API_URL).then((r) => r.json()).catch(() => ({ expenses: [] })),
      ]);
      const summary = buildBusinessSummary(
        Array.isArray(ordersRes.orders) ? ordersRes.orders : [],
        Array.isArray(shiftsRes.shifts) ? shiftsRes.shifts : [],
        Array.isArray(inventoryRes.items) ? inventoryRes.items : [],
        Array.isArray(expensesRes.expenses) ? expensesRes.expenses : []
      );

      const reply = await askAI(text, summary);
      setMessages((prev) => [...prev, { role: "assistant", text: reply || "Walang sagot na natanggap." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "May error, subukan ulit." }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-22 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] h-[520px] rounded-3xl border border-neutral-200/90 bg-white/95 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden animate-pop">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 bg-neutral-900 text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold tracking-tight leading-tight">Brewm AI Assistant</h4>
                <p className="text-[11px] text-neutral-400">Real-time business analytics</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-neutral-400 hover:text-white p-1.5 rounded-xl hover:bg-neutral-800 transition-colors"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="h-12 w-12 mx-auto rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3.5 border border-amber-200/50 shadow-sm">
                  <Sparkles className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-neutral-900 mb-1">May maitutulong ako?</p>
                <p className="text-xs text-neutral-500 max-w-[220px] mx-auto mb-5">
                  Magtanong tungkol sa benta, best sellers, staff shift, o stock inventory.
                </p>
                <div className="flex flex-col gap-2 text-left">
                  {["Magkano kita ko ngayon?", "Anong best seller item?", "Sinong staff ang naka-duty?"].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="text-xs font-medium text-neutral-700 hover:text-neutral-900 bg-neutral-100/80 hover:bg-neutral-200/70 border border-neutral-200/60 px-3.5 py-2.5 rounded-xl transition-all text-left shadow-2xs hover:shadow-xs active:scale-[0.98]"
                    >
                      💬 "{prompt}"
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs whitespace-pre-wrap leading-relaxed shadow-2xs ${
                    m.role === "user"
                      ? "bg-neutral-900 text-white rounded-tr-xs"
                      : "bg-neutral-100 text-neutral-900 border border-neutral-200/60 rounded-tl-xs font-normal"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-neutral-100 text-neutral-500 border border-neutral-200/60 rounded-2xl rounded-tl-xs px-4 py-2.5 text-xs flex items-center gap-2">
                  <span className="text-neutral-600 font-medium">Nag-iisip si AI...</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
          </div>

          {/* Footer input */}
          <div className="flex items-center gap-2 p-3.5 border-t border-neutral-100 bg-white shrink-0">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask AI a question..."
              className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 text-xs outline-none focus:border-neutral-900 focus:bg-white transition-all font-medium placeholder:text-neutral-400"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || sending}
              className="h-9 w-9 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-200 text-white flex items-center justify-center transition-all shrink-0 shadow-xs hover:scale-105 active:scale-95"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Launcher Button - prominent, modern floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-full bg-neutral-900 hover:bg-black text-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all border border-neutral-700/80 cursor-pointer group"
        title="Open Brewm AI Assistant"
      >
        {open ? (
          <>
            <X className="h-5 w-5 text-neutral-300 group-hover:text-white transition-colors" />
            <span className="text-xs font-bold tracking-wide">Close AI</span>
          </>
        ) : (
          <>
            <div className="h-7 w-7 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center border border-amber-400/30 shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold tracking-wide pr-1">AI Assistant</span>
          </>
        )}
      </button>
    </>
  );
}

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setError("");
      onLogin();
    } else {
      setError("Incorrect administrator credentials.");
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center px-4 bg-[#f8f9fa] overflow-hidden">
      {/* Decorative ambient gradients */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-200/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-stone-300/30 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-sm">
        {/* Card */}
        <div className="rounded-3xl border border-neutral-200/80 bg-white/90 backdrop-blur-xl shadow-xl p-8 animate-fade-in">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-4">
              <BrandLogo size={80} />
              <span className="absolute -bottom-1 -right-1 bg-neutral-900 text-white p-1 rounded-full text-[10px] shadow-sm">
                <Lock className="h-3 w-3" />
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-neutral-900">Cafe Brewm</h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full mt-2 border border-amber-200/60">
              Admin Ledger
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-neutral-600 mb-1.5 block">Admin Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admincaffe"
                  autoFocus
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 pl-10 pr-3.5 py-2.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 focus:bg-white focus:ring-2 focus:ring-neutral-900/10 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-600 mb-1.5 block">Security Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 pl-10 pr-3.5 py-2.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 focus:bg-white focus:ring-2 focus:ring-neutral-900/10 transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200/80 px-3 py-2 text-xs font-medium text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold uppercase tracking-wider py-3 shadow-md hover:shadow-lg active:scale-[0.99] transition-all"
            >
              Sign In to Ledger
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-neutral-400 mt-6 font-medium">
          © {new Date().getFullYear()} Cafe Brewm • Internal Operations
        </p>
      </div>
    </div>
  );
}

// Records what an admin did in the ledger so mistakes are easy to spot and undo (History tab).
// Never throws: a failed log must not block the action itself.
async function logHistory({ action, target, summary, payload }) {
  try {
    await apiFetch(HISTORY_LOG_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, target, summary, payload, by: ADMIN_USERNAME }),
    });
  } catch {
    // ignore
  }
}

// Renders a modal on <body>: the tab content is animated (transformed), which would otherwise make
// "fixed" position relative to the tab instead of the screen and push the modal off the bottom.
function ModalPortal({ children }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/40 backdrop-blur-sm px-4 py-6 animate-fade-in">
      {children}
    </div>,
    document.body
  );
}

function InventoryTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const emptyForm = { name: "", pick: "", newName: "", quantity: "", lowStockThreshold: "", customCategory: STOCK_CATEGORIES[0], customUnit: STOCK_UNITS[0] };
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // The item name is typed (or picked from the suggestions). A name that matches a standard or existing item
  // restocks it; any other name is a new custom item whose category and unit are chosen below.
  const typedName = form.name.trim();
  const catalogItem = STOCK_CATALOG.find((c) => normName(c.name) === normName(typedName));
  const customItems = items.filter((it) => !STOCK_CATALOG.some((c) => normName(c.name) === normName(it.name)));
  const existingCustom = !catalogItem ? customItems.find((it) => normName(it.name) === normName(typedName)) : null;
  const isCustomNew = typedName.length > 0 && !catalogItem && !existingCustom;
  const customNameOk = typedName.length >= 2 && typedName.length <= 40;
  const target = catalogItem
    ? { name: catalogItem.name, category: catalogItem.category, unit: catalogItem.unit }
    : existingCustom
      ? { name: existingCustom.name, category: existingCustom.category || "Other", unit: existingCustom.unit || "pcs" }
      : isCustomNew && customNameOk
        ? { name: typedName, category: form.customCategory, unit: form.customUnit }
        : null;
  // Smallest amount that can be added is 0.001 (never 0 or negative).
  const qtyMin = 0.001;
  const qtyOk = Number(form.quantity) >= qtyMin - 1e-9;

  function openRestock(name = "") {
    const c = STOCK_CATALOG.find((x) => x.name === name);
    const ex = !c && name ? items.find((it) => it.name === name) : null;
    setForm({ ...emptyForm, name, pick: name, lowStockThreshold: c ? String(c.lowStock) : ex ? String(ex.lowStockThreshold ?? "") : "" });
    setError(null);
    setModalOpen(true);
  }

  // Two ways to name the item: pick one from the list, or type a new name in the box below it.
  // Whichever was used last is the item; the other box is cleared.
  function pickItem(name, typed = false) {
    const c = STOCK_CATALOG.find((x) => normName(x.name) === normName(name));
    const ex = !c && name.trim() ? items.find((it) => normName(it.name) === normName(name)) : null;
    setForm((f) => ({
      ...f,
      name,
      pick: typed ? "" : name,
      newName: typed ? name : "",
      // fill the low-stock level when the name matches a known item; keep what was typed otherwise
      lowStockThreshold: c ? String(c.lowStock) : ex ? String(ex.lowStockThreshold ?? "") : f.lowStockThreshold,
    }));
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(INVENTORY_DELETE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deleteTarget.name }),
      });
      const data = await res.json();
      if (!data?.success) throw new Error("rejected");
      logHistory({
        action: "stock_delete",
        target: deleteTarget.name,
        summary: `Deleted ${deleteTarget.name} (had ${deleteTarget.quantity} ${deleteTarget.unit})`,
        payload: {
          name: deleteTarget.name,
          category: deleteTarget.category,
          unit: deleteTarget.unit,
          quantity: Number(deleteTarget.quantity),
          threshold: Number(deleteTarget.lowStockThreshold),
        },
      });
      setDeleteTarget(null);
      await load();
    } catch {
      setError("Couldn't delete the item. Please try again.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await apiFetch(INVENTORY_API_URL);
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
      setError(null);
    } catch (err) {
      if (!silent) setError("Couldn't load inventory. Check if the n8n workflow is active.");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  async function handleSubmit(e) {
    e.preventDefault();
    const qty = Number(form.quantity);
    if (!target || !qtyOk) return; // a valid item, and a valid quantity (never 0 or negative)
    setSaving(true);
    try {
      await apiFetch(INVENTORY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: target.name,
          category: target.category,
          quantityDelta: qty,
          unit: target.unit,
          lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 0),
        }),
      });
      const prev = items.find((it) => it.name === target.name);
      const beforeQty = prev ? Number(prev.quantity) : null;
      const afterQty = Math.round(((beforeQty || 0) + qty) * 10000) / 10000;
      logHistory({
        action: "stock_add",
        target: target.name,
        summary: `Added ${qty} ${target.unit} to ${target.name} (${beforeQty ?? 0} → ${afterQty} ${target.unit})`,
        payload: {
          name: target.name,
          category: target.category,
          unit: target.unit,
          qty,
          before: beforeQty,
          after: afterQty,
          oldThreshold: prev ? Number(prev.lowStockThreshold) : null,
          threshold: Math.max(0, Number(form.lowStockThreshold) || 0),
        },
      });
      setForm(emptyForm);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError("Couldn't save the item. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">Stock & Supplies</h2>
          <p className="text-xs text-neutral-400">
            {items.length} trackable item{items.length !== 1 ? "s" : ""} registered
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={() => openRestock()}
            className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 shadow-sm transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            Restock
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">Item Name</th>
                <th className="text-left px-4 py-3.5">Category</th>
                <th className="text-left px-4 py-3.5">Quantity</th>
                <th className="text-left px-4 py-3.5">Unit</th>
                <th className="text-left px-4 py-3.5">Status</th>
                <th className="text-left px-4 py-3.5">Last Updated</th>
                <th className="text-right px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-neutral-400">
                    Loading inventory records...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-rose-500 font-medium">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-neutral-400">
                    No items in inventory. Click "Restock" to start.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                items.map((it) => {
                  const low = Number(it.quantity) <= Number(it.lowStockThreshold);
                  return (
                    <tr key={it.name} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-neutral-900">{it.name}</td>
                      <td className="px-4 py-3.5 text-neutral-500 font-medium">{it.category}</td>
                      <td className="px-4 py-3.5 font-mono-num font-bold text-neutral-900">{it.quantity}</td>
                      <td className="px-4 py-3.5 text-neutral-500">{it.unit}</td>
                      <td className="px-4 py-3.5">
                        {low ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-semibold px-2.5 py-0.5 border border-rose-200/60">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                            Low stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 border border-emerald-200/60">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Adequate
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-neutral-400 whitespace-nowrap font-mono-num text-[11px]">
                        {it.updatedAt}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => openRestock(STOCK_CATALOG.find((c) => normName(c.name) === normName(it.name))?.name || it.name)}
                          className="inline-flex items-center gap-1 text-neutral-700 hover:text-black font-semibold text-[11px] bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded-lg transition-colors"
                          title="Restock"
                        >
                          <Plus className="h-3 w-3" /> Restock
                        </button>
                        <button
                          onClick={() => setDeleteTarget(it)}
                          className="ml-1.5 inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-semibold text-[11px] bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition-colors"
                          title="Delete item"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto-deduct guide */}
      <details className="group rounded-2xl border border-neutral-200/80 bg-white shadow-subtle p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-neutral-900 tracking-tight">
          Automatic stock deduction
          <span className="text-[11px] font-semibold text-neutral-400 group-open:hidden">Show</span>
          <span className="hidden text-[11px] font-semibold text-neutral-400 group-open:inline">Hide</span>
        </summary>
        <p className="text-xs text-neutral-500 mt-2 mb-3">
          Every sale in the POS deducts the ingredients below (per serving, 12oz; 16oz uses 1.5x and 24oz uses 2x, cups stay 1).
          Each item must exist in this inventory under one of the accepted names. When an item reaches its low-stock level, is used up,
          or is deleted, the products that need it are disabled in the POS until it is restocked again.
        </p>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-3 py-2">Inventory item</th>
                <th className="text-left px-3 py-2">Used for</th>
                <th className="text-left px-3 py-2">Per serving</th>
                <th className="text-left px-3 py-2">Also accepted names</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recipeGuide().map((r) => (
                <tr key={r.name}>
                  <td className="px-3 py-2 font-semibold text-neutral-900">{r.name}</td>
                  <td className="px-3 py-2 text-neutral-600">{r.usedFor}</td>
                  <td className="px-3 py-2 font-mono-num text-neutral-900">{r.perServing}</td>
                  <td className="px-3 py-2 text-neutral-400">{r.aliases.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-neutral-400 mt-2">
          A product stocked under its own exact name (for example "Plain Waffle") is also deducted 1 per sale.
        </p>
      </details>

      {/* Restock Modal */}
      {modalOpen && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-4 my-auto">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Restock Supply</h3>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-800 p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Item Name</label>
                <select
                  value={form.pick}
                  onChange={(e) => pickItem(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                >
                  <option value="">Select an item…</option>
                  {STOCK_CATALOG.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {customItems.length > 0 && (
                    <optgroup label="Your custom items">
                      {customItems.map((it) => (
                        <option key={it.name} value={it.name}>
                          {it.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Or type a new item name</label>
                <input
                  value={form.newName}
                  onChange={(e) => pickItem(e.target.value, true)}
                  maxLength={40}
                  placeholder="e.g. Caramel Syrup"
                  autoComplete="off"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                />
                {isCustomNew && (
                  <p className="text-[11px] text-neutral-400 mt-1">
                    {customNameOk ? "Custom item detected: choose its category and unit below." : "Use 2 to 40 characters for the name."}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Category</label>
                  <div className="relative">
                  {!isCustomNew && <Lock className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />}
                  <select
                    value={isCustomNew ? form.customCategory : target?.category || ""}
                    disabled={!isCustomNew}
                    onChange={(e) => setForm((f) => ({ ...f, customCategory: e.target.value }))}
                    title={isCustomNew ? undefined : "Locked: fixed for each item"}
                    className={`w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none ${isCustomNew ? "bg-white focus:border-neutral-900" : "bg-neutral-50 text-neutral-600"}`}
                  >
                    <option value="">—</option>
                    {[...STOCK_CATEGORIES, "Other"].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Unit</label>
                  <div className="relative">
                  {!isCustomNew && <Lock className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />}
                  <select
                    value={isCustomNew ? form.customUnit : target?.unit || ""}
                    disabled={!isCustomNew}
                    onChange={(e) => setForm((f) => ({ ...f, customUnit: e.target.value }))}
                    title={isCustomNew ? undefined : "Locked: fixed for each item"}
                    className={`w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none ${isCustomNew ? "bg-white focus:border-neutral-900" : "bg-neutral-50 text-neutral-600"}`}
                  >
                    <option value="">—</option>
                    {STOCK_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Quantity to add</label>
                  <input
                    type="number"
                    min={qtyMin}
                    step={qtyMin}
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                    placeholder={`Min. ${qtyMin}`}
                    className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Low-stock level</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                  />
                </div>
              </div>
              {form.quantity !== "" && !qtyOk && (
                <p className="text-[11px] text-rose-500 -mt-1">
                  Minimum is {qtyMin}
                  {target ? ` ${target.unit}` : ""}.
                </p>
              )}
              {isCustomNew && (
                <p className="text-[11px] text-neutral-400">
                  A custom item is tracked in stock only. To have it deducted automatically, name it exactly like a menu product (1 is deducted per sale).
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !target || !qtyOk}
                  className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
                >
                  {saving ? (
                    "Saving..."
                  ) : !target || !qtyOk ? (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <Lock className="h-3 w-3" /> Save Stock
                    </span>
                  ) : (
                    "Save Stock"
                  )}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white shadow-2xl p-6 my-auto">
            <h3 className="text-base font-bold text-neutral-900 tracking-tight">Delete {deleteTarget.name}?</h3>
            <p className="text-xs text-neutral-500 mt-2">
              This removes the item and its {deleteTarget.quantity} {deleteTarget.unit} of stock from the inventory.
              Sales will no longer deduct it until you add it again.
            </p>
            <div className="flex items-center gap-2 pt-5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2.5 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-neutral-300 text-white text-xs font-semibold py-2.5 transition-colors"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

// Shrinks a chosen picture to a small JPEG (max 480px) so it stays light to store and to load in the POS.
function resizeImage(file, max = 480) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file isn't a picture."));
    };
    img.src = url;
  });
}

function ProductsTab({ notify }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", category: PRODUCT_CATEGORIES[0], price: "", image: "", sizes: [] });
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await apiFetch(PRODUCTS_API_URL);
      const data = await res.json();
      setProducts(Array.isArray(data.products) ? data.products : []);
      setError(null);
    } catch {
      if (!silent) setError("Couldn't load products. Check if the n8n workflow is active.");
    } finally {
      if (!silent) setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  function openAdd() {
    setForm({ name: "", category: PRODUCT_CATEGORIES[0], price: "", image: "", sizes: [] });
    setFormError("");
    setModalOpen(true);
  }

  async function pickImage(file) {
    if (!file) return;
    try {
      setForm((f) => ({ ...f, image: "" }));
      const image = await resizeImage(file);
      setForm((f) => ({ ...f, image }));
      setFormError("");
    } catch (err) {
      setFormError(err.message);
    }
  }

  // Sizes are optional. With sizes every size has its own price; without, the product has one price.
  const cleanSizes = form.sizes.map((s) => ({ label: s.label.trim(), price: Number(s.price) }));
  const hasSizes = cleanSizes.length > 0;
  const sizeLabels = cleanSizes.map((s) => s.label.toLowerCase());
  const sizesOk =
    !hasSizes ||
    (cleanSizes.every((s) => s.label.length > 0 && s.price > 0) && new Set(sizeLabels).size === sizeLabels.length);
  const priceNum = hasSizes ? Math.min(...cleanSizes.map((s) => s.price)) : Number(form.price);
  const formOk = form.name.trim().length >= 2 && priceNum > 0 && sizesOk && PRODUCT_CATEGORIES.includes(form.category);

  function setSize(i, patch) {
    setForm((f) => ({ ...f, sizes: f.sizes.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }));
  }
  function addSize(label = "") {
    setForm((f) => (f.sizes.length >= 8 ? f : { ...f, sizes: [...f.sizes, { label, price: "" }] }));
  }
  function usePresetSizes() {
    setForm((f) => ({ ...f, sizes: ["12oz", "16oz", "24oz"].map((label) => ({ label, price: "" })) }));
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!formOk || saving) return;
    setSaving(true);
    try {
      const data = await postJson(PRODUCT_ADD_URL, { name: form.name.trim(), category: form.category, price: priceNum, image: form.image, sizes: cleanSizes });
      logHistory({
        action: "product_add",
        target: form.name.trim(),
        summary: `Added product “${form.name.trim()}” — ${hasSizes ? cleanSizes.map((s) => `${s.label} ₱${peso(s.price)}`).join(", ") : `₱${peso(priceNum)}`} (${form.category})`,
        payload: { rowId: data.rowId, name: form.name.trim(), category: form.category, price: priceNum },
      });
      setModalOpen(false);
      // If the server hasn't been updated to keep sizes, say so instead of silently dropping them.
      let sizesKept = true;
      if (hasSizes) {
        try {
          const check = await apiFetch(PRODUCTS_API_URL).then((r) => r.json());
          const saved = (check.products || []).find((x) => x.rowId === data.rowId);
          sizesKept = !saved || (Array.isArray(saved.sizes) && saved.sizes.length > 0);
        } catch {
          // can't verify; assume saved
        }
      }
      if (sizesKept) notify(`Added ${form.name.trim()}. It stays locked in the POS until you Restock an item named “${form.name.trim()}” in Inventory.`);
      else notify(`${form.name.trim()} was added but the server did not keep its sizes. The backend needs an update.`, "error");
      await load();
    } catch (err) {
      setFormError(err.message || "Couldn't save the product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await postJson(PRODUCT_DELETE_URL, { rowId: deleteTarget.rowId });
      logHistory({
        action: "product_delete",
        target: deleteTarget.name,
        summary: `Deleted product “${deleteTarget.name}” (${deleteTarget.category}, ₱${peso(deleteTarget.price)})`,
        payload: { rowId: deleteTarget.rowId, name: deleteTarget.name, category: deleteTarget.category, price: deleteTarget.price },
      });
      notify("Product deleted");
      setDeleteTarget(null);
      await load();
    } catch {
      notify("Couldn't delete the product.", "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">Menu Products</h2>
          <p className="text-xs text-neutral-400">
            Products you add here appear on the POS menu within a few seconds. The built-in menu isn't listed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => load()}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 shadow-sm transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">Picture</th>
                <th className="text-left px-4 py-3.5">Name</th>
                <th className="text-left px-4 py-3.5">Category</th>
                <th className="text-left px-4 py-3.5">Price</th>
                <th className="text-right px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-neutral-400">Loading products...</td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-rose-500 font-medium">{error}</td>
                </tr>
              )}
              {!loading && !error && products.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-neutral-400">
                    No added products yet. Click "Add Product" to put a new item on the POS menu.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                products.map((p) => (
                  <tr key={p.rowId} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="px-5 py-2.5">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="h-11 w-11 rounded-lg object-cover border border-neutral-200" />
                      ) : (
                        <div className="h-11 w-11 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-400">
                          <Coffee className="h-5 w-5" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-neutral-900">{p.name}</td>
                    <td className="px-4 py-2.5 text-neutral-500">{p.category}</td>
                    <td className="px-4 py-2.5 font-mono-num font-bold text-neutral-900">
                      {Array.isArray(p.sizes) && p.sizes.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {p.sizes.map((z) => (
                            <span key={z.label} className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">
                              {z.label} · ₱{peso(z.price)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <>₱{peso(p.price)}</>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-semibold text-[11px] bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-4 my-auto">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Add Product</h3>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-800 p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Product name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  maxLength={60}
                  placeholder="e.g. Hazelnut Latte"
                  className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Price (₱)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={hasSizes ? "" : form.price}
                    disabled={hasSizes}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder={hasSizes ? "Set per size" : "0.00"}
                    className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors disabled:bg-neutral-50 disabled:text-neutral-400"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-neutral-600">Sizes &amp; prices (optional)</label>
                  <div className="flex items-center gap-1.5">
                    {!hasSizes && (
                      <button
                        type="button"
                        onClick={usePresetSizes}
                        className="rounded-lg bg-neutral-100 hover:bg-neutral-200 px-2 py-1 text-[10px] font-semibold text-neutral-700 transition-colors"
                      >
                        Use 12oz / 16oz / 24oz
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => addSize()}
                      disabled={form.sizes.length >= 8}
                      className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 hover:bg-black disabled:bg-neutral-300 px-2 py-1 text-[10px] font-semibold text-white transition-colors"
                    >
                      <Plus className="h-3 w-3" /> Add size
                    </button>
                  </div>
                </div>
                {hasSizes ? (
                  <div className="space-y-1.5">
                    {form.sizes.map((z, i) => (
                      <div key={i} className="grid grid-cols-[1fr_96px_28px] gap-1.5 items-center">
                        <input
                          value={z.label}
                          onChange={(e) => setSize(i, { label: e.target.value })}
                          maxLength={20}
                          placeholder="Size name e.g. Large"
                          className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                        />
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={z.price}
                          onChange={(e) => setSize(i, { price: e.target.value })}
                          placeholder="₱ price"
                          className="w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, sizes: f.sizes.filter((_, idx) => idx !== i) }))}
                          className="h-7 w-7 flex items-center justify-center rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Remove size"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {!sizesOk && (
                      <p className="text-[11px] text-rose-500">Each size needs a different name and a price above 0.</p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-neutral-400">No sizes: the product has the single price above.</p>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Picture (optional)</label>
                <div className="flex items-center gap-3">
                  {form.image ? (
                    <img src={form.image} alt="Preview" className="h-14 w-14 rounded-lg object-cover border border-neutral-200" />
                  ) : (
                    <div className="h-14 w-14 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-300">
                      <Coffee className="h-6 w-6" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => pickImage(e.target.files?.[0])}
                    className="text-[11px] text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-neutral-700 hover:file:bg-neutral-200"
                  />
                </div>
              </div>
              <p className="text-[11px] text-neutral-400">
                Stock rules follow the category (for example, Milk Tea uses cups, lids, straws, milk and tea powder). Sizes named 12oz, 16oz or 24oz use more milk and coffee; other size names use the 12oz amounts.
              </p>
              <p className="text-[11px] text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                A new product can't be ordered in the POS until its ingredients are in Inventory. After saving, go to Inventory › Restock and type “{form.name.trim() || "the product name"}” as the item name.
              </p>
              {formError && <p className="text-[11px] text-rose-500">{formError}</p>}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !formOk}
                  className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
                >
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {deleteTarget && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-5 my-auto">
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Delete {deleteTarget.name}?</h3>
            <p className="text-xs text-neutral-500 mt-2">It will disappear from the POS menu. Past orders stay in the ledger.</p>
            <div className="flex items-center gap-2 pt-4">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

async function staffAdmin(body) {
  const res = await apiFetch(STAFF_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!data) throw new Error("The server didn't answer.");
  return data;
}

function AccountsTab({ notify }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ name: "", password: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPw, setResetPw] = useState("");
  const [disableTarget, setDisableTarget] = useState(null);
  const [working, setWorking] = useState(false);

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await staffAdmin({ action: "list" });
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setError(null);
    } catch {
      if (!silent) setError("Couldn't load the accounts. Check if the n8n workflow is active.");
    } finally {
      if (!silent) setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  async function handleAdd(e) {
    e.preventDefault();
    const name = form.name.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]{2,23}$/.test(name)) return setFormError("Username must be 3-24 letters or numbers.");
    if (form.password.length < 6) return setFormError("Password must be at least 6 characters.");
    setSaving(true);
    setFormError("");
    try {
      const data = await staffAdmin({ action: "add", name, hash: staffHash(name, form.password) });
      if (!data.success) return setFormError(data.message || "Couldn't create the account.");
      logHistory({ action: "account_add", target: name, summary: `Created staff account “${name}”`, payload: { name } });
      notify(`Account created for ${name}`);
      setForm({ name: "", password: "" });
      await load();
    } catch {
      setFormError("Couldn't reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!resetTarget) return;
    if (resetPw.length < 6) return notify("Password must be at least 6 characters.", "error");
    setWorking(true);
    try {
      const data = await staffAdmin({ action: "reset", name: resetTarget.name, hash: staffHash(resetTarget.name, resetPw) });
      if (!data.success) throw new Error(data.message);
      logHistory({ action: "account_reset", target: resetTarget.name, summary: `Reset the password of “${resetTarget.name}”`, payload: { name: resetTarget.name } });
      notify(`Password reset for ${resetTarget.name}`);
      setResetTarget(null);
      setResetPw("");
    } catch (err) {
      notify(err.message || "Couldn't reset the password.", "error");
    } finally {
      setWorking(false);
    }
  }

  // An account is disabled, not deleted: it can't sign in, its history stays, and it can be reactivated.
  async function setAccountDisabled(account, disabled) {
    setWorking(true);
    try {
      const data = await staffAdmin({ action: disabled ? "disable" : "enable", name: account.name });
      if (!data.success) {
        throw new Error(data.message === "Unknown action." ? "The server needs an update before accounts can be disabled." : data.message);
      }
      if (disabled) {
        // If they are on duty, close their shift too so their POS signs out right away.
        try {
          const shifts = (await apiFetch(SHIFTS_API_URL).then((r) => r.json())).shifts || [];
          if (shifts.some((x) => x.staffName === account.name && x.status === "active")) {
            await apiFetch(CLOCKOUT_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ staffName: account.name }) });
          }
        } catch {
          // the account is disabled either way
        }
      }
      logHistory({
        action: disabled ? "account_disable" : "account_enable",
        target: account.name,
        summary: `${disabled ? "Disabled" : "Reactivated"} staff account “${account.name}”`,
        payload: { name: account.name },
      });
      notify(disabled ? `${account.name} is disabled` : `${account.name} is active again`);
      setDisableTarget(null);
      await load();
    } catch (err) {
      notify(err.message || "Couldn't update the account.", "error");
      setDisableTarget(null);
    } finally {
      setWorking(false);
    }
  }

  const inputCls = "w-full rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-neutral-900 transition-colors";

  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h2 className="text-base font-bold text-neutral-900 tracking-tight">Staff Accounts</h2>
        <p className="text-xs text-neutral-400">
          Create a login for a new hire. Disable an account to stop it signing in; it can be reactivated any time and its history stays.
        </p>
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle p-4">
        <h3 className="text-sm font-bold text-neutral-900 tracking-tight mb-2.5">Add account</h3>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <div>
            <label className="text-xs font-semibold text-neutral-600 mb-1 block">Username</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Pedro" className={inputCls} />
          </div>
          <div>
            <label className="text-xs font-semibold text-neutral-600 mb-1 block">Password</label>
            <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="At least 6 characters" className={inputCls} />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold px-5 py-2 transition-colors"
          >
            {saving ? "Creating..." : "Create account"}
          </button>
        </div>
        {formError && <p className="text-[11px] text-rose-500 mt-2">{formError}</p>}
      </form>

      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">Username</th>
                <th className="text-left px-4 py-3.5">Status</th>
                <th className="text-left px-4 py-3.5">Created</th>
                <th className="text-right px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-neutral-400">Loading accounts...</td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-rose-500 font-medium">{error}</td>
                </tr>
              )}
              {!loading && !error && accounts.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-neutral-400">No staff accounts yet.</td>
                </tr>
              )}
              {!loading &&
                !error &&
                accounts.map((a) => (
                  <tr key={a.name} className={`hover:bg-neutral-50/60 transition-colors ${a.disabled ? "bg-neutral-50/70" : ""}`}>
                    <td className={`px-5 py-3 font-semibold ${a.disabled ? "text-neutral-400 line-through" : "text-neutral-900"}`}>{a.name}</td>
                    <td className="px-4 py-3">
                      {a.disabled ? (
                        <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-500 text-[11px] font-semibold px-2.5 py-0.5">Disabled</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 border border-emerald-200/60">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-neutral-500 whitespace-nowrap">{formatManila(a.createdAt)}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setResetTarget(a);
                          setResetPw("");
                        }}
                        className="inline-flex items-center gap-1 text-neutral-700 hover:text-black font-semibold text-[11px] bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        <Lock className="h-3 w-3" /> Reset password
                      </button>
                      {a.disabled ? (
                        <button
                          onClick={() => setAccountDisabled(a, false)}
                          disabled={working}
                          className="ml-1.5 inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 disabled:opacity-50 font-semibold text-[11px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-2.5 py-1 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => setDisableTarget(a)}
                          className="ml-1.5 inline-flex items-center gap-1 text-amber-700 hover:text-amber-800 font-semibold text-[11px] bg-amber-50 hover:bg-amber-100 border border-amber-200/60 px-2.5 py-1 rounded-lg transition-colors"
                        >
                          <X className="h-3 w-3" /> Disable
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {resetTarget && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-5 my-auto">
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Reset password for {resetTarget.name}</h3>
            <div className="mt-3">
              <label className="text-xs font-semibold text-neutral-600 mb-1 block">New password</label>
              <input type="password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} placeholder="At least 6 characters" className={inputCls} autoFocus />
            </div>
            <div className="flex items-center gap-2 pt-4">
              <button onClick={() => setResetTarget(null)} className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={handleReset}
                disabled={working || resetPw.length < 6}
                className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                {working ? "Saving..." : "Reset password"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {disableTarget && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-5 my-auto">
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Disable account {disableTarget.name}?</h3>
            <p className="text-xs text-neutral-500 mt-2">
              They won't be able to sign in on the POS, and if they are on duty they are signed out now. Their shifts and orders stay in the
              ledger, and you can reactivate the account any time.
            </p>
            <div className="flex items-center gap-2 pt-4">
              <button onClick={() => setDisableTarget(null)} className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={() => setAccountDisabled(disableTarget, true)}
                disabled={working}
                className="flex-1 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                {working ? "Disabling..." : "Disable"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

// ---------- Backup file (made when data is reset) and import ----------
const BACKUP_APP = "cafe-brewm-backup";

function buildBackupFile(orders, shifts, inventory, expenses) {
  return JSON.stringify(
    { app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), orders, shifts, inventory, expenses },
    null,
    1
  );
}

// The PDF libraries load on demand. Retry a flaky connection a couple of times, and if the file can't be
// saved as a download (some tablet / in-app browsers block it) open it in a tab instead.
async function loadPdfTools() {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      const [pdf, table] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
      return { jsPDF: pdf.jsPDF, autoTable: table.default };
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
}

function savePdf(doc, filename) {
  try {
    doc.save(filename);
  } catch {
    const url = doc.output("bloburl");
    if (!window.open(url, "_blank")) window.location.href = url;
  }
}

function downloadTextFile(filename, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Orders keep their day/date/time (Manila time) but not the exact timestamp, so rebuild it.
function manilaIso(date, time) {
  const m = String(time || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) || !m) return null;
  let h = Number(m[1]) % 12;
  if (/pm/i.test(m[3] || "") || (!m[3] && Number(m[1]) >= 12)) h += 12;
  const d = new Date(`${date}T${String(h).padStart(2, "0")}:${m[2]}:00+08:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// "Latte (Hot, 12oz) x2, Burger x1" back to [{ name, qty }]. A name may contain commas.
function parseItemsText(text) {
  const out = [];
  const re = /(.+?) x(\d+)(?:, |$)/g;
  let m;
  while ((m = re.exec(String(text || ""))) !== null) out.push({ name: m[1].trim(), qty: Number(m[2]), price: 0 });
  return out;
}

async function sendJson(url, body) {
  const res = await apiFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.success === false) throw new Error("rejected");
  return data;
}

// Turns a backup file into what can be restored. Returns { error } for a file that isn't a backup.
function planImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "This file can't be read. Choose the .json backup that was downloaded when the data was reset." };
  }
  if (!data || data.app !== BACKUP_APP || data.version !== 1) {
    return { error: "This isn't a Cafe Brewm backup. Choose the .json file from the reset (the PDF can't be imported)." };
  }
  const list = (v) => (Array.isArray(v) ? v : []);
  const orders = [];
  let badOrders = 0;
  for (const o of list(data.orders)) {
    const items = parseItemsText(o.items);
    const placedAt = manilaIso(o.date, o.time);
    if (!o.orderNumber || !items.length || !(Number(o.total) > 0) || !placedAt) {
      badOrders++;
      continue;
    }
    orders.push({
      clientId: `import-${o.orderNumber}-${o.date}-${o.time}`,
      placedAt,
      orderNumber: Number(o.orderNumber),
      customerName: o.customer || "Guest",
      items,
      subtotal: Number(o.subtotal) || 0,
      discountAmount: Number(o.discount) || 0,
      tax: Number(o.tax) || 0,
      total: Number(o.total) || 0,
      cost: Number(o.cost) || 0,
      profit: Number(o.profit) || 0,
      paymentMethod: o.paymentMethod || "Cash",
      orderType: o.orderType || "Dine-in",
      note: o.note || "",
      staffName: o.staff || "Unknown",
    });
  }
  return {
    orders,
    badOrders,
    shifts: list(data.shifts),
    inventory: list(data.inventory).filter((i) => i && i.name),
    expenses: list(data.expenses).filter((e) => e && e.description && Number(e.amount) > 0),
    exportedAt: data.exportedAt || "",
  };
}

function ImportBackupModal({ onClose }) {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [stage, setStage] = useState("pick"); // pick | ready | working | done
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState(null);

  function pickFile(file) {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setPlan(null);
    if (file.size > 25 * 1024 * 1024) {
      setError("This file is too big to be a backup.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const p = planImport(String(reader.result || ""));
      if (p.error) setError(p.error);
      else {
        setPlan(p);
        setStage("ready");
      }
    };
    reader.onerror = () => setError("Couldn't read the file.");
    reader.readAsText(file);
  }

  async function run() {
    if (!plan || stage !== "ready") return;
    setStage("working");
    const res = {
      orders: { ok: 0, failed: 0 },
      inventory: { ok: 0, skipped: 0, failed: 0 },
      expenses: { ok: 0, skipped: 0, failed: 0 },
      shifts: { ok: 0, failed: 0, unsupported: false },
    };
    const total = plan.inventory.length + plan.expenses.length + plan.orders.length;
    let done = 0;
    const tick = () => setProgress({ done: ++done, total });
    setProgress({ done: 0, total });

    // Stock: only items that are missing now (adding to an item that already has stock would double it).
    const haveStock = new Set(
      ((await apiFetch(INVENTORY_API_URL).then((r) => r.json()).catch(() => ({ items: [] }))).items || []).map((i) => normName(i.name))
    );
    for (const it of plan.inventory) {
      if (haveStock.has(normName(it.name))) res.inventory.skipped++;
      else {
        try {
          await sendJson(INVENTORY_API_URL, {
            name: it.name,
            category: it.category || "Uncategorized",
            quantityDelta: Number(it.quantity) || 0,
            unit: it.unit || "pcs",
            lowStockThreshold: Number(it.lowStockThreshold) || 0,
          });
          res.inventory.ok++;
        } catch {
          res.inventory.failed++;
        }
      }
      tick();
    }

    const haveExp = new Set(
      ((await apiFetch(EXPENSES_API_URL).then((r) => r.json()).catch(() => ({ expenses: [] }))).expenses || []).map(
        (e) => `${e.date}|${e.description}|${Number(e.amount)}`
      )
    );
    for (const e of plan.expenses) {
      if (haveExp.has(`${e.date}|${e.description}|${Number(e.amount)}`)) res.expenses.skipped++;
      else {
        try {
          await sendJson(EXPENSES_API_URL, { action: "add", description: e.description, category: e.category, amount: Number(e.amount), date: e.date });
          res.expenses.ok++;
        } catch {
          res.expenses.failed++;
        }
      }
      tick();
    }

    // Orders: the server ignores an order it already has, so importing the same file twice is safe.
    let next = 0;
    const worker = async () => {
      while (next < plan.orders.length) {
        const o = plan.orders[next++];
        try {
          await sendJson(ORDER_API_URL, o);
          res.orders.ok++;
        } catch {
          res.orders.failed++;
        }
        tick();
      }
    };
    await Promise.all([worker(), worker(), worker()]);

    if (plan.shifts.length) {
      try {
        await sendJson(SHIFT_IMPORT_URL, { shifts: plan.shifts });
        res.shifts.ok = plan.shifts.length;
      } catch {
        res.shifts.failed = plan.shifts.length;
        res.shifts.unsupported = true;
      }
    }

    logHistory({
      action: "import",
      target: fileName || "backup",
      summary: `Imported a backup: ${res.orders.ok} orders, ${res.inventory.ok} stock items, ${res.expenses.ok} expenses${res.shifts.ok ? `, ${res.shifts.ok} shifts` : ""}`,
      payload: { orders: res.orders.ok, inventory: res.inventory.ok, expenses: res.expenses.ok, shifts: res.shifts.ok },
    });
    setResult(res);
    setStage("done");
  }

  const row = (label, value) => (
    <div className="flex items-center justify-between text-xs">
      <span className="text-neutral-500 font-medium">{label}</span>
      <span className="font-mono-num font-semibold text-neutral-800">{value}</span>
    </div>
  );

  return (
    <ModalPortal>
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-4 my-auto">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Import Backup</h3>
          {stage !== "working" && (
            <button onClick={onClose} className="text-neutral-400 hover:text-neutral-800 p-1">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {(stage === "pick" || stage === "ready") && (
          <div className="space-y-3">
            <p className="text-xs text-neutral-500">
              Choose the <span className="font-semibold text-neutral-700">.json</span> backup that was downloaded when the data was reset. It brings
              back orders, customers, stock and expenses.
            </p>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => pickFile(e.target.files?.[0])}
              className="text-[11px] text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-neutral-700 hover:file:bg-neutral-200"
            />
            {error && <p className="text-[11px] text-rose-500">{error}</p>}
            {plan && (
              <div className="rounded-xl bg-neutral-50 border border-neutral-200/70 px-3.5 py-3 space-y-1.5">
                {plan.exportedAt && row("Backup made", new Date(plan.exportedAt).toLocaleString("en-US"))}
                {row("Orders to restore", plan.orders.length)}
                {plan.badOrders > 0 && row("Orders that can't be restored", plan.badOrders)}
                {row("Stock items", plan.inventory.length)}
                {row("Expenses", plan.expenses.length)}
                {row("Staff shifts", plan.shifts.length)}
                <p className="text-[11px] text-neutral-400 pt-1">
                  Stock items you already have are kept as they are, and orders or expenses that are already here are not added twice.
                </p>
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={onClose}
                className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={run}
                disabled={stage !== "ready"}
                className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                Restore data
              </button>
            </div>
          </div>
        )}

        {stage === "working" && (
          <div className="py-4 text-center">
            <RefreshCw className="h-6 w-6 mx-auto mb-3 text-neutral-900 animate-spin" />
            <p className="text-xs font-semibold text-neutral-900 mb-1">Restoring… {progress.done} of {progress.total}</p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 mb-2">
              <div
                className="h-full bg-neutral-900 rounded-full transition-all"
                style={{ width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%` }}
              />
            </div>
            <p className="text-[11px] text-neutral-400">Please don't close or refresh this tab.</p>
          </div>
        )}

        {stage === "done" && result && (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 px-3.5 py-3 space-y-1.5">
              {row("Orders restored", result.orders.ok)}
              {row("Stock items restored", result.inventory.ok)}
              {row("Expenses restored", result.expenses.ok)}
              {result.shifts.ok > 0 && row("Staff shifts restored", result.shifts.ok)}
            </div>
            {(result.orders.failed > 0 || result.inventory.failed > 0 || result.expenses.failed > 0) && (
              <p className="text-[11px] text-rose-500">
                Some records didn't go through ({result.orders.failed} orders, {result.inventory.failed} stock items, {result.expenses.failed} expenses).
                You can run the import again; what is already restored won't be added twice.
              </p>
            )}
            {(result.inventory.skipped > 0 || result.expenses.skipped > 0) && (
              <p className="text-[11px] text-neutral-400">
                Already here and left alone: {result.inventory.skipped} stock items, {result.expenses.skipped} expenses.
              </p>
            )}
            {result.shifts.unsupported && (
              <p className="text-[11px] text-amber-600">
                The staff shifts in this backup were not restored: the server doesn't support restoring shifts yet. They stay safe in the backup file.
              </p>
            )}
            <button
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold py-2 transition-colors"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </ModalPortal>
  );
}

const HISTORY_LABELS = {
  stock_add: { label: "Stock added", tone: "bg-emerald-50 text-emerald-700 border-emerald-200/60", filter: "stock" },
  stock_delete: { label: "Stock deleted", tone: "bg-rose-50 text-rose-700 border-rose-200/60", filter: "stock" },
  expense_add: { label: "Expense added", tone: "bg-sky-50 text-sky-700 border-sky-200/60", filter: "expenses" },
  expense_delete: { label: "Expense deleted", tone: "bg-rose-50 text-rose-700 border-rose-200/60", filter: "expenses" },
  reset: { label: "Data reset", tone: "bg-amber-50 text-amber-700 border-amber-200/60", filter: "reset" },
  product_add: { label: "Product added", tone: "bg-emerald-50 text-emerald-700 border-emerald-200/60", filter: "products" },
  product_delete: { label: "Product deleted", tone: "bg-rose-50 text-rose-700 border-rose-200/60", filter: "products" },
  account_add: { label: "Account added", tone: "bg-sky-50 text-sky-700 border-sky-200/60", filter: "accounts" },
  account_reset: { label: "Password reset", tone: "bg-amber-50 text-amber-700 border-amber-200/60", filter: "accounts" },
  import: { label: "Backup imported", tone: "bg-sky-50 text-sky-700 border-sky-200/60", filter: "reset" },
  account_delete: { label: "Account deleted", tone: "bg-rose-50 text-rose-700 border-rose-200/60", filter: "accounts" },
  account_disable: { label: "Account disabled", tone: "bg-amber-50 text-amber-700 border-amber-200/60", filter: "accounts" },
  account_enable: { label: "Account reactivated", tone: "bg-emerald-50 text-emerald-700 border-emerald-200/60", filter: "accounts" },
  staff_logout: { label: "Staff logged out", tone: "bg-amber-50 text-amber-700 border-amber-200/60", filter: "accounts" },
};
const HISTORY_UNDOABLE = ["stock_add", "stock_delete", "expense_add", "expense_delete", "product_add"];

function formatManila(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || "—";
  return d.toLocaleString("en-US", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

async function postJson(url, body) {
  const res = await apiFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!data?.success) throw new Error("The server rejected the request.");
  return data;
}

// Reverses one logged action. Throws an Error with a readable message when it can't be undone safely.
async function undoEntry(h) {
  const p = h.payload || {};
  if (h.action === "stock_add" || h.action === "stock_delete") {
    const inv = (await apiFetch(INVENTORY_API_URL).then((r) => r.json())).items || [];
    const current = inv.find((it) => it.name === p.name);
    if (h.action === "stock_add") {
      if (!current) throw new Error(`${p.name} no longer exists, so there is nothing to take the stock out of.`);
      if (p.before === null) {
        await postJson(INVENTORY_DELETE_URL, { name: p.name }); // the add created the item: undo removes it
      } else {
        await postJson(INVENTORY_API_URL, {
          name: p.name,
          category: p.category,
          unit: p.unit,
          quantityDelta: -Number(p.qty),
          lowStockThreshold: p.oldThreshold ?? p.threshold,
        });
      }
    } else {
      await postJson(INVENTORY_API_URL, {
        name: p.name,
        category: p.category,
        unit: p.unit,
        quantityDelta: Number(p.quantity),
        lowStockThreshold: p.threshold,
      });
    }
  } else if (h.action === "expense_add") {
    const list = (await apiFetch(EXPENSES_API_URL).then((r) => r.json())).expenses || [];
    const target =
      list.find((x) => x.id === p.id) ||
      list.filter((x) => x.description === p.description && Number(x.amount) === Number(p.amount) && x.date === p.date).sort((a, b) => b.id - a.id)[0];
    if (!target) throw new Error("That expense was already deleted.");
    await postJson(EXPENSES_API_URL, { action: "delete", id: target.id });
  } else if (h.action === "expense_delete") {
    await postJson(EXPENSES_API_URL, { action: "add", description: p.description, category: p.category, amount: Number(p.amount), date: p.date });
  } else if (h.action === "product_add") {
    const list = (await apiFetch(PRODUCTS_API_URL).then((r) => r.json())).products || [];
    if (!list.some((x) => x.rowId === p.rowId)) throw new Error("That product was already deleted.");
    await postJson(PRODUCT_DELETE_URL, { rowId: p.rowId });
  } else {
    throw new Error("This action can't be undone.");
  }
  await postJson(HISTORY_MARK_URL, { id: h.id });
}

function HistoryTab({ notify }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await apiFetch(HISTORY_URL);
      const data = await res.json();
      setRows(Array.isArray(data.history) ? data.history : []);
      setError(null);
    } catch {
      if (!silent) setError("Couldn't load the history. Check if the n8n workflow is active.");
    } finally {
      if (!silent) setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  const shown = rows.filter((h) => {
    if (filter !== "all" && HISTORY_LABELS[h.action]?.filter !== filter) return false;
    const q = query.trim().toLowerCase();
    return !q || `${h.summary} ${h.target}`.toLowerCase().includes(q);
  });

  async function doUndo() {
    if (!confirm) return;
    setWorking(true);
    try {
      await undoEntry(confirm);
      notify("Undone — the change was reversed");
      setConfirm(null);
      await load();
    } catch (err) {
      notify(err.message || "Couldn't undo that change.", "error");
      setConfirm(null);
    } finally {
      setWorking(false);
    }
  }

  const filters = [
    ["all", "All"],
    ["stock", "Stock"],
    ["expenses", "Expenses"],
    ["products", "Products"],
    ["accounts", "Accounts"],
    ["reset", "Reset"],
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">Activity History</h2>
          <p className="text-xs text-neutral-400">
            Everything done in the ledger. Made a mistake? Press Undo to put it back.
          </p>
        </div>
        <button
          onClick={() => load()}
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
              filter === key ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300"
            }`}
          >
            {label}
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search history…"
            className="rounded-xl border border-neutral-200 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-neutral-900 w-52"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">When</th>
                <th className="text-left px-4 py-3.5">Action</th>
                <th className="text-left px-4 py-3.5">Details</th>
                <th className="text-left px-4 py-3.5">By</th>
                <th className="text-left px-4 py-3.5">Status</th>
                <th className="text-right px-5 py-3.5">Undo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-neutral-400">
                    Loading history...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-rose-500 font-medium">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-neutral-400">
                    No activity yet. Adding stock or expenses will show up here.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                shown.map((h) => {
                  const meta = HISTORY_LABELS[h.action] || { label: h.action, tone: "bg-neutral-100 text-neutral-600 border-neutral-200" };
                  const canUndo = HISTORY_UNDOABLE.includes(h.action) && !h.undone;
                  return (
                    <tr key={h.id} className={`hover:bg-neutral-50/60 transition-colors ${h.undone ? "opacity-60" : ""}`}>
                      <td className="px-5 py-3.5 text-neutral-500 whitespace-nowrap font-mono-num">{formatManila(h.at)}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-full border text-[11px] font-semibold px-2.5 py-0.5 ${meta.tone}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className={`px-4 py-3.5 text-neutral-800 ${h.undone ? "line-through" : ""}`}>{h.summary}</td>
                      <td className="px-4 py-3.5 text-neutral-500 whitespace-nowrap">{h.by}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {h.undone ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
                            <RotateCcw className="h-3 w-3" /> Undone {h.undoneAt ? formatManila(h.undoneAt) : ""}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-600">Active</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {canUndo ? (
                          <button
                            onClick={() => setConfirm(h)}
                            className="inline-flex items-center gap-1 text-neutral-700 hover:text-black font-semibold text-[11px] bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            <RotateCcw className="h-3 w-3" /> Undo
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-neutral-300" title={h.undone ? "Already undone" : "Can't be undone"}>
                            <Lock className="h-3 w-3" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {confirm && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-5 my-auto">
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Undo this change?</h3>
            <p className="text-xs text-neutral-600 mt-2">{confirm.summary}</p>
            <p className="text-[11px] text-neutral-400 mt-2">
              {confirm.action === "stock_add" && "The quantity that was added will be taken back out."}
              {confirm.action === "stock_delete" && "The item will be put back with the stock it had."}
              {confirm.action === "expense_add" && "The expense will be removed."}
              {confirm.action === "expense_delete" && "The expense will be added back."}
              {confirm.action === "product_add" && "The product will be removed from the POS menu."}
            </p>
            <div className="flex items-center gap-2 pt-4">
              <button
                onClick={() => setConfirm(null)}
                className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={doUndo}
                disabled={working}
                className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                {working ? "Undoing..." : "Yes, undo"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

const EXPENSE_CATEGORIES = ["Supplies", "Rent", "Utilities", "Salaries", "Marketing", "Maintenance", "Misc"];

function ExpensesTab({ notify }) {
  const [expenses, setExpenses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [expMonth, setExpMonth] = useState("All");
  const [expCategory, setExpCategory] = useState("All");
  const [expQuery, setExpQuery] = useState("");
  const [form, setForm] = useState({ description: "", category: "Supplies", amount: "", date: todayManila() });

  useEscKey(modalOpen, () => setModalOpen(false));

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [expensesRes, ordersRes] = await Promise.all([
        apiFetch(EXPENSES_API_URL).then((r) => r.json()),
        apiFetch(LEDGER_API_URL).then((r) => r.json()).catch(() => (silent ? null : { orders: [] })),
      ]);
      setExpenses(Array.isArray(expensesRes.expenses) ? expensesRes.expenses : []);
      if (ordersRes) setOrders(Array.isArray(ordersRes.orders) ? ordersRes.orders : []);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError("setup");
        setExpenses([]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  const expMonths = useMemo(() => {
    const set = new Set(expenses.map((e) => (e.date || "").slice(0, 7)).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const expCategories = useMemo(() => {
    const set = new Set(expenses.map((e) => e.category).filter(Boolean));
    return Array.from(set).sort();
  }, [expenses]);

  const monthScoped = useMemo(() => {
    const list = expMonth === "All" ? expenses : expenses.filter((e) => (e.date || "").startsWith(expMonth));
    const total = list.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    return { total, count: list.length };
  }, [expenses, expMonth]);

  const monthProfit = useMemo(() => {
    const list = expMonth === "All" ? orders : orders.filter((o) => o.month === expMonth);
    return list.reduce((s, o) => s + (Number(o.profit) || 0), 0);
  }, [orders, expMonth]);

  const netProfit = monthProfit - monthScoped.total;

  const filteredExpenses = useMemo(() => {
    let list = expMonth === "All" ? expenses : expenses.filter((e) => (e.date || "").startsWith(expMonth));
    if (expCategory !== "All") list = list.filter((e) => e.category === expCategory);
    const q = expQuery.trim().toLowerCase();
    if (q) list = list.filter((e) => (e.description || "").toLowerCase().includes(q) || (e.category || "").toLowerCase().includes(q));
    return [...list].sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.id) - Number(a.id));
  }, [expenses, expMonth, expCategory, expQuery]);

  const categoryBreakdown = useMemo(() => {
    const tally = new Map();
    for (const e of filteredExpenses) {
      const key = e.category || "Misc";
      tally.set(key, (tally.get(key) || 0) + (Number(e.amount) || 0));
    }
    const total = Array.from(tally.values()).reduce((s, v) => s + v, 0);
    return Array.from(tally.entries())
      .map(([name, value], idx) => ({ name, value, pct: total ? (value / total) * 100 : 0, color: DONUT_COLORS[idx % DONUT_COLORS.length] }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    setSaving(true);
    try {
      const res = await apiFetch(EXPENSES_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          description: form.description.trim(),
          category: form.category,
          amount: Number(form.amount),
          date: form.date,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!data?.success) throw new Error();
      const added = { description: form.description.trim(), category: form.category, amount: Number(form.amount), date: form.date };
      // The add call doesn't return the new row's id, so look it up (newest match) to make undo exact.
      apiFetch(EXPENSES_API_URL)
        .then((r) => r.json())
        .then((list) => {
          const match = (list.expenses || [])
            .filter((x) => x.description === added.description && x.category === added.category && Number(x.amount) === added.amount && x.date === added.date)
            .sort((a, b) => b.id - a.id)[0];
          return logHistory({
            action: "expense_add",
            target: added.description,
            summary: `Added expense “${added.description}” — ₱${peso(added.amount)} (${added.category}, ${added.date})`,
            payload: { ...added, id: match?.id ?? null },
          });
        })
        .catch(() => {});
      setForm({ description: "", category: "Supplies", amount: "", date: todayManila() });
      setModalOpen(false);
      notify(`Expense saved — ₱${peso(form.amount)}`);
      await load();
    } catch (err) {
      notify("Couldn't save the expense. Is the n8n workflow active?", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      const res = await apiFetch(EXPENSES_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
      const data = await res.json().catch(() => null);
      if (!data?.success) throw new Error();
      const gone = expenses.find((x) => x.id === id);
      if (gone) {
        logHistory({
          action: "expense_delete",
          target: gone.description,
          summary: `Deleted expense “${gone.description}” — ₱${peso(gone.amount)} (${gone.category}, ${gone.date})`,
          payload: { description: gone.description, category: gone.category, amount: Number(gone.amount), date: gone.date },
        });
      }
      setConfirmDeleteId(null);
      notify("Expense deleted");
      await load();
    } catch (err) {
      notify("Couldn't delete the expense. Is the n8n workflow active?", "error");
    } finally {
      setDeletingId(null);
    }
  }

  function exportCsv() {
    const header = ["Date", "Description", "Category", "Amount"];
    const lines = [header.join(",")];
    for (const e of filteredExpenses) {
      lines.push([e.date, `"${(e.description || "").replace(/"/g, '""')}"`, `"${(e.category || "").replace(/"/g, '""')}"`, e.amount].join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses-${expMonth === "All" ? "all" : expMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredExpenses.length} expense${filteredExpenses.length !== 1 ? "s" : ""} to CSV`);
  }

  const hasFilters = expMonth !== "All" || expCategory !== "All" || expQuery.trim();

  return (
    <div className="space-y-5 animate-fade-in">
      {/* P&L Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
          <div className="flex items-center gap-1.5 text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-2">
            <TrendingUp className="h-3.5 w-3.5" /> Est. Gross Profit
          </div>
          <p className="font-mono-num text-2xl font-bold text-neutral-900">₱{peso(monthProfit)}</p>
          <p className="text-[10px] text-neutral-400 font-medium mt-1">{expMonth === "All" ? "All time, from orders" : `${monthLabel(expMonth)}, from orders`}</p>
        </div>
        <div className={`rounded-2xl border p-4 shadow-subtle ${netProfit >= 0 ? "border-emerald-200/80 bg-emerald-50/40" : "border-rose-200/80 bg-rose-50/40"}`}>
          <div className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-2 ${netProfit >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
            <Wallet className="h-3.5 w-3.5" /> Net Profit
          </div>
          <p className={`font-mono-num text-2xl font-bold ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {netProfit < 0 ? "−" : ""}₱{peso(Math.abs(netProfit))}
          </p>
          <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${netProfit >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
            {netProfit >= 0 ? "Kumita ✓" : "Nalugi ⚠"} • after expenses
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">Expenses</h2>
          <p className="text-xs text-neutral-400">Track operating costs to see real net profit</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={filteredExpenses.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 shadow-sm transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={expMonth}
          onChange={(e) => setExpMonth(e.target.value)}
          className="rounded-xl border border-neutral-200/90 bg-white text-xs font-medium text-neutral-800 px-3.5 py-2.5 outline-none focus:border-neutral-900 shadow-sm transition-all"
        >
          <option value="All">All Months</option>
          {expMonths.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
        <select
          value={expCategory}
          onChange={(e) => setExpCategory(e.target.value)}
          className="rounded-xl border border-neutral-200/90 bg-white text-xs font-medium text-neutral-800 px-3.5 py-2.5 outline-none focus:border-neutral-900 shadow-sm transition-all"
        >
          <option value="All">All Categories</option>
          {expCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            onClick={() => {
              setExpMonth("All");
              setExpCategory("All");
              setExpQuery("");
            }}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/90 bg-white text-xs font-semibold text-neutral-500 hover:text-neutral-900 px-3 py-2.5 shadow-sm transition-all"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            value={expQuery}
            onChange={(e) => setExpQuery(e.target.value)}
            placeholder="Search expenses..."
            className="w-full rounded-xl border border-neutral-200/90 bg-white pl-10 pr-3.5 py-2.5 text-xs outline-none focus:border-neutral-900 shadow-sm transition-all"
          />
        </div>
      </div>

      {/* Category breakdown bars */}
      {categoryBreakdown.length > 0 && (
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-neutral-900 mb-1">Expenses by Category</h3>
          <p className="text-xs text-neutral-400 mb-4">
            Filtered view • ₱{peso(filteredExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0))} total
          </p>
          <div className="space-y-2.5">
            {categoryBreakdown.map((c) => (
              <div key={c.name} className="flex items-center gap-3">
                <span className="text-xs font-medium text-neutral-600 w-28 shrink-0 truncate">{c.name}</span>
                <div className="flex-1 h-4 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(c.pct, 4)}%`, backgroundColor: c.color }} />
                </div>
                <span className="font-mono-num text-xs font-semibold text-neutral-700 w-28 text-right shrink-0">
                  ₱{peso(c.value)} <span className="text-neutral-400 font-normal">({c.pct.toFixed(0)}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expenses Table */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">Date</th>
                <th className="text-left px-4 py-3.5">Description</th>
                <th className="text-left px-4 py-3.5">Category</th>
                <th className="text-left px-4 py-3.5">Amount</th>
                <th className="text-left px-4 py-3.5">Logged</th>
                <th className="text-right px-5 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && <TableSkeleton rows={5} cols={6} />}
              {!loading && error === "setup" && (
                <tr>
                  <td colSpan={6} className="px-5 py-12">
                    <div className="flex flex-col items-center text-center max-w-md mx-auto">
                      <div className="h-11 w-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 border border-amber-200/60">
                        <ReceiptText className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-bold text-neutral-900 mb-1">Expenses tracking isn't set up yet</p>
                      <p className="text-xs text-neutral-500 leading-relaxed">
                        Import <span className="font-mono text-neutral-700">n8n/pos-expenses-workflow.json</span> into your n8n instance, create the{" "}
                        <span className="font-mono text-neutral-700">expenses</span> Postgres table (SQL is in the workflow's setup note), then activate. This
                        tab will start working right after.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
              {!loading && error && error !== "setup" && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-rose-500 font-medium">
                    Couldn't load expenses. Check if the n8n workflow is active.
                  </td>
                </tr>
              )}
              {!loading && !error && filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-neutral-400">
                    No expenses recorded yet. Click "Add Expense" to log rent, supplies, utilities, and more.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50/60 transition-colors group">
                    <td className="px-5 py-3.5 text-neutral-500 whitespace-nowrap font-mono-num">{e.date}</td>
                    <td className="px-4 py-3.5 font-semibold text-neutral-900 max-w-[320px] truncate" title={e.description}>
                      {e.description}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-700 px-2 py-0.5 font-medium text-[11px]">
                        {e.category || "Misc"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-rose-600 whitespace-nowrap">−₱{peso(e.amount)}</td>
                    <td className="px-4 py-3.5 text-neutral-400 whitespace-nowrap font-mono-num text-[11px]">{e.createdAt || "—"}</td>
                    <td className="px-5 py-3.5 text-right">
                      {confirmDeleteId === e.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleDelete(e.id)}
                            disabled={deletingId === e.id}
                            className="rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-bold text-[11px] px-2.5 py-1.5 transition-colors"
                          >
                            {deletingId === e.id ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-semibold text-[11px] px-2.5 py-1.5 transition-colors"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(e.id)}
                          className="text-neutral-300 hover:text-rose-600 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete expense"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {modalOpen && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white shadow-2xl p-6 my-auto animate-pop">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-neutral-900 tracking-tight">Add Expense</h3>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-800 p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Coffee beans restock, Meralco bill"
                  autoFocus
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-xs outline-none focus:border-neutral-900 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-600 mb-1 block">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-xs outline-none focus:border-neutral-900 transition-colors bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Amount (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-xs outline-none focus:border-neutral-900 transition-colors font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-600 mb-1 block">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-xs outline-none focus:border-neutral-900 transition-colors font-mono-num"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2.5 hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !form.description.trim() || !form.amount}
                  className="flex-1 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold py-2.5 transition-colors"
                >
                  {saving ? "Saving..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

function workHours(timeInTs, timeOutTs) {
  if (!timeInTs || !timeOutTs) return null;
  const inDate = new Date(timeInTs.replace(" ", "T"));
  const outDate = new Date(timeOutTs.replace(" ", "T"));
  const ms = outDate - inDate;
  if (!Number.isFinite(ms) || ms < 0) return null;
  return ms / 1000 / 60 / 60;
}

// "2026-12-03" + "08:06 AM" -> "2026-12-03 08:06" so Manila times from orders and shifts compare as text.
function minuteKey(date, time) {
  const m = String(time || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!date || !m) return null;
  let h = Number(m[1]) % 12;
  if (/pm/i.test(m[3] || "") || (!m[3] && Number(m[1]) >= 12)) h += 12;
  return `${date} ${String(h).padStart(2, "0")}:${m[2]}`;
}

// Sales of one shift split by payment type, from the orders that same staff rang up while clocked in.
function shiftPayments(shift, orders) {
  const from = minuteKey(shift.dateIn, shift.timeIn);
  const to = shift.timeOut ? minuteKey(shift.dateOut, shift.timeOut) : "9999-12-31 23:59";
  const out = { cash: 0, ewallet: 0, other: 0 };
  if (!from) return out;
  for (const o of orders) {
    if (o.staff !== shift.staffName) continue;
    const k = minuteKey(o.date, o.time);
    if (!k || k < from || k > to) continue;
    const kind = payLabel(o.paymentMethod);
    out[kind === "Cash" ? "cash" : kind === "E-Wallet" ? "ewallet" : "other"] += Number(o.total) || 0;
  }
  return out;
}

function StaffTab() {
  const [orders, setOrders] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [logoutTarget, setLogoutTarget] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [pdfError, setPdfError] = useState("");

  // Admin clocks a staff member out. Their POS notices the closed shift and returns to the login screen.
  async function forceLogout() {
    if (!logoutTarget) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const res = await apiFetch(CLOCKOUT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffName: logoutTarget.staffName }),
      });
      const data = await res.json();
      if (!data?.success) throw new Error("failed");
      logHistory({
        action: "staff_logout",
        target: logoutTarget.staffName,
        summary: `Logged out ${logoutTarget.staffName} from the POS`,
        payload: { name: logoutTarget.staffName, shiftId: logoutTarget.id },
      });
      setLogoutTarget(null);
      load({ silent: true });
    } catch {
      setLogoutError("Couldn't log out this staff member. Try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [res, ordersRes] = await Promise.all([
        apiFetch(SHIFTS_API_URL),
        apiFetch(LEDGER_API_URL).then((r) => r.json()).catch(() => null),
      ]);
      const data = await res.json();
      setShifts(Array.isArray(data.shifts) ? data.shifts : []);
      if (Array.isArray(ordersRes?.orders)) setOrders(ordersRes.orders);
      setError(null);
    } catch (err) {
      if (!silent) setError("Couldn't load staff records. Check if the n8n workflow is active.");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  async function runPdf(make) {
    setPdfError("");
    try {
      await make();
    } catch (err) {
      console.error("PDF download failed", err);
      setPdfError("Couldn't make the PDF. Check your connection, refresh the page and try again.");
    }
  }

  async function downloadPdf(shift) {
    const { jsPDF, autoTable } = await loadPdfTools();

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Cafe Brewm - Shift Report", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString("en-US")}`, 14, 24);

    autoTable(doc, {
      startY: 32,
      head: [["Field", "Value"]],
      body: [
        ["Staff", shift.staffName],
        ["Time In", `${shift.dayIn}, ${shift.dateIn} at ${shift.timeIn}`],
        ["Time Out", shift.timeOut ? `${shift.dayOut}, ${shift.dateOut} at ${shift.timeOut}` : "Still on duty"],
        ["Work Hours", workHours(shift.timeInTs, shift.timeOutTs)?.toFixed(2) ?? "—"],
        ["Status", shift.status],
        ["Orders handled", shift.orderCount],
        ["Total sales", `P${peso(shift.totalSales)}`],
        ["Cash payments", `P${peso(shiftPayments(shift, orders).cash)}`],
        ["E-Wallet payments", `P${peso(shiftPayments(shift, orders).ewallet)}`],
        ["Total profit", `P${peso(shift.totalProfit)}`],
      ],
      theme: "grid",
      headStyles: { fillColor: [24, 24, 27] },
    });

    savePdf(doc, `shift-${shift.staffName}-${shift.dateIn}.pdf`);
  }

  async function downloadAllPdf() {
    const { jsPDF, autoTable } = await loadPdfTools();

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Cafe Brewm - Staff Shift Log", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString("en-US")}`, 14, 24);

    autoTable(doc, {
      startY: 32,
      head: [["Staff", "Time In", "Time Out", "Work Hours", "Status", "Orders", "Sales", "Cash", "E-Wallet", "Profit"]],
      body: shifts.map((s) => [
        s.staffName,
        `${s.dayIn}, ${s.dateIn} ${s.timeIn}`,
        s.timeOut ? `${s.dayOut}, ${s.dateOut} ${s.timeOut}` : "Active",
        workHours(s.timeInTs, s.timeOutTs)?.toFixed(2) ?? "—",
        s.status,
        s.orderCount,
        `P${peso(s.totalSales)}`,
        `P${peso(shiftPayments(s, orders).cash)}`,
        `P${peso(shiftPayments(s, orders).ewallet)}`,
        `P${peso(s.totalProfit)}`,
      ]),
      theme: "grid",
      headStyles: { fillColor: [24, 24, 27] },
      styles: { fontSize: 8 },
    });

    savePdf(doc, `staff-shift-log-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">Staff Attendance & Shifts</h2>
          <p className="text-xs text-neutral-400">
            {shifts.length} shift log{shifts.length !== 1 ? "s" : ""} on record
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={() => runPdf(downloadAllPdf)}
            disabled={shifts.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black disabled:bg-neutral-300 text-white text-xs font-semibold px-4 py-2 shadow-sm transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>
      {pdfError && <p className="text-xs font-semibold text-rose-600">{pdfError}</p>}

      <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/60 text-neutral-400 uppercase tracking-wider font-semibold">
                <th className="text-left px-5 py-3.5">Staff Name</th>
                <th className="text-left px-4 py-3.5">Clock In</th>
                <th className="text-left px-4 py-3.5">Clock Out</th>
                <th className="text-left px-4 py-3.5">Hours</th>
                <th className="text-left px-4 py-3.5">Status</th>
                <th className="text-left px-4 py-3.5">Orders</th>
                <th className="text-left px-4 py-3.5">Gross Sales</th>
                <th className="text-left px-4 py-3.5">Cash</th>
                <th className="text-left px-4 py-3.5">E-Wallet</th>
                <th className="text-left px-4 py-3.5">Profit</th>
                <th className="text-right px-5 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && (
                <tr>
                  <td colSpan={11} className="text-center py-12 text-neutral-400">
                    Loading staff records...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={11} className="text-center py-12 text-rose-500 font-medium">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && shifts.length === 0 && (
                <tr>
                  <td colSpan={11} className="text-center py-12 text-neutral-400">
                    No shift records found. Staff clock-in on the POS will show up here.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                shifts.map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-neutral-900">{s.staffName}</td>
                    <td className="px-4 py-3.5 text-neutral-600 whitespace-nowrap">
                      {s.dayIn}, {s.dateIn} <span className="text-neutral-400">{s.timeIn}</span>
                    </td>
                    <td className="px-4 py-3.5 text-neutral-600 whitespace-nowrap">
                      {s.timeOut ? (
                        <>
                          {s.dayOut}, {s.dateOut} <span className="text-neutral-400">{s.timeOut}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-medium text-neutral-700">
                      {workHours(s.timeInTs, s.timeOutTs)?.toFixed(2) ?? "—"} hrs
                    </td>
                    <td className="px-4 py-3.5">
                      {s.status === "active" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 border border-emerald-200/60">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          On duty
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-500 text-[11px] font-medium px-2.5 py-0.5">
                          Closed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-neutral-900">{s.orderCount}</td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-neutral-900">₱{peso(s.totalSales)}</td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-neutral-700">₱{peso(shiftPayments(s, orders).cash)}</td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-sky-700">₱{peso(shiftPayments(s, orders).ewallet)}</td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-emerald-600">₱{peso(s.totalProfit)}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {s.status === "active" && (
                        <button
                          onClick={() => {
                            setLogoutError("");
                            setLogoutTarget(s);
                          }}
                          className="mr-1.5 text-rose-700 hover:text-rose-800 font-semibold text-[11px] bg-rose-50 hover:bg-rose-100 border border-rose-200/60 px-2.5 py-1 rounded-lg transition-colors"
                        >
                          Log out
                        </button>
                      )}
                      <button
                        onClick={() => runPdf(() => downloadPdf(s))}
                        className="text-neutral-700 hover:text-black font-semibold text-[11px] bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {logoutTarget && (
        <ModalPortal>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white shadow-2xl p-5 my-auto">
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">Log out {logoutTarget.staffName}?</h3>
            <p className="text-xs text-neutral-500 mt-2">
              Their shift will be closed now and their POS returns to the login screen within about 30 seconds. Orders already
              placed stay in the ledger.
            </p>
            {logoutError && <p className="text-xs text-rose-600 font-medium mt-2">{logoutError}</p>}
            <div className="flex items-center gap-2 pt-4">
              <button
                onClick={() => setLogoutTarget(null)}
                className="flex-1 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold py-2 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={forceLogout}
                disabled={loggingOut}
                className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-neutral-300 text-white text-xs font-semibold py-2 transition-colors"
              >
                {loggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

export default function LedgerDashboard() {
  const [authed, setAuthed] = useState(() => localStorage.getItem(AUTH_KEY) === "true");
  const [activeTab, setActiveTab] = useState("overview");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("All");
  const [selectedStaff, setSelectedStaff] = useState("All");
  const [selectedDay, setSelectedDay] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [selected, setSelected] = useState(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [detailOrder, setDetailOrder] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState(null);
  const { toasts, notify, dismiss: dismissToast } = useToasts();

  useEscKey(resetOpen, () => {
    if (!resetLoading) setResetOpen(false);
  });
  useEscKey(!!detailOrder, () => setDetailOrder(null));

  async function load({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await apiFetch(LEDGER_API_URL);
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setError(null);
      return true;
    } catch (err) {
      if (!silent) setError("Couldn't load ledger data. Check if the n8n workflow is active.");
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  }

  function loadWithToast() {
    load().then((ok) => notify(ok ? "Ledger data refreshed" : "Couldn't refresh — check the n8n workflow", ok ? "success" : "error"));
  }

  useEffect(() => {
    load();
  }, []);
  useAutoRefresh(load);

  const months = useMemo(() => {
    const set = new Set(orders.map((o) => o.month).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [orders]);

  const staffNames = useMemo(() => {
    const set = new Set(orders.map((o) => o.staff).filter(Boolean));
    return Array.from(set).sort();
  }, [orders]);

  const days = useMemo(() => {
    const set = new Set(orders.map((o) => o.date).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [orders]);

  const filtered = useMemo(() => {
    let list = orders;
    if (selectedMonth !== "All") list = list.filter((o) => o.month === selectedMonth);
    if (selectedStaff !== "All") list = list.filter((o) => o.staff === selectedStaff);
    if (selectedDay !== "All") list = list.filter((o) => o.date === selectedDay);
    if (dateFrom) list = list.filter((o) => o.date && o.date >= dateFrom);
    if (dateTo) list = list.filter((o) => o.date && o.date <= dateTo);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (o) =>
          String(o.orderNumber).toLowerCase().includes(q) ||
          (o.customer || "").toLowerCase().includes(q) ||
          (o.items || "").toLowerCase().includes(q)
      );
    }
    const sorted = [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      let cmp;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else cmp = String(av ?? "").localeCompare(String(bv ?? ""));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [orders, selectedMonth, selectedStaff, selectedDay, dateFrom, dateTo, query, sortKey, sortDir]);

  const hasActiveFilters = selectedMonth !== "All" || selectedStaff !== "All" || selectedDay !== "All" || dateFrom || dateTo || query.trim();

  function resetFilters() {
    setSelectedMonth("All");
    setSelectedStaff("All");
    setSelectedDay("All");
    setDateFrom("");
    setDateTo("");
    setQuery("");
  }

  useEffect(() => {
    setPage(1);
  }, [selectedMonth, selectedStaff, selectedDay, dateFrom, dateTo, query, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    if (pageSize === "All") return filtered;
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const pageSelectedCount = pageRows.filter((o) => selected.has(o.orderNumber)).length;
  const allPageSelected = pageRows.length > 0 && pageSelectedCount === pageRows.length;

  function toggleAllPage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPageSelected) pageRows.forEach((o) => next.delete(o.orderNumber));
      else pageRows.forEach((o) => next.add(o.orderNumber));
      return next;
    });
  }

  function exportSelectedCsv() {
    const rows = filtered.filter((o) => selected.has(o.orderNumber));
    const withTax = rows.some((o) => Number(o.tax) > 0);
    const header = ["Order #", "Customer", "Staff", "Items", "Payment", "Order Type", "Day", "Date", "Time", "Subtotal", "Discount", ...(withTax ? ["Tax"] : []), "Total"];
    const lines = [header.join(",")];
    for (const o of rows) {
      lines.push(
        [
          o.orderNumber,
          `"${(o.customer || "").replace(/"/g, '""')}"`,
          `"${(o.staff || "").replace(/"/g, '""')}"`,
          `"${(o.items || "").replace(/"/g, '""')}"`,
          payLabel(o.paymentMethod),
          o.orderType,
          o.day,
          o.date,
          o.time,
          o.subtotal,
          o.discount,
          ...(withTax ? [o.tax] : []),
          o.total,
        ].join(",")
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledger-selection-${rows.length}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} selected order${rows.length !== 1 ? "s" : ""} to CSV`);
  }

  const summary = useMemo(() => {
    const revenue = filtered.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const profit = filtered.reduce((sum, o) => sum + (Number(o.profit) || 0), 0);
    const customers = new Set(filtered.map((o) => o.customer)).size;
    const itemsSold = filtered.reduce(
      (sum, o) => sum + parseItems(o.items).reduce((s, it) => s + it.qty, 0),
      0
    );
    return { revenue, profit, customers, count: filtered.length, itemsSold };
  }, [filtered]);

  const topProducts = useMemo(() => {
    const tally = new Map();
    for (const o of filtered) {
      for (const it of parseItems(o.items)) {
        tally.set(it.name, (tally.get(it.name) || 0) + it.qty);
      }
    }
    const sorted = Array.from(tally.entries())
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty);
    const top = sorted.slice(0, 5);
    const othersQty = sorted.slice(5).reduce((s, p) => s + p.qty, 0);
    if (othersQty > 0) top.push({ name: "Others", qty: othersQty });
    const total = top.reduce((s, p) => s + p.qty, 0);
    return top.map((p, idx) => ({
      ...p,
      pct: total ? (p.qty / total) * 100 : 0,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));
  }, [filtered]);

  const paymentBreakdown = useMemo(() => {
    const tally = new Map();
    for (const o of filtered) {
      const key = payLabel(o.paymentMethod);
      tally.set(key, (tally.get(key) || 0) + (Number(o.total) || 0));
    }
    return Array.from(tally.entries())
      .map(([name, value], idx) => ({ name, value, color: DONUT_COLORS[idx % DONUT_COLORS.length] }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  const salesByHour = useMemo(() => {
    const tally = new Map();
    for (const o of filtered) {
      const match = String(o.time || "").match(/^(\d{1,2})/);
      if (!match) continue;
      const hour = Number(match[1]);
      if (hour < 0 || hour > 23) continue;
      tally.set(hour, (tally.get(hour) || 0) + (Number(o.total) || 0));
    }
    const hours = Array.from(tally.keys()).sort((a, b) => a - b);
    if (hours.length === 0) return [];
    const full = [];
    for (let h = hours[0]; h <= hours[hours.length - 1]; h++) full.push({ hour: h, total: tally.get(h) || 0 });
    const max = Math.max(1, ...full.map((d) => d.total));
    return full.map((d) => ({ ...d, pct: (d.total / max) * 100 }));
  }, [filtered]);

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function toggleRow(orderNumber) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(orderNumber)) next.delete(orderNumber);
      else next.add(orderNumber);
      return next;
    });
  }

  function exportCsv() {
    const rows = filtered;
    const withTax = rows.some((o) => Number(o.tax) > 0);
    const header = ["Order #", "Customer", "Staff", "Items", "Payment", "Order Type", "Day", "Date", "Time", "Subtotal", "Discount", ...(withTax ? ["Tax"] : []), "Total"];
    const lines = [header.join(",")];
    for (const o of rows) {
      lines.push(
        [
          o.orderNumber,
          `"${(o.customer || "").replace(/"/g, '""')}"`,
          `"${(o.staff || "").replace(/"/g, '""')}"`,
          `"${(o.items || "").replace(/"/g, '""')}"`,
          payLabel(o.paymentMethod),
          o.orderType,
          o.day,
          o.date,
          o.time,
          o.subtotal,
          o.discount,
          ...(withTax ? [o.tax] : []),
          o.total,
        ].join(",")
      );
    }
    const csv = lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const label = selectedMonth === "All" ? "all" : selectedMonth;
    a.href = url;
    a.download = `ledger-${label}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} order${rows.length !== 1 ? "s" : ""} to CSV`);
  }

  async function downloadFullBackupPdf(allOrders, allShifts, allInventory, allExpenses) {
    const { jsPDF, autoTable } = await loadPdfTools();

    const doc = new jsPDF();
    const stamp = new Date().toLocaleString("en-US");

    doc.setFontSize(18);
    doc.text("Cafe Brewm - Full Backup", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated before reset: ${stamp}`, 14, 24);

    doc.setFontSize(13);
    doc.setTextColor(20);
    doc.text(`Orders (${allOrders.length})`, 14, 36);
    autoTable(doc, {
      startY: 40,
      head: [["Order #", "Customer", "Staff", "Date", "Time", "Total", "Profit"]],
      body: allOrders.map((o) => [
        o.orderNumber, o.customer, o.staff || "-", o.date, o.time, `P${peso(o.total)}`, `P${peso(o.profit)}`,
      ]),
      styles: { fontSize: 7 },
      headStyles: { fillColor: [24, 24, 27] },
    });

    doc.addPage();
    doc.setFontSize(13);
    doc.text(`Staff Shifts (${allShifts.length})`, 14, 18);
    autoTable(doc, {
      startY: 24,
      head: [["Staff", "Time In", "Time Out", "Status", "Orders", "Sales", "Profit"]],
      body: allShifts.map((s) => [
        s.staffName,
        `${s.dayIn}, ${s.dateIn} ${s.timeIn}`,
        s.timeOut ? `${s.dayOut}, ${s.dateOut} ${s.timeOut}` : "Active",
        s.status,
        s.orderCount,
        `P${peso(s.totalSales)}`,
        `P${peso(s.totalProfit)}`,
      ]),
      styles: { fontSize: 7 },
      headStyles: { fillColor: [24, 24, 27] },
    });

    doc.addPage();
    doc.setFontSize(13);
    doc.text(`Inventory (${allInventory.length})`, 14, 18);
    autoTable(doc, {
      startY: 24,
      head: [["Item", "Category", "Quantity", "Unit", "Low stock at"]],
      body: allInventory.map((it) => [it.name, it.category, it.quantity, it.unit, it.lowStockThreshold]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [24, 24, 27] },
    });

    if (Array.isArray(allExpenses) && allExpenses.length > 0) {
      doc.addPage();
      doc.setFontSize(13);
      doc.text(`Expenses (${allExpenses.length})`, 14, 18);
      autoTable(doc, {
        startY: 24,
        head: [["Date", "Description", "Category", "Amount"]],
        body: allExpenses.map((e) => [e.date, e.description, e.category, `P${peso(e.amount)}`]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [24, 24, 27] },
      });
    }

    savePdf(doc, `cafe-brewm-backup-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  async function handleResetConfirm() {
    setResetLoading(true);
    setResetError(null);
    try {
      const [ordersRes, shiftsRes, inventoryRes, expensesRes] = await Promise.all([
        apiFetch(LEDGER_API_URL).then((r) => r.json()).catch(() => ({ orders: [] })),
        apiFetch(SHIFTS_API_URL).then((r) => r.json()).catch(() => ({ shifts: [] })),
        apiFetch(INVENTORY_API_URL).then((r) => r.json()).catch(() => ({ items: [] })),
        apiFetch(EXPENSES_API_URL).then((r) => r.json()).catch(() => ({ expenses: [] })),
      ]);
      const allOrders = ordersRes.orders || [];
      const allShifts = shiftsRes.shifts || [];
      const allInventory = inventoryRes.items || [];
      const allExpenses = expensesRes.expenses || [];

      // The .json is the one that can be imported back with "Import Backup", so save it first. It has no
      // library to load, so it works even when the PDF can't be made.
      try {
        downloadTextFile(
          `cafe-brewm-backup-${new Date().toISOString().slice(0, 10)}.json`,
          buildBackupFile(allOrders, allShifts, allInventory, allExpenses)
        );
      } catch (jsonErr) {
        setResetError("Couldn't save the backup file. Nothing was deleted. Try again.");
        setResetLoading(false);
        return;
      }
      let pdfSaved = true;
      try {
        await downloadFullBackupPdf(allOrders, allShifts, allInventory, allExpenses);
      } catch (pdfErr) {
        console.error("Backup PDF failed", pdfErr);
        pdfSaved = false; // the .json backup above already has everything
      }

      const recordCount = allOrders.length + allShifts.length + allInventory.length + allExpenses.length;
      const minDelay = Math.min(4000, Math.max(1200, 400 + recordCount * 60));

      const [resetResult] = await Promise.all([
        apiFetch(RESET_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
          .then((r) => r.json())
          .catch(() => null),
        new Promise((resolve) => setTimeout(resolve, minDelay)),
      ]);

      if (!resetResult?.success) {
        setResetError("Backup downloaded, but reset wasn't confirmed. Check if n8n workflow is Active.");
        setResetLoading(false);
        return;
      }

      await logHistory({
        action: "reset",
        target: "All data",
        summary: `Reset all data (${allOrders.length} orders, ${allShifts.length} shifts, ${allInventory.length} stock items, ${allExpenses.length} expenses). ${pdfSaved ? "A backup PDF and an importable .json backup were downloaded." : "An importable .json backup was downloaded (the PDF couldn't be made)."}`,
        payload: { orders: allOrders.length, shifts: allShifts.length, inventory: allInventory.length, expenses: allExpenses.length },
      });
      window.location.reload();
    } catch (err) {
      setResetError("An error occurred while resetting. Please try again.");
      setResetLoading(false);
    }
  }

  if (!authed) {
    return (
      <LoginScreen
        onLogin={() => {
          const sessionToken = crypto.randomUUID();
          localStorage.setItem(AUTH_KEY, "true");
          localStorage.setItem(AUTH_KEY + "-token", sessionToken);
          logSession("admin", ADMIN_USERNAME, "login", sessionToken);
          setAuthed(true);
        }}
      />
    );
  }

  function logout() {
    const token = localStorage.getItem(AUTH_KEY + "-token");
    logSession("admin", ADMIN_USERNAME, "logout", token);
    localStorage.removeItem(AUTH_KEY + "-token");
    localStorage.removeItem(AUTH_KEY);
    setAuthed(false);
  }

  return (
    <div className="min-h-screen w-full bg-[#f8f9fa] text-neutral-900 pb-16">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Modern Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200/80 pb-5">
          <div className="flex items-center gap-3.5">
            <BrandLogo size={36} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">Cafe Brewm</h1>
                <span className="rounded-full bg-neutral-900 text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
                  Admin Ledger
                </span>
              </div>
              <p className="text-xs text-neutral-400 font-medium mt-0.5">
                Financial, inventory, and staff analytics dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={loadWithToast}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={exportCsv}
              className="flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 shadow-sm transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              onClick={() => setImportOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white text-xs font-semibold text-neutral-700 px-3.5 py-2 hover:bg-neutral-50 shadow-sm transition-all"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <button
              onClick={() => { setResetOpen(true); setResetConfirmText(""); setResetError(null); }}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/50 text-xs font-semibold text-rose-600 px-3.5 py-2 hover:bg-rose-100/60 transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset Data
            </button>
            <button
              onClick={logout}
              title="Logout"
              className="flex items-center justify-center h-8.5 w-8.5 rounded-xl border border-neutral-200/80 bg-white text-neutral-400 hover:text-neutral-900 hover:bg-neutral-50 shadow-sm transition-all"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Reset Confirmation Modal */}
        {importOpen && <ImportBackupModal onClose={() => setImportOpen(false)} />}

        {resetOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 animate-fade-in">
            <div className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white shadow-2xl p-6">
              {resetLoading ? (
                <div className="text-center py-6">
                  <RefreshCw className="h-8 w-8 mx-auto mb-4 text-neutral-900 animate-spin" />
                  <p className="text-sm font-bold text-neutral-900 mb-1">Generating full backup & clearing database...</p>
                  <p className="text-xs text-neutral-400">Please do not close or refresh this tab.</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 mb-3 text-rose-600">
                    <div className="h-8 w-8 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-bold text-neutral-900">Reset all store records?</h3>
                  </div>
                  <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
                    This will permanently clear orders, customers, shifts, inventory, and expenses from the database. A backup PDF and a .json backup file
                    are downloaded first. Keep the .json: Import Backup can bring the data back if something goes wrong.
                  </p>
                  {resetError && <p className="text-xs text-rose-600 mb-3 font-semibold">{resetError}</p>}
                  <label className="text-xs font-semibold text-neutral-600 mb-1.5 block">
                    Type <span className="font-mono text-neutral-900 font-bold">RESET</span> to confirm:
                  </label>
                  <input
                    value={resetConfirmText}
                    onChange={(e) => setResetConfirmText(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-mono outline-none focus:border-rose-500 mb-4"
                    placeholder="RESET"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => setResetOpen(false)}
                      className="rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 px-4 py-2.5 hover:bg-neutral-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleResetConfirm}
                      disabled={resetConfirmText !== "RESET"}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-neutral-200 text-white text-xs font-semibold px-4 py-2.5 transition-colors shadow-sm"
                    >
                      Download Backup & Reset
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Modern Segmented Navigation Tabs */}
        <div className="flex items-center justify-start overflow-x-auto custom-scrollbar">
          <div className="inline-flex bg-neutral-200/60 p-1 rounded-2xl gap-1 whitespace-nowrap">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "overview"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "orders"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Orders Ledger
            </button>
            <button
              onClick={() => setActiveTab("inventory")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "inventory"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Inventory Stock
            </button>
            <button
              onClick={() => setActiveTab("staff")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "staff"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Staff Shifts
            </button>
            <button
              onClick={() => setActiveTab("expenses")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "expenses"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <ReceiptText className="h-3.5 w-3.5" />
              Expenses
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "history"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <HistoryIcon className="h-3.5 w-3.5" />
              History
            </button>
            <button
              onClick={() => setActiveTab("products")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "products"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Coffee className="h-3.5 w-3.5" />
              Products
            </button>
            <button
              onClick={() => setActiveTab("accounts")}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                activeTab === "accounts"
                  ? "bg-white text-neutral-900 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Accounts
            </button>
          </div>
        </div>

        {/* Tab Contents */}
        {activeTab === "overview" ? (
          <OverviewTab />
        ) : activeTab === "inventory" ? (
          <InventoryTab />
        ) : activeTab === "staff" ? (
          <StaffTab />
        ) : activeTab === "expenses" ? (
          <ExpensesTab notify={notify} />
        ) : activeTab === "history" ? (
          <HistoryTab notify={notify} />
        ) : activeTab === "products" ? (
          <ProductsTab notify={notify} />
        ) : activeTab === "accounts" ? (
          <AccountsTab notify={notify} />
        ) : (
          /* Orders Ledger Tab */
          <div className="space-y-5 animate-fade-in">
            {/* KPI Summary Cards */}
            {loading ? (
              <KpiSkeleton />
            ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
                <div className="flex items-center gap-1.5 text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-2">
                  <Receipt className="h-3.5 w-3.5" /> Orders
                </div>
                <p className="font-mono-num text-2xl font-bold text-neutral-900">{summary.count}</p>
              </div>

              <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
                <div className="flex items-center gap-1.5 text-emerald-600 text-[11px] font-semibold uppercase tracking-wider mb-2">
                  <TrendingUp className="h-3.5 w-3.5" /> Gross Revenue
                </div>
                <p className="font-mono-num text-2xl font-bold text-emerald-600">₱{peso(summary.revenue)}</p>
              </div>

              <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
                <div className="flex items-center gap-1.5 text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-2">
                  {summary.profit >= 0 ? <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> : <TrendingDown className="h-3.5 w-3.5 text-rose-600" />}
                  Est. Profit
                </div>
                <p className={`font-mono-num text-2xl font-bold ${summary.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {summary.profit >= 0 ? "" : "-"}₱{peso(Math.abs(summary.profit))}
                </p>
                <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${summary.profit >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {summary.profit >= 0 ? "Kumita ✓" : "Nalugi ⚠"}
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
                <div className="flex items-center gap-1.5 text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-2">
                  <Users className="h-3.5 w-3.5" /> Customers
                </div>
                <p className="font-mono-num text-2xl font-bold text-neutral-900">{summary.customers}</p>
              </div>

              <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-subtle">
                <div className="flex items-center gap-1.5 text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-2">
                  <Package className="h-3.5 w-3.5" /> Items Sold
                </div>
                <p className="font-mono-num text-2xl font-bold text-neutral-900">{summary.itemsSold}</p>
              </div>
            </div>
            )}

            {/* Top Products Donut Row */}
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Top-Selling Menu Items {selectedMonth !== "All" ? `— ${monthLabel(selectedMonth)}` : ""}
                  </h3>
                  <p className="text-xs text-neutral-400">Distribution of items ordered</p>
                </div>
              </div>

              {topProducts.length === 0 ? (
                <p className="text-xs text-neutral-400 py-6 text-center">No sales data recorded yet.</p>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-8">
                  <div className="relative shrink-0 flex items-center justify-center">
                    <svg width="150" height="150" viewBox="0 0 120 120">
                      <g transform="rotate(-90 60 60)">
                        {(() => {
                          const r = 45;
                          const circumference = 2 * Math.PI * r;
                          let cumulative = 0;
                          return topProducts.map((p) => {
                            const dash = (p.pct / 100) * circumference;
                            const el = (
                              <circle
                                key={p.name}
                                cx="60"
                                cy="60"
                                r={r}
                                fill="none"
                                stroke={p.color}
                                strokeWidth="16"
                                strokeDasharray={`${dash} ${circumference - dash}`}
                                strokeDashoffset={-((cumulative / 100) * circumference)}
                                strokeLinecap="round"
                                className="transition-all duration-500"
                              />
                            );
                            cumulative += p.pct;
                            return el;
                          });
                        })()}
                      </g>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="font-mono-num text-lg font-bold text-neutral-900 leading-none">
                        {summary.itemsSold}
                      </span>
                      <span className="text-[10px] uppercase font-semibold text-neutral-400 mt-1">items</span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    {topProducts.map((p) => (
                      <div key={p.name} className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                        <span className="text-xs font-semibold text-neutral-700 w-36 shrink-0 truncate">{p.name}</span>
                        <div className="flex-1 h-3 rounded-full bg-neutral-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${p.pct}%`, backgroundColor: p.color }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-neutral-600 w-20 text-right shrink-0">
                          {p.qty} <span className="text-neutral-400 font-normal">({p.pct.toFixed(0)}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Payment + Hourly Breakdown Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
                <h3 className="text-sm font-semibold text-neutral-900 mb-1">Payment Methods</h3>
                <p className="text-xs text-neutral-400 mb-4">Revenue share per payment type</p>
                {paymentBreakdown.length === 0 ? (
                  <p className="text-xs text-neutral-400 py-6 text-center">No payment data yet.</p>
                ) : (
                  <MiniDonut
                    data={paymentBreakdown}
                    centerValue={`₱${compactPeso(summary.revenue)}`}
                    centerLabel="revenue"
                    formatValue={(v) => `₱${compactPeso(v)}`}
                  />
                )}
              </div>

              <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-subtle">
                <h3 className="text-sm font-semibold text-neutral-900 mb-1">Sales by Hour</h3>
                <p className="text-xs text-neutral-400 mb-4">When your customers order the most</p>
                {salesByHour.length === 0 ? (
                  <p className="text-xs text-neutral-400 py-6 text-center">No time data yet.</p>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                    {salesByHour.map((h) => (
                      <div key={h.hour} className="flex items-center gap-3">
                        <span className="text-xs font-medium text-neutral-500 w-16 shrink-0 font-mono-num">{hourLabel(h.hour)}</span>
                        <div className="flex-1 h-4 rounded-full bg-neutral-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(h.pct, h.total ? 8 : 0)}%`, backgroundColor: "#18181b" }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-neutral-700 w-20 text-right shrink-0">
                          ₱{compactPeso(h.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="rounded-xl border border-neutral-200/90 bg-white text-xs font-medium text-neutral-800 px-3.5 py-2.5 outline-none focus:border-neutral-900 shadow-sm transition-all"
                >
                  <option value="All">All Months</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  className="rounded-xl border border-neutral-200/90 bg-white text-xs font-medium text-neutral-800 px-3.5 py-2.5 outline-none focus:border-neutral-900 shadow-sm transition-all"
                >
                  <option value="All">All Staff</option>
                  {staffNames.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value)}
                  className="rounded-xl border border-neutral-200/90 bg-white text-xs font-medium text-neutral-800 px-3.5 py-2.5 outline-none focus:border-neutral-900 shadow-sm transition-all"
                >
                  <option value="All">All Days</option>
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border border-neutral-200/90 bg-white px-3 py-1.5 shadow-sm">
                <CalendarDays className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <input
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="bg-transparent text-xs font-mono-num text-neutral-700 outline-none w-[105px]"
                  title="From date"
                />
                <span className="text-neutral-300 text-xs">–</span>
                <input
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="bg-transparent text-xs font-mono-num text-neutral-700 outline-none w-[105px]"
                  title="To date"
                />
              </div>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-200/90 bg-white text-xs font-semibold text-neutral-500 hover:text-neutral-900 px-3 py-2.5 shadow-sm transition-all"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}

              <div className="relative ml-auto w-full sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search orders, customers, items..."
                  className="w-full rounded-xl border border-neutral-200/90 bg-white pl-10 pr-3.5 py-2.5 text-xs outline-none focus:border-neutral-900 shadow-sm transition-all"
                />
              </div>
            </div>

            {/* Sub-filtered Summary Pill */}
            {(selectedStaff !== "All" || selectedDay !== "All" || selectedMonth !== "All" || dateFrom || dateTo) && (
              <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-subtle">
                <div>
                  <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Filtered View</p>
                  <p className="text-xs font-bold text-neutral-900 mt-0.5">
                    {selectedStaff !== "All" ? selectedStaff : "All Staff"} • {selectedDay !== "All" ? selectedDay : "All Days"} • {selectedMonth !== "All" ? monthLabel(selectedMonth) : "All Time"}
                    {dateFrom || dateTo ? ` • ${dateFrom || "start"} → ${dateTo || "now"}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <div>
                    <span className="text-[10px] text-neutral-400 uppercase block font-medium">Orders</span>
                    <span className="font-mono-num text-sm font-bold text-neutral-900">{summary.count}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 uppercase block font-medium">Sales</span>
                    <span className="font-mono-num text-sm font-bold text-neutral-900">₱{peso(summary.revenue)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 uppercase block font-medium">Profit</span>
                    <span className="font-mono-num text-sm font-bold text-emerald-600">₱{peso(summary.profit)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Selection Action Bar */}
            {selected.size > 0 && (
              <div className="rounded-2xl border border-neutral-900/10 bg-neutral-900 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg animate-pop">
                <p className="text-xs font-semibold">
                  <span className="font-mono-num">{selected.size}</span> order{selected.size !== 1 ? "s" : ""} selected
                  <span className="text-neutral-400 font-medium"> — {pageSelectedCount} on this page</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={exportSelectedCsv}
                    className="flex items-center gap-1.5 rounded-xl bg-white text-neutral-900 text-xs font-semibold px-3.5 py-2 hover:bg-neutral-100 transition-all"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Selected CSV
                  </button>
                  <button
                    onClick={() => setSelected(new Set())}
                    className="rounded-xl border border-neutral-600 text-neutral-300 hover:text-white text-xs font-semibold px-3.5 py-2 transition-all"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Orders Table */}
            <div className="rounded-2xl border border-neutral-200/80 bg-white shadow-subtle overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar max-h-[65vh] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="border-b border-neutral-100 bg-neutral-50/95 backdrop-blur text-neutral-400 uppercase tracking-wider font-semibold">
                      <th className="w-10 px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          onChange={toggleAllPage}
                          title="Select all on this page"
                          className="rounded border-neutral-300 cursor-pointer"
                        />
                      </th>
                      {COLUMNS.map((col) => (
                        <th key={col.key} className="text-left px-3.5 py-3.5 whitespace-nowrap">
                          <button
                            onClick={() => toggleSort(col.key)}
                            className={`flex items-center gap-1 hover:text-neutral-800 transition-colors ${
                              sortKey === col.key ? "text-neutral-800" : ""
                            }`}
                          >
                            {col.label}
                            <ArrowUpDown className={`h-3 w-3 ${sortKey === col.key ? "text-neutral-800" : "opacity-40"}`} />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {loading && <TableSkeleton rows={8} cols={COLUMNS.length + 1} />}
                    {!loading && error && (
                      <tr>
                        <td colSpan={COLUMNS.length + 1} className="text-center py-14 text-rose-500 font-medium">
                          {error}
                        </td>
                      </tr>
                    )}
                    {!loading && !error && filtered.length === 0 && (
                      <tr>
                        <td colSpan={COLUMNS.length + 1} className="text-center py-14">
                          <Receipt className="h-6 w-6 text-neutral-300 mx-auto mb-2" />
                          <p className="text-neutral-400 font-medium">No matching orders found.</p>
                          {hasActiveFilters && (
                            <button onClick={resetFilters} className="mt-2 text-xs font-semibold text-neutral-900 underline underline-offset-2 hover:opacity-70">
                              Clear filters
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                    {!loading &&
                      !error &&
                      pageRows.map((o) => (
                        <tr
                          key={rowKey(o)}
                          onClick={() => setDetailOrder(o)}
                          className={`hover:bg-neutral-50/60 transition-colors cursor-pointer ${selected.has(o.orderNumber) ? "bg-neutral-50" : ""}`}
                          title="Click to view order details"
                        >
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selected.has(o.orderNumber)}
                              onChange={() => toggleRow(o.orderNumber)}
                              className="rounded border-neutral-300 cursor-pointer"
                            />
                          </td>
                          <td className="px-3.5 py-3 font-mono-num font-bold text-neutral-900">#{o.orderNumber}</td>
                          <td className="px-3.5 py-3 font-semibold text-neutral-900">{o.customer}</td>
                          <td className="px-3.5 py-3 text-neutral-600">{o.staff || "—"}</td>
                          <td className="px-3.5 py-3 text-neutral-600 max-w-[260px] truncate" title={o.items}>
                            {o.items}
                          </td>
                          <td className="px-3.5 py-3">
                            <span className="inline-flex items-center rounded-full bg-neutral-100 text-neutral-700 px-2 py-0.5 font-medium text-[11px] capitalize">
                              {payLabel(o.paymentMethod)}
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium text-[11px] ${
                                o.orderType === "Dine-in"
                                  ? "bg-amber-50 text-amber-800 border border-amber-200/60"
                                  : "bg-stone-100 text-stone-700"
                              }`}
                            >
                              {o.orderType}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-neutral-500 whitespace-nowrap font-mono-num">{o.date}</td>
                          <td className="px-3.5 py-3 text-neutral-500 whitespace-nowrap font-mono-num">{o.time}</td>
                          <td className="px-3.5 py-3 font-mono-num font-bold text-neutral-900 whitespace-nowrap">
                            ₱{peso(o.total)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {!loading && !error && filtered.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50/40 px-5 py-3">
                  <div className="flex items-center gap-3">
                    <p className="text-[11px] text-neutral-500 font-medium">
                      Showing{" "}
                      <span className="font-mono-num font-bold text-neutral-800">
                        {pageSize === "All" ? filtered.length : (safePage - 1) * pageSize + 1}–{pageSize === "All" ? filtered.length : Math.min(safePage * pageSize, filtered.length)}
                      </span>{" "}
                      of <span className="font-mono-num font-bold text-neutral-800">{filtered.length}</span> orders
                    </p>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(e.target.value === "All" ? "All" : Number(e.target.value))}
                      className="rounded-lg border border-neutral-200 bg-white text-[11px] font-semibold text-neutral-600 px-2 py-1 outline-none focus:border-neutral-900"
                    >
                      <option value={25}>25 / page</option>
                      <option value={50}>50 / page</option>
                      <option value={100}>100 / page</option>
                      <option value="All">All</option>
                    </select>
                  </div>
                  {pageSize !== "All" && totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={safePage === 1}
                        className="h-7 w-7 rounded-lg border border-neutral-200 bg-white flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      {Array.from({ length: totalPages })
                        .map((_, i) => i + 1)
                        .filter(
                          (p) =>
                            p === 1 ||
                            p === totalPages ||
                            Math.abs(p - safePage) <= 1
                        )
                        .map((p, idx, arr) => (
                          <span key={p} className="flex items-center">
                            {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-0.5 text-neutral-300 text-xs">…</span>}
                            <button
                              onClick={() => setPage(p)}
                              className={`h-7 min-w-7 px-1.5 rounded-lg text-[11px] font-bold font-mono-num transition-all ${
                                p === safePage
                                  ? "bg-neutral-900 text-white"
                                  : "border border-neutral-200 bg-white text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
                              }`}
                            >
                              {p}
                            </button>
                          </span>
                        ))}
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safePage === totalPages}
                        className="h-7 w-7 rounded-lg border border-neutral-200 bg-white flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {detailOrder && <OrderDetailModal order={detailOrder} onClose={() => setDetailOrder(null)} />}

      {/* Toasts */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
