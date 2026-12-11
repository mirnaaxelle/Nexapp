import React, { useState, useEffect } from "react";
import {
  Star, MapPin, Navigation, Clock, Plus, Minus, Check, Copy, X, ChevronRight,
  ShoppingBag, Scissors, Store, MessageCircle, LayoutDashboard, Users, Wallet,
  Smile, Send, Sparkles, BadgeCheck, Landmark, Smartphone, CalendarDays, Heart,
} from "lucide-react";

const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=400&q=80`;
const HERO = "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80";
const SHOP_WA = "24177000000";
const PAY_NUMBER = "077 00 00 00";
const STORAGE_KEY = "nexapp_orders_v1";

const SERVICES = [
  { id: "s1", name: "Coiffure & Brushing Signature", price: 25000, duration: "1h 30", img: U("photo-1522337360788-8b13dee7a37e"), left: 3 },
  { id: "s2", name: "Pose Gel & Nail Art", price: 18000, duration: "1h 15", img: U("photo-1604654894610-df63bc536371"), left: 5 },
  { id: "s3", name: "Soin Visage Éclat Doré", price: 30000, duration: "1h", img: U("photo-1570172619644-dfd03ed5d881"), left: 2 },
  { id: "s4", name: "Massage Relaxant 60 min", price: 35000, duration: "1h", img: U("photo-1519823551278-64ac92734fb1"), left: 4 },
];
const PRODUCTS = [
  { id: "p1", name: "Sérum Éclat Vitamine C", price: 22000, duration: "Stock boutique", img: U("photo-1608248543803-ba4f8c70ae0b"), left: 3 },
  { id: "p2", name: "Huile Précieuse Cheveux", price: 15000, duration: "Stock boutique", img: U("photo-1556228720-195a672e8a03"), left: 12 },
  { id: "p3", name: "Palette Maquillage Nude", price: 28000, duration: "Stock boutique", img: U("photo-1522335789203-aabd1fc54bc9"), left: 1 },
  { id: "p4", name: "Crème Hydratante Karité", price: 12000, duration: "Stock boutique", img: U("photo-1596462502278-27bfdc403348"), left: 8 },
];
const ALL = [...SERVICES, ...PRODUCTS];
const REVIEWS = [
  { n: "Nadège M.", t: "Accueil chaleureux et résultat magnifique. Je reviens chaque mois.", d: "Il y a 2 jours" },
  { n: "Christelle O.", t: "Le soin visage est une merveille, personnel très professionnel.", d: "Il y a 1 semaine" },
  { n: "Brice A.", t: "Commande faite sur WhatsApp, confirmée en 5 minutes. Parfait.", d: "Il y a 2 semaines" },
];
const SLOTS = ["10:00", "11:30", "14:00", "16:30"];
const STATUS = {
  "En attente": "bg-amber-100 text-amber-700",
  "Confirmé": "bg-emerald-100 text-emerald-700",
  "Terminé / Livré": "bg-zinc-200 text-zinc-700",
};
const NEXT = { "En attente": "Confirmé", "Confirmé": "Terminé / Livré" };
const fmt = (n) => n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " FCFA";

const SEED = [
  { id: "NX-1042", client: "Nadège M.", items: "Coiffure & Brushing Signature", total: 25000, slot: "Aujourd'hui · 10:00", pay: "Avance Mobile Money", status: "Confirmé", phone: "24177111111" },
  { id: "NX-1041", client: "Christelle O.", items: "Soin Visage Éclat Doré ×1, Sérum Éclat ×1", total: 52000, slot: "Aujourd'hui · 14:00", pay: "Sur place", status: "En attente", phone: "24166222222" },
  { id: "NX-1040", client: "Brice A.", items: "Huile Précieuse Cheveux ×2", total: 30000, slot: "Hier · 16:30", pay: "Livraison", status: "Terminé / Livré", phone: "24174333333" },
];

function Img({ src, className }) {
  const [ok, setOk] = useState(true);
  return ok ? (
    <img src={src} alt="" loading="lazy" onError={() => setOk(false)} className={`object-cover ${className}`} />
  ) : (
    <div className={`bg-gradient-to-br from-zinc-200 to-zinc-100 ${className}`} />
  );
}

export default function App() {
  const [view, setView] = useState("client");
  const [tab, setTab] = useState("services");
  const [cart, setCart] = useState({});
  const [sheet, setSheet] = useState(false);
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState("10:00");
  const [pay, setPay] = useState("momo");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState("");
  const [orders, setOrders] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(s) && s.length ? s : SEED;
    } catch { return SEED; }
  });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch {}
  }, [orders]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const lines = ALL.filter((p) => cart[p.id]);
  const count = lines.reduce((a, p) => a + cart[p.id], 0);
  const total = lines.reduce((a, p) => a + cart[p.id] * p.price, 0);
  const add = (id, d = 1) => setCart((c) => {
    const q = Math.max(0, (c[id] || 0) + d);
    const n = { ...c }; q ? (n[id] = q) : delete n[id]; return n;
  });

  const dayLabels = [0, 1, 2].map((i) => {
    if (i === 0) return "Aujourd'hui";
    if (i === 1) return "Demain";
    const d = new Date(); d.setDate(d.getDate() + i);
    return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
  });

  const copyNumber = async () => {
    try { await navigator.clipboard.writeText(PAY_NUMBER.replace(/\s/g, "")); } catch {}
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };

  const order = () => {
    const todayRevenue = orders.filter((o) => o && o.status !== "En attente" && String(o.slot || "").startsWith("Aujourd")).reduce((a, o) => a + (o.total || 0), 0);
    const when = `${dayLabels[day]} · ${slot}`;
    const payLabel = pay === "momo" ? "Avance Mobile Money" : "Sur place / livraison";
    const o = {
      id: "NX-" + (1043 + orders.length), client: "Nouveau client", items: summary, total,
      slot: when, pay: payLabel, status: "En attente", phone: "",
    };
    setOrders([o, ...orders]);
    const msg = `Bonjour Élégance 👋\nJe souhaite commander :\n${lines.map((p) => `• ${p.name} ×${cart[p.id]}`).join("\n")}\n\nTotal : ${fmt(total)}\nRDV : ${when}\nPaiement : ${payLabel}`;
    window.open(`https://wa.me/${SHOP_WA}?text=${encodeURIComponent(msg)}`, "_blank");
    setCart({}); setSheet(false); setToast("Commande envoyée ✓");
  };

  const advance = (id) => setOrders((os) => os.map((o) => (o.id === id && NEXT[o.status] ? { ...o, status: NEXT[o.status] } : o)));
  const relance = (o) => {
    const msg = `Bonjour ${o.client.split(" ")[0]} 🌿\nMerci pour votre visite chez Élégance ! Comment s'est passée votre expérience ? Votre avis compte beaucoup pour nous : répondez simplement par une note de 1 à 5 ⭐`;
    window.open(`https://wa.me/${o.phone || SHOP_WA}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const todayRevenue = orders.filter((o) => o.status !== "En attente" && o.slot.startsWith("Aujourd")).reduce((a, o) => a + o.total, 0);
  const running = orders.filter((o) => o.status !== "Terminé / Livré").length;

  const Card = ({ p, service }) => {
    const q = cart[p.id] || 0;
    return (
      <div className="flex gap-3.5 p-3 bg-white rounded-3xl border border-zinc-100 shadow-sm">
        <Img src={p.img} className="w-24 h-24 rounded-2xl shrink-0" />
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <h3 className="font-semibold text-zinc-900 leading-snug text-[15px]">{p.name}</h3>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="flex items-center gap-1 text-xs text-zinc-500"><Clock size={12} />{p.duration}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${p.left <= 3 ? "bg-amber-100 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                {p.left <= 3 ? `Plus que ${p.left} dispo${p.left > 1 ? "s" : ""}` : `${p.left} dispos`}
              </span>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span className="font-extrabold text-zinc-900">{fmt(p.price)}</span>
            {q ? (
              <div className="flex items-center gap-2 bg-zinc-900 text-white rounded-full p-1">
                <button onClick={() => add(p.id, -1)} className="w-7 h-7 grid place-items-center rounded-full active:bg-zinc-700"><Minus size={14} /></button>
                <span className="text-sm font-bold w-4 text-center">{q}</span>
                <button onClick={() => add(p.id)} className="w-7 h-7 grid place-items-center rounded-full bg-emerald-500 active:bg-emerald-600"><Plus size={14} /></button>
              </div>
            ) : (
              <button onClick={() => add(p.id)} aria-label="Ajouter" className="w-10 h-10 grid place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 active:scale-90 transition">
                <Plus size={20} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-zinc-950 min-h-screen">
      <div className="relative max-w-[430px] mx-auto min-h-screen bg-white shadow-2xl overflow-x-hidden">
        {/* Barre démo */}
        <div className="sticky top-0 z-30 px-4 pt-3 pb-2 bg-zinc-900/90 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-white font-bold text-sm mr-auto">
              <span className="w-6 h-6 rounded-lg bg-emerald-500 grid place-items-center"><Sparkles size={14} /></span>
              Nexapp <span className="text-[10px] font-semibold text-amber-300 bg-amber-300/10 px-1.5 py-0.5 rounded-full">Démo</span>
            </div>
            <div className="flex bg-zinc-800 rounded-full p-1 text-xs font-semibold">
              {[["client", "Vue Client", Smartphone], ["manager", "Vue Gérant", LayoutDashboard]].map(([k, l, I]) => (
                <button key={k} onClick={() => setView(k)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition ${view === k ? "bg-white text-zinc-900" : "text-zinc-400"}`}>
                  <I size={13} />{l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {view === "client" ? (
          <div className="pb-36">
            {/* Hero */}
            <div className="relative h-80">
              <Img src={HERO} className="absolute inset-0 w-full h-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/50 to-transparent" />
              <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 backdrop-blur grid place-items-center text-white"><Heart size={18} /></button>
              <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 backdrop-blur border border-emerald-400/40 text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                  <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" /></span>
                  Ouvert jusqu'à 19h30
                </div>
                <h1 className="mt-3 text-[28px] leading-8 font-extrabold tracking-tight">Institut & Concept Store Élégance</h1>
                <div className="flex items-center gap-2 mt-2 text-sm">
                  <Star size={16} className="fill-amber-400 text-amber-400" />
                  <b>4.9 ★</b><span className="text-zinc-300">(128 avis)</span>
                  <BadgeCheck size={16} className="text-emerald-400 ml-1" /><span className="text-zinc-300">Vérifié</span>
                </div>
              </div>
            </div>

            {/* Localisation */}
            <div className="px-4 -mt-1 pt-4">
              <div className="rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
                <div className="relative h-28 bg-zinc-100 overflow-hidden">
                  <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(#d4d4d8 1px,transparent 1px),linear-gradient(90deg,#d4d4d8 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
                  <div className="absolute -left-6 top-12 w-[120%] h-3 bg-white rotate-[-8deg]" />
                  <div className="absolute left-10 -top-4 h-40 w-3 bg-white rotate-12" />
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <span className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping" />
                    <span className="relative w-10 h-10 rounded-full bg-emerald-500 text-white grid place-items-center shadow-lg"><MapPin size={20} /></span>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-3">
                    <Landmark size={18} className="text-amber-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-amber-700">Repère exact</p>
                      <p className="text-sm text-zinc-800 font-medium">Quartier Louis, face à la pharmacie, 2e portail bleu</p>
                    </div>
                  </div>
                  <a href="https://www.google.com/maps/search/?api=1&query=Quartier+Louis+Libreville" target="_blank" rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-zinc-900 text-white font-semibold py-3.5 rounded-2xl active:scale-[.98] transition">
                    <Navigation size={17} /> Itinéraire GPS
                  </a>
                </div>
              </div>
            </div>

            {/* Onglets */}
            <div className="sticky top-[52px] z-20 bg-white/90 backdrop-blur px-4 py-3">
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {[["services", "Prestations & RDV", Scissors], ["shop", "Boutique & Stock", Store], ["reviews", "Avis Clients", Star]].map(([k, l, I]) => (
                  <button key={k} onClick={() => setTab(k)}
                    className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 rounded-full text-sm font-semibold transition ${tab === k ? "bg-zinc-900 text-white shadow-lg" : "bg-zinc-100 text-zinc-600"}`}>
                    <I size={15} />{l}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 space-y-3">
              {tab === "services" && SERVICES.map((p) => <Card key={p.id} p={p} />)}
              {tab === "shop" && PRODUCTS.map((p) => <Card key={p.id} p={p} />)}
              {tab === "reviews" && (
                <>
                  <div className="flex items-center gap-4 bg-zinc-900 text-white rounded-3xl p-5">
                    <div className="text-5xl font-extrabold">4.9</div>
                    <div>
                      <div className="flex gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} size={16} className="fill-amber-400 text-amber-400" />)}</div>
                      <p className="text-sm text-zinc-400 mt-1">128 avis · 98% de clientes satisfaites</p>
                    </div>
                  </div>
                  {REVIEWS.map((r) => (
                    <div key={r.n} className="bg-zinc-50 rounded-3xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-bold grid place-items-center">{r.n[0]}</div>
                        <div className="flex-1"><p className="font-semibold text-sm">{r.n}</p><p className="text-xs text-zinc-500">{r.d}</p></div>
                        <div className="flex items-center gap-1 text-amber-500 text-sm font-bold"><Star size={14} className="fill-amber-400" />5</div>
                      </div>
                      <p className="text-sm text-zinc-700 mt-3 leading-relaxed">{r.t}</p>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Barre panier */}
            {count > 0 && (
              <div className="fixed bottom-0 inset-x-0 max-w-[430px] mx-auto z-30 p-4 bg-gradient-to-t from-white via-white to-transparent">
                <button onClick={() => setSheet(true)} className="w-full flex items-center justify-between bg-zinc-900 text-white rounded-2xl pl-4 pr-3 py-3 shadow-2xl active:scale-[.98] transition">
                  <span className="flex items-center gap-3">
                    <span className="relative w-10 h-10 rounded-xl bg-white/10 grid place-items-center"><ShoppingBag size={19} />
                      <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-[11px] font-bold w-5 h-5 rounded-full grid place-items-center">{count}</span>
                    </span>
                    <span className="text-left"><span className="block text-xs text-zinc-400">Total</span><span className="block font-bold">{fmt(total)}</span></span>
                  </span>
                  <span className="flex items-center gap-1 bg-emerald-500 px-4 py-2.5 rounded-xl font-bold text-sm">Continuer <ChevronRight size={16} /></span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-zinc-50 min-h-screen pb-10">
            <div className="bg-zinc-900 text-white px-5 pt-5 pb-8 rounded-b-[2rem]">
              <p className="text-zinc-400 text-sm">Bonjour 👋</p>
              <h1 className="text-2xl font-extrabold">Tableau de bord</h1>
              <p className="text-sm text-zinc-400">Institut & Concept Store Élégance</p>
            </div>
            <div className="px-4 -mt-5 space-y-3">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-3xl p-5 shadow-xl shadow-emerald-500/20">
                <div className="flex items-center gap-2 text-emerald-100 text-sm"><Wallet size={16} /> Chiffre du jour</div>
                <p className="text-3xl font-extrabold mt-1">{fmt(todayRevenue)}</p>
                <p className="text-xs text-emerald-100 mt-1">Commandes confirmées ou terminées aujourd'hui</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-3xl p-4 shadow-sm border border-zinc-100">
                  <Users size={18} className="text-amber-500" />
                  <p className="text-2xl font-extrabold mt-2">{running}</p>
                  <p className="text-xs text-zinc-500">Commandes en cours</p>
                </div>
                <div className="bg-white rounded-3xl p-4 shadow-sm border border-zinc-100">
                  <Smile size={18} className="text-amber-500" />
                  <p className="text-2xl font-extrabold mt-2">98%</p>
                  <p className="text-xs text-zinc-500">Satisfaction</p>
                </div>
              </div>

              <h2 className="font-bold text-zinc-900 pt-2 px-1">Commandes ({orders.length})</h2>
              {orders.map((o) => (
                <div key={o.id} className="bg-white rounded-3xl p-4 shadow-sm border border-zinc-100">
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="font-bold text-zinc-900">{o.client}</p><p className="text-xs text-zinc-400">{o.id}</p></div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS[o.status]}`}>{o.status}</span>
                  </div>
                  <p className="text-sm text-zinc-600 mt-2">{o.items}</p>
                  <div className="flex items-center gap-3 text-xs text-zinc-500 mt-2">
                    <span className="flex items-center gap-1"><CalendarDays size={12} />{o.slot}</span>
                    <span>{o.pay}</span>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-100">
                    <span className="font-extrabold">{fmt(o.total)}</span>
                    {NEXT[o.status] && (
                      <button onClick={() => advance(o.id)} className="text-xs font-bold bg-zinc-900 text-white px-3.5 py-2 rounded-full active:scale-95">
                        Passer en « {NEXT[o.status]} »
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button onClick={() => relance(orders.find((o) => o.status === "Terminé / Livré") || orders[0])}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/30 active:scale-[.98] transition">
                <Send size={18} /> Relance Satisfaction WhatsApp
              </button>
              <p className="text-xs text-zinc-400 text-center px-4">Message pré-rempli : « Merci pour votre visite chez Élégance ! Comment s'est passée votre expérience ? »</p>
            </div>
          </div>
        )}

        {/* Bottom sheet */}
        <div className={`fixed inset-0 z-40 transition ${sheet ? "visible" : "invisible"}`}>
          <div onClick={() => setSheet(false)} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${sheet ? "opacity-100" : "opacity-0"}`} />
          <div className={`absolute bottom-0 inset-x-0 max-w-[430px] mx-auto bg-white rounded-t-[2rem] max-h-[92vh] overflow-y-auto transition-transform duration-300 ease-out ${sheet ? "translate-y-0" : "translate-y-full"}`}>
            <div className="sticky top-0 bg-white pt-3 pb-2 px-5 z-10">
              <div className="w-10 h-1.5 bg-zinc-200 rounded-full mx-auto" />
              <div className="flex items-center justify-between mt-3">
                <h2 className="text-xl font-extrabold">Finaliser ma commande</h2>
                <button onClick={() => setSheet(false)} className="w-9 h-9 rounded-full bg-zinc-100 grid place-items-center"><X size={18} /></button>
              </div>
            </div>
            <div className="px-5 pb-6 space-y-5">
              <div className="bg-zinc-50 rounded-2xl p-3 space-y-1.5">
                {lines.map((p) => (
                  <div key={p.id} className="flex justify-between text-sm"><span className="text-zinc-700">{p.name} ×{cart[p.id]}</span><b>{fmt(p.price * cart[p.id])}</b></div>
                ))}
                <div className="flex justify-between pt-2 border-t border-zinc-200 font-extrabold"><span>Total</span><span>{fmt(total)}</span></div>
              </div>

              <div>
                <p className="font-bold mb-2 flex items-center gap-2"><CalendarDays size={16} className="text-emerald-600" /> Date & heure</p>
                <div className="flex gap-2 mb-2">
                  {dayLabels.map((l, i) => (
                    <button key={l} onClick={() => setDay(i)} className={`flex-1 py-2.5 rounded-full text-sm font-semibold capitalize ${day === i ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"}`}>{l}</button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {SLOTS.map((s) => (
                    <button key={s} onClick={() => setSlot(s)} className={`py-2.5 rounded-full text-sm font-bold border transition ${slot === s ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/30" : "border-zinc-200 text-zinc-700"}`}>{s}</button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-bold mb-2 flex items-center gap-2"><Wallet size={16} className="text-emerald-600" /> Paiement</p>
                <div className="space-y-2.5">
                  <div onClick={() => setPay("momo")} className={`cursor-pointer rounded-2xl p-4 border-2 transition ${pay === "momo" ? "border-emerald-500 bg-emerald-50/60" : "border-zinc-200"}`}>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white grid place-items-center shrink-0"><Smartphone size={18} /></div>
                      <div className="flex-1">
                        <p className="font-bold text-sm">Avance Mobile Money Airtel/Moov</p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full mt-1"><Sparkles size={10} />Confirmation prioritaire</span>
                      </div>
                      <span className={`w-6 h-6 rounded-full grid place-items-center ${pay === "momo" ? "bg-emerald-500 text-white" : "border-2 border-zinc-300"}`}>{pay === "momo" && <Check size={14} strokeWidth={3} />}</span>
                    </div>
                    {pay === "momo" && (
                      <button onClick={(e) => { e.stopPropagation(); copyNumber(); }} className="mt-3 w-full flex items-center justify-between bg-white border border-emerald-200 rounded-xl px-4 py-3">
                        <span className="font-extrabold tracking-wider">{PAY_NUMBER}</span>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">{copied ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier</>}</span>
                      </button>
                    )}
                  </div>
                  <div onClick={() => setPay("cash")} className={`cursor-pointer rounded-2xl p-4 border-2 flex items-center gap-3 transition ${pay === "cash" ? "border-emerald-500 bg-emerald-50/60" : "border-zinc-200"}`}>
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 grid place-items-center shrink-0"><Store size={18} /></div>
                    <p className="flex-1 font-bold text-sm">Paiement sur place / livraison</p>
                    <span className={`w-6 h-6 rounded-full grid place-items-center ${pay === "cash" ? "bg-emerald-500 text-white" : "border-2 border-zinc-300"}`}>{pay === "cash" && <Check size={14} strokeWidth={3} />}</span>
                  </div>
                </div>
              </div>

              <button onClick={order} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-emerald-500/30 active:scale-[.98] transition">
                <MessageCircle size={20} /> Commander sur WhatsApp
              </button>
            </div>
          </div>
        </div>

        {toast && (
          <div className="fixed top-20 inset-x-0 z-50 flex justify-center pointer-events-none">
            <div className="bg-zinc-900 text-white text-sm font-semibold px-5 py-3 rounded-full shadow-2xl flex items-center gap-2"><Check size={16} className="text-emerald-400" />{toast}</div>
          </div>
        )}
      </div>
    </div>
  );
}
