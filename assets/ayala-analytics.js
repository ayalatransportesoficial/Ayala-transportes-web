/* Ayala Transportes: GA4 opcional, separado de la etiqueta de Google Ads. */
(() => {
  "use strict";
  const ID = "G-GF7XKKXDSD";
  const STORE = "ayala_analytics_consent_v1";
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  const lang = (document.documentElement.lang || "es").toLowerCase().split("-")[0];
  const copy = ({
    es: {
      title: "Cookies de análisis opcionales",
      description: "Con tu permiso, usamos Google Analytics para conocer las visitas y mejorar nuestros servicios. Puedes rechazarlo sin afectar tu reserva.",
      learn: "Privacidad de Google", yes: "Aceptar análisis", no: "Rechazar", prefs: "Preferencias de análisis"
    },
    en: {
      title: "Optional analytics cookies",
      description: "With your permission, we use Google Analytics to understand visits and improve our services. You can decline without affecting your booking.",
      learn: "Google privacy", yes: "Accept analytics", no: "Decline", prefs: "Analytics preferences"
    },
    pt: {
      title: "Cookies de análise opcionais",
      description: "Com a sua permissão, usamos o Google Analytics para entender as visitas e melhorar nossos serviços. Você pode recusar sem afetar sua reserva.",
      learn: "Privacidade do Google", yes: "Aceitar análise", no: "Recusar", prefs: "Preferências de análise"
    }
  })[lang] || null;
  if (!copy) return;
  const disableKey = "ga-disable-" + ID;
  let allowed = false;
  let initialized = false;
  let pageViewed = false;

  // Custom layer: do not consume any of the previously queued Google Ads commands.
  window.ayalaAnalyticsLayer = window.ayalaAnalyticsLayer || [];
  function tag() { window.ayalaAnalyticsLayer.push(arguments); }
  const denied = {
    analytics_storage: "denied", ad_storage: "denied",
    ad_user_data: "denied", ad_personalization: "denied"
  };
  tag("consent", "default", denied);
  window[disableKey] = true;

  function readChoice() {
    try {
      const item = JSON.parse(localStorage.getItem(STORE) || "null");
      if (item && ["yes", "no"].includes(item.choice) && Number.isFinite(item.at)
          && Date.now() - item.at >= 0 && Date.now() - item.at < MAX_AGE) return item.choice;
    } catch (_) {}
    return null;
  }
  function storeChoice(choice) {
    try { localStorage.setItem(STORE, JSON.stringify({choice, at: Date.now()})); } catch (_) {}
  }
  function cleanReferrer() {
    // Referrer origin is enough for distinguishing referral sources without including their query strings.
    try { const url = new URL(document.referrer); return /^https?:$/.test(url.protocol) ? url.origin + "/" : ""; }
    catch (_) { return ""; }
  }
  const canonical = document.querySelector('link[rel="canonical"]');
  // All participating pages have fixed canonical URLs known not to contain passenger data.
  const page = (() => {
    try {
      const url = new URL(canonical ? canonical.href : location.href);
      return url.origin + url.pathname.replace(/index\.html$/, "");
    } catch (_) { return location.origin + "/"; }
  })();

  function enable() {
    allowed = true;
    window[disableKey] = false;
    tag("consent", "update", Object.assign({}, denied, {analytics_storage: "granted"}));
    if (!initialized) {
      initialized = true;
      tag("js", new Date());
      tag("config", ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: page,
        page_referrer: cleanReferrer(),
        page_title: document.title
      });
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID + "&l=ayalaAnalyticsLayer";
      document.head.appendChild(script);
    }
    if (!pageViewed) {
      pageViewed = true;
      tag("event", "page_view", {send_to: ID, page_location: page, page_referrer: cleanReferrer(), page_title: document.title});
    }
  }
  function clearAnalyticsCookies() {
    // GA4 is the only analytics integration in this repository. Clear its cookies on refusal.
    for (const name of ["_ga", "_ga_" + ID.slice(2)]) {
      for (const domain of ["", "; Domain=" + location.hostname, "; Domain=.ayalatransportes.cl"]) {
        try { document.cookie = name + "=; Max-Age=0; Path=/" + domain + "; SameSite=Lax"; } catch (_) {}
      }
    }
  }
  function disable() {
    allowed = false;
    window[disableKey] = true;
    if (initialized) tag("consent", "update", denied);
    clearAnalyticsCookies();
  }
  // Restricted list: never accept arbitrary user-provided event parameters.
  const eventNames = new Set(["whatsapp_click", "quote_submit"]);
  function send(name) {
    try {
      if (!allowed || !eventNames.has(name)) return;
      tag("event", name, {send_to: ID, page_location: page});
    } catch (_) { /* tracking must never interfere with reservations */ }
  }
  window.AyalaAnalytics = Object.freeze({event: send});

  // Count clicks on WhatsApp only, not on other outgoing links or in form inputs.
  document.addEventListener("click", (e) => {
    const el = e.target && e.target.closest && e.target.closest("a[href]");
    if (!el || !allowed) return;
    try {
      const url = new URL(el.href, location.href);
      if (url.protocol === "whatsapp:" || (url.protocol === "https:" &&
        ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname))) send("whatsapp_click");
    } catch (_) {}
  }, true);

  // Optional, non-modal preference prompt, localized in the site's three languages.
  const panel = document.createElement("section");
  panel.className = "ay-analytics-consent";
  panel.id = "ay-analytics-consent";
  panel.setAttribute("aria-labelledby", "ay-analytics-title");
  panel.hidden = true;
  const content = document.createElement("div");
  content.className = "ay-analytics-content";
  const title = document.createElement("h2");
  title.id = "ay-analytics-title";
  title.textContent = copy.title;
  const message = document.createElement("p");
  message.textContent = copy.description + " ";
  const policy = document.createElement("a");
  policy.href = "https://policies.google.com/privacy";
  policy.target = "_blank";
  policy.rel = "noopener noreferrer";
  policy.textContent = copy.learn;
  message.append(policy);
  content.append(title, message);
  const actions = document.createElement("div");
  actions.className = "ay-analytics-actions";
  const yes = document.createElement("button"), no = document.createElement("button");
  for (const [btn, label, choice] of [[no, copy.no, "no"], [yes, copy.yes, "yes"]]) {
    btn.type = "button";
    btn.textContent = label;
    btn.addEventListener("click", () => {
      storeChoice(choice);
      if (choice === "yes") enable(); else disable();
      panel.hidden = true;
      if (document.activeElement === btn) prefs.focus({preventScroll: true});
    });
    actions.append(btn);
  }
  panel.append(content, actions);
  document.body.prepend(panel);
  const settings = document.createElement("div");
  settings.className = "ay-analytics-settings";
  const prefs = document.createElement("button");
  prefs.type = "button";
  prefs.textContent = copy.prefs;
  prefs.setAttribute("aria-controls", panel.id);
  prefs.addEventListener("click", () => {
    panel.hidden = false;
    panel.scrollIntoView({block:"start"});
    no.focus({preventScroll:true});
  });
  settings.append(prefs);
  const footer = document.querySelector("footer");
  if (footer) footer.insertAdjacentElement("afterend", settings);
  else document.body.append(settings);

  const choice = readChoice();
  if (choice === "yes") enable();
  else if (choice === "no") disable();
  else panel.hidden = false;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORE && event.key !== null) return;
    const newChoice = readChoice();
    if (newChoice === "yes") { enable(); panel.hidden = true; }
    else if (newChoice === "no") { disable(); panel.hidden = true; }
    else { disable(); panel.hidden = false; }
  });
})();
