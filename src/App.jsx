import React, { useState, useEffect } from "react";
import {
  MapPin, Star, Clock, Navigation, Plus, Minus, X, ShoppingBag, Scissors, Check,
  Copy, MessageCircle, Trash2, ChevronRight, Users, Settings, ClipboardList,
  ArrowLeft, Wallet, TrendingUp, Banknote, UserCheck, Lock, Sparkles,
  CalendarDays, Smartphone, Store, Package, Crown, Image as ImageIcon, Info
} from "lucide-react";

const STORAGE_KEY = "nexapp_v2_data";
const DATA_VERSION = 4;

const uid = () => Math.random().toString(36).slice(2, 9);
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(n || 0)) + " FCFA";
const todayStr = () => new Date().toISOString().slice(0, 10);

const SLOTS = [];
for (let h = 9; h <= 18; h++) SLOTS.push(String(h).padStart(2, "0") + ":00");

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/* ---------- Planning de l'équipe ---------- */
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

const SEED_SCHEDULES = {
  p1: { lun: "full", mar: "full", mer: "full", jeu: "full", ven: "full", sam: "morning", dim: "off" },
  p2: { lun: "full", mar: "full", mer: "afternoon", jeu: "full", ven: "full", sam: "full", dim: "off" },
  p3: { lun: "afternoon", mar: "afternoon", mer: "full", jeu: "morning", ven: "afternoon", sam: "full", dim: "off" }
};

const dayKeyOf = (dateStr) => DAY_KEYS[new Date(dateStr + "T00:00:00").getDay()];
const isAbsent = (p, dateStr) => !!p.absentDate && p.absentDate === dateStr && dateStr === todayStr();
const shiftOf = (p, dateStr) => (p.schedule && p.schedule[dayKeyOf(dateStr)]) || "off";

/* Renvoie { ok, reason } pour un prestataire sur une date + un créneau donnés */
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

/* ---------- Images : URLs Unsplash stables, format uniforme ---------- */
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

/* Image avec cadre strict, fond dégradé pendant le chargement et repli si erreur */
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

const seedOrders = () => {
  const d = (offset) => {
    const x = new Date();
    x.setDate(x.getDate() - offset);
    return x.toISOString().slice(0, 10);
  };
  return [
    {
      id: "CMD-1001", createdAt: new Date().toISOString(), customer: "Nadège M.",
      date: d(0), mode: "mobile", status: "Confirmé", paid: 15000,
      services: [{ id: "s1", name: "Soin visage éclat", price: 25000, slot: "10:00", date: d(0), providerId: "p1", providerName: "Ornella" }],
      products: [{ id: "pr1", name: "Huile de karité pure", qty: 1, price: 8500 }],
      total: 33500
    },
    {
      id: "CMD-1002", createdAt: new Date().toISOString(), customer: "Chantal O.",
      date: d(0), mode: "place", status: "En attente", paid: 0,
      services: [{ id: "s3", name: "Pose de vernis semi-permanent", price: 12000, slot: "14:00", date: d(0), providerId: "p3", providerName: "Estelle" }],
      products: [], total: 12000
    },
    {
      id: "CMD-1003", createdAt: new Date().toISOString(), customer: "Prisca A.",
      date: d(2), mode: "mobile", status: "Terminé", paid: 20000,
      services: [{ id: "s2", name: "Tresses africaines", price: 40000, slot: "09:00", date: d(2), providerId: "p2", providerName: "Judith" }],
      products: [], total: 40000
    },
    {
      id: "CMD-1004", createdAt: new Date().toISOString(), customer: "Ingrid B.",
      date: d(5), mode: "place", status: "Livré", paid: 0,
      services: [], products: [{ id: "pr2", name: "Sérum éclat vitamine C", qty: 2, price: 18000 }],
      total: 36000
    },
    {
      id: "CMD-1005", createdAt: new Date().toISOString(), customer: "Merveille K.",
      date: d(12), mode: "mobile", status: "Terminé", paid: 30000,
      services: [{ id: "s4", name: "Massage relaxant 60 min", price: 30000, slot: "16:00", date: d(12), providerId: "p1", providerName: "Ornella" }],
      products: [], total: 30000
    },
    {
      id: "CMD-1006", createdAt: new Date().toISOString(), customer: "Sandrine E.",
      date: d(40), mode: "place", status: "Terminé", paid: 0,
      services: [{ id: "s2", name: "Tresses africaines", price: 40000, slot: "11:00", date: d(40), providerId: "p2", providerName: "Judith" }],
      products: [], total: 40000
    }
  ];
};

const defaultData = () => ({
  v: DATA_VERSION,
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
    { id: "p1", name: "Ornella", schedule: { ...SEED_SCHEDULES.p1 }, absentDate: null },
    { id: "p2", name: "Judith", schedule: { ...SEED_SCHEDULES.p2 }, absentDate: null },
    { id: "p3", name: "Estelle", schedule: { ...SEED_SCHEDULES.p3 }, absentDate: null }
  ],
  services: [
    { id: "s1", name: "Soin visage éclat", duration: 60, price: 25000, photo: PHOTOS.s1, providerIds: ["p1", "p3"] },
    { id: "s2", name: "Tresses africaines", duration: 180, price: 40000, photo: PHOTOS.s2, providerIds: ["p2"] },
    { id: "s3", name: "Pose de vernis semi-permanent", duration: 45, price: 12000, photo: PHOTOS.s3, providerIds: ["p3", "p1"] },
    { id: "s4", name: "Massage relaxant 60 min", duration: 60, price: 30000, photo: PHOTOS.s4, providerIds: ["p1"] },
    { id: "s5", name: "Brushing & coiffure", duration: 60, price: 15000, photo: PHOTOS.s5, providerIds: ["p2", "p3"] }
  ],
  products: [
    { id: "pr1", name: "Huile de karité pure", stock: 14, price: 8500, photo: PHOTOS.pr1, description: "Karité brut, hydratation intense visage et corps." },
    { id: "pr2", name: "Sérum éclat vitamine C", stock: 8, price: 18000, photo: PHOTOS.pr2, description: "Illumine et uniformise le teint." },
    { id: "pr3", name: "Savon noir africain", stock: 25, price: 3500, photo: PHOTOS.pr3, description: "" },
    { id: "pr4", name: "Bougie parfumée vanille", stock: 3, price: 9000, photo: PHOTOS.pr4, description: "Ambiance spa à la maison." }
  ],
  orders: seedOrders()
});

/* Charge les données, migre les anciennes versions sans toucher aux commandes */
const loadData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.config && parsed.services) {
        const ver = parsed.v || 0;
        if (ver < 3) {
          parsed.services = parsed.services.map((s) => (PHOTOS[s.id] ? { ...s, photo: PHOTOS[s.id] } : s));
          parsed.products = (parsed.products || []).map((p) => (PHOTOS[p.id] ? { ...p, photo: PHOTOS[p.id] } : p));
          if (!parsed.config.cover || /unsplash\.com/.test(parsed.config.cover)) parsed.config.cover = PHOTOS.cover;
        }
        parsed.providers = (parsed.providers || []).map((p) => ({
          ...p,
          schedule: p.schedule || (SEED_SCHEDULES[p.id] ? { ...SEED_SCHEDULES[p.id] } : defaultSchedule()),
          absentDate: p.absentDate || null
        }));
        parsed.v = DATA_VERSION;
        return parsed;
      }
    }
  } catch (e) {}
  return defaultData();
};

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

const statusStyle = {
  "En attente": "bg-amber-100 text-amber-700",
  "Confirmé": "bg-sky-100 text-sky-700",
  "Terminé": "bg-emerald-100 text-emerald-700",
  "Livré": "bg-emerald-100 text-emerald-700"
};

export default function App() {
  const [data, setData] = useState(loadData);
  const [view, setView] = useState("client"); // client | manager | owner
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [cart, setCart] = useState({ services: [], products: [] });
  const [drawerService, setDrawerService] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }, [data]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const { config } = data;
  const showServices = config.activity === "services" || config.activity === "both";
  const showShop = config.activity === "shop" || config.activity === "both";

  const submitPin = (value) => {
    if (value === "1111") { setView("manager"); setPinOpen(false); setPin(""); setPinError(false); }
    else if (value === "9999") { setView("owner"); setPinOpen(false); setPin(""); setPinError(false); }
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

  const updateData = (patch) => setData((d) => ({ ...d, ...patch }));

  return (
    <div className="bg-zinc-950 min-h-screen font-sans antialiased" style={{ touchAction: "manipulation" }}>
      <div className="max-w-[430px] mx-auto min-h-screen bg-white shadow-2xl relative overflow-x-hidden">
        {view === "client" && (
          <ClientSpace
            data={data} updateData={updateData} cart={cart} setCart={setCart}
            showServices={showServices} showShop={showShop}
            drawerService={drawerService} setDrawerService={setDrawerService}
            cartOpen={cartOpen} setCartOpen={setCartOpen}
            onSecretTap={() => setPinOpen(true)} setToast={setToast}
          />
        )}
        {view === "manager" && (
          <ManagerSpace
            data={data} updateData={updateData}
            onBack={() => setView("client")} setToast={setToast}
          />
        )}
        {view === "owner" && (
          <OwnerSpace
            data={data} onBack={() => setView("client")}
            onManager={() => setView("manager")}
          />
        )}

        {pinOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-[430px] px-6">
              <div className="bg-white rounded-3xl p-6 shadow-2xl">
                <div className="flex justify-between items-start mb-2">
                  <div className="w-11 h-11 rounded-2xl bg-zinc-900 text-white flex items-center justify-center">
                    <Lock size={20} />
                  </div>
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
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] bg-zinc-900 text-white text-sm px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
            <Check size={14} className="text-emerald-400" /> {toast}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- CLIENT ---------------------------------- */

function ClientSpace({ data, updateData, cart, setCart, showServices, showShop, drawerService, setDrawerService, cartOpen, setCartOpen, onSecretTap, setToast }) {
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
      {/* Bannière */}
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
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <MapPin size={18} />
              </div>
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

      {/* Onglets si les deux */}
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

      {/* Prestations */}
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
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1"><Clock size={11} /> {s.duration} min</p>
                  </div>
                  <p className="text-sm font-bold text-emerald-600">{fmt(s.price)}</p>
                </div>
                <div className="self-center w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center shrink-0">
                  <Plus size={16} />
                </div>
              </button>
            ))}
            {services.length === 0 && <p className="text-sm text-zinc-400 text-center py-6">Aucune prestation disponible.</p>}
          </div>
        </section>
      )}

      {/* Boutique */}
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

      {/* Pied de page discret : un simple appui sur « Nexapp » ou « 2026 » ouvre le PIN */}
      <footer className="mt-12 pb-6 text-center">
        <p className="text-xs text-zinc-400 select-none">
          Propulsé par{" "}
          <button type="button" onClick={onSecretTap} style={{ touchAction: "manipulation" }} className="font-semibold text-zinc-500 px-1.5 py-2 -my-2 bg-transparent outline-none">Nexapp</button>
          {" "}©{" "}
          <button type="button" onClick={onSecretTap} style={{ touchAction: "manipulation" }} className="px-1.5 py-2 -my-2 bg-transparent outline-none">2026</button>
        </p>
      </footer>

      {/* Barre panier flottante */}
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
          service={drawerService} data={data}
          onClose={() => setDrawerService(null)}
          onAdd={(item) => {
            setCart((c) => ({ ...c, services: [...c.services, item] }));
            setDrawerService(null);
            setToast("Prestation ajoutée");
          }}
          cart={cart}
        />
      )}

      {cartOpen && (
        <CartDrawer
          data={data} updateData={updateData} cart={cart} setCart={setCart}
          total={cartTotal} onClose={() => setCartOpen(false)} setToast={setToast}
        />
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

  // 2) 3) 4) absence, planning (repos / matin / après-midi), réservation existante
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

  const dayInfo = qualified
    .map((p) => {
      const sh = shiftOf(p, date);
      return isAbsent(p, date) ? null : { p, sh };
    })
    .filter(Boolean);
  const noOneWorks = qualified.length > 0 && qualified.every((p) => isAbsent(p, date) || shiftOf(p, date) === "off");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto p-5 pb-8">
        <div className="w-10 h-1 bg-zinc-200 rounded-full mx-auto mb-4" />
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-bold text-zinc-900">{service.name}</h3>
            <p className="text-sm text-zinc-500">{service.duration} min · <span className="text-emerald-600 font-semibold">{fmt(service.price)}</span></p>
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
      createdAt: new Date().toISOString(),
      customer: name.trim(),
      date: todayStr(),
      mode,
      status: "En attente",
      paid: mode === "mobile" ? Math.round(total * 0.5) : 0,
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
                    <p className="text-xs text-zinc-500 mt-0.5">{s.date} · {s.slot} · avec {s.providerName}</p>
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

            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre prénom"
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

/* ---------------------------------- GÉRANT ---------------------------------- */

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
      {tab === "orders" ? <ManagerOrders data={data} updateData={updateData} /> : <ManagerSettings data={data} updateData={updateData} setToast={setToast} />}
    </div>
  );
}

function ManagerOrders({ data, updateData }) {
  const { orders, config } = data;
  const nextStatus = (o) => {
    const hasProducts = o.products.length > 0 && o.services.length === 0;
    const flow = ["En attente", "Confirmé", hasProducts ? "Livré" : "Terminé"];
    const i = flow.indexOf(o.status);
    return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
  };
  const advance = (o) => {
    const n = nextStatus(o);
    if (!n) return;
    updateData({ orders: orders.map((x) => (x.id === o.id ? { ...x, status: n } : x)) });
  };
  const satisfaction = (o) => {
    const txt = encodeURIComponent(`Bonjour ${o.customer}, merci pour votre visite chez ${config.name} ! 🌸 Comment s'est passée votre expérience ? Votre avis compte beaucoup pour nous (note de 1 à 5).`);
    window.open(`https://wa.me/${config.whatsapp}?text=${txt}`, "_blank");
  };
  return (
    <div className="px-4 pt-4 space-y-3">
      {orders.length === 0 && <p className="text-center text-sm text-zinc-400 py-10">Aucune commande pour le moment.</p>}
      {orders.map((o) => {
        const n = nextStatus(o);
        const done = o.status === "Terminé" || o.status === "Livré";
        return (
          <div key={o.id} className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-zinc-900 text-sm">{o.customer}</p>
                <p className="text-[11px] text-zinc-400">{o.id} · {o.date}</p>
              </div>
              <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusStyle[o.status]}`}>{o.status}</span>
            </div>
            <div className="mt-3 space-y-1.5">
              {o.services.map((s, i) => (
                <div key={i} className="text-xs bg-zinc-50 rounded-xl px-3 py-2">
                  <p className="font-semibold text-zinc-800">✂️ {s.name}</p>
                  <p className="text-zinc-500 mt-0.5">{s.date} · {s.slot} · Prestataire : <span className="font-medium text-zinc-700">{s.providerName}</span></p>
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
                <button onClick={() => advance(o)} className="flex-1 bg-zinc-900 text-white text-xs font-semibold py-2.5 rounded-xl active:scale-[0.98]">
                  Passer en « {n} »
                </button>
              )}
              {done && (
                <button onClick={() => satisfaction(o)} className="flex-1 bg-emerald-500 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98]">
                  <MessageCircle size={14} /> Relance Satisfaction WhatsApp
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const inputCls = "w-full border border-zinc-200 rounded-xl px-3.5 py-2.5 text-base bg-white outline-none focus:border-zinc-900";
const Field = ({ label, children }) => (
  <div>
    <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-wide mb-1">{label}</label>
    {children}
  </div>
);
const Card = ({ title, icon: Icon, children }) => (
  <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
    <h3 className="font-bold text-zinc-900 text-sm flex items-center gap-2 mb-3"><Icon size={16} className="text-emerald-600" /> {title}</h3>
    <div className="space-y-3">{children}</div>
  </div>
);

function ManagerSettings({ data, updateData, setToast }) {
  const { config, providers, services, products } = data;
  const setConfig = (patch) => updateData({ config: { ...config, ...patch } });
  const setHour = (day, patch) => setConfig({ hours: { ...config.hours, [day]: { ...config.hours[day], ...patch } } });

  const [newProvider, setNewProvider] = useState("");
  const [ns, setNs] = useState({ name: "", duration: 60, price: "", photo: "", providerIds: [] });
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
        id: "s" + uid(), name: ns.name.trim(), duration: Number(ns.duration) || 30, price: Number(ns.price),
        photo: ns.photo.trim() || PHOTOS.cover,
        providerIds: ns.providerIds
      }]
    });
    setNs({ name: "", duration: 60, price: "", photo: "", providerIds: [] });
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
        <Field label="Nom de la structure"><input className={inputCls} value={config.name} onChange={(e) => setConfig({ name: e.target.value })} /></Field>
        <Field label="Quartier"><input className={inputCls} value={config.quartier} onChange={(e) => setConfig({ quartier: e.target.value })} /></Field>
        <Field label="Adresse exacte"><input className={inputCls} value={config.address} onChange={(e) => setConfig({ address: e.target.value })} /></Field>
        <Field label="Lien GPS"><input className={inputCls} value={config.gps} onChange={(e) => setConfig({ gps: e.target.value })} /></Field>
        <Field label="Contact WhatsApp (ex: 24174000000)"><input className={inputCls} value={config.whatsapp} onChange={(e) => setConfig({ whatsapp: e.target.value.replace(/\D/g, "") })} /></Field>
        <Field label="Numéro Mobile Money"><input className={inputCls} value={config.momo} onChange={(e) => setConfig({ momo: e.target.value })} /></Field>
        <Field label="Photo de couverture (URL)"><input className={inputCls} value={config.cover} onChange={(e) => setConfig({ cover: e.target.value })} /></Field>
      </Card>

      <Card title="Horaires d'ouverture" icon={Clock}>
        {DAYS.slice(1).concat(DAYS[0]).map((d) => {
          const h = config.hours[d];
          return (
            <div key={d} className="flex items-center gap-2">
              <span className="w-20 text-xs font-semibold capitalize text-zinc-700">{d}</span>
              <input type="time" disabled={h.closed} value={h.open} onChange={(e) => setHour(d, { open: e.target.value })} className={inputCls + " !py-2 disabled:opacity-40"} />
              <input type="time" disabled={h.closed} value={h.close} onChange={(e) => setHour(d, { close: e.target.value })} className={inputCls + " !py-2 disabled:opacity-40"} />
              <button onClick={() => setHour(d, { closed: !h.closed })} className={`text-[10px] font-bold px-2 py-2 rounded-lg shrink-0 ${h.closed ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-500"}`}>
                {h.closed ? "Fermé" : "Ouvert"}
              </button>
            </div>
          );
        })}
      </Card>

      <Card title="Équipe & plannings" icon={Users}>
        {/* Légende */}
        <div className="flex flex-wrap gap-1.5">
          {SHIFT_ORDER.map((k) => (
            <span key={k} className={`text-[10px] font-semibold px-2 py-1 rounded-full ${SHIFTS[k].cls}`}>
              {SHIFTS[k].label}{SHIFTS[k].hours ? ` ${SHIFTS[k].hours}` : ""}
            </span>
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
                    <p className={`text-[11px] font-medium ${absent ? "text-red-500" : "text-emerald-600"}`}>
                      {absent ? "Absent(e) aujourd'hui" : "Présent(e) aujourd'hui"}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleAbsent(p)}
                    aria-label="Présent ou absent aujourd'hui"
                    className={`relative w-12 h-7 rounded-full transition shrink-0 ${absent ? "bg-red-400" : "bg-emerald-500"}`}
                  >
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
          <input className={inputCls} placeholder="Nom du prestataire" value={newProvider} onChange={(e) => setNewProvider(e.target.value)} />
          <button onClick={addProvider} className="bg-zinc-900 text-white px-4 rounded-xl"><Plus size={18} /></button>
        </div>
      </Card>

      <Card title="Prestations" icon={Scissors}>
        {services.map((s) => (
          <div key={s.id} className="border border-zinc-200 rounded-xl p-3 space-y-2">
            <div className="flex gap-3 items-start">
              <SmartImg src={s.photo} alt={s.name} className="w-20 h-20 shrink-0 rounded-2xl" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex gap-2">
                  <input className={inputCls} value={s.name} onChange={(e) => updateService(s.id, { name: e.target.value })} />
                  <button onClick={() => updateData({ services: services.filter((x) => x.id !== s.id) })} className="text-zinc-400 px-1"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" className={inputCls} value={s.duration} onChange={(e) => updateService(s.id, { duration: Number(e.target.value) })} placeholder="Durée (min)" />
              <input type="number" className={inputCls} value={s.price} onChange={(e) => updateService(s.id, { price: Number(e.target.value) })} placeholder="Prix FCFA" />
            </div>
            <input className={inputCls} value={s.photo} onChange={(e) => updateService(s.id, { photo: e.target.value })} placeholder="Photo URL" />
            <div className="flex flex-wrap gap-1.5">
              {providers.map((p) => (
                <button key={p.id} onClick={() => toggleSvcProvider(s, p.id)} className={`text-xs px-3 py-1.5 rounded-full font-medium border ${s.providerIds.includes(p.id) ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200"}`}>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="border-2 border-dashed border-zinc-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-zinc-500">Nouvelle prestation</p>
          <input className={inputCls} placeholder="Nom" value={ns.name} onChange={(e) => setNs({ ...ns, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" className={inputCls} placeholder="Durée (min)" value={ns.duration} onChange={(e) => setNs({ ...ns, duration: e.target.value })} />
            <input type="number" className={inputCls} placeholder="Prix FCFA" value={ns.price} onChange={(e) => setNs({ ...ns, price: e.target.value })} />
          </div>
          <input className={inputCls} placeholder="Photo URL" value={ns.photo} onChange={(e) => setNs({ ...ns, photo: e.target.value })} />
          <div className="flex flex-wrap gap-1.5">
            {providers.map((p) => (
              <button key={p.id} onClick={() => setNs({ ...ns, providerIds: ns.providerIds.includes(p.id) ? ns.providerIds.filter((x) => x !== p.id) : [...ns.providerIds, p.id] })}
                className={`text-xs px-3 py-1.5 rounded-full font-medium border ${ns.providerIds.includes(p.id) ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-500 border-zinc-200"}`}>
                {p.name}
              </button>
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
                  <input className={inputCls} value={p.name} onChange={(e) => updateProduct(p.id, { name: e.target.value })} />
                  <button onClick={() => updateData({ products: products.filter((x) => x.id !== p.id) })} className="text-zinc-400 px-1"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" className={inputCls} value={p.stock} onChange={(e) => updateProduct(p.id, { stock: Number(e.target.value) })} placeholder="Stock" />
              <input type="number" className={inputCls} value={p.price} onChange={(e) => updateProduct(p.id, { price: Number(e.target.value) })} placeholder="Prix FCFA" />
            </div>
            <input className={inputCls} value={p.photo} onChange={(e) => updateProduct(p.id, { photo: e.target.value })} placeholder="Photo URL" />
            <input className={inputCls} value={p.description || ""} onChange={(e) => updateProduct(p.id, { description: e.target.value })} placeholder="Description (facultatif)" />
          </div>
        ))}
        <div className="border-2 border-dashed border-zinc-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-zinc-500">Nouveau produit</p>
          <input className={inputCls} placeholder="Nom *" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" className={inputCls} placeholder="Quantité en stock *" value={np.stock} onChange={(e) => setNp({ ...np, stock: e.target.value })} />
            <input type="number" className={inputCls} placeholder="Prix FCFA *" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} />
          </div>
          <input className={inputCls} placeholder="Photo URL *" value={np.photo} onChange={(e) => setNp({ ...np, photo: e.target.value })} />
          <input className={inputCls} placeholder="Description (facultatif)" value={np.description} onChange={(e) => setNp({ ...np, description: e.target.value })} />
          <button onClick={addProduct} className="w-full bg-zinc-900 text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"><Plus size={15} /> Ajouter le produit</button>
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------- PROPRIÉTAIRE ---------------------------------- */

function OwnerSpace({ data, onBack, onManager }) {
  const [period, setPeriod] = useState("month");
  const periods = [["today", "Aujourd'hui"], ["week", "Cette semaine"], ["month", "Ce mois"], ["year", "Cette année"]];

  const orders = data.orders.filter((o) => inPeriod(o.date, period) && o.status !== "En attente");
  const revenue = orders.reduce((a, o) => a + o.total, 0);
  const deposits = data.orders.filter((o) => inPeriod(o.date, period)).reduce((a, o) => a + (o.paid || 0), 0);
  const clients = new Set(orders.map((o) => o.customer.toLowerCase())).size;

  const byProvider = {};
  orders.forEach((o) =>
    o.services.forEach((s) => {
      byProvider[s.providerName] = (byProvider[s.providerName] || 0) + s.price;
    })
  );
  const ranking = Object.entries(byProvider).sort((a, b) => b[1] - a[1]);
  const maxRev = ranking.length ? ranking[0][1] : 1;

  return (
    <div className="min-h-screen bg-zinc-50 pb-10">
      <div className="bg-zinc-900 text-white px-5 pt-5 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-5">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-zinc-300"><ArrowLeft size={16} /> Vue Client</button>
          <span className="text-xs font-semibold bg-amber-400 text-amber-950 px-2.5 py-1 rounded-full flex items-center gap-1"><Crown size={12} /> Propriétaire</span>
        </div>
        <h1 className="text-2xl font-bold">Bilan financier</h1>
        <p className="text-sm text-zinc-400 mt-0.5">{data.config.name}</p>
      </div>

      <div className="px-4 -mt-4">
        <div className="bg-white rounded-2xl shadow-lg p-1.5 grid grid-cols-4 gap-1">
          {periods.map(([k, l]) => (
            <button key={k} onClick={() => setPeriod(k)} className={`py-2 rounded-xl text-[11px] font-semibold leading-tight transition ${period === k ? "bg-zinc-900 text-white" : "text-zinc-500"}`}>{l}</button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="col-span-2 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl p-5 shadow-lg shadow-emerald-500/20">
            <p className="text-xs text-emerald-100 flex items-center gap-1.5"><TrendingUp size={14} /> Chiffre d'affaires total</p>
            <p className="text-3xl font-bold mt-1">{fmt(revenue)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><Wallet size={13} /> Acomptes reçus</p>
            <p className="text-lg font-bold text-zinc-900 mt-1">{fmt(deposits)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5"><UserCheck size={13} /> Clients servis</p>
            <p className="text-lg font-bold text-zinc-900 mt-1">{clients}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4 mt-4">
          <h3 className="font-bold text-sm text-zinc-900 mb-3 flex items-center gap-2"><Crown size={15} className="text-amber-500" /> Revenus par prestataire</h3>
          {ranking.length === 0 && <p className="text-sm text-zinc-400 py-3">Aucune donnée sur cette période.</p>}
          <div className="space-y-3">
            {ranking.map(([name, amount], i) => (
              <div key={name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-zinc-800 flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${i === 0 ? "bg-amber-400 text-amber-950" : "bg-zinc-100 text-zinc-500"}`}>{i + 1}</span>
                    {name}
                  </span>
                  <span className="font-bold text-zinc-900">{fmt(amount)}</span>
                </div>
                <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(amount / maxRev) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={onManager} className="mt-5 w-full bg-zinc-900 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 active:scale-[0.99]">
          <Settings size={17} /> Accéder à la gestion (Mode Gérant) <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
