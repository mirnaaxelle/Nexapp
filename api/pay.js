export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const { amount, phone, operator, reference, description } = req.body || {};
  const apiId = process.env.SHAP_API_ID;
  const apiSecret = process.env.SHAP_API_SECRET;
  const isLive = process.env.SHAP_ENV === "live";

  if (!apiId || !apiSecret) {
    return res.status(500).json({ error: "Clés API SHAP manquantes sur Vercel." });
  }

  const host = isLive ? "billing-easy.net" : "staging.billing-easy.net";
  const baseUrl = "https://" + host + "/shap/api/v1/merchant";

  try {
    const authRes = await fetch(baseUrl + "/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_id: apiId, api_secret: apiSecret }),
    });

    const authText = await authRes.text();
    let authData = {};
    try { authData = JSON.parse(authText); } catch (e) {}

    if (!authRes.ok || !authData.access_token) {
      return res.status(401).json({
        error: "Échec SHAP (" + authRes.status + ") : " + (authData.message || authText || "Vérifiez vos clés"),
      });
    }

    const cleanPhone = String(phone || "").replace(/\s+/g, "").replace(/^\+241/, "");
    const paymentSystem =
      operator === "moov" || cleanPhone.startsWith("06")
        ? "moovmoney4"
        : "airtelmoney";

    const payRes = await fetch(baseUrl + "/payin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + authData.access_token,
      },
      body: JSON.stringify({
        payment_system_name: paymentSystem,
        amount: Number(amount),
        msisdn: cleanPhone,
        external_reference: reference || "NEX-" + Date.now(),
        description: description || "Paiement Nexapp Gabon",
      }),
    });

    const payText = await payRes.text();
    let payData = {};
    try { payData = JSON.parse(payText); } catch (e) { payData = { raw: payText }; }

    return res.status(payRes.status).json(payData);
  } catch (err) {
    return res.status(500).json({ error: "Erreur serveur : " + err.message });
  }
}
