import React, { useState, useEffect, useRef } from "react";
import {
  Clock, MapPin, MessageCircle, Navigation, ShoppingBag, Scissors, ClipboardList, Settings,
  X, Check, Plus, Trash2, Star, Printer, Lock, Delete, Store, Users, TrendingUp, Copy,
  ArrowLeft, Wallet, Crown, Ban, Phone, ShieldCheck, Calendar, ChevronDown, Smartphone,
} from "lucide-react";

/* ---------- Connexion Supabase ---------- */
const SUPABASE_URL = "https://ulafxatwesfwdqwjacdw.supabase.co";
const SUPABASE_KEY = "sb_publishable_sJqB-_5ASbDZOUULUrA6IA_ThzHwbXU";
const SB_HEADERS = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };

const ADMIN_PIN = "241901"; // Code Super-Admin Fondateur (6 chiffres)
const sbList = async () => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores?select=slug,data&order=slug.asc`, { headers: SB_HEADERS });
  if (!r.ok) throw new Error("Impossible de charger les boutiques (vérifiez les règles d'accès de la table nexapp_stores).");
  return r.json();
};
const sbPatch = async (slug, data) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores?slug=eq.${encodeURIComponent(slug)}`, { method: "PATCH", headers: { ...SB_HEADERS, Prefer: "return=representation" }, body: JSON.stringify({ data }) });
  if (!r.ok || !(await r.json()).length) throw new Error("Mise à jour refusée par Supabase (vérifiez les règles d'accès en écriture).");
};

/* ---------- Paiement Mobile Money via /api/pay (Vercel) ---------- */
const OP_CODE = { "Airtel Money": "airtel", "Moov Money": "moov" }; // valeur envoyée dans « operator »
const PAY_WAIT = "Envoi de la demande sur votre téléphone... Validez votre code PIN Mobile Money";
const normPhone = (p) => { let d = (p || "").replace(/\D/g, ""); if (d.startsWith("00241")) d = d.slice(5); else if (d.startsWith("241") && d.length > 9) d = d.slice(3); return d; };
function checkPhone(phone, operator) {
  const d = normPhone(phone);
  const air = /^0(74|77)\d{6}$/.test(d), moov = /^0(60|62|66)\d{6}$/.test(d);
  if (!air && !moov) return { error: "Numéro invalide. Airtel : 074 ou 077… • Moov : 060, 062 ou 066…" };
  if (operator === "Airtel Money" && !air) return { error: "Ce numéro n'est pas un numéro Airtel Money (074 / 077)." };
  if (operator === "Moov Money" && !moov) return { error: "Ce numéro n'est pas un numéro Moov Money (060 / 062 / 066)." };
  return { phone: d };
}
function usePay() {
  const [st, setSt] = useState({ s: "idle", msg: "" });
  const reset = () => setSt({ s: "idle", msg: "" });
  const run = async ({ amount, phone, operator, description, prefix = "NX" }) => {
    const c = checkPhone(phone, operator);
    if (c.error) { setSt({ s: "error", msg: c.error }); return { ok: false }; }
    const reference = `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    setSt({ s: "loading", msg: PAY_WAIT });
    try {
      const res = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: Math.round(amount), phone: c.phone, operator: OP_CODE[operator], reference, description }) });
      let j = {}; try { j = await res.json(); } catch (e) {}
      const txt = (v) => (typeof v === "string" ? v : v ? JSON.stringify(v) : "");
      const ok = res.ok && j.success !== false && !j.error && !["failed", "error", "rejected"].includes(String(j.status || "").toLowerCase());
      if (ok) { setSt({ s: "success", msg: txt(j.message) || "Paiement confirmé ✅" }); return { ok: true, reference: txt(j.reference) || txt(j.transaction_id) || reference }; }
      setSt({ s: "error", msg: txt(j.message) || txt(j.error) || "Le paiement a échoué. Vérifiez votre solde et réessayez." });
    } catch (e) { setSt({ s: "error", msg: "Impossible de joindre le service de paiement. Réessayez dans un instant." }); }
    return { ok: false };
  };
  return [st, run, reset];
}
function PayStatus({ st }) {
  if (st.s === "idle") return null;
  const tone = { loading: "bg-[#F3EDE2] border-[#E2D6C3] text-[#0F3D2E]", success: "bg-[#0F3D2E] border-[#0F3D2E] text-white", error: "bg-rose-50 border-rose-100 text-rose-600" }[st.s];
  return (
    <div className={`${tone} border rounded-2xl px-3 py-2.5 text-sm font-semibold flex items-start gap-2`}>
      {st.s === "loading" && <span className="mt-0.5 w-4 h-4 shrink-0 rounded-full border-2 border-[#0F3D2E] border-t-transparent animate-spin" />}
      {st.s === "success" && <Check size={16} className="mt-0.5 shrink-0" />}
      <span>{st.msg}</span>
    </div>
  );
}

/* ---------- Landing Page commerciale ---------- */
const SUPPORT_WA = "24160439013"; // WhatsApp équipe Nexapp
const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36).replace(/-+$/g, "") || "boutique";

// Création réelle de la boutique dans nexapp_stores (colonnes : slug, data)
async function createStoreInSupabase({ name, quartier, whatsapp, plan, mode = "cash", pinManager, pinOwner, pending = true, ownerName = "", strict = false }) {
  const base = slugify(name);
  const rand3 = () => 100 + Math.floor(Math.random() * 900);
  let slug = `${base}-${rand3()}`;
  const b = seed();
  const amount = SUBS[plan];
  const months = { Mensuel: 1, Trimestriel: 3, Annuel: 12 }[plan];
  const until = new Date(); until.setMonth(until.getMonth() + months);
  const store = {
    ...b,
    status: pending ? "pending" : "active",
    payMode: mode,
    paid: pending ? 0 : amount,
    pins: { manager: pinManager || "1111", owner: pinOwner || "9999" },
    createdAt: iso(),
    config: { ...b.config, name, slogan: `Bienvenue chez ${name}`, quartier: `${quartier}, Libreville`, address: `${quartier}, Libreville`, gps: "", whatsapp, momo: "", cover: "" },
    team: [], services: [], products: [], orders: [],
    sub: { plan, until: pending ? iso() : iso(until) },
    subHistory: pending ? [] : [{ id: uid(), date: iso(), plan, amount, operator: mode === "cash" ? "Espèces" : "Mobile Money direct", ref: "CRÉATION MANUELLE" }],
    shops: [{ id: uid(), name, owner: ownerName, phone: whatsapp, quartier, plan, status: pending ? "attente" : "actif", paid: pending ? 0 : amount }],
  };
  // Enregistrement direct (sans vérification préalable) ; en cas de doublon improbable (409), nouveau numéro
  let saved = false;
  for (let i = 0; i < 4 && !saved; i++) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores`, { method: "POST", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body: JSON.stringify({ slug, data: store }) });
      if (res.ok) saved = true;
      else if (res.status === 409) slug = `${base}-${rand3()}`;
      else break;
    } catch (e) { break; }
  }
  // Sauvegarde locale : l'écran de confirmation s'affiche toujours
  try { localStorage.setItem(`${KEY}_${slug}`, JSON.stringify(store)); } catch (e) {}
  if (!saved && strict) throw new Error("La création de la boutique a échoué. Réessayez.");
  return slug;
}

const FAQ = [
  ["Mes clients doivent-ils télécharger une application ?", "Non. Vos clients ouvrent simplement votre lien dans leur navigateur, réservent ou commandent, puis la discussion se termine sur WhatsApp. Rien à installer."],
  ["Comment j'encaisse les acomptes ?", "Vos clients envoient l'avance par Airtel Money ou Moov Money directement sur votre numéro marchand, affiché et copiable au moment de la commande."],
  ["Puis-je modifier mes tarifs et mon catalogue ?", "Oui, à tout moment depuis l'espace Gérant (Paramètres & Catalogue) : prestations, prix, photos, stocks, horaires et plannings de l'équipe."],
  ["Y a-t-il un support à Libreville ?", "Oui. Notre équipe vous répond sur WhatsApp pour la mise en route et vos questions au quotidien."],
];
const OFFERS = [
  { k: "Mensuel", price: 15000, per: "/ mois", note: "Tout inclus, sans engagement", badge: null, promo: "Offre Spéciale : 1 mois payé = 2 mois offerts + 1 mois de pub gratuite sur nos réseaux !" },
  { k: "Trimestriel", price: 40000, per: "/ 3 mois", note: "Économisez 5 000 FCFA", badge: "Populaire" },
  { k: "Annuel", price: 140000, per: "/ an", note: "2 mois offerts", badge: "Meilleure offre" },
];
const goDemo = () => { window.location.href = "/elegance"; };
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

function SignupModal({ offer, onClose }) {
  const [f, setF] = useState({ name: "", quartier: "", whatsapp: "", mode: "cash", pinM: "", pinO: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [slug, setSlug] = useState(null);
  const [copied, setCopied] = useState(false);
  const url = `https://nexapp.store/${slug}`;
  const modeLabel = f.mode === "cash" ? "Espèces" : "Mobile Money";
  const pin = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "").slice(0, 4) });
  const go = async () => {
    if (!f.name.trim() || !f.quartier.trim() || digits(f.whatsapp).length < 8) return setErr("Renseignez le nom, le quartier et un numéro WhatsApp valide.");
    if (!/^\d{4}$/.test(f.pinM) || !/^\d{4}$/.test(f.pinO)) return setErr("Choisissez un code PIN Gérant et un code PIN Propriétaire de 4 chiffres chacun.");
    if (f.pinM === f.pinO) return setErr("Les deux codes PIN doivent être différents.");
    setBusy(true); setErr("");
    try { setSlug(await createStoreInSupabase({ name: f.name.trim(), quartier: f.quartier.trim(), whatsapp: digits(f.whatsapp), plan: offer.k, mode: f.mode, pinManager: f.pinM, pinOwner: f.pinO })); }
    catch (e) { setErr(e.message || "Une erreur est survenue."); }
    setBusy(false);
  };
  const copy = () => { try { navigator.clipboard.writeText(url); } catch (e) {} setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const wa = `https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(`Bonjour Nexapp, je viens de créer ma boutique « ${f.name.trim()} ».\nForfait : ${offer.k} (${fmt(offer.price)})\nMode de paiement : ${modeLabel}\nMon lien : ${url}`)}`;
  return (
    <Modal title={slug ? "Demande enregistrée ✅" : `Formule ${offer.k}`} onClose={onClose}>
      {slug ? (
        <div className="space-y-4">
          <Badge tone="gold">En attente de validation du paiement</Badge>
          <div className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-2xl p-3">
            <p className={`text-xs font-semibold ${MUTED} mb-1`}>Votre futur lien client</p>
            <p className="font-bold break-all">{url}</p>
            <button onClick={copy} className={`${SAND} mt-2 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1`}><Copy size={12} />{copied ? "Copié" : "Copier le lien"}</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3 text-center"><p className={`text-xs ${MUTED}`}>Votre PIN Gérant</p><p className="text-xl font-extrabold tracking-widest">{f.pinM}</p></div>
            <div className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3 text-center"><p className={`text-xs ${MUTED}`}>Votre PIN Propriétaire</p><p className="text-xl font-extrabold tracking-widest">{f.pinO}</p></div>
          </div>
          <p className={`text-xs ${MUTED}`}>{f.mode === "cash" ? "Remettez le règlement en espèces à l'équipe Nexapp à Libreville." : `Envoyez ${fmt(offer.price)} par Airtel ou Moov au 060 43 90 13.`} Votre boutique sera activée dès réception. Notez vos codes et gardez-les confidentiels.</p>
          <a href={wa} target="_blank" rel="noreferrer" className={`${GREEN} w-full py-3.5 rounded-2xl flex items-center justify-center gap-2`}><MessageCircle size={18} />Notifier l'équipe Nexapp sur WhatsApp</a>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-2xl px-3 py-2 text-sm flex justify-between"><span className="font-semibold">{offer.k}</span><b>{fmt(offer.price)} {offer.per}</b></div>
          {offer.promo && <p className="bg-[#D98A3C]/15 border border-[#D98A3C]/30 text-[#A8611B] rounded-2xl px-3 py-2 text-xs font-bold">🎁 {offer.promo}</p>}
          <input className={INPUT} placeholder="Nom de votre commerce, ex : Salon Belle Étoile" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={INPUT} placeholder="Quartier (Libreville), ex : Nombakélé" value={f.quartier} onChange={(e) => setF({ ...f, quartier: e.target.value })} />
          <input className={INPUT} placeholder="Numéro WhatsApp, ex : 24106778899" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={INPUT} inputMode="numeric" placeholder="PIN Gérant (4 chiffres), ex : 4827" value={f.pinM} onChange={pin("pinM")} />
            <input className={INPUT} inputMode="numeric" placeholder="PIN Propriétaire (4 chiffres), ex : 7351" value={f.pinO} onChange={pin("pinO")} />
          </div>
          <p className="text-xs font-semibold">Mode de règlement</p>
          <div className="grid grid-cols-1 gap-2">
            {[["cash", "Paiement en espèces (remise en main propre à Libreville)"], ["momo", "Transfert Mobile Money direct (Airtel / Moov)"]].map(([k, l]) => (
              <button key={k} onClick={() => setF({ ...f, mode: k })} className={`${f.mode === k ? GREEN : SAND} rounded-xl px-3 py-3 text-sm text-left flex items-center justify-between gap-2`}>{l}{f.mode === k && <Check size={16} />}</button>
            ))}
          </div>
          {f.mode === "momo" && <div className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-2xl p-3 text-sm">Envoyez <b>{fmt(offer.price)}</b> au <b>060 43 90 13</b> (Airtel / Moov), puis notifiez-nous sur WhatsApp.</div>}
          {err && <p className="text-sm text-rose-600 font-semibold">{err}</p>}
          <button disabled={busy} onClick={go} className={`${GOLD} w-full py-3.5 disabled:opacity-60`}>{busy ? "Enregistrement…" : "Valider ma demande"}</button>
        </div>
      )}
    </Modal>
  );
}

function LandingPage({ onAdmin }) {
  const [offer, setOffer] = useState(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [faq, setFaq] = useState(0);
  const adminLogin = (pin) => {
    if (pin !== ADMIN_PIN) return false;
    setPinOpen(false); onAdmin(); return true;
  };
  const features = [
    [Calendar, "Agenda d'équipe intelligent", "Gestion automatique des jours de repos, temps partiels et disponibilités de chaque prestataire."],
    [ShoppingBag, "Boutique & Commandes WhatsApp", "Catalogue produits et services prêt à partager dans votre bio TikTok, Instagram ou statut WhatsApp."],
    [TrendingUp, "Pilotage Gérant & Propriétaire", "Espace opérationnel pour l'équipe + bilans financiers imprimables en PDF et paiements Mobile Money."],
  ];
  return (
    <div className="bg-[#FAF7F2] text-[#0F3D2E] min-h-screen">
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/90 backdrop-blur border-b border-[#E6DDD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <span className="text-xl font-extrabold flex items-center gap-2"><span className="w-8 h-8 rounded-xl bg-[#0F3D2E] text-white flex items-center justify-center text-sm">N</span>Nexapp</span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {[["fonctionnalites", "Fonctionnalités"], ["tarifs", "Tarifs"], ["faq", "FAQ"]].map(([id, l]) => <button key={id} onClick={() => scrollTo(id)} className="hover:text-[#D98A3C] transition-all duration-200">{l}</button>)}
          </nav>
          <button onClick={goDemo} className={`${GOLD} px-4 py-2.5 text-sm`}>Tester la démo</button>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-block bg-white border border-[#E6DDD0] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold mb-5">La solution N°1 pour les commerces & instituts au Gabon 🇬🇦</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">Transformez votre WhatsApp en une boutique et un agenda automatique.</h1>
          <p className={`mt-4 text-base sm:text-lg ${MUTED}`}>Vos clients réservent leurs créneaux selon les horaires réels de votre équipe, commandent vos produits et paient par Airtel/Moov Money — sans application à télécharger.</p>
          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <button onClick={goDemo} className={`${GOLD} px-6 py-3.5`}>Essayer la démo interactive</button>
            <button onClick={() => scrollTo("tarifs")} className={`${GREEN} px-6 py-3.5 rounded-2xl`}>Créer ma boutique</button>
          </div>
        </div>
        <div className={`${CARD} p-5 max-w-md w-full mx-auto lg:ml-auto`}>
          <div className="flex items-center gap-3 mb-4"><span className="w-11 h-11 rounded-2xl bg-[#F3EDE2] flex items-center justify-center"><Smartphone size={20} /></span><div><p className="font-bold leading-tight">Institut Élégance</p><p className={`text-xs ${MUTED}`}>Quartier Louis, Libreville</p></div><Badge tone="green">Ouvert</Badge></div>
          <p className="text-xs font-semibold mb-2">Choisissez un créneau</p>
          <div className="grid grid-cols-4 gap-1.5 mb-4">{["09:00", "10:00", "11:00", "14:00"].map((t, i) => <span key={t} className={`${i === 1 ? "bg-[#0F3D2E] text-white" : "bg-[#F3EDE2] text-[#0F3D2E] border border-[#E2D6C3]"} text-xs font-semibold rounded-xl py-2 text-center`}>{t}</span>)}</div>
          <div className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-xl px-3 py-2 text-sm flex justify-between mb-3"><span className="font-semibold">Nadège</span><span className="text-xs">Disponible</span></div>
          <div className="bg-[#0F3D2E] text-white rounded-xl px-3 py-2.5 flex justify-between items-center text-sm"><b>15 000 FCFA</b><span className="bg-[#D98A3C] rounded-lg px-3 py-1 text-xs font-semibold">Commander sur WhatsApp</span></div>
        </div>
      </section>

      <section id="fonctionnalites" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-8">Tout pour gérer votre commerce, au même endroit</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {features.map(([I, t, d]) => (
            <div key={t} className={`${CARD} p-6`}><span className="w-12 h-12 rounded-2xl bg-[#F3EDE2] flex items-center justify-center mb-4"><I size={22} /></span><h3 className="font-bold text-lg mb-2">{t}</h3><p className={`text-sm ${MUTED}`}>{d}</p></div>
          ))}
        </div>
      </section>

      <section id="tarifs" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-2">Des tarifs simples, en FCFA</h2>
        <p className={`text-center ${MUTED} mb-8`}>Choisissez votre formule et lancez votre boutique en quelques minutes.</p>
        <div className="grid md:grid-cols-3 gap-5 items-stretch">
          {OFFERS.map((o) => (
            <div key={o.k} className={`${CARD} p-6 flex flex-col relative ${o.badge === "Populaire" ? "ring-2 ring-[#0F3D2E]" : ""}`}>
              {o.badge && <span className={`absolute -top-3 left-6 text-xs font-bold px-3 py-1 rounded-full text-white ${o.badge === "Populaire" ? "bg-[#0F3D2E]" : "bg-[#D98A3C]"}`}>{o.badge}</span>}
              <h3 className="font-bold text-lg">{o.k}</h3>
              <p className="mt-2"><span className="text-3xl font-extrabold">{o.price.toLocaleString("fr-FR")}</span> <span className={`text-sm ${MUTED}`}>FCFA {o.per}</span></p>
              <p className="text-sm font-semibold text-[#A8611B] mt-2 mb-5 flex items-center gap-1.5"><Check size={14} />{o.note}</p>
              {o.promo && <p className="-mt-2 mb-5 bg-[#D98A3C]/15 border border-[#D98A3C]/30 text-[#A8611B] rounded-2xl px-3 py-2 text-xs font-bold">🎁 {o.promo}</p>}
              <button onClick={() => setOffer(o)} className={`${o.badge ? GOLD : GREEN} mt-auto py-3 rounded-2xl`}>Choisir cette formule</button>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-8">Questions fréquentes</h2>
        <div className="space-y-3">
          {FAQ.map(([q, a], i) => (
            <div key={q} className={`${CARD} overflow-hidden`}>
              <button onClick={() => setFaq(faq === i ? -1 : i)} className="w-full flex items-center justify-between gap-3 text-left px-5 py-4 font-bold text-sm sm:text-base">{q}<ChevronDown size={18} className={`shrink-0 transition-all duration-200 ${faq === i ? "rotate-180" : ""}`} /></button>
              {faq === i && <p className={`px-5 pb-4 text-sm ${MUTED}`}>{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-[#0F3D2E] text-white mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <a href={`https://wa.me/${SUPPORT_WA}`} target="_blank" rel="noreferrer" className={`${GOLD} px-5 py-2.5 flex items-center gap-2`}><MessageCircle size={16} />Support WhatsApp Nexapp</a>
          <p className="text-white/80">Propulsé par <button onClick={() => setPinOpen(true)} className="font-bold text-white hover:underline">Nexapp</button> © 2026</p>
        </div>
      </footer>

      {offer && <SignupModal offer={offer} onClose={() => setOffer(null)} />}
      {pinOpen && <PinPad onSubmit={adminLogin} onClose={() => setPinOpen(false)} />}
    </div>
  );
}

/* ---------- Styles partagés (charte chaleureuse) ---------- */
const T = "transition-all duration-200 active:scale-95";
const GOLD = `bg-[#D98A3C] hover:bg-[#C4762B] text-white font-semibold shadow-md shadow-[#D98A3C]/25 rounded-2xl ${T}`;
const GREEN = `bg-[#0F3D2E] hover:bg-[#175440] text-white font-semibold shadow-sm ${T}`;
const SAND = `bg-[#F3EDE2] text-[#0F3D2E] hover:bg-[#E7DEC8] border border-[#E2D6C3] ${T}`;
const INPUT = "w-full bg-[#FAF7F2] border border-[#DFD5C5] rounded-xl px-3 py-2.5 text-sm text-[#0F3D2E] placeholder:text-[#8C8275] focus:outline-none focus:border-[#0F3D2E] focus:bg-white";
const CARD = "bg-white border border-[#E6DDD0] shadow-sm rounded-3xl";
const DANGER = `bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl ${T}`;
const MUTED = "text-[#6B6254]";

const KEY = "nexapp_v4_responsive";
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const SLOTS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];
const PLANS = { full: "Temps plein", morning: "Matin", afternoon: "Après-midi", off: "Repos" };
const RANGES = { full: [9, 19], morning: [9, 13], afternoon: [14, 19], off: [0, 0] };
const SUBS = { Mensuel: 15000, Trimestriel: 40000, Annuel: 140000 };

const fmt = (n) => `${Math.round(n || 0).toLocaleString("fr-FR")} FCFA`;
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dayIdx = (s) => (new Date(s + "T12:00:00").getDay() + 6) % 7;
const digits = (s) => (s || "").replace(/\D/g, "");

const P = {
  cover: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=70",
  hair: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=70",
  brush: "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=600&q=70",
  nails: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=600&q=70",
  face: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&q=70",
  massage: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600&q=70",
  karite: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&q=70",
  soap: "https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&q=70",
  serum: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=70",
  candle: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&q=70",
};

// Boutique de démonstration : toujours active, PIN de démo fixes
const demoFix = (d) => ({ ...d, status: "active", pins: { manager: "1111", owner: "9999" } });

function seed() {
  const hours = {};
  DAYS.forEach((d, i) => (hours[d] = { open: i < 6, from: "09:00", to: i === 5 ? "17:00" : "19:00" }));
  const full = ["full", "full", "full", "full", "full", "full", "off"];
  const team = [
    { id: "t1", name: "Nadège Mintsa", sched: full, absent: false },
    { id: "t2", name: "Prisca Ondo", sched: ["morning", "morning", "morning", "morning", "morning", "full", "off"], absent: false },
    { id: "t3", name: "Grâce Ndong", sched: ["afternoon", "afternoon", "afternoon", "afternoon", "afternoon", "full", "off"], absent: false },
    { id: "t4", name: "Sandra Obame", sched: ["full", "full", "off", "full", "full", "full", "off"], absent: false },
  ];
  const services = [
    { id: "s1", name: "Tresses africaines", duration: 180, price: 15000, photo: P.hair, providers: ["t1", "t4"] },
    { id: "s2", name: "Brushing & coiffure", duration: 60, price: 8000, photo: P.brush, providers: ["t1", "t4"] },
    { id: "s3", name: "Manucure gel", duration: 60, price: 10000, photo: P.nails, providers: ["t2", "t3"] },
    { id: "s4", name: "Soin du visage éclat", duration: 75, price: 18000, photo: P.face, providers: ["t2", "t3"] },
    { id: "s5", name: "Massage relaxant", duration: 60, price: 25000, photo: P.massage, providers: ["t3", "t4"] },
  ];
  const products = [
    { id: "p1", name: "Beurre de karité pur", stock: 24, price: 6500, photo: P.karite, desc: "Pot de 200 g, hydratation intense" },
    { id: "p2", name: "Savon noir artisanal", stock: 40, price: 3500, photo: P.soap, desc: "" },
    { id: "p3", name: "Sérum éclat vitamine C", stock: 12, price: 12000, photo: P.serum, desc: "Flacon 30 ml" },
    { id: "p4", name: "Bougie parfumée vanille", stock: 9, price: 9000, photo: P.candle, desc: "" },
  ];
  const S = (id) => { const s = services.find((x) => x.id === id); return { type: "service", id, name: s.name, price: s.price }; };
  const mk = (off, slot, svc, prov, status, pay, name, phone, review) => {
    const items = svc.map((id, i) => ({ ...S(id), provider: prov[i] }));
    const total = items.reduce((a, b) => a + b.price, 0);
    return { id: uid(), created: addDays(off), date: addDays(off), slot, items, total, advance: pay === "momo" ? Math.round((total * 0.3) / 100) * 100 : 0, payment: pay, status, client: { name, phone }, review };
  };
  const orders = [
    mk(0, "10:00", ["s1"], ["t1"], "Confirmé", "momo", "Mireille Ella", "24107112233", null),
    mk(0, "15:00", ["s3", "s4"], ["t3", "t3"], "En attente", "place", "Carine Bivigou", "24106445566", null),
    mk(-1, "11:00", ["s2"], ["t4"], "Terminé", "place", "Josiane Moussavou", "24104778899", { stars: 5, comment: "Très bon accueil, coiffure parfaite." }),
    mk(-3, "09:00", ["s4"], ["t2"], "Terminé", "momo", "Estelle Nzamba", "24107334455", { stars: 4, comment: "Soin agréable, un peu d'attente." }),
    mk(-9, "16:00", ["s5"], ["t3"], "Terminé", "momo", "Laure Mba", "24106889900", { stars: 5, comment: "Massage top, je reviens." }),
    mk(-20, "10:00", ["s1", "s2"], ["t1", "t1"], "Terminé", "place", "Ornella Kombila", "24105221100", { stars: 5, comment: "Travail soigné." }),
    { id: uid(), created: addDays(-2), date: addDays(-2), slot: "", items: [{ type: "product", id: "p1", name: "Beurre de karité pur", price: 6500, qty: 2 }], total: 13000, advance: 0, payment: "place", status: "Livré", client: { name: "Pauline Essono", phone: "24107990011" }, review: null },
  ];
  return {
    config: {
      name: "Institut & Concept Store Élégance", slogan: "Votre beauté, notre signature", activity: "both",
      quartier: "Quartier Louis, Libreville", address: "Boulevard Triomphal, face à la pharmacie, Libreville",
      gps: "https://maps.google.com/?q=Quartier+Louis+Libreville", whatsapp: "24106123456",
      momo: "07 61 23 45 67 (Airtel Money)", cover: P.cover, hours,
    },
    team, services, products, orders,
    sub: { plan: "Mensuel", until: addDays(18) },
    subHistory: [
      { id: "h1", date: addDays(-12), plan: "Mensuel", amount: 15000, operator: "Airtel Money", ref: "SP-48213" },
      { id: "h2", date: addDays(-42), plan: "Mensuel", amount: 15000, operator: "Moov Money", ref: "SP-47102" },
    ],
    shops: [
      { id: "m1", name: "Institut & Concept Store Élégance", owner: "Mme Ella", phone: "24106123456", quartier: "Quartier Louis", plan: "Mensuel", status: "actif", paid: 30000 },
      { id: "m2", name: "Barbershop Prestige", owner: "M. Nguema", phone: "24107556677", quartier: "Akébé", plan: "Trimestriel", status: "actif", paid: 40000 },
      { id: "m3", name: "Boutique Wax & Style", owner: "Mme Ayingone", phone: "24105998877", quartier: "Glass", plan: "Annuel", status: "attente", paid: 140000 },
    ],
  };
}

/* ---------- Logique métier ---------- */
const isOpenNow = (c) => {
  const now = new Date();
  const h = c.hours[DAYS[(now.getDay() + 6) % 7]];
  const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return !!h && h.open && t >= h.from && t < h.to;
};
// Retourne null si disponible, sinon le motif
function unavailable(m, date, slot, orders) {
  if (m.absent && date === iso()) return "Absent(e) aujourd'hui";
  const [a, b] = RANGES[m.sched[dayIdx(date)]];
  const h = parseInt(slot, 10);
  if (!(h >= a && h < b)) return "Repos ou hors planning";
  if (orders.some((o) => o.status !== "Annulé" && o.date === date && o.slot === slot && o.items.some((i) => i.provider === m.id)))
    return "Déjà réservé(e) à cette heure";
  return null;
}
const inPeriod = (d, p) => {
  const t = iso();
  if (p === "today") return d === t;
  if (p === "week") return d >= addDays(-6) && d <= t;
  if (p === "month") return d.slice(0, 7) === t.slice(0, 7);
  return d.slice(0, 4) === t.slice(0, 4);
};
const nextStatus = (o) => {
  const hasSvc = o.items.some((i) => i.type === "service");
  if (o.status === "En attente") return "Confirmé";
  if (o.status === "Confirmé") return hasSvc ? "Terminé" : "Livré";
  return null;
};
const counted = (o) => ["Confirmé", "Terminé", "Livré"].includes(o.status);

/* ---------- Petits composants ---------- */
function Img({ src, className = "" }) {
  const [err, setErr] = useState(false);
  useEffect(() => setErr(false), [src]);
  return (
    <div className={`overflow-hidden w-full max-w-full bg-gradient-to-br from-[#F3EDE2] via-[#EBDDC4] to-[#D98A3C]/30 ${className}`}>
      {src && !err && <img src={src} alt="" loading="lazy" onError={() => setErr(true)} className="w-full max-w-full h-full overflow-hidden object-cover object-center" />}
    </div>
  );
}
// Redimensionne à 800 px max de large et compresse en JPEG (≈70-100 Ko)
function compressImageToBase64(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lecture impossible"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Image non supportée"));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let out = canvas.toDataURL("image/jpeg", quality);
        if (out.length > 140000) out = canvas.toDataURL("image/jpeg", 0.6);
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function PhotoField({ label, value, onChange, wide = false }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [url, setUrl] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    setBusy(true); setErr("");
    try { onChange(await compressImageToBase64(file)); setUrl(false); }
    catch (x) { setErr("Cette image n'a pas pu être importée. Essayez une autre photo."); }
    setBusy(false);
  };
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      {label && <span className={`text-xs font-semibold ${MUTED} mb-1 block`}>{label}</span>}
      <div className="flex items-center gap-3">
        <Img src={value} className={`${wide ? "w-32 h-20" : "w-20 h-20"} shrink-0 rounded-2xl border border-[#E6DDD0]`} />
        <div className="flex-1 min-w-0">
          <label className={`${SAND} cursor-pointer inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${busy ? "opacity-60 pointer-events-none" : ""}`}>
            <Plus size={14} />{busy ? "Import en cours…" : "Choisir une photo depuis mon téléphone / PC"}
            <input type="file" accept="image/*" className="hidden" onChange={pick} />
          </label>
          <div className="mt-1.5">
            <button type="button" onClick={() => setUrl(!url)} className={`text-[11px] ${MUTED} underline underline-offset-2`}>ou coller un lien URL</button>
          </div>
        </div>
      </div>
      {url && <input className={`${INPUT} mt-2`} placeholder="Ex : https://monsite.com/photo.jpg" value={value && value.startsWith("data:") ? "" : value || ""} onChange={(e) => onChange(e.target.value)} />}
      {err && <p className="text-xs text-rose-600 font-semibold mt-1">{err}</p>}
    </div>
  );
}
const Field = ({ label, children }) => (
  <label className="block"><span className={`text-xs font-semibold ${MUTED} mb-1 block`}>{label}</span>{children}</label>
);
const Toggle = ({ on, onChange, color = "#0F3D2E" }) => (
  <button type="button" onClick={() => onChange(!on)} className={`relative w-12 h-7 rounded-full ${T}`} style={{ background: on ? color : "#E2D6C3" }}>
    <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-all duration-200 ${on ? "translate-x-5" : ""}`} />
  </button>
);
const Stars = ({ v, onChange }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" onClick={() => onChange && onChange(n)} className={onChange ? T : ""}>
        <Star size={18} className={n <= v ? "text-[#D98A3C] fill-[#D98A3C]" : "text-[#DCCFB8]"} />
      </button>
    ))}
  </div>
);
const Badge = ({ children, tone = "sand" }) => {
  const c = { sand: "bg-[#F3EDE2] text-[#0F3D2E] border-[#E2D6C3]", green: "bg-[#0F3D2E] text-white border-[#0F3D2E]", gold: "bg-[#D98A3C]/15 text-[#A8611B] border-[#D98A3C]/30", rose: "bg-rose-50 text-rose-600 border-rose-100" }[tone];
  return <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${c}`}>{children}</span>;
};
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F3D2E]/50 p-0 sm:p-4" onClick={onClose}>
      <div className={`${CARD} w-full sm:max-w-md max-h-[92vh] overflow-y-auto p-5 rounded-b-none sm:rounded-b-3xl`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-[#0F3D2E]">{title}</h3>
          <button onClick={onClose} className={`${SAND} p-2 rounded-full`}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
function PinPad({ onSubmit, onClose }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);
  const fail = () => { setErr(true); setPin(""); };
  const press = (k) => {
    if (pin.length >= 6) return;
    const n = pin + k; setPin(n); setErr(false);
    if (n.length >= 4) setTimeout(() => { if (!onSubmit(n) && n.length === 6) fail(); }, 120);
  };
  const ok = () => { if (pin.length >= 4 && !onSubmit(pin)) fail(); };
  return (
    <Modal title="Accès privé" onClose={onClose}>
      <div className="flex justify-center gap-2.5 mb-2">
        {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`w-3.5 h-3.5 rounded-full border-2 border-[#0F3D2E] ${i < pin.length ? "bg-[#0F3D2E]" : i > 3 ? "bg-[#F3EDE2]" : "bg-[#FAF7F2]"}`} />)}
      </div>
      <p className={`text-center text-sm mb-4 h-5 ${err ? "text-rose-600 font-semibold" : MUTED}`}>{err ? "Code incorrect, réessayez" : "Saisissez votre code (4 ou 6 chiffres)"}</p>
      <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => <button key={k} onClick={() => press(k)} className={`${SAND} rounded-full h-14 text-xl font-bold`}>{k}</button>)}
        <button onClick={ok} className={`${GREEN} rounded-full h-14 flex items-center justify-center`}><Check size={20} /></button>
        <button onClick={() => press("0")} className={`${SAND} rounded-full h-14 text-xl font-bold`}>0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} className={`${SAND} rounded-full h-14 flex items-center justify-center`}><Delete size={20} /></button>
      </div>
    </Modal>
  );
}

/* ---------- Application ---------- */
function Shop({ slug }) {
  const lsKey = slug === "elegance" ? KEY : `${KEY}_${slug}`;
  const [data, setData] = useState(() => {
    let d = null;
    try { const x = localStorage.getItem(lsKey); if (x) d = JSON.parse(x); } catch (e) {}
    if (slug === "elegance") return demoFix(d && d.config && d.services?.length ? d : seed());
    return d || seed();
  });
  const [status, setStatus] = useState(slug === "elegance" ? "ok" : "loading"); // loading | ok | missing
  const [remote, setRemote] = useState(false);
  // Chargement de la boutique depuis Supabase (nexapp_stores.data)
  useEffect(() => {
    let off = false;
    const url = `${SUPABASE_URL}/rest/v1/nexapp_stores?slug=eq.${encodeURIComponent(slug)}`;
    (async () => {
      try {
        const r = await fetch(`${url}&select=data`, { headers: SB_HEADERS });
        const rows = r.ok ? await r.json() : null;
        if (off) return;
        const row = rows && rows[0]?.data;
        if (slug === "elegance") {
          // Démo : jamais « introuvable », jamais en attente ; créée / réparée dans Supabase si besoin
          const good = !!(row?.config && row?.services?.length);
          const d = demoFix(good ? row : seed());
          setData(d); setStatus("ok");
          if (rows) {
            const body = JSON.stringify(row ? { data: d } : { slug, data: d });
            if (!row) await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores`, { method: "POST", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body });
            else if (!good || row.status !== "active" || row.pins?.manager !== "1111" || row.pins?.owner !== "9999") await fetch(url, { method: "PATCH", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body });
          }
          if (!off) setRemote(true);
          return;
        }
        if (row?.config) { setData(row); setRemote(true); setStatus("ok"); }
        else if (rows) {
          let local = null; try { local = JSON.parse(localStorage.getItem(lsKey)); } catch (e) {}
          if (local?.config) {
            setStatus("ok");
            fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores`, { method: "POST", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body: JSON.stringify({ slug, data: local }) }).then((r) => { if (!off && r.ok) setRemote(true); }).catch(() => {});
          } else setStatus("missing");
        }
        else setStatus("ok");
      } catch (e) { if (!off) setStatus("ok"); }
    })();
    return () => { off = true; };
  }, [slug]);
  // Sauvegarde automatique vers Supabase (après modification)
  const skipSave = useRef(true);
  useEffect(() => {
    if (!remote) return;
    if (skipSave.current) { skipSave.current = false; return; }
    const t = setTimeout(async () => {
      try {
        // Le statut est piloté par le Super-Admin : on ne l'écrase jamais depuis la boutique
        const cur = await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores?slug=eq.${encodeURIComponent(slug)}&select=data`, { headers: SB_HEADERS }).then((r) => r.json());
        const payload = { ...data, status: cur[0]?.data?.status ?? data.status };
        await fetch(`${SUPABASE_URL}/rest/v1/nexapp_stores?slug=eq.${encodeURIComponent(slug)}`, { method: "PATCH", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body: JSON.stringify({ data: payload }) });
      } catch (e) {}
    }, 1000);
    return () => clearTimeout(t);
  }, [data, remote, slug]);
  const [view, setView] = useState("client");
  const [pinOpen, setPinOpen] = useState(false);
  useEffect(() => { try { localStorage.setItem(lsKey, JSON.stringify(data)); } catch (e) {} }, [data]);
  const upd = (fn) => setData((d) => { const n = structuredClone(d); fn(n); return n; });
  const login = (pin) => {
    const pend = (data.status || "active") === "pending";
    const v = pin === ADMIN_PIN ? "admin" : !pend && pin === (data.pins?.manager || "1111") ? "manager" : !pend && pin === (data.pins?.owner || "9999") ? "owner" : null;
    if (!v) return false;
    setPinOpen(false); setView(v); window.scrollTo(0, 0); return true;
  };
  const shell = "min-h-screen bg-[#FAF7F2] text-[#0F3D2E] font-sans";
  if (status === "loading") return <div className={`${shell} flex items-center justify-center text-sm font-semibold`}>Chargement de la boutique…</div>;
  if (status === "missing")
    return (
      <div className={`${shell} flex items-center justify-center p-6`}>
        <div className={`${CARD} p-8 max-w-md text-center`}>
          <h1 className="text-xl font-bold mb-2">Boutique introuvable</h1>
          <p className={`${MUTED} text-sm mb-5`}>Ce lien ne correspond à aucune boutique Nexapp.</p>
          <a href="/" className={`${GOLD} inline-block px-6 py-3`}>Découvrir Nexapp</a>
        </div>
      </div>
    );
  const props = { data, upd, setView };
  return (
    <div className={shell}>
      {slug === "elegance" && view === "client" && (
        <div className="bg-[#0F3D2E] text-white text-xs sm:text-sm px-4 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="font-semibold">Mode Démonstration — Testez librement (PIN Gérant : 1111 | PIN Propriétaire : 9999)</span>
          <a href="/" className="bg-[#F3EDE2] text-[#0F3D2E] font-semibold rounded-full px-3 py-1 transition-all duration-200 active:scale-95">← Retour à l'accueil</a>
        </div>
      )}
      {view === "client" && <Client {...props} openPin={() => setPinOpen(true)} />}
      {view === "manager" && <Manager {...props} />}
      {view === "owner" && <Owner {...props} />}
      {view === "admin" && <Admin onExit={() => setView("client")} />}
      {pinOpen && <PinPad onSubmit={login} onClose={() => setPinOpen(false)} />}
    </div>
  );
}

/* ---------- A) Espace Client ---------- */
const CARD_BTN = `bg-[#D98A3C] hover:bg-[#C4762B] text-white font-semibold rounded-xl shadow-sm ${T}`;
function ShopCard({ item, kind, active = false, qty = 0, onToggle, onAdd }) {
  const isS = kind === "service";
  const on = isS ? active : qty > 0;
  const out = !isS && item.stock <= 0;
  return (
    <div className={`${CARD} rounded-2xl p-2.5 sm:p-3 flex flex-col ${on ? "ring-2 ring-[#0F3D2E]" : ""}`}>
      <Img src={item.photo} className="aspect-square w-full rounded-2xl" />
      <div className="flex-1 flex flex-col pt-2.5 px-0.5">
        <h3 className="font-bold text-sm leading-snug line-clamp-2 min-h-[2.5rem]">{item.name || "Sans nom"}</h3>
        <p className={`text-[11px] ${MUTED} mt-0.5`}>{isS ? `${item.duration} min` : item.stock > 0 ? `${item.stock} en stock` : "Épuisé"}</p>
        <p className="font-bold text-[#A8611B] text-sm mt-1">{fmt(item.price)}</p>
        <div className="mt-2.5">
          {isS ? (
            <button onClick={onToggle} className={`${active ? GREEN : CARD_BTN} w-full py-2 text-xs rounded-xl flex items-center justify-center gap-1.5`}>{active ? <Check size={13} /> : <Calendar size={13} />}{active ? "Choisi" : "Réserver"}</button>
          ) : qty ? (
            <div className="flex items-center justify-between">
              <button onClick={() => onAdd(-1)} className={`${SAND} w-9 h-9 rounded-xl font-bold`}>−</button>
              <span className="font-bold text-sm">{qty}</span>
              <button onClick={() => onAdd(1)} className={`${GREEN} w-9 h-9 rounded-xl`}>+</button>
            </div>
          ) : (
            <button disabled={out} onClick={() => onAdd(1)} className={`${out ? SAND : CARD_BTN} w-full py-2 text-xs rounded-xl`}>{out ? "Épuisé" : "Ajouter"}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function Client({ data, upd, openPin }) {
  const { config: c, services, products, team, orders } = data;
  const shopStatus = data.status || (data.shops?.[0]?.status === "suspendu" ? "suspended" : "active");
  const blocked = shopStatus === "pending" || shopStatus === "suspended";
  const showS = c.activity !== "shop", showP = c.activity !== "services";
  const [tab, setTab] = useState(showS ? "services" : "shop");
  const [sel, setSel] = useState({}); // serviceId -> providerId|null
  const [cart, setCart] = useState({}); // productId -> qty
  const [date, setDate] = useState(iso());
  const [slot, setSlot] = useState("");
  const [modal, setModal] = useState(null);
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", pay: "place" });
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [payS, payRun, payReset] = usePay();
  const [advRef, setAdvRef] = useState(null); // { ref, amount } une fois l'acompte payé en ligne
  const [mm, setMm] = useState({ op: "Airtel Money", phone: "" });

  const open = isOpenNow(c);
  const chosen = services.filter((s) => s.id in sel);
  const prods = products.filter((p) => cart[p.id]);
  const total = chosen.reduce((a, s) => a + s.price, 0) + prods.reduce((a, p) => a + p.price * cart[p.id], 0);
  const count = chosen.length + prods.reduce((a, p) => a + cart[p.id], 0);
  const advance = Math.round((total * 0.3) / 100) * 100;
  const dayH = c.hours[DAYS[dayIdx(date)]];
  const wa = digits(c.whatsapp);

  const toggleS = (id) => setSel((s) => { const n = { ...s }; if (id in n) delete n[id]; else n[id] = null; return n; });
  const addP = (p, d) => setCart((q) => { const v = Math.max(0, Math.min(p.stock, (q[p.id] || 0) + d)); const n = { ...q }; if (v) n[p.id] = v; else delete n[p.id]; return n; });
  const copy = () => { try { navigator.clipboard.writeText(c.momo); } catch (e) {} setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const submit = () => {
    if (!form.name.trim() || !form.phone.trim()) return setErr("Indiquez votre nom et votre numéro WhatsApp.");
    let items = [];
    if (chosen.length) {
      if (!slot) return setErr("Choisissez une date et un créneau pour vos prestations.");
      const used = [];
      for (const s of chosen) {
        let pid = sel[s.id];
        if (!pid) {
          const m = team.find((t) => s.providers.includes(t.id) && !used.includes(t.id) && !unavailable(t, date, slot, orders));
          if (!m) return setErr(`Aucun prestataire disponible pour « ${s.name} » à ${slot}. Changez de créneau.`);
          pid = m.id;
        }
        used.push(pid);
        items.push({ type: "service", id: s.id, name: s.name, price: s.price, provider: pid });
      }
    }
    prods.forEach((p) => items.push({ type: "product", id: p.id, name: p.name, price: p.price, qty: cart[p.id] }));
    const order = { id: uid(), created: iso(), date: chosen.length ? date : iso(), slot: chosen.length ? slot : "", items, total, advance: form.pay === "momo" ? (advRef ? advRef.amount : advance) : 0, payment: form.pay, status: "En attente", client: { name: form.name.trim(), phone: digits(form.phone) }, review: null, payRef: form.pay === "momo" && advRef ? advRef.ref : null };
    upd((d) => { d.orders.unshift(order); items.filter((i) => i.type === "product").forEach((i) => { const p = d.products.find((x) => x.id === i.id); if (p) p.stock = Math.max(0, p.stock - i.qty); }); });
    const lines = items.map((i) => `• ${i.name}${i.qty ? ` x${i.qty}` : ""}${i.provider ? ` (avec ${team.find((t) => t.id === i.provider)?.name})` : ""} – ${fmt(i.price * (i.qty || 1))}`);
    const msg = `Bonjour ${c.name}, je souhaite commander :\n${lines.join("\n")}\n${chosen.length ? `RDV : ${date} à ${slot}\n` : ""}Total : ${fmt(total)}\nPaiement : ${form.pay === "momo" ? (advRef ? `Avance Mobile Money ${fmt(advRef.amount)} payée en ligne (réf. ${advRef.ref})` : `Avance Mobile Money ${fmt(advance)}`) : "Sur place / livraison"}\nNom : ${form.name}`;
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank");
    setSel({}); setCart({}); setSlot(""); setModal(null); setErr(""); setAdvRef(null); payReset(); setInfo("Commande envoyée ! Finalisez la discussion sur WhatsApp.");
    setTimeout(() => setInfo(null), 5000);
  };

  const footer = (
    <footer className="text-center text-sm py-8 text-[#6B6254]">
      Propulsé par <button onClick={openPin} className="font-bold text-[#0F3D2E] underline-offset-2 hover:underline">Nexapp</button> © 2026
    </footer>
  );

  if (blocked)
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className={`${CARD} p-8 max-w-md text-center`}>
            <div className="w-16 h-16 mx-auto rounded-full bg-[#F3EDE2] flex items-center justify-center mb-4"><Store size={28} /></div>
            {shopStatus === "pending" ? (<>
              <h1 className="text-xl font-bold mb-2">Cette boutique est en cours d'activation par Nexapp</h1>
              <p className={`${MUTED} text-sm`}>{c.name} sera disponible très bientôt. Merci de revenir dans quelques instants.</p>
            </>) : (<>
              <h1 className="text-xl font-bold mb-2">Boutique momentanément indisponible</h1>
              <p className={`${MUTED} text-sm`}>Les réservations et commandes en ligne de {c.name} sont suspendues. Merci de revenir très bientôt.</p>
            </>)}
          </div>
        </div>
        {footer}
      </div>
    );

  const pills = [
    { icon: Clock, label: "Horaires", on: () => setModal("hours") },
    { icon: MapPin, label: "Quartier", on: () => setModal("quartier") },
    { icon: MessageCircle, label: "WhatsApp", href: `https://wa.me/${wa}` },
    { icon: Navigation, label: "Itinéraire", href: c.gps },
  ];
  const pillBox = `${SAND} w-12 h-12 rounded-2xl flex items-center justify-center`;
  const pillWrap = "flex flex-col items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] group";

  return (
    <div className="pb-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
        <div className="relative">
          <Img src={c.cover} className="h-48 sm:h-64 md:h-80 w-full rounded-3xl overflow-hidden" />
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-t from-[#0F3D2E]/80 via-[#0F3D2E]/20 to-transparent" />
          <div className="absolute left-4 right-4 bottom-4 sm:left-6 sm:bottom-6 text-white">
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full mb-2 ${open ? "bg-emerald-600" : "bg-[#D98A3C]"}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-white" />{open ? "Ouvert" : "Fermé"}
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{c.name}</h1>
            <p className="text-sm sm:text-base text-white/90">{c.slogan}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mt-4 max-w-md mx-auto sm:mx-0">
          {pills.map((p) => p.href ? (
            <a key={p.label} href={p.href} target="_blank" rel="noreferrer" className={pillWrap}><span className={pillBox}><p.icon size={20} /></span>{p.label}</a>
          ) : (
            <button key={p.label} onClick={p.on} className={pillWrap}><span className={pillBox}><p.icon size={20} /></span>{p.label}</button>
          ))}
        </div>

        {info && <div className="mt-4 bg-[#0F3D2E] text-white rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-2"><Check size={16} />{info}</div>}

        {showS && showP && (
          <div className="flex gap-2 mt-6">
            {[["services", "Prestations", Scissors], ["shop", "Boutique", ShoppingBag]].map(([k, l, I]) => (
              <button key={k} onClick={() => setTab(k)} className={`${tab === k ? GREEN : SAND} flex-1 sm:flex-none sm:px-8 py-2.5 rounded-full text-sm flex items-center justify-center gap-2`}><I size={16} />{l}</button>
            ))}
          </div>
        )}

        {showS && tab === "services" && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5 mt-5">{services.map((s) => <ShopCard key={s.id} item={s} kind="service" active={s.id in sel} onToggle={() => toggleS(s.id)} />)}</div>
            {chosen.length > 0 && (
              <section className={`${CARD} p-5 mt-6`}>
                <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Calendar size={18} />Votre rendez-vous</h2>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <Field label="Date"><input type="date" min={iso()} value={date} onChange={(e) => { setDate(e.target.value); setSlot(""); }} className={INPUT} /></Field>
                  <div>
                    <span className={`text-xs font-semibold ${MUTED} mb-1 block`}>Créneau</span>
                    {!dayH?.open ? <p className="text-sm font-semibold text-[#A8611B]">Fermé ce jour-là, choisissez une autre date.</p> : (
                      <div className="grid grid-cols-5 gap-1.5">
                        {SLOTS.filter((t) => t >= dayH.from && t < dayH.to).map((t) => (
                          <button key={t} onClick={() => setSlot(t)} className={`${slot === t ? GREEN : SAND} py-2 text-xs rounded-xl font-semibold`}>{t}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {slot && chosen.map((s) => (
                  <div key={s.id} className="mb-3">
                    <p className="text-sm font-bold mb-1.5">{s.name} — choisissez votre prestataire</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {team.filter((t) => s.providers.includes(t.id)).map((t) => {
                        const why = unavailable(t, date, slot, orders);
                        const on = sel[s.id] === t.id;
                        return (
                          <button key={t.id} disabled={!!why} onClick={() => setSel((x) => ({ ...x, [s.id]: on ? null : t.id }))}
                            className={`${on ? GREEN : SAND} ${why ? "opacity-60" : ""} rounded-xl px-3 py-2.5 text-left text-sm flex justify-between items-center gap-2`}>
                            <span className="font-semibold">{t.name}</span>
                            <span className="text-xs">{why ? why : on ? "Sélectionné(e)" : "Disponible"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {slot && <p className={`text-xs ${MUTED}`}>Sans choix, un prestataire disponible vous sera attribué.</p>}
              </section>
            )}
          </>
        )}

        {showP && (tab === "shop" || !showS) && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5 mt-5">{products.map((p) => <ShopCard key={p.id} item={p} kind="product" qty={cart[p.id] || 0} onAdd={(d) => addP(p, d)} />)}</div>
        )}
        {footer}
      </div>

      {count > 0 && (
        <div className="fixed bottom-3 inset-x-3 sm:inset-x-6 z-40 max-w-3xl mx-auto bg-[#0F3D2E] text-white rounded-2xl shadow-xl p-3 flex items-center gap-3">
          <div className="relative"><ShoppingBag size={24} /><span className="absolute -top-2 -right-2 bg-[#D98A3C] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{count}</span></div>
          <div className="flex-1"><p className="text-xs text-white/70">Total</p><p className="font-bold">{fmt(total)}</p></div>
          <button onClick={() => { setErr(""); setModal("cart"); }} className={`${GOLD} px-5 py-2.5 text-sm`}>Voir le panier</button>
        </div>
      )}

      {modal === "hours" && (
        <Modal title="Horaires d'ouverture" onClose={() => setModal(null)}>
          {DAYS.map((d) => <div key={d} className="flex justify-between py-2 border-b border-[#E6DDD0] last:border-0 text-sm"><span className="font-semibold">{d}</span><span>{c.hours[d].open ? `${c.hours[d].from} – ${c.hours[d].to}` : "Fermé"}</span></div>)}
        </Modal>
      )}
      {modal === "quartier" && (
        <Modal title="Où nous trouver" onClose={() => setModal(null)}>
          <p className="font-bold">{c.quartier}</p><p className={`text-sm ${MUTED} mt-1`}>{c.address}</p>
          <a href={c.gps} target="_blank" rel="noreferrer" className={`${GREEN} mt-4 flex items-center justify-center gap-2 rounded-2xl py-3`}><Navigation size={16} />Itinéraire GPS</a>
        </Modal>
      )}
      {modal === "cart" && (
        <Modal title="Votre panier" onClose={() => setModal(null)}>
          <div className="space-y-2 mb-4">
            {chosen.map((s) => <div key={s.id} className="flex justify-between text-sm"><span>{s.name}</span><b>{fmt(s.price)}</b></div>)}
            {prods.map((p) => <div key={p.id} className="flex justify-between text-sm"><span>{p.name} x{cart[p.id]}</span><b>{fmt(p.price * cart[p.id])}</b></div>)}
            {chosen.length > 0 && <p className="text-xs font-semibold text-[#A8611B]">RDV : {date} {slot ? `à ${slot}` : "(créneau à choisir)"}</p>}
            <div className="flex justify-between pt-2 border-t border-[#E6DDD0] font-bold"><span>Total</span><span>{fmt(total)}</span></div>
          </div>
          <div className="space-y-3 mb-4">
            <input className={INPUT} placeholder="Votre nom, ex : Mireille Ella" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={INPUT} placeholder="Votre WhatsApp, ex : 24107112233" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-2 mb-3">
            {[["momo", "Avance Mobile Money (Airtel/Moov)"], ["place", "Paiement sur place / livraison"]].map(([k, l]) => (
              <button key={k} onClick={() => setForm({ ...form, pay: k })} className={`${form.pay === k ? GREEN : SAND} rounded-xl px-3 py-3 text-sm text-left flex items-center justify-between`}>{l}{form.pay === k && <Check size={16} />}</button>
            ))}
          </div>
          {form.pay === "momo" && (
            <div className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-2xl p-3 mb-3">
              <div className="flex items-center justify-between mb-1"><span className="text-xs font-semibold">Avance conseillée : {fmt(advance)}</span><Badge tone="gold">Confirmation prioritaire</Badge></div>
              <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold">{c.momo}</span>
                <button onClick={copy} className={`${SAND} px-3 py-1.5 rounded-xl text-xs flex items-center gap-1`}><Copy size={12} />{copied ? "Copié" : "Copier"}</button></div>
            </div>
          )}
          {form.pay === "momo" && (
            <div className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3 mb-3 space-y-2">
              <p className="text-xs font-semibold">Optionnel : payez l'acompte ({fmt(advance)}) directement depuis votre téléphone</p>
              <div className="grid grid-cols-2 gap-2">{["Airtel Money", "Moov Money"].map((o) => <button key={o} onClick={() => setMm({ ...mm, op: o })} className={`${mm.op === o ? GREEN : SAND} py-2.5 rounded-xl text-sm`}>{o}</button>)}</div>
              <input className={INPUT} placeholder="Numéro à débiter, ex : 074 12 34 56" value={mm.phone} onChange={(e) => setMm({ ...mm, phone: e.target.value })} />
              <PayStatus st={payS} />
              <button disabled={payS.s === "loading" || !!advRef} onClick={async () => {
                const r = await payRun({ amount: advance, phone: mm.phone, operator: mm.op, description: `Acompte ${c.name}${form.name ? " - " + form.name.trim() : ""}`, prefix: "ACP" });
                if (r.ok) setAdvRef({ ref: r.reference, amount: advance });
              }} className={`${advRef ? SAND : GREEN} w-full py-3 text-sm rounded-xl disabled:opacity-70`}>{advRef ? "Acompte payé ✓" : payS.s === "loading" ? "En attente de validation…" : "Payer l'acompte en direct (Airtel/Moov)"}</button>
            </div>
          )}
          {err && <p className="text-sm text-rose-600 font-semibold mb-3">{err}</p>}
          <button onClick={submit} className={`${GOLD} w-full py-3.5 flex items-center justify-center gap-2`}><MessageCircle size={18} />Commander sur WhatsApp</button>
        </Modal>
      )}
    </div>
  );
}

/* ---------- B) Espace Gérant ---------- */
function ReviewForm({ order, onSave }) {
  const [v, setV] = useState(order.review?.stars || 0);
  const [t, setT] = useState(order.review?.comment || "");
  return (
    <div className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3 mt-3">
      <p className="text-xs font-semibold mb-1.5">Avis du client</p>
      <Stars v={v} onChange={setV} />
      <textarea rows={2} className={`${INPUT} mt-2`} placeholder="Ex : Accueil chaleureux, coiffure réussie" value={t} onChange={(e) => setT(e.target.value)} />
      <button disabled={!v} onClick={() => onSave({ stars: v, comment: t })} className={`${v ? GREEN : SAND} mt-2 px-4 py-2 text-xs rounded-xl`}>Enregistrer l'avis</button>
    </div>
  );
}

const Sec = ({ title, children }) => <section className={`${CARD} p-5`}><h2 className="font-bold text-lg mb-4">{title}</h2>{children}</section>;

function Manager({ data, upd, setView }) {
  const [tab, setTab] = useState("orders");
  const { config: c, team, services, products, orders } = data;
  const tabs = [["orders", "Commandes & RDV", ClipboardList], ["settings", "Paramètres", Settings]];
  const setC = (k, v) => upd((d) => { d.config[k] = v; });
  const prov = (id) => team.find((t) => t.id === id)?.name || "—";

  const OrdersTab = () => (
    <div className="space-y-4">
      {orders.length === 0 && <p className={MUTED}>Aucune commande pour le moment.</p>}
      {orders.map((o) => {
        const nx = nextStatus(o);
        return (
          <div key={o.id} className={`${CARD} p-4`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-bold">{o.client.name}</p><p className={`text-xs ${MUTED}`}>{o.date}{o.slot && ` • ${o.slot}`} • {o.payment === "momo" ? `Mobile Money (avance ${fmt(o.advance)}${o.payRef ? " payée en ligne" : ""})` : "Sur place / livraison"}</p></div>
              <Badge tone={o.status === "En attente" ? "gold" : o.status === "Confirmé" ? "sand" : "green"}>{o.status}</Badge>
            </div>
            <ul className="mt-2 text-sm space-y-0.5">
              {o.items.map((i, k) => <li key={k} className="flex justify-between"><span>{i.name}{i.qty ? ` x${i.qty}` : ""}{i.provider && <span className={MUTED}> — {prov(i.provider)}</span>}</span><span>{fmt(i.price * (i.qty || 1))}</span></li>)}
            </ul>
            <p className="font-bold text-right mt-1">{fmt(o.total)}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {nx && <button onClick={() => upd((d) => { d.orders.find((x) => x.id === o.id).status = nx; })} className={`${GREEN} px-4 py-2 text-sm rounded-xl`}>Passer à « {nx} »</button>}
              {(o.status === "Terminé" || o.status === "Livré") && (
                <a target="_blank" rel="noreferrer" href={`https://wa.me/${digits(o.client.phone)}?text=${encodeURIComponent(`Bonjour ${o.client.name}, merci d'être venu(e) chez ${c.name} ! Comment s'est passée votre expérience ? Votre avis compte beaucoup pour nous.`)}`} className={`${SAND} px-4 py-2 text-sm rounded-xl flex items-center gap-1.5`}><MessageCircle size={14} />Relance Satisfaction WhatsApp</a>
              )}
            </div>
            {(o.status === "Terminé" || o.status === "Livré") && o.items.some((i) => i.provider) && (
              o.review && <p className="text-sm mt-3 flex items-center gap-2"><Stars v={o.review.stars} /><span className={MUTED}>{o.review.comment}</span></p>
            )}
            {(o.status === "Terminé" || o.status === "Livré") && o.items.some((i) => i.provider) && !o.review && (
              <ReviewForm order={o} onSave={(r) => upd((d) => { d.orders.find((x) => x.id === o.id).review = r; })} />
            )}
          </div>
        );
      })}
    </div>
  );

  const SettingsTab = () => (
    <div className="space-y-5">
      <Sec title="Type d'activité">
        <div className="flex flex-wrap gap-2">
          {[["services", "Services uniquement"], ["shop", "Boutique uniquement"], ["both", "Les deux"]].map(([k, l]) => <button key={k} onClick={() => setC("activity", k)} className={`${c.activity === k ? GREEN : SAND} px-4 py-2 text-sm rounded-full`}>{l}</button>)}
        </div>
      </Sec>
      <Sec title="Informations de la structure">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Nom"><input className={INPUT} placeholder="Ex : Institut Élégance" value={c.name} onChange={(e) => setC("name", e.target.value)} /></Field>
          <Field label="Slogan"><input className={INPUT} placeholder="Ex : Votre beauté, notre signature" value={c.slogan} onChange={(e) => setC("slogan", e.target.value)} /></Field>
          <Field label="Quartier"><input className={INPUT} placeholder="Ex : Quartier Louis, Libreville" value={c.quartier} onChange={(e) => setC("quartier", e.target.value)} /></Field>
          <Field label="Adresse"><input className={INPUT} placeholder="Ex : Bd Triomphal, face à la pharmacie" value={c.address} onChange={(e) => setC("address", e.target.value)} /></Field>
          <Field label="Lien GPS (Google Maps)"><input className={INPUT} placeholder="Ex : https://maps.google.com/?q=..." value={c.gps} onChange={(e) => setC("gps", e.target.value)} /></Field>
          <Field label="Numéro WhatsApp"><input className={INPUT} placeholder="Ex : 24106123456" value={c.whatsapp} onChange={(e) => setC("whatsapp", e.target.value)} /></Field>
          <Field label="Numéro Mobile Money marchand"><input className={INPUT} placeholder="Ex : 07 61 23 45 67 (Airtel Money)" value={c.momo} onChange={(e) => setC("momo", e.target.value)} /></Field>
          <PhotoField wide label="Photo de couverture" value={c.cover} onChange={(v) => setC("cover", v)} />
        </div>
      </Sec>
      <Sec title="Horaires d'ouverture">
        <div className="space-y-2">
          {DAYS.map((d) => (
            <div key={d} className="flex items-center gap-3">
              <span className="w-10 font-semibold text-sm">{d}</span>
              <Toggle on={c.hours[d].open} onChange={(v) => upd((x) => { x.config.hours[d].open = v; })} color="#D98A3C" />
              {c.hours[d].open ? (<>
                <input type="time" className={`${INPUT} !w-28`} value={c.hours[d].from} onChange={(e) => upd((x) => { x.config.hours[d].from = e.target.value; })} />
                <span>–</span>
                <input type="time" className={`${INPUT} !w-28`} value={c.hours[d].to} onChange={(e) => upd((x) => { x.config.hours[d].to = e.target.value; })} />
              </>) : <span className={`text-sm ${MUTED}`}>Fermé</span>}
            </div>
          ))}
        </div>
      </Sec>
      <Sec title="Équipe & plannings hebdomadaires">
        <div className="space-y-4">
          {team.map((m, i) => (
            <div key={m.id} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3">
              <div className="flex items-center gap-3 mb-3">
                <input className={INPUT} placeholder="Ex : Nadège Mintsa" value={m.name} onChange={(e) => upd((d) => { d.team[i].name = e.target.value; })} />
                <div className="flex items-center gap-2 shrink-0"><span className="text-xs font-semibold">{m.absent ? "Absent(e)" : "Présent(e)"}</span><Toggle on={!m.absent} onChange={(v) => upd((d) => { d.team[i].absent = !v; })} /></div>
                <button onClick={() => upd((d) => { d.team.splice(i, 1); d.services.forEach((s) => (s.providers = s.providers.filter((p) => p !== m.id))); })} className={`${DANGER} p-2.5 shrink-0`}><Trash2 size={16} /></button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {DAYS.map((d, k) => (
                  <label key={d} className="text-xs font-semibold">{d}
                    <select className={`${INPUT} mt-1`} value={m.sched[k]} onChange={(e) => upd((x) => { x.team[i].sched[k] = e.target.value; })}>
                      {Object.entries(PLANS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button onClick={() => upd((d) => d.team.push({ id: uid(), name: "", sched: ["full", "full", "full", "full", "full", "full", "off"], absent: false }))} className={`${SAND} px-4 py-2.5 rounded-xl text-sm flex items-center gap-2`}><Plus size={16} />Ajouter un membre</button>
        </div>
      </Sec>
      <Sec title="Prestations">
        <div className="space-y-4">
          {services.map((s, i) => (
            <div key={s.id} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input className={INPUT} placeholder="Nom, ex : Tresses africaines" value={s.name} onChange={(e) => upd((d) => { d.services[i].name = e.target.value; })} />
                <PhotoField label="Photo de la prestation" value={s.photo} onChange={(v) => upd((d) => { d.services[i].photo = v; })} />
                <input type="number" className={INPUT} placeholder="Durée en minutes, ex : 90" value={s.duration} onChange={(e) => upd((d) => { d.services[i].duration = +e.target.value; })} />
                <input type="number" className={INPUT} placeholder="Prix en FCFA, ex : 15000" value={s.price} onChange={(e) => upd((d) => { d.services[i].price = +e.target.value; })} />
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="text-xs font-semibold">Prestataires :</span>
                {team.map((m) => { const on = s.providers.includes(m.id); return (
                  <button key={m.id} onClick={() => upd((d) => { const p = d.services[i].providers; d.services[i].providers = on ? p.filter((x) => x !== m.id) : [...p, m.id]; })} className={`${on ? GREEN : SAND} px-3 py-1.5 text-xs rounded-full`}>{m.name || "Sans nom"}</button>); })}
                <button onClick={() => upd((d) => d.services.splice(i, 1))} className={`${DANGER} p-2 ml-auto`}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
          <button onClick={() => upd((d) => d.services.push({ id: uid(), name: "", duration: 60, price: 0, photo: "", providers: [] }))} className={`${SAND} px-4 py-2.5 rounded-xl text-sm flex items-center gap-2`}><Plus size={16} />Ajouter une prestation</button>
        </div>
      </Sec>
      <Sec title="Produits Boutique">
        <div className="space-y-4">
          {products.map((p, i) => (
            <div key={p.id} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input className={INPUT} placeholder="Nom, ex : Beurre de karité pur" value={p.name} onChange={(e) => upd((d) => { d.products[i].name = e.target.value; })} />
                <PhotoField label="Photo du produit" value={p.photo} onChange={(v) => upd((d) => { d.products[i].photo = v; })} />
                <input type="number" className={INPUT} placeholder="Stock, ex : 24" value={p.stock} onChange={(e) => upd((d) => { d.products[i].stock = +e.target.value; })} />
                <input type="number" className={INPUT} placeholder="Prix en FCFA, ex : 6500" value={p.price} onChange={(e) => upd((d) => { d.products[i].price = +e.target.value; })} />
              </div>
              <div className="flex gap-3 mt-3">
                <input className={INPUT} placeholder="Description (facultatif), ex : Pot de 200 g" value={p.desc} onChange={(e) => upd((d) => { d.products[i].desc = e.target.value; })} />
                <button onClick={() => upd((d) => d.products.splice(i, 1))} className={`${DANGER} p-2.5 shrink-0`}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          <button onClick={() => upd((d) => d.products.push({ id: uid(), name: "", stock: 0, price: 0, photo: "", desc: "" }))} className={`${SAND} px-4 py-2.5 rounded-xl text-sm flex items-center gap-2`}><Plus size={16} />Ajouter un produit</button>
        </div>
      </Sec>
      <p className={`text-xs ${MUTED} text-center`}>Les modifications sont enregistrées automatiquement.</p>
    </div>
  );

  return (
    <div className="lg:flex min-h-screen">
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-[#0F3D2E] text-white flex-col p-5">
        <div className="mb-8"><p className="text-xl font-extrabold">Nexapp</p><p className="text-xs text-white/70">Espace Gérant</p></div>
        <nav className="space-y-2 flex-1">
          {tabs.map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${T} ${tab === k ? "bg-white text-[#0F3D2E]" : "text-white hover:bg-white/10"}`}><I size={18} />{l}</button>)}
        </nav>
        <button onClick={() => setView("client")} className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold hover:bg-white/10 transition-all duration-200"><ArrowLeft size={16} />Retour à la vitrine</button>
      </aside>
      <main className="flex-1 lg:ml-64 p-4 sm:p-6 pb-28 lg:pb-8 max-w-5xl w-full mx-auto">
        <header className="flex items-center justify-between mb-5">
          <h1 className="text-2xl font-extrabold">{tab === "orders" ? "Commandes & RDV" : "Paramètres & Catalogue"}</h1>
          <button onClick={() => setView("client")} className={`${SAND} lg:hidden px-3 py-2 rounded-xl text-xs flex items-center gap-1`}><ArrowLeft size={14} />Vitrine</button>
        </header>
        {tab === "orders" ? OrdersTab() : SettingsTab()}
      </main>
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#E6DDD0] grid grid-cols-2 p-2 z-40">
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className="flex flex-col items-center gap-1 py-1 text-xs font-semibold">
            <span className={`px-5 py-1.5 rounded-full ${T} ${tab === k ? "bg-[#0F3D2E] text-white" : "text-[#0F3D2E]/60"}`}><I size={20} /></span>
            <span className={tab === k ? "text-[#0F3D2E]" : "text-[#0F3D2E]/60"}>{l}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ---------- C) Espace Propriétaire ---------- */
const PrintBtn = ({ k, onPrint }) => <button onClick={() => onPrint(k)} className={`${GOLD} noprint px-4 py-2 text-sm flex items-center gap-2`}><Printer size={16} />Imprimer / PDF</button>;
const SecHead = ({ title, k, onPrint }) => <div className="flex items-center justify-between gap-3 mb-4"><h2 className="font-bold text-lg">{title}</h2><PrintBtn k={k} onPrint={onPrint} /></div>;

function Owner({ data, upd, setView }) {
  const [period, setPeriod] = useState("month");
  const [printSec, setPrintSec] = useState(null);
  const [pay, setPay] = useState({ plan: "Mensuel", op: "Airtel Money", phone: "", open: false });
  const [payS, payRun, payReset] = usePay();
  const { team, orders, subHistory, sub } = data;
  const list = orders.filter((o) => inPeriod(o.created, period));
  const done = list.filter(counted);
  const ca = done.reduce((a, o) => a + o.total, 0);
  const acomptes = list.filter((o) => o.payment === "momo" && o.status !== "Annulé").reduce((a, o) => a + o.advance, 0);
  const clients = new Set(done.map((o) => o.client.phone)).size;
  const rank = team.map((m) => ({ m, ca: done.reduce((a, o) => a + o.items.filter((i) => i.provider === m.id).reduce((s, i) => s + i.price, 0), 0) })).sort((a, b) => b.ca - a.ca);
  const max = Math.max(1, ...rank.map((r) => r.ca));

  const byDay = {};
  done.forEach((o) => (byDay[o.created] = (byDay[o.created] || 0) + o.total));
  const pts = Object.entries(byDay).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, v]) => v);
  const W = 520, H = 140;
  const mx = Math.max(1, ...pts);
  const xy = pts.map((v, i) => [pts.length === 1 ? W / 2 : 20 + (i * (W - 40)) / (pts.length - 1), H - 20 - (v / mx) * (H - 40)]);
  const path = xy.reduce((d, [x, y], i) => (i === 0 ? `M${x},${y}` : `${d} C${(xy[i - 1][0] + x) / 2},${xy[i - 1][1]} ${(xy[i - 1][0] + x) / 2},${y} ${x},${y}`), "");

  useEffect(() => { const f = () => setPrintSec(null); window.addEventListener("afterprint", f); return () => window.removeEventListener("afterprint", f); }, []);
  const doPrint = (k) => { setPrintSec(k); setTimeout(() => window.print(), 80); };
  const cls = (k) => `${CARD} p-5 ${printSec === k ? "pp" : ""}`;

  const reviews = team.map((m) => {
    const rs = orders.filter((o) => o.review && o.items.some((i) => i.provider === m.id)).map((o) => ({ ...o.review, client: o.client.name, date: o.date }));
    return { m, rs, avg: rs.length ? rs.reduce((a, r) => a + r.stars, 0) / rs.length : 0 };
  });
  const subscribe = async () => {
    const amount = SUBS[pay.plan];
    const months = { Mensuel: 1, Trimestriel: 3, Annuel: 12 }[pay.plan];
    const r = await payRun({ amount, phone: pay.phone, operator: pay.op, description: `Abonnement Nexapp ${pay.plan}`, prefix: "SUB" });
    if (!r.ok) return;
    upd((d) => {
      d.subHistory.unshift({ id: uid(), date: iso(), plan: pay.plan, amount, operator: pay.op, ref: r.reference });
      const base = new Date(Math.max(Date.now(), new Date(d.sub.until).getTime())); base.setMonth(base.getMonth() + months);
      d.sub = { plan: pay.plan, until: iso(base) };
      d.shops[0].paid += amount; d.shops[0].status = "actif"; d.shops[0].plan = pay.plan;
    });
    setTimeout(() => { setPay((p) => ({ ...p, open: false, phone: "" })); payReset(); }, 1800);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      <style>{`@media print{body *{visibility:hidden}.pp,.pp *{visibility:visible}.pp{position:absolute;left:0;top:0;width:100%;box-shadow:none!important;border:none!important}.noprint{display:none!important}@page{size:A4;margin:14mm}}`}</style>
      <header className="noprint flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">Espace Propriétaire</h1><p className={`text-sm ${MUTED}`}>Direction, bilans et abonnement</p></div>
        <div className="flex gap-2">
          <button onClick={() => setView("manager")} className={`${GREEN} px-4 py-2.5 text-sm rounded-2xl flex items-center gap-2`}><Settings size={16} />Accéder à la gestion (Mode Gérant)</button>
          <button onClick={() => setView("client")} className={`${SAND} px-4 py-2.5 text-sm rounded-2xl flex items-center gap-2`}><ArrowLeft size={16} />Vitrine</button>
        </div>
      </header>
      <div className="noprint flex flex-wrap gap-2">
        {[["today", "Aujourd'hui"], ["week", "Cette semaine"], ["month", "Ce mois"], ["year", "Cette année"]].map(([k, l]) => <button key={k} onClick={() => setPeriod(k)} className={`${period === k ? GREEN : SAND} px-4 py-2 text-sm rounded-full`}>{l}</button>)}
      </div>

      <section className={cls("fin")}>
        <SecHead title="1. Bilan financier global" k="fin" onPrint={doPrint} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          {[["Chiffre d'affaires", fmt(ca), TrendingUp], ["Acomptes reçus", fmt(acomptes), Wallet], ["Clients servis", clients, Users]].map(([l, v, I]) => (
            <div key={l} className="bg-[#F3EDE2] border border-[#E2D6C3] rounded-2xl p-4"><I size={18} className="mb-1" /><p className={`text-xs ${MUTED}`}>{l}</p><p className="text-xl font-extrabold">{v}</p></div>
          ))}
        </div>
        <h3 className="font-bold text-sm mb-2">Classement des revenus par prestataire</h3>
        <div className="space-y-2 mb-5">
          {rank.map((r, i) => (
            <div key={r.m.id}><div className="flex justify-between text-sm"><span>{i + 1}. {r.m.name}</span><b>{fmt(r.ca)}</b></div>
              <div className="h-2.5 bg-[#F3EDE2] rounded-full overflow-hidden"><div className="h-full bg-[#D98A3C] rounded-full" style={{ width: `${(r.ca / max) * 100}%` }} /></div></div>
          ))}
        </div>
        <h3 className="font-bold text-sm mb-2">Évolution du chiffre d'affaires</h3>
        {pts.length ? (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36 bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl">
            <path d={`${path} L${xy[xy.length - 1][0]},${H - 20} L${xy[0][0]},${H - 20} Z`} fill="#D98A3C" opacity="0.12" />
            <path d={path} fill="none" stroke="#D98A3C" strokeWidth="3" strokeLinecap="round" />
            {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#0F3D2E" />)}
          </svg>
        ) : <p className={`text-sm ${MUTED}`}>Aucune vente sur cette période.</p>}
      </section>

      <section className={cls("plan")}>
        <SecHead title="2. Emploi du temps hebdomadaire de l'équipe" k="plan" onPrint={doPrint} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead><tr className="bg-[#F3EDE2]"><th className="text-left p-2 rounded-l-xl">Prestataire</th>{DAYS.map((d) => <th key={d} className="p-2">{d}</th>)}</tr></thead>
            <tbody>{team.map((m) => (
              <tr key={m.id} className="border-b border-[#E6DDD0]"><td className="p-2 font-semibold">{m.name}{m.absent && <span className="text-[#A8611B]"> (absent auj.)</span>}</td>
                {m.sched.map((s, i) => <td key={i} className={`p-2 text-center text-xs ${s === "off" ? "text-[#8C8275]" : "font-semibold"}`}>{PLANS[s]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className={cls("rev")}>
        <SecHead title="3. Bilan mensuel & avis par prestataire" k="rev" onPrint={doPrint} />
        <div className="grid md:grid-cols-2 gap-4">
          {reviews.map(({ m, rs, avg }) => {
            const mca = orders.filter((o) => counted(o) && o.created.slice(0, 7) === iso().slice(0, 7)).reduce((a, o) => a + o.items.filter((i) => i.provider === m.id).reduce((s, i) => s + i.price, 0), 0);
            return (
              <div key={m.id} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-4">
                <div className="flex justify-between items-center"><p className="font-bold">{m.name}</p><Badge tone="gold">{fmt(mca)} ce mois</Badge></div>
                <div className="flex items-center gap-2 my-1"><Stars v={Math.round(avg)} /><span className={`text-xs ${MUTED}`}>{rs.length ? `${avg.toFixed(1)}/5 (${rs.length} avis)` : "Pas encore d'avis"}</span></div>
                {rs.slice(0, 3).map((r, i) => <p key={i} className="text-xs mt-1">« {r.comment || "Sans commentaire"} » <span className={MUTED}>— {r.client}</span></p>)}
              </div>
            );
          })}
        </div>
      </section>

      <section className={`${CARD} p-5 noprint`}>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
          <h2 className="font-bold text-lg flex items-center gap-2"><Crown size={18} />Mon Abonnement Nexapp</h2>
          <Badge tone="green">{sub.plan} • valide jusqu'au {sub.until}</Badge>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          {Object.entries(SUBS).map(([k, v]) => <button key={k} onClick={() => setPay({ ...pay, plan: k })} className={`${pay.plan === k ? GREEN : SAND} rounded-2xl p-4 text-left`}><p className="font-bold">{k}</p><p className="text-sm">{fmt(v)}</p></button>)}
        </div>
        <button onClick={() => { payReset(); setPay({ ...pay, open: true }); }} className={`${GOLD} px-5 py-3 text-sm`}>Payer avec Mobile Money</button>
        <h3 className="font-bold text-sm mt-5 mb-2">Historique des paiements</h3>
        <div className="space-y-1.5">{subHistory.map((h) => <div key={h.id} className="flex justify-between text-sm bg-[#FAF7F2] border border-[#E6DDD0] rounded-xl px-3 py-2"><span>{h.date} • {h.plan} • {h.operator}</span><b>{fmt(h.amount)}</b></div>)}</div>
      </section>

      {pay.open && (
        <Modal title="Paiement Mobile Money" onClose={() => { setPay({ ...pay, open: false }); payReset(); }}>
          <p className="text-sm mb-3">Abonnement <b>{pay.plan}</b> : {fmt(SUBS[pay.plan])}</p>
          <div className="grid grid-cols-2 gap-2 mb-3">{["Airtel Money", "Moov Money"].map((o) => <button key={o} onClick={() => setPay({ ...pay, op: o })} className={`${pay.op === o ? GREEN : SAND} py-3 rounded-xl text-sm`}>{o}</button>)}</div>
          <input className={`${INPUT} mb-3`} placeholder="Votre numéro, ex : 074 12 34 56" value={pay.phone} onChange={(e) => setPay({ ...pay, phone: e.target.value })} />
          <div className="mb-3"><PayStatus st={payS} /></div>
          <button disabled={payS.s === "loading" || payS.s === "success"} onClick={subscribe} className={`${GOLD} w-full py-3.5 disabled:opacity-60`}>{payS.s === "loading" ? "En attente de validation…" : `Payer ${fmt(SUBS[pay.plan])}`}</button>
        </Modal>
      )}
    </div>
  );
}

/* ---------- D) Super-Admin Fondateur ---------- */
const CopyBtn = ({ slug, copied, onCopy }) => <button onClick={() => onCopy(slug)} className={`${SAND} px-3 py-2 text-xs rounded-xl flex items-center gap-1.5`}><Copy size={13} />{copied === slug ? "Copié" : "Copier le lien"}</button>;

function Admin({ onExit }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState("");
  const empty = { name: "", owner: "", phone: "", quartier: "", plan: "Mensuel", pinM: "", pinO: "" };
  const [f, setF] = useState(empty);
  const load = async () => { try { setErr(""); setRows(await sbList()); } catch (e) { setErr(e.message); setRows([]); } };
  useEffect(() => { load(); }, []);
  const st = (r) => r.data?.status || (r.data?.shops?.[0]?.status === "suspendu" ? "suspended" : "active");
  const paidOf = (r) => r.data?.paid ?? r.data?.shops?.[0]?.paid ?? 0;
  const nameOf = (r) => r.data?.config?.name || r.slug;
  const modeOf = (r) => (r.data?.payMode === "momo" ? "Mobile Money" : "Espèces");
  const mutate = async (row, fn) => {
    setBusy(row.slug); setErr("");
    try {
      const d = structuredClone(row.data); fn(d);
      await sbPatch(row.slug, d);
      setRows((rs) => rs.map((x) => (x.slug === row.slug ? { ...x, data: d } : x)));
    } catch (e) { setErr(e.message); }
    setBusy("");
  };
  const activate = (row) => mutate(row, (d) => {
    const plan = d.sub?.plan || "Mensuel", amount = SUBS[plan];
    const months = { Mensuel: 1, Trimestriel: 3, Annuel: 12 }[plan];
    const until = new Date(); until.setMonth(until.getMonth() + months);
    d.status = "active"; d.paid = (d.paid || 0) + amount; d.sub = { plan, until: iso(until) };
    d.subHistory = [{ id: uid(), date: iso(), plan, amount, operator: d.payMode === "momo" ? "Mobile Money direct" : "Espèces", ref: "VALIDATION" }, ...(d.subHistory || [])];
    if (d.shops?.[0]) { d.shops[0].status = "actif"; d.shops[0].paid = d.paid; }
  });
  const toggle = (row) => mutate(row, (d) => {
    const next = st(row) === "suspended" ? "active" : "suspended";
    d.status = next; if (d.shops?.[0]) d.shops[0].status = next === "active" ? "actif" : "suspendu";
  });
  const copy = (slug) => { try { navigator.clipboard.writeText(`https://nexapp.store/${slug}`); } catch (e) {} setCopied(slug); setTimeout(() => setCopied(""), 1500); };
  const add = async () => {
    if (!f.name.trim()) return setErr("Indiquez le nom du commerce.");
    if ((f.pinM && !/^\d{4}$/.test(f.pinM)) || (f.pinO && !/^\d{4}$/.test(f.pinO))) return setErr("Les codes PIN doivent comporter 4 chiffres.");
    setBusy("add"); setErr("");
    try {
      await createStoreInSupabase({ name: f.name.trim(), ownerName: f.owner.trim(), whatsapp: digits(f.phone), quartier: f.quartier.trim() || "Libreville", plan: f.plan, mode: "cash", pinManager: f.pinM, pinOwner: f.pinO, pending: false, strict: true });
      setF(empty); await load();
    } catch (e) { setErr(e.message); }
    setBusy("");
  };
  const list = rows || [];
  const pending = list.filter((r) => st(r) === "pending");
  const others = list.filter((r) => st(r) !== "pending");
  const revenue = list.reduce((a, r) => a + paidOf(r), 0);
  const tone = { active: "green", pending: "gold", suspended: "rose" };
  const label = { active: "Actif", pending: "En attente", suspended: "Suspendu" };
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold flex items-center gap-2"><ShieldCheck size={24} />Super-Admin Nexapp</h1><p className={`text-sm ${MUTED}`}>Espace fondateur</p></div>
        <button onClick={onExit} className={`${SAND} px-4 py-2.5 text-sm rounded-2xl flex items-center gap-2`}><ArrowLeft size={16} />Quitter</button>
      </header>
      {err && <div className="bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3"><span>{err}</span><button onClick={load} className={`${DANGER} px-3 py-1.5 text-xs`}>Réessayer</button></div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[["Revenus abonnements encaissés", fmt(revenue)], ["Boutiques actives", list.filter((r) => st(r) === "active").length], ["Demandes en attente", pending.length]].map(([l, v]) => (
          <div key={l} className={`${CARD} p-4`}><p className={`text-xs ${MUTED}`}>{l}</p><p className="text-2xl font-extrabold">{v}</p></div>
        ))}
      </div>

      <section className={`${CARD} p-5 ring-2 ring-[#D98A3C]/60`}>
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Clock size={18} />Demandes en attente de validation</h2>
        {rows === null ? <p className={`text-sm ${MUTED}`}>Chargement…</p> : pending.length === 0 ? <p className={`text-sm ${MUTED}`}>Aucune demande en attente.</p> : (
          <div className="space-y-3">
            {pending.map((r) => (
              <div key={r.slug} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-bold">{nameOf(r)}</p><p className={`text-xs ${MUTED}`}>{r.data?.config?.quartier} • nexapp.store/{r.slug}</p></div>
                  <div className="flex gap-2"><Badge>{r.data?.sub?.plan} • {fmt(SUBS[r.data?.sub?.plan] || 0)}</Badge><Badge tone="gold">{modeOf(r)}</Badge></div>
                </div>
                <a href={`https://wa.me/${digits(r.data?.config?.whatsapp)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold mt-2 hover:underline"><Phone size={14} />{r.data?.config?.whatsapp}</a>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button disabled={busy === r.slug} onClick={() => activate(r)} className={`${GOLD} px-4 py-2.5 text-sm disabled:opacity-60`}>{busy === r.slug ? "Activation…" : "Confirmer le paiement & Activer la boutique"}</button>
                  <CopyBtn slug={r.slug} copied={copied} onCopy={copy} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Store size={18} />Commerçants clients</h2>
        {rows !== null && others.length === 0 && <p className={`text-sm ${MUTED}`}>Aucune boutique pour le moment.</p>}
        <div className="space-y-3">
          {others.map((r) => (
            <div key={r.slug} className="bg-[#FAF7F2] border border-[#E6DDD0] rounded-2xl p-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[200px]"><p className="font-bold">{nameOf(r)}</p><p className={`text-xs ${MUTED}`}>{r.data?.config?.quartier} • nexapp.store/{r.slug} • {fmt(paidOf(r))} encaissés</p></div>
              <Badge>{r.data?.sub?.plan || "—"}</Badge><Badge tone={tone[st(r)]}>{label[st(r)]}</Badge>
              <CopyBtn slug={r.slug} copied={copied} onCopy={copy} />
              <button disabled={busy === r.slug} onClick={() => toggle(r)} className={`${st(r) === "suspended" ? GREEN : DANGER} px-4 py-2 text-xs rounded-xl flex items-center gap-1.5 font-semibold disabled:opacity-60`}>
                {st(r) === "suspended" ? <><Check size={14} />Activer</> : <><Ban size={14} />Suspendre</>}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Plus size={18} />Enregistrer un nouveau commerçant</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className={INPUT} placeholder="Nom du commerce, ex : Salon Belle Étoile" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={INPUT} placeholder="Responsable, ex : Mme Nzigou" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} />
          <input className={INPUT} placeholder="WhatsApp, ex : 24106778899" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <input className={INPUT} placeholder="Quartier, ex : Nombakélé" value={f.quartier} onChange={(e) => setF({ ...f, quartier: e.target.value })} />
          <input className={INPUT} inputMode="numeric" placeholder="PIN Gérant (facultatif, 4 chiffres), ex : 4827" value={f.pinM} onChange={(e) => setF({ ...f, pinM: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
          <input className={INPUT} inputMode="numeric" placeholder="PIN Propriétaire (facultatif), ex : 7351" value={f.pinO} onChange={(e) => setF({ ...f, pinO: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
          <select className={INPUT} value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>{Object.entries(SUBS).map(([k, v]) => <option key={k} value={k}>{k} – {fmt(v)}</option>)}</select>
          <button disabled={busy === "add"} onClick={add} className={`${GOLD} py-2.5 text-sm disabled:opacity-60`}>{busy === "add" ? "Enregistrement…" : "Enregistrer le commerçant"}</button>
        </div>
        <p className={`text-xs ${MUTED} mt-2`}>Sans PIN saisi, les codes par défaut 1111 (Gérant) et 9999 (Propriétaire) sont appliqués.</p>
      </section>
    </div>
  );
}

/* ---------- Routage : Landing sur « / », boutique sur « /slug » ---------- */
export default function App() {
  const [adminMode, setAdminMode] = useState(false);
  const path = window.location.pathname.replace(/^\/+|\/+$/g, "");
  let slug = path;
  try { slug = decodeURIComponent(path); } catch (e) {}
  slug = slug || new URLSearchParams(window.location.search).get("shop") || ""; // compatibilité ancien format ?shop=
  if (adminMode)
    return <div className="min-h-screen bg-[#FAF7F2] text-[#0F3D2E] font-sans"><Admin onExit={() => setAdminMode(false)} /></div>;
  return slug ? <Shop slug={slug} /> : <LandingPage onAdmin={() => setAdminMode(true)} />;
}
