"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChefHat,
  CreditCard,
  Download,
  Flame,
  LayoutDashboard,
  LogOut,
  Minus,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import {
  calculateCashChange,
  calculateFastFoodTotals,
  formatMoney,
} from "@/lib/fastfood-math";

interface FastFoodUser {
  id: string;
  name: string;
  role: string;
  establishmentId: string;
}

interface Establishment {
  id: string;
  name: string;
  currency: string;
  currencyDecimals: number;
  fiscalStampMillimes: number;
}

interface Category {
  id: string;
  nameFr: string;
  nameAr: string;
  color: string;
}

interface Product {
  id: string;
  categoryId: string;
  nameFr: string;
  nameAr: string;
  priceMillimes: number;
  taxRateBps: number;
  isComboEligible: boolean;
  comboUpgradeDelta: number;
}

interface KdsOrder {
  id: string;
  callNumber: number;
  channel: string;
  kdsStatus: string;
  createdAt: string;
  items: {
    id: string;
    productNameSnapshot: string;
    optionsSummary: string;
    quantity: number;
  }[];
}

interface CartLine {
  lineId: string;
  productId: string;
  name: string;
  isCombo: boolean;
  optionsSummary: string;
  unitPriceMillimes: number;
  taxRateBps: number;
  quantity: number;
}

interface DashboardData {
  kpis: {
    totalRevenueMillimes: number;
    totalOrders: number;
    avgBasketMillimes: number;
    comboCount: number;
  };
  topProducts: { name: string; qty: number; rev: number }[];
}

const SAUCES = ["Harissa", "Algérienne", "Samouraï", "Mayo", "Ketchup"];
const DRINKS = ["Cola", "Cola Zéro", "Citronnade", "Eau"];

export function FastFoodWorkspace() {
  const [user, setUser] = useState<FastFoodUser | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [rtl, setRtl] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [tab, setTab] = useState<"POS" | "KDS" | "DASHBOARD">("POS");

  const [est, setEst] = useState<Establishment | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [kdsOrders, setKdsOrders] = useState<KdsOrder[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);

  const [selectedCat, setSelectedCat] = useState("ALL");
  const [channel, setChannel] = useState<"COUNTER" | "TAKEAWAY" | "DELIVERY">(
    "COUNTER"
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [comboProduct, setComboProduct] = useState<Product | null>(null);
  const [isComboSelected, setIsComboSelected] = useState(true);
  const [selectedSauce, setSelectedSauce] = useState("Algérienne");
  const [selectedDrink, setSelectedDrink] = useState("Cola");
  const [noOnion, setNoOnion] = useState(false);

  const [payMethod, setPayMethod] = useState<"CASH" | "CARD_TPE">("CASH");
  const [tenderedDt, setTenderedDt] = useState("");
  const [callReceipt, setCallReceipt] = useState<number | null>(null);

  const loadBootstrap = useCallback(async () => {
    const res = await fetch("/api/bootstrap");
    if (res.ok) {
      const data = (await res.json()) as {
        establishment: Establishment;
        categories: Category[];
        products: Product[];
        kdsOrders: KdsOrder[];
      };
      setEst(data.establishment);
      setCategories(data.categories);
      setProducts(data.products);
      setKdsOrders(data.kdsOrders);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.ok) {
      setDashboard((await res.json()) as DashboardData);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (tab === "DASHBOARD") void loadDashboard();
  }, [tab, loadDashboard]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  async function loginWithPin(code: string) {
    setPinError(null);
    const res = await fetch("/api/auth/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinCode: code }),
    });
    const data = (await res.json()) as { user?: FastFoodUser; error?: string };
    if (!res.ok || !data.user) {
      setPinError(data.error ?? "PIN invalide");
      setPinInput("");
      return;
    }
    setUser(data.user);
  }

  function handleProductTap(p: Product) {
    if (p.isComboEligible) {
      setComboProduct(p);
      setIsComboSelected(true);
      setNoOnion(false);
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        lineId: crypto.randomUUID(),
        productId: p.id,
        name: rtl ? p.nameAr : p.nameFr,
        isCombo: false,
        optionsSummary: "",
        unitPriceMillimes: p.priceMillimes,
        taxRateBps: p.taxRateBps,
        quantity: 1,
      },
    ]);
  }

  function confirmComboProduct() {
    if (!comboProduct) return;
    const baseName = rtl ? comboProduct.nameAr : comboProduct.nameFr;
    const price = isComboSelected
      ? comboProduct.priceMillimes + comboProduct.comboUpgradeDelta
      : comboProduct.priceMillimes;
    const parts = [
      isComboSelected ? `Frites + ${selectedDrink}` : "Seul",
      `Sauce ${selectedSauce}`,
      noOnion ? "Sans oignon" : "",
    ].filter(Boolean);

    setCart((prev) => [
      ...prev,
      {
        lineId: crypto.randomUUID(),
        productId: comboProduct.id,
        name: isComboSelected ? `Menu ${baseName}` : baseName,
        isCombo: isComboSelected,
        optionsSummary: parts.join(" · "),
        unitPriceMillimes: price,
        taxRateBps: comboProduct.taxRateBps,
        quantity: 1,
      },
    ]);
    setComboProduct(null);
  }

  const totals = useMemo(() => calculateFastFoodTotals(cart), [cart]);

  const tenderedMillimes = useMemo(() => {
    const val = parseFloat(tenderedDt.replace(",", "."));
    return Number.isNaN(val) || val <= 0
      ? totals.totalToPayMillimes
      : Math.round(val * 1000);
  }, [tenderedDt, totals.totalToPayMillimes]);

  const cashChange = useMemo(
    () => calculateCashChange(totals.totalToPayMillimes, tenderedMillimes),
    [totals.totalToPayMillimes, tenderedMillimes]
  );

  async function submitFastFoodOrder() {
    if (!est || cart.length === 0) return;
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientOrderId: crypto.randomUUID(),
        establishmentId: est.id,
        userId: user?.id,
        channel,
        items: cart.map((c) => ({
          productId: c.productId,
          productNameSnapshot: c.name,
          isCombo: c.isCombo,
          optionsSummary: c.optionsSummary,
          quantity: c.quantity,
          unitPriceMillimes: c.unitPriceMillimes,
          taxRateBps: c.taxRateBps,
        })),
        payments: [
          {
            method: payMethod,
            amountMillimes: totals.totalToPayMillimes,
            tenderedMillimes:
              payMethod === "CASH" ? tenderedMillimes : totals.totalToPayMillimes,
            changeMillimes: payMethod === "CASH" ? cashChange.changeMillimes : 0,
          },
        ],
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as { order: { callNumber: number } };
      setCallReceipt(json.order.callNumber);
      await loadBootstrap();
    }
  }

  async function advanceKds(orderId: string, nextStatus: string) {
    const res = await fetch(`/api/orders/${orderId}/kds`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kdsStatus: nextStatus }),
    });
    if (res.ok) await loadBootstrap();
  }

  const visibleProducts = useMemo(() => {
    return products.filter(
      (p) => selectedCat === "ALL" || p.categoryId === selectedCat
    );
  }, [products, selectedCat]);

  if (!user) {
    return (
      <div
        dir={rtl ? "rtl" : "ltr"}
        className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950"
      >
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white">
              <Flame className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold">
              {est?.name ?? "Smash & Tacos Express"}
            </h1>
            <p className="text-xs text-slate-500">Code PIN à 4 chiffres</p>
          </div>
          {pinError && (
            <p className="mb-3 rounded-lg bg-red-50 p-2 text-center text-xs font-semibold text-red-700">
              {pinError}
            </p>
          )}
          <input
            type="password"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setPinInput(v);
              if (v.length === 4) void loginWithPin(v);
            }}
            placeholder="••••"
            className="mb-4 h-12 w-full rounded-xl border border-slate-300 text-center text-2xl font-bold tracking-widest dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void loginWithPin("1234")}
              className="rounded-xl bg-red-50 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100 dark:bg-red-950 dark:text-red-300"
            >
              Rami · 1234
            </button>
            <button
              type="button"
              onClick={() => void loginWithPin("0000")}
              className="rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              Ines · 0000
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 font-bold text-white">
            F
          </div>
          <div>
            <p className="text-sm font-bold">{est?.name}</p>
            <p className="text-xs text-slate-500">{user.name}</p>
          </div>

          <nav className="ms-2 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab("POS")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "POS"
                  ? "bg-white text-red-600 shadow dark:bg-slate-900"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Comptoir
            </button>
            <button
              type="button"
              onClick={() => setTab("KDS")}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "KDS"
                  ? "bg-white text-red-600 shadow dark:bg-slate-900"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5" />
              Cuisine ({kdsOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("DASHBOARD")}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "DASHBOARD"
                  ? "bg-white text-red-600 shadow dark:bg-slate-900"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Stats
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRtl((r) => !r)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold dark:border-slate-700"
          >
            {rtl ? "FR" : "عربي RTL"}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={() => setUser(null)}
            className="rounded-lg border border-slate-200 p-1.5 dark:border-slate-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {tab === "KDS" && (
        <main className="mx-auto w-full max-w-7xl p-4">
          <h2 className="mb-4 text-lg font-bold">
            Écran Cuisine & Numéros d&apos;appel
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                { key: "TO_PREPARE", title: "À préparer", next: "PREPARING", btn: "Préparer" },
                { key: "PREPARING", title: "En cours", next: "READY", btn: "Prêt !" },
                { key: "READY", title: "Prêt à appeler", next: "SERVED", btn: "Remis au client" },
              ] as const
            ).map((col) => {
              const list = kdsOrders.filter((o) => o.kdsStatus === col.key);
              return (
                <div
                  key={col.key}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold">{col.title}</h3>
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                      {list.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {list.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xl font-black text-red-600">
                            APPEL #{o.callNumber}
                          </span>
                          <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold dark:bg-slate-700">
                            {o.channel}
                          </span>
                        </div>
                        <ul className="mb-3 space-y-1 text-sm">
                          {o.items.map((it) => (
                            <li key={it.id}>
                              <strong>{it.quantity}x</strong>{" "}
                              {it.productNameSnapshot}
                              {it.optionsSummary && (
                                <p className="text-xs text-amber-700 dark:text-amber-400">
                                  {it.optionsSummary}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => void advanceKds(o.id, col.next)}
                          className="h-10 w-full rounded-xl bg-red-600 text-xs font-bold text-white hover:bg-red-700"
                        >
                          {col.btn}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {tab === "DASHBOARD" && dashboard && (
        <main className="mx-auto w-full max-w-6xl space-y-5 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Tableau de bord Fast-Food</h2>
            <a
              href="/api/dashboard/export"
              className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              Exporter CSV (Excel)
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Chiffre d&apos;affaires</p>
              <p className="mt-1 text-2xl font-extrabold text-red-600">
                {formatMoney(dashboard.kpis.totalRevenueMillimes)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Commandes</p>
              <p className="mt-1 text-2xl font-extrabold">
                {dashboard.kpis.totalOrders}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Panier moyen</p>
              <p className="mt-1 text-2xl font-extrabold">
                {formatMoney(dashboard.kpis.avgBasketMillimes)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Menus Combos vendus</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {dashboard.kpis.comboCount}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-bold">Top Produits & Menus</h3>
            <div className="space-y-2">
              {dashboard.topProducts.map((tp) => (
                <div
                  key={tp.name}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800"
                >
                  <span>
                    {tp.name} ({tp.qty}x)
                  </span>
                  <span className="font-bold">{formatMoney(tp.rev)}</span>
                </div>
              ))}
            </div>
          </div>
        </main>
      )}

      {tab === "POS" && (
        <main className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          <section className="p-4 lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                {(
                  [
                    { id: "COUNTER", label: "Sur place" },
                    { id: "TAKEAWAY", label: "À emporter" },
                    { id: "DELIVERY", label: "Livraison" },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      channel === ch.id
                        ? "bg-red-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat("ALL")}
                className={`h-10 shrink-0 rounded-xl px-4 text-xs font-bold ${
                  selectedCat === "ALL"
                    ? "bg-slate-900 text-white dark:bg-red-600"
                    : "border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                Tout
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  style={{
                    backgroundColor: selectedCat === cat.id ? cat.color : undefined,
                  }}
                  className={`h-10 shrink-0 rounded-xl px-4 text-xs font-bold ${
                    selectedCat === cat.id
                      ? "text-white"
                      : "border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  {rtl ? cat.nameAr : cat.nameFr}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProductTap(p)}
                  className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-start shadow-sm transition active:scale-[0.97] hover:border-red-500 dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="text-sm font-bold">
                    {rtl ? p.nameAr : p.nameFr}
                  </span>
                  <div className="mt-3 flex w-full items-center justify-between">
                    <span className="text-base font-extrabold text-red-600">
                      {formatMoney(p.priceMillimes)}
                    </span>
                    {p.isComboEligible && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Menu dispo
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </section>

          <aside className="flex flex-col justify-between border-t border-slate-200 bg-white p-4 lg:col-span-4 lg:border-s lg:border-t-0 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                <h2 className="font-bold">Commande Comptoir</h2>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="flex items-center gap-1 text-xs font-semibold text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Vider
                  </button>
                )}
              </div>

              <div className="max-h-[38vh] space-y-2 overflow-y-auto">
                {cart.map((line) => (
                  <div
                    key={line.lineId}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 text-sm dark:bg-slate-800"
                  >
                    <div>
                      <p className="font-bold">{line.name}</p>
                      {line.optionsSummary && (
                        <p className="text-xs text-slate-500">
                          {line.optionsSummary}
                        </p>
                      )}
                      <p className="text-xs font-bold text-red-600">
                        {formatMoney(line.unitPriceMillimes * line.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev
                              .map((l) =>
                                l.lineId === line.lineId
                                  ? { ...l, quantity: l.quantity - 1 }
                                  : l
                              )
                              .filter((l) => l.quantity > 0)
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-bold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((l) =>
                              l.lineId === line.lineId
                                ? { ...l, quantity: l.quantity + 1 }
                                : l
                            )
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod("CASH")}
                  className={`h-9 rounded-lg text-xs font-bold ${
                    payMethod === "CASH"
                      ? "bg-red-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800"
                  }`}
                >
                  Espèces
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("CARD_TPE")}
                  className={`h-9 rounded-lg text-xs font-bold ${
                    payMethod === "CARD_TPE"
                      ? "bg-red-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800"
                  }`}
                >
                  Carte TPE
                </button>
              </div>

              {payMethod === "CASH" && (
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={tenderedDt}
                    onChange={(e) => setTenderedDt(e.target.value)}
                    placeholder="Reçu (DT)"
                    className="h-9 w-28 rounded-lg border border-slate-300 px-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span className="font-bold text-emerald-600">
                    Rendu : {formatMoney(cashChange.changeMillimes)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-lg font-extrabold">
                <span>TOTAL TTC</span>
                <span className="text-red-600">
                  {formatMoney(totals.totalToPayMillimes)}
                </span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || (payMethod === "CASH" && !cashChange.isEnough)}
                onClick={() => void submitFastFoodOrder()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 font-bold text-white shadow hover:bg-red-700 disabled:opacity-40"
              >
                <CreditCard className="h-5 w-5" />
                Encaisser & Envoyer KDS
              </button>
            </div>
          </aside>
        </main>
      )}

      {/* Modale Menu Combo / Sauce */}
      {comboProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">{comboProduct.nameFr}</h3>
              <button
                type="button"
                onClick={() => setComboProduct(null)}
                className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsComboSelected(false)}
                className={`h-12 rounded-xl border-2 text-xs font-bold ${
                  !isComboSelected
                    ? "border-red-600 bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-200"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                Sandwich seul ({formatMoney(comboProduct.priceMillimes)})
              </button>
              <button
                type="button"
                onClick={() => setIsComboSelected(true)}
                className={`h-12 rounded-xl border-2 text-xs font-bold ${
                  isComboSelected
                    ? "border-red-600 bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-200"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                Menu Trio (+{formatMoney(comboProduct.comboUpgradeDelta)})
              </button>
            </div>

            {isComboSelected && (
              <div className="mb-4">
                <p className="mb-1.5 text-xs font-bold text-slate-500">
                  Boisson du menu
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DRINKS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDrink(d)}
                      className={`h-9 rounded-lg text-xs font-bold ${
                        selectedDrink === d
                          ? "bg-red-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-4">
              <p className="mb-1.5 text-xs font-bold text-slate-500">Sauce</p>
              <div className="flex flex-wrap gap-1.5">
                {SAUCES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSauce(s)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      selectedSauce === s
                        ? "bg-red-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="mb-4 flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={noOnion}
                onChange={(e) => setNoOnion(e.target.checked)}
              />
              Sans oignon
            </label>

            <button
              type="button"
              onClick={confirmComboProduct}
              className="h-12 w-full rounded-xl bg-red-600 font-bold text-white hover:bg-red-700"
            >
              Ajouter au ticket
            </button>
          </div>
        </div>
      )}

      {/* Modale Ticket avec Numéro d'appel */}
      {callReceipt !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div
              id="fastfood-receipt"
              className="mb-4 rounded border border-dashed border-slate-300 bg-white p-3 font-mono text-xs text-black"
            >
              <p className="text-center font-bold">{est?.name}</p>
              <p className="my-2 text-center text-2xl font-black">
                APPEL #{callReceipt}
              </p>
              <hr className="my-2 border-dashed" />
              {cart.map((c) => (
                <div key={c.lineId} className="mb-1">
                  <div className="flex justify-between">
                    <span>
                      {c.quantity}x {c.name}
                    </span>
                    <span>{formatMoney(c.unitPriceMillimes * c.quantity)}</span>
                  </div>
                  {c.optionsSummary && (
                    <p className="text-[10px] text-slate-600">
                      {c.optionsSummary}
                    </p>
                  )}
                </div>
              ))}
              <hr className="my-2 border-dashed" />
              <div className="flex justify-between font-bold">
                <span>TOTAL TTC</span>
                <span>{formatMoney(totals.totalToPayMillimes)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-10 items-center justify-center gap-1 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <Printer className="h-4 w-4" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => {
                  setCallReceipt(null);
                  setCart([]);
                  setTenderedDt("");
                }}
                className="h-10 rounded-xl bg-red-600 text-xs font-bold text-white"
              >
                Nouvelle commande
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
