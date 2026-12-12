import React, { useState, useEffect } from "react";
import {
  MapPin, Star, Clock, Navigation, Plus, Minus, X, ShoppingBag, Scissors, Check,
  Copy, MessageCircle, Trash2, ChevronRight, Users, Settings, ClipboardList,
  ArrowLeft, Wallet, TrendingUp, Banknote, UserCheck, Lock, Sparkles,
  CalendarDays, Smartphone, Store, Package, Crown, Image as ImageIcon, Info,
  Printer, CreditCard, ShieldCheck, Building2, AlertTriangle, PauseCircle, PlayCircle, RefreshCw
} from "lucide-react";

const STORAGE_KEY = "nexapp_v3_final";

/* ------------------------------ Utilitaires ------------------------------ */
const uid = () => Math.random().toString(36).slice(2, 9);
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(n || 0)) + " FCFA";
const pad = (n) => String(n).padStart(2, "0");
const toLocalStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => toLocalStr(new Date());
const dOff = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return toLocalStr(d); };
const addMonths = (dateStr, n) => { const d = new Date(dateStr + "T00:00:00"); d.setMonth(d.getMonth() + n); return toLocalStr(d); };
const niceDate = (s) => (s ? new Date(s + "T00:00:00").toLocaleDateString("fr-FR") : "—");
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

const SLOTS = [];
for (let h = 9; h <= 18; h++) SLOTS.push(pad(h) + ":00");

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/* ------------------------------ Abonnements Nexapp ------------------------------ */
const PLANS = {
  monthly: { label: "Mensuel", price: 15000, months: 1, note: "Sans engagement" },
  quarterly: { label: "Trimestriel", price: 40000, months: 3, note: "Économisez 5 000 FCFA" },
  annual: { label: "Annuel", price: 140000, months: 12, note: "Économisez 40 000 FCFA" }
};

/* ------------------------------ Planning de l'équipe ------------------------------ */
const DAY_KEYS = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
const WEEK = [
  { k: "lun", label: "Lun" }, { k: "mar", label: "Mar" }, { k: "mer", label: "Mer" },
  { k: "jeu", label: "Jeu" }, { k: "ven", label: "Ven" }, { k: "sam", label: "Sam" }, { k: "dim", label: "Dim" }
];
const SHIFTS = {
  full: { label: "Temps plein", short: "Plein", hours: "09:00-19:00", start: 9, end: 19, cls: "bg-emerald-500 text-white" },
  morning: { label: "Matin", short: "Matin", hours: "09:00-13:00", start: 9, end: 13, cls: "bg-sky-500 text-white" },
  afternoon: { label: "Après-midi", short: "Ap-midi", hours: "14:00-19:00", start: 14, end: 19, cls: "bg-amber-400 text-amber-950" },
  off: { label: "Repos", short: "Repos", hours: "", start: 0, end: 0, cls: "bg-zinc-200 text-zinc-500" }
};
const SHIFT_ORDER = ["full", "morning", "afternoon", "off"];

const defaultSchedule = () => ({ lun: "full", mar: "full", mer: "full", jeu: "full", ven: "full", sam: "full", dim: "off" });

const dayKeyOf = (dateStr) => DAY_KEYS[new Date(dateStr + "T00:00:00").getDay()];
const isAbsent = (p, dateStr) => !!p.absentDate && p.absentDate === dateStr && dateStr === todayStr();
const shiftOf = (p, dateStr) => (p.schedule && p.schedule[dayKeyOf(dateStr)]) || "off";

const providerAvailability = (p, dateStr, slot, isBusy) => {
  if (isAbsent(p, dateStr)) return { ok: false, reason: "Absent(e) aujourd'hui" };
  const shift = shiftOf(p, dateStr);
  if (shift === "off") return { ok: false, reason: "En repos ce jour" };
  const h = parseInt(slot.slice(0, 2), 10);
  const s = SHIFTS[shift];
  if (h < s.start || h >= s.end) {
    if (shift === "morning") return { ok: false, reason: `Matin uniquement (${s.hours})` };
    if (shift === "afternoon") return { ok: false, reason: `Après-midi uniquement (${s.hours})` };
    return { ok: false, reason: "Hors horaires" };
  }
  if (isBusy(p.id, dateStr, slot)) return { ok: false, reason: "Déjà réservé(e) à cette heure" };
  return { ok: true, reason: "" };
};

/* ------------------------------ Images ------------------------------ */
const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;
const PHOTOS = {
  cover: U("photo-1560066984-138dadb4c035"),
  s1: U("photo-1570172619644-dfd03ed5d881"),
  s2: U("photo-1595476108010-b4d1f102b1b1"),
  s3: U("photo-1604654894610-df63bc536371"),
  s4: U("photo-1544161515-4ab6ce6db874"),
  s5: U("photo-1522337360788-8b13dee7a37e"),
  pr1: U("photo-1571781926291-c477ebfd024b"),
  pr2: U("photo-1620916566398-39f1143ab7be"),
  pr3: U("photo-1556228720-195a672e8a03"),
  pr4: U("photo-1602874801007-bd36c3a8b3a1")
};

function SmartImg({ src, alt = "", className = "", iconSize = 22 }) {
  const [status, setStatus] = useState("loading");
  useEffect(() => { setStatus(src ? "loading" : "error"); }, [src]);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-zinc-200 via-zinc-100 to-emerald-100 ${className}`}>
      {status !== "loaded" && (
        <div className={`absolute inset-0 flex items-center justify-center text-zinc-400 ${status === "loading" ? "animate-pulse" : ""}`}>
          <ImageIcon size={iconSize} />
        </div>
      )}
      {src && status !== "error" && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

/* ------------------------------ Données par défaut ------------------------------ */
const seedOrders = () => [
  {
    id: "CMD-1001", customer: "Nadège M.", date: dOff(0), mode: "mobile", status: "Confirmé", paid: 15000, reviewed: false,
    services: [{ id: "s1", name: "Soin visage éclat", price: 25000, slot: "10:00", date: dOff(0), providerId: "p1", providerName: "Ornella" }],
    products: [{ id: "pr1", name: "Huile de karité pure", qty: 1, price: 8500 }], total: 33500
  },
  {
    id: "CMD-1002", customer: "Chantal O.", date: dOff(0), mode: "place", status: "En attente", paid: 0, reviewed: false,
    services: [{ id: "s3", name: "Pose de vernis semi-permanent", price: 12000, slot: "14:00", date: dOff(0), providerId: "p3", providerName: "Estelle" }],
    products: [], total: 12000
  },
  {
    id: "CMD-1003", customer: "Prisca A.", date: dOff(2), mode: "mobile", status: "Terminé", paid: 20000, reviewed: true,
    services: [{ id: "s2", name: "Tresses africaines", price: 40000, slot: "09:00", date: dOff(2), providerId: "p2", providerName: "Judith" }],
    products: [], total: 40000
  },
  {
    id: "CMD-1004", customer: "Ingrid B.", date: dOff(5), mode: "place", status: "Livré", paid: 0, reviewed: false,
    services: [], products: [{ id: "pr2", name: "Sérum éclat vitamine C", qty: 2, price: 18000 }], total: 36000
  },
  {
    id: "CMD-1005", customer: "Merveille K.", date: dOff(12), mode: "mobile", status: "Terminé", paid: 30000, reviewed: true,
    services: [{ id: "s4", name: "Massage relaxant 60 min", price: 30000, slot: "16:00", date: dOff(12), providerId: "p1", providerName: "Ornella" }],
    products: [], total: 30000
  },
  {
    id: "CMD-1006", customer: "Sandrine E.", date: dOff(40), mode: "place", status: "Terminé", paid: 0, reviewed: true,
    services: [{ id: "s2", name: "Tresses africaines", price: 40000, slot: "11:00", date: dOff(40), providerId: "p2", providerName: "Judith" }],
    products: [], total: 40000
  }
];

const defaultData = () => ({
  config: {
    activity: "both",
    name: "Institut & Concept Store Élégance",
    quartier: "Quartier Louis",
    address: "Boulevard de l'Indépendance, face à la pharmacie Louis, Libreville",
    gps: "https://maps.google.com/?q=0.3924,9.4536",
    whatsapp: "24174000000",
    momo: "074 00 00 00",
    cover: PHOTOS.cover,
    rating: 4.9,
    hours: {
      lundi: { open: "09:00", close: "18:00", closed: false },
      mardi: { open: "09:00", close: "18:00", closed: false },
      mercredi: { open: "09:00", close: "18:00", closed: false },
      jeudi: { open: "09:00", close: "18:00", closed: false },
      vendredi: { open: "09:00", close: "18:00", closed: false },
      samedi: { open: "09:00", close: "17:00", closed: false },
      dimanche: { open: "09:00", close: "13:00", closed: true }
    }
  },
  providers: [
    { id: "p1", name: "Ornella", absentDate: null, schedule: { lun: "full", mar: "full", mer: "full", jeu: "full", ven: "full", sam: "morning", dim: "off" } },
    { id: "p2", name: "Judith", absentDate: null, schedule: { lun: "full", mar: "full", mer: "afternoon", jeu: "full", ven: "full", sam: "full", dim: "off" } },
    { id: "p3", name: "Estelle", absentDate: null, schedule: { lun: "afternoon", mar: "afternoon", mer: "full", jeu: "morning", ven: "afternoon", sam: "full", dim: "off" } }
  ],
  services: [
    { id: "s1", name: "Soin visage éclat", duration: "1h", price: 25000, photo: PHOTOS.s1, providerIds: ["p1", "p3"] },
    { id: "s2", name: "Tresses africaines", duration: "3h", price: 40000, photo: PHOTOS.s2, providerIds: ["p2"] },
    { id: "s3", name: "Pose de vernis semi-permanent", duration: "45 min", price: 12000, photo: PHOTOS.s3, providerIds: ["p3", "p1"] },
    { id: "s4", name: "Massage relaxant 60 min", duration: "1h", price: 30000, photo: PHOTOS.s4, providerIds: ["p1"] },
    { id: "s5", name: "Brushing & coiffure", duration: "1h", price: 15000, photo: PHOTOS.s5, providerIds: ["p2", "p3"] }
  ],
  products: [
    { id: "pr1", name: "Huile de karité pure", stock: 14, price: 8500, photo: PHOTOS.pr1, description: "Karité brut, hydratation intense visage et corps." },
    { id: "pr2", name: "Sérum éclat vitamine C", stock: 8, price: 18000, photo: PHOTOS.pr2, description: "Illumine et uniformise le teint." },
    { id: "pr3", name: "Savon noir africain", stock: 25, price: 3500, photo: PHOTOS.pr3, description: "" },
    { id: "pr4", name: "Bougie parfumée vanille", stock: 3, price: 9000, photo: PHOTOS.pr4, description: "Ambiance spa à la maison." }
  ],
  orders: seedOrders(),
  reviews: [
    { id: "r1", providerId: "p2", customer: "Prisca A.", rating: 5, comment: "Tresses magnifiques, très professionnelle.", date: dOff(2) },
    { id: "r2", providerId: "p1", customer: "Merveille K.", rating: 5, comment: "Massage divin, je reviens !", date: dOff(11) },
    { id: "r3", providerId: "p2", customer: "Sandrine E.", rating: 4, comment: "Très bon résultat, un peu d'attente.", date: dOff(39) },
    { id: "r4", providerId: "p3", customer: "Cynthia L.", rating: 5, comment: "Vernis impeccable et tenue parfaite.", date: dOff(6) },
    { id: "r5", providerId: "p1", customer: "Estelle N.", rating: 5, comment: "Soin du visage top, peau éclatante.", date: dOff(9) }
  ],
  merchants: [
    { id: "m1", name: "Institut & Concept Store Élégance", quartier: "Quartier Louis", contact: "074 00 00 00", plan: "quarterly", payStatus: "Payé", status: "Actif", paidUntil: addMonths(dOff(20), 3), payments: [{ id: "pay1", plan: "quarterly", amount: 40000, date: dOff(20), method: "Airtel Money (SingPay)" }] },
    { id: "m2", name: "Salon Prestige Coiffure", quartier: "Akébé", contact: "066 11 22 33", plan: "monthly", payStatus: "Payé", status: "Actif", paidUntil: addMonths(dOff(5), 1), payments: [{ id: "pay2", plan: "monthly", amount: 15000, date: dOff(5), method: "Moov Money (SingPay)" }] },
    { id: "m3", name: "Boutique Mama Africa", quartier: "Nzeng-Ayong", contact: "077 44 55 66", plan: "monthly", payStatus: "En attente", status: "Actif", paidUntil: addMonths(dOff(40), 1), payments: [{ id: "pay3", plan: "monthly", amount: 15000, date: dOff(40), method: "Airtel Money (SingPay)" }] }
  ]
});

const loadData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.config && p.services && p.merchants && p.reviews) return p;
    }
  } catch (e) {}
  return defaultData();
};

/* ------------------------------ Fonctions métier ------------------------------ */
const isOpenNow = (config) => {
  const now = new Date();
  const h = config.hours[DAYS[now.getDay()]];
  if (!h || h.closed) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = h.open.split(":").map(Number);
  const [ch, cm] = h.close.split(":").map(Number);
  return cur >= oh * 60 + om && cur < ch * 60 + cm;
};

const hoursSummary = (config) => {
  const h = config.hours[DAYS[new Date().getDay()]];
  if (!h || h.closed) return "Fermé aujourd'hui";
  return `Aujourd'hui ${h.open} – ${h.close}`;
};

const inPeriod = (dateStr, period) => {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "today") return d.getTime() === t0.getTime();
  if (period === "week") {
    const day = (t0.getDay() + 6) % 7;
    const start = new Date(t0);
    start.setDate(t0.getDate() - day);
    return d >= start && d <= t0;
  }
  if (period === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (period === "year") return d.getFullYear() === now.getFullYear();
  return true;
};

const PERIODS = [["today", "Aujourd'hui"], ["week", "Cette semaine"], ["month", "Ce mois"], ["year", "Cette année"]];
const periodLabel = (k) => (PERIODS.find((p) => p[0] === k) || [])[1] || "";

const computeStats = (data, period) => {
  const orders = data.orders.filter((o) => inPeriod(o.date, period) && o.status !== "En attente");
  const revenue = orders.reduce((a, o) => a + o.total, 0);
  const deposits = data.orders.filter((o) => inPeriod(o.date, period)).reduce((a, o) => a + (o.paid || 0), 0);
  const clients = new Set(orders.map((o) => o.customer.toLowerCase())).size;
  const byProvider = {};
  orders.forEach((o) =>
    o.services.forEach((s) => {
      byProvider[s.providerId] = byProvider[s.providerId] || { name: s.providerName, amount: 0, count: 0 };
      byProvider[s.providerId].amount += s.price;
      byProvider[s.providerId].count += 1;
    })
  );
  const ranking = Object.entries(byProvider).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.amount - a.amount);
  return { orders, revenue, deposits, clients, ranking };
};

const statusStyle = {
  "En attente": "bg-amber-100 text-amber-700",
  "Confirmé": "bg-sky-100 text-sky-700",
  "Terminé": "bg-emerald-100 text-emerald-700",
  "Livré": "bg-emerald-100 text-emerald-700"
};

/* ------------------------------ Styles d'impression A4 ------------------------------ */
const PRINT_CSS = `
.print-root{display:none}
@media print{
  @page{size:A4;margin:14mm}
  html,body{background:#fff !important}
  .app-screen{display:none !important}
  .print-root{display:block !important;color:#111;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:12px;line-height:1.45}
  .print-root h1{font-size:20px;margin:0 0 2px}
  .print-root h2{font-size:15px;margin:16px 0 6px;border-bottom:2px solid #111;padding-bottom:3px}
  .print-root h3{font-size:13px;margin:12px 0 4px}
  .print-root p{margin:2px 0}
  .print-root table{width:100%;border-collapse:collapse;margin:6px 0 10px}
  .print-root tr{page-break-inside:avoid}
  .print-root th,.print-root td{border:1px solid #888;padding:4px 6px;text-align:left;font-size:11px;vertical-align:top}
  .print-root th{background:#eee}
  .print-root .kpi{display:flex;gap:8px;margin:8px 0}
  .print-root .kpi div{flex:1;border:1px solid #888;padding:6px 8px}
  .print-root .kpi b{display:block;font-size:14px}
  .print-root .muted{color:#555}
  .print-root .block{page-break-inside:avoid;margin-bottom:10px}
}
`;

const PRIVATE_PINS = { "1111": "manager", "9999": "owner", "0000": "admin" };

/* ======================================================================== */
/*                                   APP                                    */
/* ======================================================================== */
export default function App() {
  const [data, setData] = useState(loadData);
  const [view, setView] = useState("client"); // client | manager | owner | admin
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [cart, setCart] = useState({ services: [], products: [] });
  const [drawerService, setDrawerService] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [printJob, setPrintJob] = useState(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }, [data]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!printJob) return;
    const t = setTimeout(() => window.print(), 200);
    return () => clearTimeout(t);
  }, [printJob]);

  const { config } = data;
  const shopMerchant = data.merchants.find((m) => m.id === "m1");
  const suspended = !!shopMerchant && shopMerchant.status === "Suspendu";
  const showServices = config.activity === "services" || config.activity === "both";
  const showShop = config.activity === "shop" || config.activity === "both";

  const updateData = (patch) => setData((d) => ({ ...d, ...patch }));
  const updateMerchant = (id, fn) => setData((d) => ({ ...d, merchants: d.merchants.map((m) => (m.id === id ? fn(m) : m)) }));
  const requestPrint = (type, period) => setPrintJob({ type, period, stamp: Date.now() });

  const submitPin = (value) => {
    const target = PRIVATE_PINS[value];
    if (target) { setView(target); setPinOpen(false); setPin(""); setPinError(false); }
    else { setPinError(true); setTimeout(() => { setPin(""); setPinError(false); }, 600); }
  };

  const pressKey = (k) => {
    if (k === "del") { setPin((p) => p.slice(0, -1)); return; }
    if (pin.length >= 4) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 4) setTimeout(() => submitPin(next), 150);
  };

  const closePin = () => { setPinOpen(false); setPin(""); setPinError(false); };

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div className="app-screen bg-zinc-950 min-h-screen font-sans antialiased" style={{ touchAction: "manipulation" }}>
        <div className="max-w-[430px] mx-auto min-h-screen bg-white shadow-2xl relative overflow-x-hidden">
          {view === "client" && (
            <ClientSpace
              data={data} updateData={updateData} cart={cart} setCart={setCart}
              suspended={suspended} showServices={showServices} showShop={showShop}
              drawerService={drawerService} setDrawerService={setDrawerService}
              cartOpen={cartOpen} setCartOpen={setCartOpen}
              onSecretTap={() => setPinOpen(true)} setToast={setToast}
            />
          )}
          {view === "manager" && (
            <ManagerSpace data={data} updateData={updateData} onBack={() => setView("client")} setToast={setToast} />
          )}
          {view === "owner" && (
            <OwnerSpace
              data={data} merchant={shopMerchant} onBack={() => setView("client")}
              onManager={() => setView("manager")} requestPrint={requestPrint}
              updateMerchant={updateMerchant} setToast={setToast}
            />
          )}
          {view === "admin" && (
            <AdminSpace data={data} updateData={updateData} updateMerchant={updateMerchant} onBack={() => setView("client")} setToast={setToast} />
          )}

          {pinOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-[430px] px-6">
                <div className="bg-white rounded-3xl p-6 shadow-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <div className="w-11 h-11 rounded-2xl bg-zinc-900 text-white flex items-center justify-center"><Lock size={20} /></div>
                    <button onClick={closePin} className="p-2 -m-2 text-zinc-400"><X size={20} /></button>
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-900">Accès privé</h3>
                  <p className="text-sm text-zinc-500 mb-5">Saisissez votre code PIN à 4 chiffres</p>
                  <div className={`flex justify-center gap-3 mb-6 ${pinError ? "animate-pulse" : ""}`}>
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-xl ${
                        pinError ? "border-red-400 bg-red-50" : pin.length > i ? "border-zinc-900 bg-zinc-50" : "border-zinc-200"
                      }`}>
                        {pin.length > i ? "•" : ""}
                      </div>
                    ))}
                  </div>
                  {pinError && <p className="text-center text-sm text-red-500 -mt-3 mb-3">Code incorrect</p>}
                  <div className="grid grid-cols-3 gap-2">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
                      <button key={k} onClick={() => pressKey(k)} className="h-14 rounded-2xl bg-zinc-100 active:bg-zinc-200 text-xl font-medium text-zinc-900 select-none">{k}</button>
                    ))}
                    <div />
                    <button onClick={() => pressKey("0")} className="h-14 rounded-2xl bg-zinc-100 active:bg-zinc-200 text-xl font-medium text-zinc-900 select-none">0</button>
                    <button onClick={() => pressKey("del")} className="h-14 rounded-2xl bg-zinc-100 active:bg-zinc-200 flex items-center justify-center text-zinc-600"><ArrowLeft size={20} /></button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {toast && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] bg-zinc-900 text-white text-sm px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 max-w-[90vw]">
              <Check size={14} className="text-emerald-400 shrink-0" /> <span>{toast}</span>
            </div>
          )}
        </div>
      </div>

      <div className="print-root">{printJob && <PrintReport job={printJob} data={data} />}</div>
    </>
  );
}

/* ======================================================================== */
/*                                  CLIENT                                  */
/* ======================================================================== */
function PrivateFooter({ onSecretTap }) {
  return (
    <footer className="mt-12 pb-6 text-center">
      <p className="text-xs text-zinc-400 select-none">
        Propulsé par{" "}
        <button type="button" onClick={onSecretTap} style={{ touchAction: "manipulation" }} className="font-semibold text-zinc-500 px-1.5 py-2 -my-2 bg-transparent outline-none">Nexapp</button>
        {" "}© 2026
      </p>
    </footer>
  );
}

function ClientSpace({ data, updateData, cart, setCart, suspended, showServices, showShop, drawerService, setDrawerService, cartOpen, setCartOpen, onSecretTap, setToast }) {
  const { config, services, products } = data;
  const open = isOpenNow(config);
  const cartCount = cart.services.length + cart.products.reduce((a, p) => a + p.qty, 0);
  const cartTotal =
    cart.services.reduce((a, s) => a + s.price, 0) +
    cart.products.reduce((a, p) => a + p.price * p.qty, 0);
  const [tab, setTab] = useState(showServices ? "services" : "shop");

  useEffect(() => {
    if (showServices && !showShop) setTab("services");
    else if (showShop && !showServices) setTab("shop");
  }, [showServices, showShop]);

  if (suspended) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
          <div className="w-20 h-20 rounded-3xl bg-zinc-100 text-zinc-500 flex items-center justify-center mb-6">
            <PauseCircle size={38} />
          </div>
          <h1 className="text-xl font-bold text-zinc-900">Boutique temporairement indisponible</h1>
          <p className="text-sm text-zinc-500 mt-3 leading-relaxed">
            {config.name} n'accepte pas de réservations ni de commandes pour le moment. Merci de votre compréhension et à très bientôt.
          </p>
          <div className="mt-6 w-12 h-1 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" />
        </div>
        <PrivateFooter onSecretTap={onSecretTap} />
      </div>
    );
  }

  const addProduct = (p) => {
    const inCart = cart.products.find((x) => x.id === p.id);
    const qty = inCart ? inCart.qty : 0;
    if (qty >= p.stock) { setToast("Stock maximum atteint"); return; }
    setCart((c) => ({
      ...c,
      products: inCart
        ? c.products.map((x) => (x.id === p.id ? { ...x, qty: x.qty + 1 } : x))
        : [...c.products, { id: p.id, name: p.name, price: p.price, qty: 1, photo: p.photo }]
    }));
    setToast("Ajouté au panier");
  };

  return (
    <div className="pb-28">
      <div className="relative">
        <SmartImg src={config.cover} className="h-64 w-full" iconSize={36} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
        <div className="absolute top-4 left-4">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md ${open ? "bg-emerald-500/90 text-white" : "bg-zinc-900/80 text-zinc-100"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${open ? "bg-white animate-pulse" : "bg-zinc-400"}`} />
            {open ? "Ouvert" : "Fermé"}
          </span>
        </div>
      </div>

      <div className="px-5 -mt-12 relative">
        <div className="bg-white rounded-3xl shadow-xl shadow-zinc-200/70 border border-zinc-100 p-5">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">{config.name}</h1>
            <div className="flex items-center gap-1 bg-amber-50 text-amber-600 px-2.5 py-1 rounded-full text-sm font-semibold shrink-0">
              <Star size={14} className="fill-amber-500 text-amber-500" /> {config.rating}
            </div>
          </div>
          <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1"><Clock size={12} /> {hoursSummary(config)}</p>

          <div className="mt-4 rounded-2xl bg-zinc-50 border border-zinc-100 p-4">
            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><MapPin size={18} /></div>
              <div className="min-w-0">
                <p className="font-semibold text-zinc-900 text-sm">{config.quartier}, Libreville</p>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{config.address}</p>
              </div>
            </div>
            <a href={config.gps} target="_blank" rel="noreferrer" className="mt-3 w-full flex items-center justify-center gap-2 bg-zinc-900 text-white text-sm font-medium py-2.5 rounded-xl active:scale-[0.98] transition">
              <Navigation size={15} /> Itinéraire GPS
            </a>
          </div>
        </div>
      </div>

      {showServices && showShop && (
        <div className="px-5 mt-6">
          <div className="grid grid-cols-2 bg-zinc-100 p-1 rounded-2xl">
            {[["services", "Prestations", Scissors], ["shop", "Boutique", ShoppingBag]].map(([k, label, Icon]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition ${tab === k ? "bg-white shadow text-zinc-900" : "text-zinc-500"}`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {showServices && tab === "services" && (
        <section className="px-5 mt-6">
          <h2 className="text-lg font-bold text-zinc-900 mb-3">Nos prestations</h2>
          <div className="space-y-3">
            {services.map((s) => (
              <button key={s.id} onClick={() => setDrawerService(s)} className="w-full flex gap-3 text-left bg-white border border-zinc-100 rounded-2xl p-3 shadow-sm active:scale-[0.99] transition">
                <SmartImg src={s.photo} alt={s.name} className="w-20 h-20 shrink-0 rounded-2xl" />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <p className="font-semibold text-zinc-900 text-sm leading-tight">{s.name}</p>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1"><Clock size={11} /> {s.duration}</p>
                  </div>
                  <p className="text-sm font-bold text-emerald-600">{fmt(s.price)}</p>
                </div>
                <div className="self-center w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center shrink-0"><Plus size={16} /></div>
              </button>
            ))}
            {services.length === 0 && <p className="text-sm text-zinc-400 text-center py-6">Aucune prestation disponible.</p>}
          </div>
        </section>
      )}

      {showShop && tab === "shop" && (
        <section className="px-5 mt-6">
          <h2 className="text-lg font-bold text-zinc-900 mb-3">La boutique</h2>
          <div className="space-y-3">
            {products.map((p) => {
              const inCart = cart.products.find((x) => x.id === p.id);
              const left = p.stock - (inCart ? inCart.qty : 0);
              return (
                <div key={p.id} className="flex gap-3 bg-white border border-zinc-100 rounded-2xl p-3 shadow-sm">
                  <SmartImg src={p.photo} alt={p.name} className="w-20 h-20 shrink-0 rounded-2xl" />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="font-semibold text-zinc-900 text-sm leading-tight">{p.name}</p>
                      {p.description && <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">{p.description}</p>}
                      <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${p.stock <= 0 ? "bg-red-100 text-red-600" : p.stock <= 5 ? "bg-amber-100 text-amber-700" : "bg-zinc-100 text-zinc-600"}`}>
                        {p.stock <= 0 ? "Épuisé" : `${left} restant${left > 1 ? "s" : ""}`}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-emerald-600">{fmt(p.price)}</p>
                  </div>
                  <button disabled={left <= 0} onClick={() => addProduct(p)} className="self-center w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center shrink-0 disabled:opacity-30 active:scale-90 transition">
                    <Plus size={16} />
                  </button>
                </div>
              );
            })}
            {products.length === 0 && <p className="text-sm text-zinc-400 text-center py-6">Aucun article en boutique.</p>}
          </div>
        </section>
      )}

      <PrivateFooter onSecretTap={onSecretTap} />

      {cartCount > 0 && !cartOpen && !drawerService && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4 pointer-events-none">
          <div className="max-w-[430px] mx-auto pointer-events-auto">
            <button onClick={() => setCartOpen(true)} className="w-full bg-zinc-900 text-white rounded-2xl px-5 py-4 flex items-center justify-between shadow-2xl active:scale-[0.99] transition">
              <span className="flex items-center gap-3">
                <span className="relative">
                  <ShoppingBag size={20} />
                  <span className="absolute -top-2 -right-2 bg-emerald-500 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">{cartCount}</span>
                </span>
                <span className="text-sm font-medium">Voir mon panier</span>
              </span>
              <span className="text-sm font-bold">{fmt(cartTotal)}</span>
            </button>
          </div>
        </div>
      )}

      {drawerService && (
        <BookingDrawer
          service={drawerService} data={data} cart={cart}
          onClose={() => setDrawerService(null)}
          onAdd={(item) => {
            setCart((c) => ({ ...c, services: [...c.services, item] }));
            setDrawerService(null);
            setToast("Prestation ajoutée");
          }}
        />
      )}

      {cartOpen && (
        <CartDrawer data={data} updateData={updateData} cart={cart} setCart={setCart} total={cartTotal} onClose={() => setCartOpen(false)} setToast={setToast} />
      )}
    </div>
  );
}

function BookingDrawer({ service, data, onClose, onAdd, cart }) {
  const [date, setDate] = useState(todayStr());
  const [slot, setSlot] = useState("");
  const [providerId, setProviderId] = useState("");

  const isBusy = (pid, d, s) =>
    data.orders.some((o) => o.services.some((x) => x.providerId === pid && x.date === d && x.slot === s)) ||
    cart.services.some((x) => x.providerId === pid && x.date === d && x.slot === s);

  // 1) qualifié pour la prestation
  const qualified = data.providers.filter((p) => service.providerIds.includes(p.id));
  // 2) absence du jour  3) planning (repos / matin / après-midi)  4) créneau déjà pris
  const evaluate = (s) => qualified.map((p) => ({ provider: p, ...providerAvailability(p, date, s, isBusy) }));
  const slotHasProvider = (s) => evaluate(s).some((e) => e.ok);

  const isPastSlot = (s) => {
    if (date !== todayStr()) return false;
    const now = new Date();
    return parseInt(s.slice(0, 2), 10) * 60 <= now.getHours() * 60 + now.getMinutes();
  };

  const results = slot ? evaluate(slot) : [];
  const available = results.filter((e) => e.ok);
  const unavailable = results.filter((e) => !e.ok);
  const noOneWorks = qualified.length > 0 && qualified.every((p) => isAbsent(p, date) || shiftOf(p, date) === "off");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto p-5 pb-8">
        <div className="w-10 h-1 bg-zinc-200 rounded-full mx-auto mb-4" />
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-bold text-zinc-900">{service.name}</h3>
            <p className="text-sm text-zinc-500">{service.duration} · <span className="text-emerald-600 font-semibold">{fmt(service.price)}</span></p>
          </div>
          <button onClick={onClose} className="p-2 -m-2 text-zinc-400"><X size={20} /></button>
        </div>

        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5 mb-2"><CalendarDays size={13} /> Date</label>
        <input type="date" min={todayStr()} value={date} onChange={(e) => { setDate(e.target.value || todayStr()); setSlot(""); setProviderId(""); }}
          className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-base bg-zinc-50 outline-none focus:border-zinc-900" />

        {noOneWorks && (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2.5 flex gap-2 items-start">
            <Info size={14} className="shrink-0 mt-0.5" /> Aucun prestataire qualifié n'est disponible ce jour-là. Choisissez une autre date.
          </p>
        )}

        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5 mt-5 mb-2"><Clock size={13} /> Créneau</label>
        <div className="grid grid-cols-4 gap-2">
          {SLOTS.map((s) => {
            const disabled = isPastSlot(s) || !slotHasProvider(s);
            return (
              <button key={s} disabled={disabled} onClick={() => { setSlot(s); setProviderId(""); }}
                className={`py-2.5 rounded-xl text-sm font-medium border transition ${
                  slot === s ? "bg-zinc-900 text-white border-zinc-900" : disabled ? "bg-zinc-50 text-zinc-300 border-zinc-100 line-through" : "bg-white text-zinc-800 border-zinc-200 active:bg-zinc-100"
                }`}>
                {s}
              </button>
            );
          })}
        </div>

        {slot && (
          <>
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide flex items-center gap-1.5 mt-5 mb-2"><Users size={13} /> Prestataire disponible</label>
            {available.length === 0 ? (
              <p className="text-sm text-zinc-400">Aucun prestataire disponible sur ce créneau.</p>
            ) : (
              <div className="space-y-2">
                {available.map(({ provider: p }) => {
                  const sh = SHIFTS[shiftOf(p, date)];
                  return (
                    <button key={p.id} onClick={() => setProviderId(p.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${providerId === p.id ? "border-zinc-900 bg-zinc-50" : "border-zinc-200"}`}>
                      <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">{p.name[0]}</div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-zinc-900">{p.name}</p>
                        <p className="text-[11px] text-zinc-400">{sh.label} · {sh.hours}</p>
                      </div>
                      {providerId === p.id && <Check size={18} className="text-emerald-600" />}
                    </button>
                  );
                })}
              </div>
            )}

            {unavailable.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">Non disponibles sur ce créneau</p>
                {unavailable.map(({ provider: p, reason }) => (
                  <div key={p.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-zinc-50 opacity-70">
                    <div className="w-7 h-7 rounded-full bg-zinc-200 text-zinc-500 flex items-center justify-center font-bold text-xs">{p.name[0]}</div>
                    <span className="text-sm text-zinc-500 flex-1">{p.name}</span>
                    <span className="text-[11px] font-medium text-zinc-500 bg-white border border-zinc-200 px-2 py-0.5 rounded-full">{reason}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <button
          disabled={!slot || !providerId}
          onClick={() => {
            const p = data.providers.find((x) => x.id === providerId);
            onAdd({ cartId: uid(), id: service.id, name: service.name, price: service.price, duration: service.duration, date, slot, providerId, providerName: p.name });
          }}
          className="mt-6 w-full bg-zinc-900 text-white py-4 rounded-2xl font-semibold disabled:opacity-30 active:scale-[0.99] transition">
          Ajouter au panier
        </button>
      </div>
    </div>
  );
}

function CartDrawer({ data, updateData, cart, setCart, total, onClose, setToast }) {
  const { config } = data;
  const [name, setName] = useState("");
  const [mode, setMode] = useState("mobile");
  const [copied, setCopied] = useState(false);

  const copyMomo = async () => {
    try { await navigator.clipboard.writeText(config.momo); } catch (e) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const changeQty = (id, delta) => {
    const prod = data.products.find((p) => p.id === id);
    setCart((c) => ({
      ...c,
      products: c.products
        .map((x) => (x.id === id ? { ...x, qty: Math.min(Math.max(x.qty + delta, 0), prod ? prod.stock : 99) } : x))
        .filter((x) => x.qty > 0)
    }));
  };

  const removeService = (cartId) => setCart((c) => ({ ...c, services: c.services.filter((s) => s.cartId !== cartId) }));
  const empty = cart.services.length === 0 && cart.products.length === 0;

  const checkout = () => {
    if (!name.trim()) { setToast("Indiquez votre prénom"); return; }
    const order = {
      id: "CMD-" + Math.floor(1000 + Math.random() * 9000),
      customer: name.trim(),
      date: todayStr(),
      mode,
      status: "En attente",
      paid: mode === "mobile" ? Math.round(total * 0.5) : 0,
      reviewed: false,
      services: cart.services.map(({ cartId, ...rest }) => rest),
      products: cart.products.map((p) => ({ id: p.id, name: p.name, qty: p.qty, price: p.price })),
      total
    };
    const newProducts = data.products.map((p) => {
      const inCart = cart.products.find((x) => x.id === p.id);
      return inCart ? { ...p, stock: Math.max(0, p.stock - inCart.qty) } : p;
    });
    updateData({ orders: [order, ...data.orders], products: newProducts });

    let msg = `*Nouvelle commande ${order.id}*%0A👤 ${encodeURIComponent(name.trim())}%0A`;
    order.services.forEach((s) => {
      msg += `%0A✂️ ${encodeURIComponent(s.name)} — ${s.date} à ${s.slot} avec ${encodeURIComponent(s.providerName)} (${encodeURIComponent(fmt(s.price))})`;
    });
    order.products.forEach((p) => {
      msg += `%0A🛍️ ${p.qty} x ${encodeURIComponent(p.name)} (${encodeURIComponent(fmt(p.price * p.qty))})`;
    });
    msg += `%0A%0A💰 Total : ${encodeURIComponent(fmt(total))}`;
    msg += `%0A💳 ${mode === "mobile" ? "Avance Mobile Money" : "Paiement sur place / livraison"}`;

    setCart({ services: [], products: [] });
    onClose();
    setToast("Commande enregistrée");
    window.open(`https://wa.me/${config.whatsapp}?text=${msg}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl max-h-[92vh] overflow-y-auto p-5 pb-8">
        <div className="w-10 h-1 bg-zinc-200 rounded-full mx-auto mb-4" />
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-zinc-900">Mon panier</h3>
          <button onClick={onClose} className="p-2 -m-2 text-zinc-400"><X size={20} /></button>
        </div>

        {empty ? (
          <p className="text-center text-sm text-zinc-400 py-10">Votre panier est vide.</p>
        ) : (
          <>
            <div className="space-y-2.5">
              {cart.services.map((s) => (
                <div key={s.cartId} className="flex gap-3 items-center bg-zinc-50 rounded-2xl p-3">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-emerald-600 shrink-0"><Scissors size={18} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 leading-tight">{s.name}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{niceDate(s.date)} · {s.slot} · avec {s.providerName}</p>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">{fmt(s.price)}</p>
                  </div>
                  <button onClick={() => removeService(s.cartId)} className="p-2 text-zinc-400"><Trash2 size={16} /></button>
                </div>
              ))}
              {cart.products.map((p) => (
                <div key={p.id} className="flex gap-3 items-center bg-zinc-50 rounded-2xl p-3">
                  <SmartImg src={p.photo} alt={p.name} className="w-10 h-10 shrink-0 rounded-xl" iconSize={14} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 leading-tight">{p.name}</p>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">{fmt(p.price * p.qty)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => changeQty(p.id, -1)} className="w-7 h-7 rounded-full bg-white border border-zinc-200 flex items-center justify-center"><Minus size={13} /></button>
                    <span className="text-sm font-semibold w-4 text-center">{p.qty}</span>
                    <button onClick={() => changeQty(p.id, 1)} className="w-7 h-7 rounded-full bg-white border border-zinc-200 flex items-center justify-center"><Plus size={13} /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center mt-4 py-4 border-t border-zinc-100">
              <span className="text-sm text-zinc-500">Total</span>
              <span className="text-xl font-bold text-zinc-900">{fmt(total)}</span>
            </div>

            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Sarah"
              className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-base bg-zinc-50 outline-none focus:border-zinc-900 mb-4" />

            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2">Mode de paiement</p>
            <div className="space-y-2">
              <button onClick={() => setMode("mobile")} className={`w-full text-left p-4 rounded-2xl border-2 transition ${mode === "mobile" ? "border-emerald-500 bg-emerald-50/50" : "border-zinc-200"}`}>
                <div className="flex items-center gap-3">
                  <Smartphone size={20} className="text-emerald-600" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-zinc-900">Avance Mobile Money (Airtel/Moov)</p>
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold bg-emerald-500 text-white px-2 py-0.5 rounded-full"><Sparkles size={10} /> Confirmation prioritaire</span>
                  </div>
                  {mode === "mobile" && <Check size={18} className="text-emerald-600" />}
                </div>
                {mode === "mobile" && (
                  <div className="mt-3 flex items-center justify-between bg-white rounded-xl border border-emerald-200 px-3 py-2.5">
                    <div>
                      <p className="text-[10px] text-zinc-400 uppercase">Numéro marchand</p>
                      <p className="text-sm font-bold text-zinc-900 tracking-wide">{config.momo}</p>
                    </div>
                    <span onClick={(e) => { e.stopPropagation(); copyMomo(); }} className="flex items-center gap-1.5 text-xs font-semibold bg-zinc-900 text-white px-3 py-2 rounded-lg cursor-pointer">
                      {copied ? <><Check size={13} /> Copié</> : <><Copy size={13} /> Copier</>}
                    </span>
                  </div>
                )}
              </button>
              <button onClick={() => setMode("place")} className={`w-full text-left p-4 rounded-2xl border-2 flex items-center gap-3 transition ${mode === "place" ? "border-emerald-500 bg-emerald-50/50" : "border-zinc-200"}`}>
                <Banknote size={20} className="text-zinc-600" />
                <p className="text-sm font-semibold text-zinc-900 flex-1">Paiement sur place / livraison</p>
                {mode === "place" && <Check size={18} className="text-emerald-600" />}
              </button>
            </div>

            <button onClick={checkout} className="mt-5 w-full bg-emerald-500 active:bg-emerald-600 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30">
              <MessageCircle size={18} /> Commander sur WhatsApp
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ======================================================================== */
/*                                  GÉRANT                                  */
/* ======================================================================== */
const inputCls = "w-full border border-zinc-200 rounded-xl px-3.5 py-2.5 text-base bg-white outline-none focus:border-zinc-900 placeholder:text-zinc-400";
const Field = ({ label, children }) => (
  <div>
    <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-wide mb-1">{label}</label>
    {children}
  </div>
);
const Card = ({ title, icon: Icon, children, right }) => (
  <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
    <div className="flex items-center justify-between mb-3 gap-2">
      <h3 className="font-bold text-zinc-900 text-sm flex items-center gap-2"><Icon size={16} className="text-emerald-600" /> {title}</h3>
      {right}
    </div>
    <div className="space-y-3">{children}</div>
  </div>
);
const numVal = (v) => (v === 0 || v === undefined || v === null ? "" : v);

function ManagerSpace({ data, updateData, onBack, setToast }) {
  const [tab, setTab] = useState("orders");
  return (
    <div className="min-h-screen bg-zinc-50 pb-10">
      <div className="bg-white border-b border-zinc-100 sticky top-0 z-30">
        <div className="px-4 py-3 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-medium text-zinc-700 active:text-zinc-900">
            <ArrowLeft size={16} /> Retour vue Client
          </button>
          <span className="text-xs font-semibold bg-zinc-900 text-white px-2.5 py-1 rounded-full">Gérant</span>
        </div>
        <div className="grid grid-cols-2 px-4 pb-3 gap-2">
          {[["orders", "Commandes & RDV", ClipboardList], ["settings", "Paramètres & Catalogue", Settings]].map(([k, l, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition ${tab === k ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"}`}>
              <Icon size={14} /> {l}
            </button>
          ))}
        </div>
      </div>
      {tab === "orders" ? <ManagerOrders data={data} updateData={updateData} setToast={setToast} /> : <ManagerSettings data={data} updateData={updateData} setToast={setToast} />}
    </div>
  );
}

function OrderCard({ o, data, updateData, setToast }) {
  const { orders, config } = data;
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const nextStatus = () => {
    const onlyProducts = o.products.length > 0 && o.services.length === 0;
    const flow = ["En attente", "Confirmé", onlyProducts ? "Livré" : "Terminé"];
    const i = flow.indexOf(o.status);
    return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
  };
  const n = nextStatus();
  const done = o.status === "Terminé" || o.status === "Livré";

  const advance = () => updateData({ orders: orders.map((x) => (x.id === o.id ? { ...x, status: n } : x)) });
  const satisfaction = () => {
    const txt = encodeURIComponent(`Bonjour ${o.customer}, merci pour votre visite chez ${config.name} ! 🌸 Comment s'est passée votre expérience ? Votre avis compte beaucoup pour nous (note de 1 à 5).`);
    window.open(`https://wa.me/${config.whatsapp}?text=${txt}`, "_blank");
  };
  const saveReview = () => {
    const ids = [...new Set(o.services.map((s) => s.providerId))];
    const newReviews = ids.map((pid) => ({ id: uid(), providerId: pid, customer: o.customer, rating, comment: comment.trim(), date: todayStr() }));
    updateData({
      reviews: [...newReviews, ...data.reviews],
      orders: orders.map((x) => (x.id === o.id ? { ...x, reviewed: true } : x))
    });
    setReviewOpen(false);
    setComment("");
    setToast("Avis enregistré");
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold text-zinc-900 text-sm">{o.customer}</p>
          <p className="text-[11px] text-zinc-400">{o.id} · {niceDate(o.date)}</p>
        </div>
        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusStyle[o.status]}`}>{o.status}</span>
      </div>
      <div className="mt-3 space-y-1.5">
        {o.services.map((s, i) => (
          <div key={i} className="text-xs bg-zinc-50 rounded-xl px-3 py-2">
            <p className="font-semibold text-zinc-800">✂️ {s.name}</p>
            <p className="text-zinc-500 mt-0.5">{niceDate(s.date)} · {s.slot} · Prestataire : <span className="font-medium text-zinc-700">{s.providerName}</span></p>
          </div>
        ))}
        {o.products.map((p, i) => (
          <div key={i} className="text-xs bg-zinc-50 rounded-xl px-3 py-2 text-zinc-700">🛍️ {p.qty} × {p.name}</div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-zinc-500">{o.mode === "mobile" ? "Avance Mobile Money" : "Paiement sur place / livraison"}</span>
        <span className="font-bold text-zinc-900">{fmt(o.total)}</span>
      </div>
      <div className="mt-3 flex gap-2">
        {n && (
          <button onClick={advance} className="flex-1 bg-zinc-900 text-white text-xs font-semibold py-2.5 rounded-xl active:scale-[0.98]">Passer en « {n} »</button>
        )}
        {done && (
          <button onClick={satisfaction} className="flex-1 bg-emerald-500 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98]">
            <MessageCircle size={14} /> Relance Satisfaction WhatsApp
          </button>
        )}
      </div>
      {done && o.services.length > 0 && !o.reviewed && !reviewOpen && (
        <button onClick={() => setReviewOpen(true)} className="mt-2 w-full text-xs font-semibold text-zinc-600 bg-zinc-100 py-2.5 rounded-xl">Saisir l'avis du client</button>
      )}
      {done && o.reviewed && o.services.length > 0 && <p className="mt-2 text-[11px] text-emerald-600 font-medium flex items-center gap-1"><Check size={12} /> Avis client enregistré</p>}
      {reviewOpen && (
        <div className="mt-3 border border-zinc-200 rounded-xl p-3 space-y-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((r) => (
              <button key={r} onClick={() => setRating(r)}><Star size={24} className={r <= rating ? "fill-amber-400 text-amber-400" : "text-zinc-300"} /></button>
            ))}
          </div>
          <input className={inputCls} placeholder="Ex: Très satisfaite, accueil parfait" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => setReviewOpen(false)} className="flex-1 bg-zinc-100 text-zinc-600 text-xs font-semibold py-2.5 rounded-xl">Annuler</button>
            <button onClick={saveReview} className="flex-1 bg-zinc-900 text-white text-xs font-semibold py-2.5 rounded-xl">Enregistrer</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ManagerOrders({ data, updateData, setToast }) {
  return (
    <div className="px-4 pt-4 space-y-3">
      {data.orders.length === 0 && <p className="text-center text-sm text-zinc-400 py-10">Aucune commande pour le moment.</p>}
      {data.orders.map((o) => <OrderCard key={o.id} o={o} data={data} updateData={updateData} setToast={setToast} />)}
    </div>
  );
}

function ManagerSettings({ data, updateData, setToast }) {
  const { config, providers, services, products } = data;
  const setConfig = (patch) => updateData({ config: { ...config, ...patch } });
  const setHour = (day, patch) => setConfig({ hours: { ...config.hours, [day]: { ...config.hours[day], ...patch } } });

  const [newProvider, setNewProvider] = useState("");
  const [ns, setNs] = useState({ name: "", duration: "", price: "", photo: "", providerIds: [] });
  const [np, setNp] = useState({ name: "", stock: "", price: "", photo: "", description: "" });

  const addProvider = () => {
    if (!newProvider.trim()) return;
    updateData({ providers: [...providers, { id: "p" + uid(), name: newProvider.trim(), schedule: defaultSchedule(), absentDate: null }] });
    setNewProvider("");
  };
  const removeProvider = (id) =>
    updateData({
      providers: providers.filter((p) => p.id !== id),
      services: services.map((s) => ({ ...s, providerIds: s.providerIds.filter((x) => x !== id) }))
    });
  const updateProvider = (id, patch) => updateData({ providers: providers.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const cycleDay = (p, dayKey) => {
    const cur = (p.schedule && p.schedule[dayKey]) || "off";
    const next = SHIFT_ORDER[(SHIFT_ORDER.indexOf(cur) + 1) % SHIFT_ORDER.length];
    updateProvider(p.id, { schedule: { ...(p.schedule || defaultSchedule()), [dayKey]: next } });
  };
  const toggleAbsent = (p) => {
    const absent = isAbsent(p, todayStr());
    updateProvider(p.id, { absentDate: absent ? null : todayStr() });
    setToast(absent ? `${p.name} est de nouveau présent(e)` : `${p.name} marqué(e) absent(e) aujourd'hui`);
  };

  const addService = () => {
    if (!ns.name.trim() || !ns.price) { setToast("Nom et prix requis"); return; }
    updateData({
      services: [...services, {
        id: "s" + uid(), name: ns.name.trim(), duration: ns.duration.trim() || "1h", price: Number(ns.price),
        photo: ns.photo.trim() || PHOTOS.cover, providerIds: ns.providerIds
      }]
    });
    setNs({ name: "", duration: "", price: "", photo: "", providerIds: [] });
    setToast("Prestation ajoutée");
  };
  const updateService = (id, patch) => updateData({ services: services.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const toggleSvcProvider = (s, pid) =>
    updateService(s.id, { providerIds: s.providerIds.includes(pid) ? s.providerIds.filter((x) => x !== pid) : [...s.providerIds, pid] });

  const addProduct = () => {
    if (!np.name.trim() || np.stock === "" || !np.price || !np.photo.trim()) { setToast("Nom, stock, prix et photo requis"); return; }
    updateData({
      products: [...products, { id: "pr" + uid(), name: np.name.trim(), stock: Number(np.stock), price: Number(np.price), photo: np.photo.trim(), description: np.description.trim() }]
    });
    setNp({ name: "", stock: "", price: "", photo: "", description: "" });
    setToast("Produit ajouté");
  };
  const updateProduct = (id, patch) => updateData({ products: products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  return (
    <div className="px-4 pt-4 space-y-4">
      <Card title="Type d'activité" icon={Store}>
        <div className="grid grid-cols-1 gap-2">
          {[["services", "Services uniquement"], ["shop", "Boutique uniquement"], ["both", "Services + Boutique"]].map(([k, l]) => (
            <button key={k} onClick={() => setConfig({ activity: k })} className={`text-left px-4 py-3 rounded-xl border-2 text-sm font-medium flex items-center justify-between ${config.activity === k ? "border-emerald-500 bg-emerald-50/60 text-zinc-900" : "border-zinc-200 text-zinc-600"}`}>
              {l} {config.activity === k && <Check size={16} className="text-emerald-600" />}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Informations" icon={MapPin}>
        <Field label="Nom de la structure"><input className={inputCls} placeholder="Ex: Institut Élégance" value={config.name} onChange={(e) => setConfig({ name: e.target.value })} /></Field>
        <Field label="Quartier"><input className={inputCls} placeholder="Ex: Quartier Louis" value={config.quartier} onChange={(e) => setConfig({ quartier: e.target.value })} /></Field>
        <Field label="Adresse exacte"><input className={inputCls} placeholder="Ex: Bd de l'Indépendance, face à la pharmacie" value={config.address} onChange={(e) => setConfig({ address: e.target.value })} /></Field>
        <Field label="Lien GPS"><input className={inputCls} placeholder="Ex: https://maps.google.com/?q=0.3924,9.4536" value={config.gps} onChange={(e) => setConfig({ gps: e.target.value })} /></Field>
        <Field label="Contact WhatsApp (avec indicatif)"><input className={inputCls} placeholder="Ex: 24177123456" value={config.whatsapp} onChange={(e) => setConfig({ whatsapp: e.target.value.replace(/\D/g, "") })} /></Field>
        <Field label="Numéro Mobile Money"><input className={inputCls} placeholder="Ex: 077 12 34 56" value={config.momo} onChange={(e) => setConfig({ momo: e.target.value })} /></Field>
        <Field label="Photo de couverture (URL)"><input className={inputCls} placeholder="Ex: https://images.unsplash.com/photo-..." value={config.cover} onChange={(e) => setConfig({ cover: e.target.value })} /></Field>
      </Card>

      <Card title="Horaires d'ouverture" icon={Clock}>
        {DAYS.slice(1).concat(DAYS[0]).map((d) => {
          const h = config.hours[d];
          return (
            <div key={d} className="flex items-center gap-2">
              <span className="w-20 text-xs font-semibold capitalize text-zinc-700">{d}</span>
              <input type="time" placeholder="Ex: 09:00" disabled={h.closed} value={h.open} onChange={(e) => setHour(d, { open: e.target.value })} className={inputCls + " !py-2 disabled:opacity-40"} />
              <input type="time" placeholder="Ex: 18:00" disabled={h.closed} value={h.close} onChange={(e) => setHour(d, { close: e.target.value })} className={inputCls + " !py-2 disabled:opacity-40"} />
              <button onClick={() => setHour(d, { closed: !h.closed })} className={`text-[10px] font-bold px-2 py-2 rounded-lg shrink-0 ${h.closed ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-500"}`}>
                {h.closed ? "Fermé" : "Ouvert"}
              </button>
            </div>
          );
        })}
      </Card>

      <Card title="Équipe & plannings" icon={Users}>
        <div className="flex flex-wrap gap-1.5">
          {SHIFT_ORDER.map((k) => (
            <span key={k} className={`text-[10px] font-semibold px-2 py-1 rounded-full ${SHIFTS[k].cls}`}>{SHIFTS[k].label}{SHIFTS[k].hours ? ` ${SHIFTS[k].hours}` : ""}</span>
          ))}
        </div>
        <p className="text-[11px] text-zinc-400 -mt-1">Touchez un jour pour changer son statut.</p>

        <div className="space-y-3">
          {providers.map((p) => {
            const absent = isAbsent(p, todayStr());
            return (
              <div key={p.id} className={`rounded-2xl border p-3 ${absent ? "border-red-200 bg-red-50/40" : "border-zinc-200 bg-zinc-50/50"}`}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm flex items-center justify-center shrink-0">{p.name[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 truncate">{p.name}</p>
                    <p className={`text-[11px] font-medium ${absent ? "text-red-500" : "text-emerald-600"}`}>{absent ? "Absent(e) aujourd'hui" : "Présent(e) aujourd'hui"}</p>
                  </div>
                  <button onClick={() => toggleAbsent(p)} aria-label="Présent ou absent aujourd'hui" className={`relative w-12 h-7 rounded-full transition shrink-0 ${absent ? "bg-red-400" : "bg-emerald-500"}`}>
                    <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all ${absent ? "left-0.5" : "left-[22px]"}`} />
                  </button>
                  <button onClick={() => removeProvider(p.id)} className="text-zinc-400 p-1 shrink-0"><Trash2 size={16} /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 mt-3">
                  {WEEK.map((d) => {
                    const sh = SHIFTS[(p.schedule && p.schedule[d.k]) || "off"];
                    return (
                      <button key={d.k} onClick={() => cycleDay(p, d.k)} className="flex flex-col items-center gap-1 select-none">
                        <span className="text-[10px] font-semibold text-zinc-500">{d.label}</span>
                        <span className={`w-full py-2 rounded-lg text-[9px] font-bold leading-none text-center ${sh.cls}`}>{sh.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input className={inputCls} placeholder="Ex: Sarah Mboumba" value={newProvider} onChange={(e) => setNewProvider(e.target.value)} />
          <button onClick={addProvider} className="bg-zinc-900 text-white px-4 rounded-xl"><Plus size={18} /></button>
        </div>
      </Card>

      <Card title="Prestations" icon={Scissors}>
        {services.map((s) => (
          <div key={s.id} className="border border-zinc-200 rounded-xl p-3 space-y-2">
            <div className="flex gap-3 items-start">
              <SmartImg src={s.photo} alt={s.name} className="w-20 h-20 shrink-0 rounded-2xl" />
              <div className="flex-1 min-w-0">
                <div className="flex gap-2">
                  <input className={inputCls} placeholder="Ex: Tresses Box Braids" value={s.name} onChange={(e) => updateService(s.id, { name: e.target.value })} />
                  <button onClick={() => updateData({ services: services.filter((x) => x.id !== s.id) })} className="text-zinc-400 px-1"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className={inputCls} placeholder="Ex: 1h30" value={s.duration} onChange={(e) => updateService(s.id, { duration: e.target.value })} />
              <input type="number" className={inputCls} placeholder="Ex: 25000" value={numVal(s.price)} onChange={(e) => updateService(s.id, { price: Number(e.target.value) })} />
            </div>
            <input className={inputCls} placeholder="Ex: https://images.unsplash.com/photo-..." value={s.photo} onChange={(e) => updateService(s.id, { photo: e.target.value })} />
            <div className="flex flex-wrap gap-1.5">
              {providers.map((p) => (
                <button key={p.id} onClick={() => toggleSvcProvider(s, p.id)} className={`text-xs px-3 py-1.5 rounded-full font-medium border ${s.providerIds.includes(p.id) ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200"}`}>{p.name}</button>
              ))}
            </div>
          </div>
        ))}
        <div className="border-2 border-dashed border-zinc-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-zinc-500">Nouvelle prestation</p>
          <input className={inputCls} placeholder="Ex: Tresses Box Braids" value={ns.name} onChange={(e) => setNs({ ...ns, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={inputCls} placeholder="Ex: 1h30" value={ns.duration} onChange={(e) => setNs({ ...ns, duration: e.target.value })} />
            <input type="number" className={inputCls} placeholder="Ex: 25000" value={ns.price} onChange={(e) => setNs({ ...ns, price: e.target.value })} />
          </div>
          <input className={inputCls} placeholder="Ex: https://images.unsplash.com/photo-..." value={ns.photo} onChange={(e) => setNs({ ...ns, photo: e.target.value })} />
          <div className="flex flex-wrap gap-1.5">
            {providers.map((p) => (
              <button key={p.id} onClick={() => setNs({ ...ns, providerIds: ns.providerIds.includes(p.id) ? ns.providerIds.filter((x) => x !== p.id) : [...ns.providerIds, p.id] })}
                className={`text-xs px-3 py-1.5 rounded-full font-medium border ${ns.providerIds.includes(p.id) ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200"}`}>{p.name}</button>
            ))}
          </div>
          <button onClick={addService} className="w-full bg-zinc-900 text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"><Plus size={15} /> Ajouter la prestation</button>
        </div>
      </Card>

      <Card title="Produits Boutique" icon={Package}>
        {products.map((p) => (
          <div key={p.id} className="border border-zinc-200 rounded-xl p-3 space-y-2">
            <div className="flex gap-3 items-start">
              <SmartImg src={p.photo} alt={p.name} className="w-20 h-20 shrink-0 rounded-2xl" />
              <div className="flex-1 min-w-0">
                <div className="flex gap-2">
                  <input className={inputCls} placeholder="Ex: Sérum Capillaire Karité" value={p.name} onChange={(e) => updateProduct(p.id, { name: e.target.value })} />
                  <button onClick={() => updateData({ products: products.filter((x) => x.id !== p.id) })} className="text-zinc-400 px-1"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" className={inputCls} placeholder="Ex: 15" value={p.stock === 0 ? 0 : numVal(p.stock)} onChange={(e) => updateProduct(p.id, { stock: Number(e.target.value) })} />
              <input type="number" className={inputCls} placeholder="Ex: 8500" value={numVal(p.price)} onChange={(e) => updateProduct(p.id, { price: Number(e.target.value) })} />
            </div>
            <input className={inputCls} placeholder="Ex: https://images.unsplash.com/photo-..." value={p.photo} onChange={(e) => updateProduct(p.id, { photo: e.target.value })} />
            <input className={inputCls} placeholder="Ex: Nourrit et protège les cheveux secs (facultatif)" value={p.description || ""} onChange={(e) => updateProduct(p.id, { description: e.target.value })} />
          </div>
        ))}
        <div className="border-2 border-dashed border-zinc-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-zinc-500">Nouveau produit</p>
          <input className={inputCls} placeholder="Ex: Sérum Capillaire Karité" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" className={inputCls} placeholder="Ex: 15 (quantité en stock)" value={np.stock} onChange={(e) => setNp({ ...np, stock: e.target.value })} />
            <input type="number" className={inputCls} placeholder="Ex: 8500 (prix FCFA)" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} />
          </div>
          <input className={inputCls} placeholder="Ex: https://images.unsplash.com/photo-... (photo)" value={np.photo} onChange={(e) => setNp({ ...np, photo: e.target.value })} />
          <input className={inputCls} placeholder="Ex: Nourrit et protège les cheveux secs (facultatif)" value={np.description} onChange={(e) => setNp({ ...np, description: e.target.value })} />
          <button onClick={addProduct} className="w-full bg-zinc-900 text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"><Plus size={15} /> Ajouter le produit</button>
        </div>
      </Card>
    </div>
  );
}

/* ======================================================================== */
/*                               PROPRIÉTAIRE                               */
/* ======================================================================== */
const Stars = ({ value, size = 12 }) => (
  <span className="inline-flex gap-0.5">
    {[1, 2, 3, 4, 5].map((r) => (
      <Star key={r} size={size} className={r <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-zinc-300"} />
    ))}
  </span>
);

function PrintButton({ onClick }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 text-[11px] font-semibold bg-zinc-900 text-white px-3 py-1.5 rounded-lg active:scale-95">
      <Printer size={13} /> Imprimer / PDF
    </button>
  );
}

function OwnerSpace({ data, merchant, onBack, onManager, requestPrint, updateMerchant, setToast }) {
  const [period, setPeriod] = useState("month");
  const stats = computeStats(data, period);
  const maxRev = stats.ranking.length ? stats.ranking[0].amount : 1;
  const monthStats = computeStats(data, "month");

  const provMonth = (pid) => monthStats.ranking.find((r) => r.id === pid) || { amount: 0, count: 0 };
  const provReviews = (pid) => data.reviews.filter((r) => r.providerId === pid).sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="min-h-screen bg-zinc-50 pb-10">
      <div className="bg-zinc-900 text-white px-5 pt-5 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-5">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-zinc-300"><ArrowLeft size={16} /> Vue Client</button>
          <span className="text-xs font-semibold bg-amber-400 text-amber-950 px-2.5 py-1 rounded-full flex items-center gap-1"><Crown size={12} /> Propriétaire</span>
        </div>
        <h1 className="text-2xl font-bold">Direction & finances</h1>
        <p className="text-sm text-zinc-400 mt-0.5">{data.config.name}</p>
      </div>

      <div className="px-4 -mt-4 space-y-4">
        <div className="bg-white rounded-2xl shadow-lg p-1.5 grid grid-cols-4 gap-1">
          {PERIODS.map(([k, l]) => (
            <button key={k} onClick={() => setPeriod(k)} className={`py-2 rounded-xl text-[11px] font-semibold leading-tight transition ${period === k ? "bg-zinc-900 text-white" : "text-zinc-500"}`}>{l}</button>
          ))}
        </div>

        {/* 1) Bilan financier global */}
        <Card title="1. Bilan financier global" icon={TrendingUp} right={<PrintButton onClick={() => requestPrint("finance", period)} />}>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl p-4">
              <p className="text-xs text-emerald-100 flex items-center gap-1.5"><TrendingUp size={14} /> Chiffre d'affaires total</p>
              <p className="text-2xl font-bold mt-1">{fmt(stats.revenue)}</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-3">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><Wallet size={13} /> Acomptes reçus</p>
              <p className="text-base font-bold text-zinc-900 mt-1">{fmt(stats.deposits)}</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-3">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><UserCheck size={13} /> Clients servis</p>
              <p className="text-base font-bold text-zinc-900 mt-1">{stats.clients}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2">Revenus par prestataire</p>
            {stats.ranking.length === 0 && <p className="text-sm text-zinc-400 py-2">Aucune donnée sur cette période.</p>}
            <div className="space-y-3">
              {stats.ranking.map((r, i) => (
                <div key={r.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-zinc-800 flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${i === 0 ? "bg-amber-400 text-amber-950" : "bg-zinc-100 text-zinc-500"}`}>{i + 1}</span>
                      {r.name}
                    </span>
                    <span className="font-bold text-zinc-900">{fmt(r.amount)}</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(r.amount / maxRev) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* 2) Emploi du temps hebdomadaire */}
        <Card title="2. Emploi du temps de l'équipe" icon={CalendarDays} right={<PrintButton onClick={() => requestPrint("schedules", period)} />}>
          {data.providers.map((p) => (
            <div key={p.id}>
              <p className="text-sm font-semibold text-zinc-900 mb-1.5">{p.name}</p>
              <div className="grid grid-cols-7 gap-1">
                {WEEK.map((d) => {
                  const sh = SHIFTS[(p.schedule && p.schedule[d.k]) || "off"];
                  return (
                    <div key={d.k} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-zinc-500">{d.label}</span>
                      <span className={`w-full py-2 rounded-lg text-[9px] font-bold leading-none text-center ${sh.cls}`}>{sh.short}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </Card>

        {/* 3) Bilan mensuel & avis */}
        <Card title="3. Bilan mensuel & avis" icon={Star} right={<PrintButton onClick={() => requestPrint("monthly", "month")} />}>
          {data.providers.map((p) => {
            const m = provMonth(p.id);
            const revs = provReviews(p.id);
            return (
              <div key={p.id} className="bg-zinc-50 rounded-2xl p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-zinc-900">{p.name}</p>
                  <div className="flex items-center gap-1.5">
                    <Stars value={avg(revs.map((r) => r.rating))} />
                    <span className="text-xs font-bold text-zinc-700">{revs.length ? avg(revs.map((r) => r.rating)).toFixed(1) : "—"}</span>
                  </div>
                </div>
                <p className="text-xs text-zinc-500 mt-1">{m.count} prestation(s) ce mois · <span className="font-semibold text-emerald-600">{fmt(m.amount)}</span></p>
                {revs.slice(0, 2).map((r) => (
                  <p key={r.id} className="text-[11px] text-zinc-500 mt-1.5 italic">« {r.comment || "Sans commentaire"} » — {r.customer}</p>
                ))}
              </div>
            );
          })}
        </Card>

        <SubscriptionCard merchant={merchant} updateMerchant={updateMerchant} setToast={setToast} />

        <button onClick={onManager} className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 active:scale-[0.99]">
          <Settings size={17} /> Accéder à la gestion (Mode Gérant) <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function SubscriptionCard({ merchant, updateMerchant, setToast }) {
  const [plan, setPlan] = useState(merchant ? merchant.plan : "monthly");
  const [operator, setOperator] = useState("Airtel");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  if (!merchant) return null;

  const pay = () => {
    if (phone.replace(/\D/g, "").length < 8) { setToast("Numéro Mobile Money invalide"); return; }
    setLoading(true);
    setTimeout(() => {
      const P = PLANS[plan];
      updateMerchant(merchant.id, (m) => {
        const base = m.paidUntil && m.paidUntil > todayStr() ? m.paidUntil : todayStr();
        return {
          ...m, plan, payStatus: "Payé", status: "Actif", paidUntil: addMonths(base, P.months),
          payments: [...m.payments, { id: uid(), plan, amount: P.price, date: todayStr(), method: `${operator} Money (SingPay)` }]
        };
      });
      setLoading(false);
      setPhone("");
      setToast(`Paiement ${PLANS[plan].label} simulé avec succès`);
    }, 1800);
  };

  const suspended = merchant.status === "Suspendu";
  return (
    <Card title="Mon Abonnement Nexapp" icon={CreditCard}>
      <div className="flex items-center justify-between bg-zinc-50 rounded-2xl p-3">
        <div>
          <p className="text-[11px] text-zinc-500">Formule actuelle</p>
          <p className="text-sm font-bold text-zinc-900">{PLANS[merchant.plan].label}</p>
          <p className="text-[11px] text-zinc-500 mt-0.5">Valide jusqu'au {niceDate(merchant.paidUntil)}</p>
        </div>
        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${suspended ? "bg-red-100 text-red-600" : merchant.payStatus === "Payé" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
          {suspended ? "Suspendu" : merchant.payStatus}
        </span>
      </div>
      {suspended && (
        <p className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2.5 flex gap-2 items-start"><AlertTriangle size={14} className="shrink-0 mt-0.5" /> Votre vitrine est actuellement indisponible pour vos clients. Réglez votre abonnement pour la réactiver.</p>
      )}

      <div className="space-y-2">
        {Object.entries(PLANS).map(([k, P]) => (
          <button key={k} onClick={() => setPlan(k)} className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-left ${plan === k ? "border-emerald-500 bg-emerald-50/50" : "border-zinc-200"}`}>
            <div>
              <p className="text-sm font-semibold text-zinc-900">{P.label}</p>
              <p className="text-[11px] text-zinc-500">{P.note}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-zinc-900">{fmt(P.price)}</span>
              {plan === k && <Check size={16} className="text-emerald-600" />}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {["Airtel", "Moov"].map((op) => (
          <button key={op} onClick={() => setOperator(op)} className={`py-2.5 rounded-xl text-sm font-semibold border-2 ${operator === op ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600"}`}>{op} Money</button>
        ))}
      </div>
      <input className={inputCls} type="tel" placeholder="Ex: 077 12 34 56" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <button onClick={pay} disabled={loading} className="w-full bg-emerald-500 active:bg-emerald-600 text-white py-3.5 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
        {loading ? <><RefreshCw size={16} className="animate-spin" /> Validation sur votre téléphone…</> : <><Smartphone size={16} /> Payer {fmt(PLANS[plan].price)} via SingPay</>}
      </button>
      <p className="text-[10px] text-zinc-400 text-center">Paiement simulé pour la démonstration (aucun débit réel).</p>

      {merchant.payments.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide mb-1.5">Historique</p>
          <div className="space-y-1">
            {[...merchant.payments].reverse().slice(0, 4).map((p) => (
              <div key={p.id} className="flex justify-between text-xs text-zinc-600">
                <span>{niceDate(p.date)} · {PLANS[p.plan].label} · {p.method}</span>
                <span className="font-semibold">{fmt(p.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------ Rapports imprimables A4 ------------------------------ */
function PrintReport({ job, data }) {
  const { type, period } = job;
  const { config } = data;
  const stats = computeStats(data, period);
  const now = new Date();
  const titles = { finance: "Bilan financier global", schedules: "Emploi du temps hebdomadaire de l'équipe", monthly: "Bilan mensuel et avis des prestataires" };
  const monthName = now.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const avgOf = (pid) => avg(data.reviews.filter((r) => r.providerId === pid).map((r) => r.rating));

  return (
    <div>
      <h1>{config.name}</h1>
      <p className="muted">{config.quartier}, Libreville — {config.address}</p>
      <h2>{titles[type]}{type !== "schedules" ? ` — ${type === "monthly" ? monthName : periodLabel(period)}` : ""}</h2>
      <p className="muted">Édité le {now.toLocaleDateString("fr-FR")} à {pad(now.getHours())}:{pad(now.getMinutes())} · Nexapp</p>

      {type === "finance" && (
        <>
          <div className="kpi">
            <div><span className="muted">Chiffre d'affaires</span><b>{fmt(stats.revenue)}</b></div>
            <div><span className="muted">Acomptes reçus</span><b>{fmt(stats.deposits)}</b></div>
            <div><span className="muted">Clients servis</span><b>{stats.clients}</b></div>
            <div><span className="muted">Commandes</span><b>{stats.orders.length}</b></div>
          </div>
          <h3>Revenus par prestataire</h3>
          <table>
            <thead><tr><th>Rang</th><th>Prestataire</th><th>Prestations</th><th>Revenus</th></tr></thead>
            <tbody>
              {stats.ranking.length === 0 && <tr><td colSpan="4">Aucune donnée sur cette période.</td></tr>}
              {stats.ranking.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td>{r.name}</td><td>{r.count}</td><td>{fmt(r.amount)}</td></tr>)}
            </tbody>
          </table>
          <h3>Détail des commandes</h3>
          <table>
            <thead><tr><th>Date</th><th>Client</th><th>Détail</th><th>Paiement</th><th>Statut</th><th>Total</th></tr></thead>
            <tbody>
              {stats.orders.length === 0 && <tr><td colSpan="6">Aucune commande.</td></tr>}
              {stats.orders.map((o) => (
                <tr key={o.id}>
                  <td>{niceDate(o.date)}</td><td>{o.customer}</td>
                  <td>{[...o.services.map((s) => `${s.name} (${s.providerName})`), ...o.products.map((p) => `${p.qty}× ${p.name}`)].join(", ")}</td>
                  <td>{o.mode === "mobile" ? "Mobile Money" : "Sur place"}</td><td>{o.status}</td><td>{fmt(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {type === "schedules" && data.providers.map((p) => (
        <div key={p.id} className="block">
          <h3>{p.name}</h3>
          <table>
            <thead><tr>{WEEK.map((d) => <th key={d.k}>{d.label}</th>)}</tr></thead>
            <tbody>
              <tr>
                {WEEK.map((d) => {
                  const sh = SHIFTS[(p.schedule && p.schedule[d.k]) || "off"];
                  return <td key={d.k}>{sh.label}{sh.hours ? <><br />{sh.hours}</> : null}</td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      ))}

      {type === "monthly" && data.providers.map((p) => {
        const m = stats.ranking.find((r) => r.id === p.id) || { amount: 0, count: 0 };
        const revs = data.reviews.filter((r) => r.providerId === p.id).sort((a, b) => (a.date < b.date ? 1 : -1));
        return (
          <div key={p.id} className="block">
            <h3>{p.name}</h3>
            <p>Prestations réalisées ce mois : <b>{m.count}</b> · Revenus générés : <b>{fmt(m.amount)}</b> · Note moyenne : <b>{revs.length ? avgOf(p.id).toFixed(1) + " / 5" : "—"}</b> ({revs.length} avis)</p>
            <table>
              <thead><tr><th>Date</th><th>Client</th><th>Note</th><th>Commentaire</th></tr></thead>
              <tbody>
                {revs.length === 0 && <tr><td colSpan="4">Aucun avis.</td></tr>}
                {revs.slice(0, 8).map((r) => <tr key={r.id}><td>{niceDate(r.date)}</td><td>{r.customer}</td><td>{r.rating} / 5</td><td>{r.comment || "—"}</td></tr>)}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

/* ======================================================================== */
/*                         SUPER-ADMIN FONDATEUR NEXAPP                     */
/* ======================================================================== */
function AdminSpace({ data, updateData, updateMerchant, onBack, setToast }) {
  const { merchants, config } = data;
  const [form, setForm] = useState({ name: "", quartier: "", contact: "", plan: "monthly", paid: false });

  const revenue = merchants.reduce((a, m) => a + m.payments.reduce((b, p) => b + p.amount, 0), 0);
  const active = merchants.filter((m) => m.status === "Actif").length;
  const pending = merchants.filter((m) => m.payStatus === "En attente").length;

  const toggle = (m) => {
    const next = m.status === "Actif" ? "Suspendu" : "Actif";
    updateMerchant(m.id, (x) => ({ ...x, status: next }));
    setToast(next === "Suspendu" ? "Boutique suspendue" : "Boutique activée");
  };

  const addMerchant = () => {
    if (!form.name.trim() || !form.quartier.trim()) { setToast("Nom et quartier requis"); return; }
    const P = PLANS[form.plan];
    const payments = form.paid ? [{ id: uid(), plan: form.plan, amount: P.price, date: todayStr(), method: "Encaissement direct" }] : [];
    updateData({
      merchants: [...merchants, {
        id: "m" + uid(), name: form.name.trim(), quartier: form.quartier.trim(), contact: form.contact.trim(),
        plan: form.plan, payStatus: form.paid ? "Payé" : "En attente", status: "Actif",
        paidUntil: form.paid ? addMonths(todayStr(), P.months) : todayStr(), payments
      }]
    });
    setForm({ name: "", quartier: "", contact: "", plan: "monthly", paid: false });
    setToast("Commerçant enregistré");
  };

  return (
    <div className="min-h-screen bg-zinc-50 pb-10">
      <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 text-white px-5 pt-5 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-5">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-zinc-300"><ArrowLeft size={16} /> Vue Client</button>
          <span className="text-xs font-semibold bg-emerald-400 text-emerald-950 px-2.5 py-1 rounded-full flex items-center gap-1"><ShieldCheck size={12} /> Super-Admin</span>
        </div>
        <h1 className="text-2xl font-bold">Nexapp Fondateur</h1>
        <p className="text-sm text-zinc-400 mt-0.5">Gestion de vos clients SaaS</p>
      </div>

      <div className="px-4 -mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl p-4 shadow-lg shadow-emerald-500/20">
            <p className="text-xs text-emerald-100 flex items-center gap-1.5"><TrendingUp size={14} /> Revenus abonnements encaissés</p>
            <p className="text-2xl font-bold mt-1">{fmt(revenue)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><Building2 size={13} /> Boutiques actives</p>
            <p className="text-xl font-bold text-zinc-900 mt-1">{active}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><RefreshCw size={13} /> En attente de renouvellement</p>
            <p className="text-xl font-bold text-amber-600 mt-1">{pending}</p>
          </div>
        </div>

        <Card title="Mes commerçants clients" icon={Store}>
          {merchants.map((m) => {
            const isSuspended = m.status === "Suspendu";
            return (
              <div key={m.id} className="border border-zinc-200 rounded-2xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900">{m.id === "m1" ? config.name : m.name}</p>
                    <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5"><MapPin size={11} /> {m.id === "m1" ? config.quartier : m.quartier}{m.contact ? ` · ${m.contact}` : ""}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${isSuspended ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-700"}`}>{m.status}</span>
                </div>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold bg-zinc-100 text-zinc-700 px-2 py-1 rounded-full">{PLANS[m.plan].label}</span>
                  <span className={`text-[11px] font-semibold px-2 py-1 rounded-full ${m.payStatus === "Payé" ? "bg-emerald-50 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>Paiement : {m.payStatus}</span>
                  <span className="text-[11px] text-zinc-400">jusqu'au {niceDate(m.paidUntil)}</span>
                </div>
                <button onClick={() => toggle(m)} className={`mt-3 w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-xl active:scale-[0.98] ${isSuspended ? "bg-emerald-500 text-white" : "bg-zinc-900 text-white"}`}>
                  {isSuspended ? <><PlayCircle size={14} /> Activer</> : <><PauseCircle size={14} /> Suspendre</>}
                </button>
              </div>
            );
          })}
        </Card>

        <Card title="Enregistrer un nouveau commerçant" icon={Plus}>
          <input className={inputCls} placeholder="Ex: Salon Beauté Divine" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={inputCls} placeholder="Ex: Akébé" value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} />
          <input className={inputCls} type="tel" placeholder="Ex: 077 12 34 56" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(PLANS).map(([k, P]) => (
              <button key={k} onClick={() => setForm({ ...form, plan: k })} className={`py-2 rounded-xl border-2 text-center ${form.plan === k ? "border-emerald-500 bg-emerald-50/60" : "border-zinc-200"}`}>
                <p className="text-xs font-semibold text-zinc-900">{P.label}</p>
                <p className="text-[10px] text-zinc-500">{new Intl.NumberFormat("fr-FR").format(P.price)}</p>
              </button>
            ))}
          </div>
          <button onClick={() => setForm({ ...form, paid: !form.paid })} className="w-full flex items-center justify-between bg-zinc-50 rounded-xl px-3.5 py-3 text-sm text-zinc-700">
            Paiement déjà encaissé
            <span className={`relative w-11 h-6 rounded-full transition ${form.paid ? "bg-emerald-500" : "bg-zinc-300"}`}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${form.paid ? "left-[22px]" : "left-0.5"}`} />
            </span>
          </button>
          <button onClick={addMerchant} className="w-full bg-zinc-900 text-white text-sm font-semibold py-3 rounded-xl flex items-center justify-center gap-1.5"><Plus size={15} /> Enregistrer le commerçant</button>
        </Card>
      </div>
    </div>
  );
}
