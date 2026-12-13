// Inventory auto-deduct rules shared by the POS (disable low-stock items, build the deduction)
// and the Ledger (shows the recipe guide). Inventory items are free text, so each ingredient lists
// the names it accepts; only ingredients that exist in the inventory are tracked.

export const SIZE_MULT = { "12oz": 1, "16oz": 1.5, "24oz": 2 };

const DRINK_CATEGORIES = ["Espresso", "Non-Coffee", "Refreshers", "Blended", "Iced Coffee", "Milk Tea", "Fruit Tea", "Frappe"];
const COFFEE_BLENDED_IDS = [25, 26, 27, 28, 29, 30];
const WING_PIECES = { 44: 3, 45: 6, 46: 9 };

// scale=false means the amount does not grow with the cup size (a cup is always one cup).
const ING = {
  cup: { label: "Cups", unit: "pcs", aliases: ["cup", "plastic cup", "drink cup"], scale: false },
  lid: { label: "Cup Lids", unit: "pcs", aliases: ["cup lid", "lid", "takip"], scale: false },
  straw: { label: "Straws", unit: "pcs", aliases: ["straw", "plastic straw", "boba straw"], scale: false },
  tissue: { label: "Tissue", unit: "pcs", aliases: ["tissue", "napkin", "table napkin"], scale: false },
  beans: { label: "Espresso Beans", unit: "kg", aliases: ["espresso bean", "coffee bean", "bean", "coffee"], scale: true },
  milk: { label: "Fresh Milk", unit: "L", aliases: ["milk", "fresh milk"], scale: true },
  teaPowder: { label: "Milk Tea Powder", unit: "kg", aliases: ["milk tea powder", "tea powder"], scale: true },
  wings: { label: "Chicken Wings", unit: "pcs", aliases: ["chicken wing", "wing"], scale: false },
  buns: { label: "Burger Buns", unit: "pcs", aliases: ["burger bun", "bun"], scale: false },
  waffle: { label: "Waffle Mix", unit: "kg", aliases: ["waffle mix", "waffle batter"], scale: false },
  pasta: { label: "Pasta Noodles", unit: "kg", aliases: ["pasta noodle", "pasta", "noodle"], scale: false },
  nacho: { label: "Nacho Chips", unit: "kg", aliases: ["nacho chip", "nachos", "nacho"], scale: false },
};

// The fixed list of stock items. The Ledger only lets staff pick from this list, so the same item can
// never be saved under two spellings; category and unit follow the item.
export const STOCK_UNITS = ["pcs", "kg", "g", "L", "mL"];
export const STOCK_CATEGORIES = ["Packaging", "Coffee", "Dairy", "Tea", "Food"];
export const STOCK_CATALOG = [
  { name: "Cups", category: "Packaging", unit: "pcs", lowStock: 30 },
  { name: "Cup Lids", category: "Packaging", unit: "pcs", lowStock: 30 },
  { name: "Straws", category: "Packaging", unit: "pcs", lowStock: 30 },
  { name: "Tissue", category: "Packaging", unit: "pcs", lowStock: 50 },
  { name: "Espresso Beans", category: "Coffee", unit: "kg", lowStock: 1 },
  { name: "Fresh Milk", category: "Dairy", unit: "L", lowStock: 5 },
  { name: "Milk Tea Powder", category: "Tea", unit: "kg", lowStock: 1 },
  { name: "Chicken Wings", category: "Food", unit: "pcs", lowStock: 20 },
  { name: "Burger Buns", category: "Food", unit: "pcs", lowStock: 10 },
  { name: "Waffle Mix", category: "Food", unit: "kg", lowStock: 1 },
  { name: "Pasta Noodles", category: "Food", unit: "kg", lowStock: 1 },
  { name: "Nacho Chips", category: "Food", unit: "kg", lowStock: 1 },
];

export function normName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))
    .join(" ");
}

// Ingredients (per 1 serving at 12oz) a product uses, as [ingredientKey, amount] pairs.
export function recipeFor(product) {
  const out = [];
  const cat = product.category;
  if (DRINK_CATEGORIES.includes(cat)) out.push(["cup", 1], ["lid", 1]);
  if (DRINK_CATEGORIES.includes(cat) && cat !== "Espresso") out.push(["straw", 1]);
  out.push(["tissue", 1]);
  if (cat === "Espresso" || cat === "Iced Coffee" || COFFEE_BLENDED_IDS.includes(product.id)) out.push(["beans", 0.018]);
  if (["Espresso", "Non-Coffee", "Iced Coffee", "Milk Tea", "Frappe", "Blended"].includes(cat)) out.push(["milk", 0.1]);
  if (cat === "Milk Tea") out.push(["teaPowder", 0.025]);
  if (cat === "Chicken Wings") out.push(["wings", WING_PIECES[product.id] || 3]);
  if (cat === "Burger") out.push(["buns", 1]);
  if (cat === "Waffle") out.push(["waffle", 0.1]);
  if (cat === "Pasta") out.push(["pasta", 0.15]);
  if (cat === "Nachos") out.push(["nacho", 0.1]);
  return out;
}

function round(n) {
  return Math.round(n * 10000) / 10000;
}

// Categories a product can belong to (the POS tabs and the Ledger "add product" dropdown).
export const PRODUCT_CATEGORIES = [
  "Espresso", "Non-Coffee", "Refreshers", "Blended", "Iced Coffee", "Milk Tea", "Fruit Tea", "Frappe",
  "Pasta", "Chicken Wings", "Burger", "Nachos", "Waffle",
];

function findInventoryItem(inventory, aliases, exactName) {
  const wanted = new Set([...(aliases || []).map(normName), ...(exactName ? [normName(exactName)] : [])]);
  return inventory.find((it) => wanted.has(normName(it.name)));
}

// What one line (product + size, qty servings) takes out of the inventory: [{ name, qty, item }].
// `inventory` is null until the stock has been loaded (nothing is blocked then). Once loaded, an
// ingredient the recipe needs but the inventory doesn't have (never added, or deleted) comes back with
// `item: null` and `missing: true`, so the product can't be sold until it is added again.
export function usageFor(product, size, qty, inventory) {
  if (!product || !Array.isArray(inventory)) return [];
  const mult = SIZE_MULT[size] || 1;
  const use = new Map();
  const missing = [];
  const add = (item, amount) => {
    use.set(item.name, { name: item.name, qty: round((use.get(item.name)?.qty || 0) + amount * qty), item });
  };
  for (const [key, amount] of recipeFor(product)) {
    const ing = ING[key];
    const item = findInventoryItem(inventory, ing.aliases);
    if (item) add(item, ing.scale ? amount * mult : amount);
    else missing.push({ name: ing.label, unit: ing.unit, qty: 0, item: null, missing: true });
  }
  // A product stocked under its own name (e.g. a bottled drink or pastry) is deducted 1 per sale.
  const direct = inventory.find((it) => normName(it.name) === normName(product.name));
  if (direct) add(direct, 1);
  // A product the admin added in the Ledger has no ingredients set up yet. It can't be sold until the
  // admin restocks an item with the product's own name in Inventory (that item is what a sale deducts).
  else if (product.custom) missing.push({ name: product.name, unit: "pcs", qty: 0, item: null, missing: true, notSetUp: true });
  return [...use.values(), ...missing];
}

// Total inventory use of the whole cart, keyed by inventory item name.
export function cartUsage(cart, products, inventory) {
  const total = {};
  for (const line of cart) {
    const product = products.find((p) => p.id === line.productId);
    if (!product) continue;
    for (const u of usageFor(product, line.size, line.qty, inventory)) if (u.item) total[u.name] = round((total[u.name] || 0) + u.qty);
  }
  return total;
}

// Why one more serving of this product can't be sold, or null when it can.
// An item is blocked once the stock left after the cart is at or below its low-stock level.
export function stockBlock(product, size, inventory, usedByCart) {
  for (const u of usageFor(product, size, 1, inventory)) {
    if (u.missing) return { item: u.name, unit: u.unit, left: 0, missing: true, notSetUp: !!u.notSetUp };
    const left = Number(u.item.quantity) - (usedByCart[u.name] || 0);
    const low = Number(u.item.lowStockThreshold) || 0;
    if (left <= low || left < u.qty) return { item: u.name, unit: u.item.unit, left: Math.max(0, round(left)) };
  }
  return null;
}

// The stockUse list sent with an order so n8n can deduct it (aggregated by inventory name).
export function stockUseFor(cart, products, inventory) {
  return Object.entries(cartUsage(cart, products, inventory))
    .filter(([, qty]) => qty > 0)
    .map(([name, qty]) => ({ name, qty }));
}

// Read-only guide rows for the Ledger inventory tab.
export function recipeGuide() {
  const rows = [
    ["Cups", "All drinks", "1 pcs", ING.cup],
    ["Cup Lids", "All drinks", "1 pcs", ING.lid],
    ["Straws", "All drinks except Espresso", "1 pcs", ING.straw],
    ["Tissue", "Every product", "1 pcs", ING.tissue],
    ["Espresso Beans", "Espresso, Iced Coffee, coffee Blended", "0.018 kg", ING.beans],
    ["Fresh Milk", "Espresso, Non-Coffee, Iced Coffee, Milk Tea, Frappe, Blended", "0.1 L", ING.milk],
    ["Milk Tea Powder", "Milk Tea", "0.025 kg", ING.teaPowder],
    ["Chicken Wings", "Chicken Wings (3 / 6 / 9 pcs)", "3 / 6 / 9 pcs", ING.wings],
    ["Burger Buns", "Burger", "1 pcs", ING.buns],
    ["Waffle Mix", "Waffle", "0.1 kg", ING.waffle],
    ["Pasta Noodles", "Pasta", "0.15 kg", ING.pasta],
    ["Nacho Chips", "Nachos", "0.1 kg", ING.nacho],
  ];
  return rows.map(([name, usedFor, perServing, ing]) => ({ name, usedFor, perServing, aliases: ing.aliases }));
}
