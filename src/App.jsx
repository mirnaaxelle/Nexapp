import React, { useState, useEffect } from "react";
import {
  Scissors,
  ShoppingBag,
  MapPin,
  Navigation,
  Clock,
  Copy,
  Check,
  Plus,
  Minus,
  Trash2,
  Send,
  Store,
  User,
  Phone,
  Calendar,
  CreditCard,
  Wallet,
  MessageCircle,
  CheckCircle2,
  Package,
  Sparkles,
  Smartphone,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  CONSTANTES & DONNÉES D'EXEMPLE                                     */
/* ------------------------------------------------------------------ */

const SHOP = {
  name: "Institut Élégance Libreville",
  shortName: "Institut Élégance",
  merchantWhatsApp: "24177000000",
  merchantMoney: "077 00 00 00",
  landmark: "Quartier Louis, face à la pharmacie, 2e portail bleu",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Quartier+Louis+Libreville+Gabon",
};

const SERVICES = [
  { id: "s1", name: "Tresses africaines (box braids)", category: "Coiffure", duration: "3 h", price: 25000 },
  { id: "s2", name: "Brushing & mise en forme", category: "Coiffure", duration: "1 h", price: 8000 },
  { id: "s3", name: "Pose de vernis semi-permanent", category: "Onglerie", duration: "1 h", price: 10000 },
  { id: "s4", name: "Pose gel / capsules", category: "Onglerie", duration: "1 h 30", price: 18000 },
  { id: "s5", name: "Soin visage hydratant", category: "Soins", duration: "45 min", price: 15000 },
  { id: "s6", name: "Massage relaxant du dos", category: "Soins", duration: "1 h", price: 20000 },
];

const PRODUCTS = [
  { id: "p1", name: "Huile de ricin noire 100 ml", category: "Produits capillaires", price: 4500, stock: 12 },
  { id: "p2", name: "Beurre de karité pur 200 g", category: "Produits capillaires", price: 6000, stock: 8 },
  { id: "p3", name: "Shampoing hydratant 250 ml", category: "Produits capillaires", price: 7500, stock: 5 },
  { id: "p4", name: "Bonnet satin anti-frisottis", category: "Accessoires", price: 3500, stock: 20 },
  { id: "p5", name: "Peigne afro en bois", category: "Accessoires", price: 2500, stock: 15 },
  { id: "p6", name: "Foulard / bandeau wax", category: "Accessoires", price: 3000, stock: 0 },
];

const TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00",
  "14:00", "15:00", "16:00", "17:00", "18:00",
];

const STATUSES = ["En attente", "Confirmé", "Terminé / Livré"];

const STORAGE_KEY = "nexapp_orders_v1";

const fcfa = (n) => `${Number(n || 0).toLocaleString("fr-FR")} FCFA`;

const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
};

const addDaysISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
};

const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const cleanPhone = (phone) => {
  let p = String(phone || "").replace(/[^\d]/g, "");
  if (p.startsWith("00")) p = p.slice(2);
  // Numéro local gabonais (ex: 077 12 34 56 ou 7712345 6) -> préfixe 241
  if (p.startsWith("0")) p = "241" + p.slice(1);
  else if (!p.startsWith("241") && p.length <= 9) p = "241" + p;
  return p;
};

const SAMPLE_ORDERS = [
  {
    id: "NX-1001",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    customerName: "Mireille Ndong",
    customerPhone: "077 12 34 56",
    items: [
      { type: "service", name: "Tresses africaines (box braids)", qty: 1, price: 25000, duration: "3 h" },
    ],
    appointmentDate: addDaysISO(1),
    appointmentTime: "10:00",
    total: 25000,
    payment: "mobile_money",
    status: "En attente",
  },
  {
    id: "NX-1002",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    customerName: "Josiane Obame",
    customerPhone: "066 45 67 89",
    items: [
      { type: "service", name: "Pose gel / capsules", qty: 1, price: 18000, duration: "1 h 30" },
      { type: "product", name: "Huile de ricin noire 100 ml", qty: 2, price: 4500 },
    ],
    appointmentDate: todayISO(),
    appointmentTime: "15:00",
    total: 27000,
    payment: "on_site",
    status: "Confirmé",
  },
  {
    id: "NX-1003",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    customerName: "Carine Mbadinga",
    customerPhone: "074 98 76 54",
    items: [
      { type: "product", name: "Bonnet satin anti-frisottis", qty: 2, price: 3500 },
      { type: "product", name: "Beurre de karité pur 200 g", qty: 1, price: 6000 },
    ],
    appointmentDate: "",
    appointmentTime: "",
    total: 13000,
    payment: "on_site",
    status: "Terminé / Livré",
  },
];

/* ------------------------------------------------------------------ */
/*  COMPOSANT PRINCIPAL                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [view, setView] = useState("client"); // "client" | "merchant"
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Chargement depuis localStorage (avec exemples au premier démarrage)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setOrders(JSON.parse(raw));
      } else {
        setOrders(SAMPLE_ORDERS);
      }
    } catch (e) {
      setOrders(SAMPLE_ORDERS);
    }
    setLoaded(true);
  }, []);

  // Sauvegarde automatique
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch (e) {
      /* stockage indisponible */
    }
  }, [orders, loaded]);

  // Synchronisation entre onglets
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setOrders(JSON.parse(e.newValue));
        } catch (err) {
          /* ignore */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addOrder = (order) => setOrders((prev) => [order, ...prev]);

  const updateStatus = (id, status) =>
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));

  const deleteOrder = (id) =>
    setOrders((prev) => prev.filter((o) => o.id !== id));

  const pendingCount = orders.filter((o) => o.status === "En attente").length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <TopBar view={view} setView={setView} pendingCount={pendingCount} />
      <main className="mx-auto w-full max-w-md px-4 pb-24 pt-4 sm:max-w-xl md:max-w-2xl">
        {view === "client" ? (
          <ClientView
            onOrder={(order) => {
              addOrder(order);
            }}
          />
        ) : (
          <MerchantView
            orders={orders}
            onStatus={updateStatus}
            onDelete={deleteOrder}
          />
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  BARRE DE NAVIGATION (MODE DÉMO)                                    */
/* ------------------------------------------------------------------ */

function TopBar({ view, setView, pendingCount }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-4 py-3 sm:max-w-xl md:max-w-2xl">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Sparkles size={18} />
          </div>
          <div className="leading-tight">
            <p className="text-lg font-extrabold tracking-tight text-slate-900">
              Nexapp
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
              Mode Démo
            </p>
          </div>
        </div>

        <div className="flex rounded-full bg-slate-100 p-1">
          <button
            onClick={() => setView("client")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              view === "client"
                ? "bg-slate-900 text-white shadow"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User size={14} />
            Vue Client
          </button>
          <button
            onClick={() => setView("merchant")}
            className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              view === "merchant"
                ? "bg-slate-900 text-white shadow"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Store size={14} />
            Vue Commerçant
            {pendingCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  VUE CLIENT                                                         */
/* ------------------------------------------------------------------ */

function ClientView({ onOrder }) {
  const [tab, setTab] = useState("services"); // "services" | "products"
  const [selectedServices, setSelectedServices] = useState([]); // ids
  const [cart, setCart] = useState({}); // { productId: qty }
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("on_site"); // "mobile_money" | "on_site"
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(null);

  const toggleService = (id) =>
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  const addToCart = (p) =>
    setCart((prev) => {
      const current = prev[p.id] || 0;
      if (current >= p.stock) return prev;
      return { ...prev, [p.id]: current + 1 };
    });

  const removeFromCart = (p) =>
    setCart((prev) => {
      const current = prev[p.id] || 0;
      const next = { ...prev };
      if (current <= 1) delete next[p.id];
      else next[p.id] = current - 1;
      return next;
    });

  const chosenServices = SERVICES.filter((s) => selectedServices.includes(s.id));
  const chosenProducts = PRODUCTS.filter((p) => cart[p.id]).map((p) => ({
    ...p,
    qty: cart[p.id],
  }));

  const servicesTotal = chosenServices.reduce((a, s) => a + s.price, 0);
  const productsTotal = chosenProducts.reduce((a, p) => a + p.price * p.qty, 0);
  const total = servicesTotal + productsTotal;
  const itemCount = chosenServices.length + chosenProducts.reduce((a, p) => a + p.qty, 0);

  const copyNumber = async () => {
    const number = SHOP.merchantMoney;
    try {
      await navigator.clipboard.writeText(number.replace(/\s/g, ""));
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = number.replace(/\s/g, "");
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch (err) {
        /* ignore */
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const validate = () => {
    const e = {};
    if (itemCount === 0) e.cart = "Ajoutez au moins une prestation ou un article.";
    if (chosenServices.length > 0) {
      if (!date) e.date = "Choisissez une date.";
      if (!time) e.time = "Choisissez un créneau horaire.";
    }
    if (!name.trim()) e.name = "Votre nom est requis.";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8) e.phone = "Numéro WhatsApp invalide.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildMessage = (orderId) => {
    const lines = [];
    lines.push(`*NOUVELLE COMMANDE - ${SHOP.shortName}*`);
    lines.push(`Réf : ${orderId}`);
    lines.push("");
    lines.push(`*Client :* ${name.trim()}`);
    lines.push(`*WhatsApp :* ${phone.trim()}`);
    lines.push("");

    if (chosenServices.length > 0) {
      lines.push("*Prestations :*");
      chosenServices.forEach((s) =>
        lines.push(`- ${s.name} (${s.duration}) : ${fcfa(s.price)}`)
      );
      lines.push(`*Rendez-vous :* ${formatDate(date)} à ${time}`);
      lines.push("");
    }

    if (chosenProducts.length > 0) {
      lines.push("*Articles :*");
      chosenProducts.forEach((p) =>
        lines.push(`- ${p.qty} x ${p.name} : ${fcfa(p.price * p.qty)}`)
      );
      lines.push("");
    }

    lines.push(`*TOTAL : ${fcfa(total)}*`);
    lines.push(
      `*Paiement :* ${
        payment === "mobile_money"
          ? `Avance par Mobile Money (Airtel/Moov) vers ${SHOP.merchantMoney}`
          : "Après prestation / à la livraison"
      }`
    );
    lines.push("");
    lines.push("Merci de confirmer ma commande. 🙏");
    return lines.join("\n");
  };

  const submit = () => {
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const orderId = `NX-${Date.now().toString().slice(-6)}`;
    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customerName: name.trim(),
      customerPhone: phone.trim(),
      items: [
        ...chosenServices.map((s) => ({
          type: "service",
          name: s.name,
          qty: 1,
          price: s.price,
          duration: s.duration,
        })),
        ...chosenProducts.map((p) => ({
          type: "product",
          name: p.name,
          qty: p.qty,
          price: p.price,
        })),
      ],
      appointmentDate: chosenServices.length > 0 ? date : "",
      appointmentTime: chosenServices.length > 0 ? time : "",
      total,
      payment,
      status: "En attente",
    };

    onOrder(order);

    const url = `https://wa.me/${SHOP.merchantWhatsApp}?text=${encodeURIComponent(
      buildMessage(orderId)
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");

    setSuccess(orderId);
    setSelectedServices([]);
    setCart({});
    setDate("");
    setTime("");
    setName("");
    setPhone("");
    setPayment("on_site");
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const categories = (list) => [...new Set(list.map((i) => i.category))];

  return (
    <div className="space-y-4">
      {/* Message de succès */}
      {success && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={22} />
          <div className="flex-1">
            <p className="font-bold text-emerald-800">Commande enregistrée !</p>
            <p className="text-sm text-emerald-700">
              Référence {success}. Elle est visible dans la Vue Commerçant.
              WhatsApp s'est ouvert avec votre récapitulatif.
            </p>
          </div>
          <button
            onClick={() => setSuccess(null)}
            className="text-xs font-semibold text-emerald-700 underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* En-tête boutique */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-slate-900 to-blue-950 p-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold leading-tight">{SHOP.name}</h1>
              <p className="mt-1 text-sm text-slate-300">
                Coiffure · Onglerie · Soins · Produits de beauté
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              Ouvert
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-300">
            <Clock size={14} />
            Lun – Sam · 08h00 – 19h00
          </div>
        </div>

        <div className="space-y-3 p-4">
          <a
            href={SHOP.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-900 hover:text-white"
          >
            <Navigation size={18} />
            Itinéraire Google Maps
          </a>

          <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-700">
              <MapPin size={16} />
              Point de repère
            </div>
            <p className="mt-1.5 text-base font-bold leading-snug text-slate-900">
              {SHOP.landmark}
            </p>
          </div>
        </div>
      </section>

      {/* Erreur panier */}
      {errors.cart && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errors.cart}
        </div>
      )}

      {/* Onglets catalogue */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-2 gap-1 p-2">
          <button
            onClick={() => setTab("services")}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${
              tab === "services"
                ? "bg-slate-900 text-white"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Scissors size={16} />
            Prestations / Services
          </button>
          <button
            onClick={() => setTab("products")}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${
              tab === "products"
                ? "bg-slate-900 text-white"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ShoppingBag size={16} />
            Articles en stock
          </button>
        </div>

        {/* Onglet 1 : Services */}
        {tab === "services" && (
          <div className="space-y-5 p-4 pt-2">
            {categories(SERVICES).map((cat) => (
              <div key={cat}>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-blue-900">
                  {cat}
                </h3>
                <div className="space-y-2">
                  {SERVICES.filter((s) => s.category === cat).map((s) => {
                    const active = selectedServices.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleService(s.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 p-3 text-left transition ${
                          active
                            ? "border-emerald-500 bg-emerald-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{s.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <Clock size={12} /> {s.duration}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-sm font-extrabold text-blue-950">
                            {fcfa(s.price)}
                          </span>
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                              active
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-slate-300 text-transparent"
                            }`}
                          >
                            <Check size={14} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Date & créneau */}
            <div className="rounded-xl bg-slate-50 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Calendar size={16} className="text-emerald-600" />
                Date et créneau du rendez-vous
                <span className="text-red-500">*</span>
              </h3>
              <input
                type="date"
                min={todayISO()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full rounded-xl border-2 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-500 ${
                  errors.date ? "border-red-400" : "border-slate-200"
                }`}
              />
              {errors.date && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.date}</p>
              )}

              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                {TIME_SLOTS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTime(t)}
                    className={`rounded-lg border-2 py-2 text-xs font-bold transition ${
                      time === t
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {errors.time && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.time}</p>
              )}
              <p className="mt-2 text-[11px] text-slate-500">
                Obligatoire pour toute prestation sélectionnée.
              </p>
            </div>
          </div>
        )}

        {/* Onglet 2 : Produits */}
        {tab === "products" && (
          <div className="space-y-5 p-4 pt-2">
            {categories(PRODUCTS).map((cat) => (
              <div key={cat}>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-blue-900">
                  {cat}
                </h3>
                <div className="space-y-2">
                  {PRODUCTS.filter((p) => p.category === cat).map((p) => {
                    const qty = cart[p.id] || 0;
                    const out = p.stock === 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 ${
                          qty > 0
                            ? "border-emerald-500 bg-emerald-50"
                            : "border-slate-200 bg-white"
                        } ${out ? "opacity-60" : ""}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-blue-950">
                            <Package size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold leading-snug text-slate-900">
                              {p.name}
                            </p>
                            <p className="text-sm font-extrabold text-blue-950">
                              {fcfa(p.price)}
                            </p>
                            <p
                              className={`text-xs font-medium ${
                                out
                                  ? "text-red-600"
                                  : p.stock <= 5
                                  ? "text-amber-600"
                                  : "text-slate-500"
                              }`}
                            >
                              {out ? "Rupture de stock" : `${p.stock} en stock`}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {qty === 0 ? (
                            <button
                              disabled={out}
                              onClick={() => addToCart(p)}
                              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                            >
                              <Plus size={14} />
                              Ajouter au panier
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 rounded-xl bg-white px-1 py-1 shadow-sm">
                              <button
                                onClick={() => removeFromCart(p)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-5 text-center text-sm font-extrabold">
                                {qty}
                              </span>
                              <button
                                onClick={() => addToCart(p)}
                                disabled={qty >= p.stock}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:bg-slate-300"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Récapitulatif */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
          <ShoppingBag size={18} className="text-emerald-600" />
          Mon récapitulatif
        </h2>

        {itemCount === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
            Votre sélection est vide. Choisissez une prestation ou un article.
          </p>
        ) : (
          <div className="space-y-2">
            {chosenServices.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.duration}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-blue-950">{fcfa(s.price)}</span>
                  <button
                    onClick={() => toggleService(s.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Retirer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {chosenProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">
                    {p.qty} × {fcfa(p.price)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-blue-950">
                    {fcfa(p.price * p.qty)}
                  </span>
                  <button
                    onClick={() =>
                      setCart((prev) => {
                        const next = { ...prev };
                        delete next[p.id];
                        return next;
                      })
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Retirer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}

            {chosenServices.length > 0 && date && time && (
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <Calendar size={14} className="text-emerald-600" />
                Rendez-vous le {formatDate(date)} à {time}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-sm font-bold text-slate-600">Total</span>
              <span className="text-xl font-extrabold text-blue-950">{fcfa(total)}</span>
            </div>
          </div>
        )}
      </section>

      {/* Coordonnées client */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
          <User size={18} className="text-emerald-600" />
          Vos coordonnées
        </h2>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Nom complet
            </label>
            <div
              className={`flex items-center gap-2 rounded-xl border-2 bg-white px-3 focus-within:border-emerald-500 ${
                errors.name ? "border-red-400" : "border-slate-200"
              }`}
            >
              <User size={16} className="text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex : Marie Moussavou"
                className="w-full bg-transparent py-2.5 text-sm font-medium outline-none"
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Numéro WhatsApp
            </label>
            <div
              className={`flex items-center gap-2 rounded-xl border-2 bg-white px-3 focus-within:border-emerald-500 ${
                errors.phone ? "border-red-400" : "border-slate-200"
              }`}
            >
              <Phone size={16} className="text-slate-400" />
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex : 077 12 34 56"
                className="w-full bg-transparent py-2.5 text-sm font-medium outline-none"
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>
            )}
          </div>
        </div>
      </section>

      {/* Paiement */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
          <CreditCard size={18} className="text-emerald-600" />
          Mode de paiement
        </h2>

        <div className="space-y-2">
          {/* Option A */}
          <button
            onClick={() => setPayment("mobile_money")}
            className={`w-full rounded-xl border-2 p-3 text-left transition ${
              payment === "mobile_money"
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  payment === "mobile_money"
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-300 text-transparent"
                }`}
              >
                <Check size={12} />
              </span>
              <div>
                <p className="flex items-center gap-2 font-bold text-slate-900">
                  <Smartphone size={16} className="text-blue-950" />
                  Option A : Payer une avance par Mobile Money (Airtel/Moov)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sécurisez votre créneau ou votre article en versant une avance.
                </p>
              </div>
            </div>
          </button>

          {payment === "mobile_money" && (
            <div className="rounded-xl border border-emerald-200 bg-white p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Numéro marchand
              </p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="text-2xl font-extrabold tracking-wide text-blue-950">
                  {SHOP.merchantMoney}
                </p>
                <button
                  onClick={copyNumber}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    copied
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copié !" : "Copier le numéro"}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Effectuez le transfert, puis envoyez votre commande ci-dessous en
                joignant la capture de confirmation sur WhatsApp.
              </p>
            </div>
          )}

          {/* Option B */}
          <button
            onClick={() => setPayment("on_site")}
            className={`w-full rounded-xl border-2 p-3 text-left transition ${
              payment === "on_site"
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  payment === "on_site"
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-300 text-transparent"
                }`}
              >
                <Check size={12} />
              </span>
              <div>
                <p className="flex items-center gap-2 font-bold text-slate-900">
                  <Wallet size={16} className="text-blue-950" />
                  Option B : Payer après prestation / à la livraison
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Vous réglez directement sur place ou à la réception.
                </p>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Action finale */}
      <button
        onClick={submit}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-4 text-base font-extrabold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600 active:scale-[0.99]"
      >
        <Send size={20} />
        Envoyer ma commande sur WhatsApp
      </button>
      <p className="pb-2 text-center text-[11px] text-slate-500">
        Votre commande sera enregistrée puis envoyée à {SHOP.shortName} via WhatsApp.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  VUE COMMERÇANT                                                     */
/* ------------------------------------------------------------------ */

function MerchantView({ orders, onStatus, onDelete }) {
  const [filter, setFilter] = useState("Tous");

  const counts = {
    Tous: orders.length,
    "En attente": orders.filter((o) => o.status === "En attente").length,
    Confirmé: orders.filter((o) => o.status === "Confirmé").length,
    "Terminé / Livré": orders.filter((o) => o.status === "Terminé / Livré").length,
  };

  const revenue = orders
    .filter((o) => o.status === "Terminé / Livré")
    .reduce((a, o) => a + o.total, 0);

  const visible =
    filter === "Tous" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-4">
      {/* Titre */}
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 to-blue-950 p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
          Tableau de bord
        </p>
        <h1 className="mt-1 text-xl font-extrabold">{SHOP.name}</h1>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-2xl font-extrabold">{orders.length}</p>
            <p className="text-xs text-slate-300">Commandes & RDV</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-lg font-extrabold leading-8">{fcfa(revenue)}</p>
            <p className="text-xs text-slate-300">Encaissé (terminé / livré)</p>
          </div>
        </div>
      </section>

      {/* Filtres */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {["Tous", ...STATUSES].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition ${
              filter === f
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            }`}
          >
            {f} ({counts[f]})
          </button>
        ))}
      </div>

      {/* Liste */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Package className="mx-auto text-slate-300" size={36} />
          <p className="mt-2 text-sm font-medium text-slate-500">
            Aucune commande dans cette catégorie.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              onStatus={onStatus}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function statusStyle(status) {
  if (status === "En attente") return "bg-amber-100 text-amber-800";
  if (status === "Confirmé") return "bg-blue-100 text-blue-900";
  return "bg-emerald-100 text-emerald-800";
}

function OrderCard({ order, onStatus, onDelete }) {
  const idx = STATUSES.indexOf(order.status);
  const next = STATUSES[idx + 1];
  const isDone = order.status === "Terminé / Livré";

  const followUp = () => {
    const msg = `Bonjour ${order.customerName}, merci pour votre confiance chez Institut Élégance ! Avez-vous bien reçu votre colis / êtes-vous satisfait(e) de notre prestation ? Répondez-nous ici.`;
    const url = `https://wa.me/${cleanPhone(order.customerPhone)}?text=${encodeURIComponent(
      msg
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const created = new Date(order.createdAt);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* En-tête */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {order.id} ·{" "}
            {created.toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "short",
            })}{" "}
            {created.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
          <h3 className="mt-0.5 flex items-center gap-1.5 text-base font-extrabold text-slate-900">
            <User size={16} className="text-blue-950" />
            {order.customerName}
          </h3>
          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <Phone size={14} />
            {order.customerPhone}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
            order.status
          )}`}
        >
          {order.status}
        </span>
      </div>

      {/* Articles / prestations */}
      <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3">
        {order.items.map((it, i) => (
          <li key={i} className="flex items-start justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-start gap-2 text-slate-800">
              {it.type === "service" ? (
                <Scissors size={14} className="mt-0.5 shrink-0 text-emerald-600" />
              ) : (
                <ShoppingBag size={14} className="mt-0.5 shrink-0 text-blue-950" />
              )}
              <span>
                {it.type === "product" && it.qty > 1 ? `${it.qty} × ` : ""}
                {it.name}
                {it.duration ? (
                  <span className="text-xs text-slate-500"> ({it.duration})</span>
                ) : null}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-slate-700">
              {fcfa(it.price * it.qty)}
            </span>
          </li>
        ))}
      </ul>

      {/* Infos */}
      <div className="mt-3 space-y-1.5 text-sm">
        {order.appointmentDate && (
          <p className="flex items-center gap-2 font-semibold text-slate-800">
            <Calendar size={15} className="text-emerald-600" />
            RDV le {formatDate(order.appointmentDate)} à {order.appointmentTime}
          </p>
        )}
        <p className="flex items-center gap-2 text-slate-700">
          {order.payment === "mobile_money" ? (
            <Smartphone size={15} className="text-blue-950" />
          ) : (
            <Wallet size={15} className="text-blue-950" />
          )}
          {order.payment === "mobile_money"
            ? "Avance Mobile Money (Airtel/Moov)"
            : "Paiement après prestation / à la livraison"}
        </p>
        <div className="flex items-center justify-between border-t border-slate-100 pt-2">
          <span className="text-sm font-bold text-slate-500">Total</span>
          <span className="text-lg font-extrabold text-blue-950">
            {fcfa(order.total)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-3 space-y-2">
        {/* Progression du statut */}
        <div className="flex items-center gap-1">
          {STATUSES.map((s, i) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${
                i <= idx ? "bg-emerald-500" : "bg-slate-200"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {next && (
            <button
              onClick={() => onStatus(order.id, next)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <CheckCircle2 size={15} />
              Passer à « {next} »
            </button>
          )}

          {idx > 0 && (
            <button
              onClick={() => onStatus(order.id, STATUSES[idx - 1])}
              className="rounded-xl border-2 border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 hover:border-slate-300"
            >
              Revenir en arrière
            </button>
          )}

          <button
            onClick={() => {
              if (window.confirm("Supprimer cette commande ?")) onDelete(order.id);
            }}
            className="rounded-xl border-2 border-slate-200 p-2.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            aria-label="Supprimer"
          >
            <Trash2 size={15} />
          </button>
        </div>

        {isDone && (
          <button
            onClick={followUp}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-600"
          >
            <MessageCircle size={18} />
            Suivi Client WhatsApp
          </button>
        )}
      </div>
    </article>
  );
}
