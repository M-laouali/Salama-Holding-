(function () {
'use strict';

/* ================= Utilitaires ================= */
var KEY = 'salama_ventes_v1';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
var pad = function (n) { return String(n).padStart(2, '0'); };
var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
var today = function () { return ymd(new Date()); };
var dayAgo = function (n) { var d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
var fnum = function (n) { return Math.round(n).toLocaleString('fr-FR'); };
var fmt = function (n) { return fnum(n) + ' F'; };
var fd = function (s) { return String(s || '').split('-').reverse().join('/'); };
var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function monthLabel(d) { var m = String(d).slice(0, 7).split('-'); return (MONTHS[parseInt(m[1], 10) - 1] || m[1]) + ' ' + m[0]; }
var MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="6" fill="none" stroke-linecap="round"><path d="M12 28a28 28 0 0 1 40 0"/><path d="M21 37a16 16 0 0 1 22 0"/></g><circle cx="32" cy="47" r="4.5" fill="#5a3a00"/></svg>';

/* ================= Modèles d'activité ================= */
var ICONS = {
  wifi: MARK,
  boutique: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 22h36l-3 28a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z"/><path d="M24 28v-6a8 8 0 0 1 16 0v6"/></g></svg>',
  resto: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12v16a5 5 0 0 0 5 5v19"/><path d="M16 12v14M28 12v14"/><path d="M44 52V12c-6 4-8 12-8 20h8"/></g></svg>',
  recharge: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="8" width="26" height="48" rx="5"/><path d="M34 20l-8 14h9l-5 12"/></g></svg>',
  services: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M42 12a12 12 0 0 0-13 16L12 45a5 5 0 0 0 7 7l17-17a12 12 0 0 0 16-13l-8 8-6-2-2-6z"/></g></svg>',
  vierge: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#5a3a00" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 34V12h22l22 22-20 20z"/><circle cx="22" cy="24" r="2.5" fill="#5a3a00"/></g></svg>'
};
function iconOf() { var k = db && db.cfg && db.cfg.activity; return ICONS[k] || ICONS.vierge; }
function holdingName() { return (store.app.holding || '').trim() || 'Mon holding'; }
function applyBrand() {
  var n = holdingName().toUpperCase();
  $('.brandtext b').textContent = n; var lt = $('.locktitle'); if (lt) lt.textContent = n;
}
var PRESETS = {
  wifi: {
    title: 'Tickets wifi', desc: 'Points de vente, tickets imprimés par lots de 44, commissions, tickets manquants.',
    cfg: { name: 'Tickets wifi', labels: { point: 'Point de vente', points: 'Points de vente', seller: 'Vendeur', item: 'Ticket', items: 'Tickets', removal: 'Invalide / doublon', deposit: 'Tickets déposés', production: 'Impression' },
      modules: { stock: true, commission: true, costs: true, margin: false, lots: true, tickets: true }, kinds: ['invalide', 'doublon'] },
    items: [{ name: 'Ticket 50 F', price: 50, cost: 0, lot: true }, { name: 'Ticket 100 F', price: 100, cost: 0, lot: true }, { name: 'Ticket 500 F', price: 500, cost: 0, lot: false }],
    cats: [{ name: 'Électricité', freq: 'month' }, { name: 'Abonnement', freq: 'month' }],
    comm: 12, points: ['Boutique du Marché', 'Kiosque de la Gare', 'Point Plateau'], sellers: ['Amadou', 'Fati', 'Issa']
  },
  boutique: {
    title: 'Boutique / produits', desc: 'Articles avec prix d\'achat et de vente, marge, stock confié aux vendeurs, pertes.',
    cfg: { name: 'Boutique', labels: { point: 'Boutique', points: 'Boutiques', seller: 'Vendeur', item: 'Article', items: 'Articles', removal: 'Pertes / casse', deposit: 'Stock confié', production: 'Production' },
      modules: { stock: true, commission: true, costs: true, margin: true, lots: false }, kinds: ['perte', 'casse', 'retour'] },
    items: [{ name: 'Savon', price: 500, cost: 350, lot: true }, { name: 'Huile 1 L', price: 1500, cost: 1200, lot: true }, { name: 'Sucre 1 kg', price: 800, cost: 650, lot: true }],
    cats: [{ name: 'Loyer', freq: 'month' }, { name: 'Électricité', freq: 'month' }, { name: 'Transport', freq: 'once' }, { name: 'Salaires', freq: 'month' }],
    comm: 5, points: ['Boutique Centre', 'Boutique Marché', 'Boutique Gare'], sellers: ['Amadou', 'Fati', 'Issa']
  },
  resto: {
    title: 'Restaurant / buvette', desc: 'Plats et boissons avec coût de revient, marge par jour, charges (gaz, électricité, salaires).',
    cfg: { name: 'Restaurant', labels: { point: 'Point de service', points: 'Points de service', seller: 'Serveur', item: 'Plat / boisson', items: 'Plats et boissons', removal: 'Pertes', deposit: 'Stock', production: 'Production' },
      modules: { stock: false, commission: false, costs: true, margin: true, lots: false }, kinds: ['perte'] },
    items: [{ name: 'Riz sauce', price: 1000, cost: 600, lot: true }, { name: 'Eau 50 cl', price: 300, cost: 150, lot: true }, { name: 'Café', price: 200, cost: 80, lot: true }],
    cats: [{ name: 'Gaz', freq: 'month' }, { name: 'Électricité', freq: 'month' }, { name: 'Loyer', freq: 'month' }, { name: 'Salaires', freq: 'month' }, { name: 'Transport', freq: 'once' }],
    comm: 0, points: ['Salle principale', 'Buvette', 'Terrasse'], sellers: ['Aïcha', 'Moussa', 'Salamatou']
  },
  recharge: {
    title: 'Cartes de recharge / crédit', desc: 'Cartes achetées à prix remisé et revendues, stock confié aux revendeurs, commissions.',
    cfg: { name: 'Cartes de recharge', labels: { point: 'Point de vente', points: 'Points de vente', seller: 'Revendeur', item: 'Carte', items: 'Cartes', removal: 'Cartes invalides', deposit: 'Cartes confiées', production: 'Production' },
      modules: { stock: true, commission: true, costs: true, margin: true, lots: false, credit: true }, kinds: ['invalide', 'perdue'] },
    items: [{ name: 'Carte 500 F', price: 500, cost: 460, lot: true }, { name: 'Carte 1 000 F', price: 1000, cost: 920, lot: true }, { name: 'Carte 5 000 F', price: 5000, cost: 4600, lot: true }],
    cats: [{ name: 'Transport', freq: 'once' }, { name: 'Loyer', freq: 'month' }],
    comm: 3, points: ['Kiosque Centre', 'Kiosque Gare', 'Kiosque Marché'], sellers: ['Amadou', 'Fati', 'Issa']
  },
  services: {
    title: 'Services (prestations)', desc: 'Prestations vendues (coupe, réparation, livraison…), coût par prestation, charges.',
    cfg: { name: 'Prestations', labels: { point: 'Site', points: 'Sites', seller: 'Agent', item: 'Prestation', items: 'Prestations', removal: 'Annulations', deposit: 'Stock', production: 'Production' },
      modules: { stock: false, commission: true, costs: true, margin: true, lots: false }, kinds: ['annulation'] },
    items: [{ name: 'Prestation simple', price: 1500, cost: 200, lot: true }, { name: 'Prestation complète', price: 5000, cost: 800, lot: true }],
    cats: [{ name: 'Déplacement', freq: 'once' }, { name: 'Matériel', freq: 'once' }, { name: 'Loyer', freq: 'month' }],
    comm: 10, points: ['Atelier Centre', 'Atelier Nord', 'Déplacements'], sellers: ['Issa', 'Fati', 'Amadou']
  },
  vierge: {
    title: 'Autre activité (à personnaliser)', desc: 'Tu pars d\'un modèle simple et tu changes les mots et les fonctions dans Réglages.',
    cfg: { name: 'Mon activité', labels: { point: 'Point de vente', points: 'Points de vente', seller: 'Vendeur', item: 'Article', items: 'Articles', removal: 'Pertes', deposit: 'Stock confié', production: 'Production' },
      modules: { stock: false, commission: false, costs: true, margin: true, lots: false }, kinds: ['perte'] },
    items: [{ name: 'Article 1', price: 1000, cost: 600, lot: true }],
    cats: [{ name: 'Loyer', freq: 'month' }, { name: 'Transport', freq: 'once' }],
    comm: 0, points: ['Mon point de vente'], sellers: ['']
  }
};
var PRESET_ORDER = ['wifi', 'boutique', 'resto', 'recharge', 'services', 'vierge'];

function baseDb(key) {
  var p = PRESETS[key], cfg = JSON.parse(JSON.stringify(p.cfg));
  cfg.activity = key;
  return {
    v: 1, cfg: cfg,
    settings: { items: p.items.map(function (x) { return { id: uid(), name: x.name, price: x.price, cost: x.cost, lot: x.lot }; }), lots: { size: 44, cost: 50 } },
    points: [], deposits: [], sales: [], invalids: [], payments: [],
    cats: p.cats.map(function (c) { return { id: uid(), name: c.name, freq: c.freq }; }),
    costs: [], demo: false
  };
}
function makeDemo(d) {
  var p = PRESETS[d.cfg.activity], M0 = d.cfg.modules, size = d.settings.lots.size, month = today().slice(0, 7) + '-01';
  p.points.forEach(function (name, i) {
    d.points.push({ id: 'p' + (i + 1), name: name, seller: p.sellers[i] || '', mode: 'percent', value: p.comm, free: false, d: 1 });
  });
  d.points.forEach(function (pt, pi) {
    d.settings.items.forEach(function (it, ii) {
      var lotItem = M0.lots && it.lot !== false;
      var dep = (pi + 2 + ii) * (lotItem ? size : 40);
      var sold = 0, rm = 0;
      if (M0.stock) {
        d.deposits.push({ id: uid(), date: dayAgo(14), pointId: pt.id, itemId: it.id, qty: dep, note: '', d: 1 });
        if (pi === 0 && ii === 0 && d.cfg.kinds.length) { rm = 2; d.invalids.push({ id: uid(), date: dayAgo(8), pointId: pt.id, itemId: it.id, qty: 2, kind: d.cfg.kinds[0], note: '', d: 1 }); }
        [[11, .25], [7, .3], [3, .2]].forEach(function (s) { var q = Math.round(dep * s[1]); sold += q; d.sales.push({ id: uid(), date: dayAgo(s[0]), pointId: pt.id, itemId: it.id, qty: q, note: '', d: 1 }); });
        if (pi === 0) { var last = dep - rm - sold - (ii === 0 ? 3 : 0); if (last > 0) d.sales.push({ id: uid(), date: dayAgo(1), pointId: pt.id, itemId: it.id, qty: last, note: '', soldOut: ii === d.settings.items.length - 1, d: 1 }); }
      } else {
        [[9, 3], [6, 5], [3, 4], [1, 6]].forEach(function (s) { d.sales.push({ id: uid(), date: dayAgo(s[0]), pointId: pt.id, itemId: it.id, qty: s[1] * (pi + 1) * (ii + 1), note: '', d: 1 }); });
      }
    });
  });
  d.cats.forEach(function (c, ci) {
    var date = c.freq === 'month' ? month : dayAgo(5);
    if (ci === 0) d.points.forEach(function (pt, pi) { d.costs.push({ id: uid(), date: date, pointId: pt.id, catId: c.id, amount: 3000 + pi * 700, note: '', d: 1 }); });
    else d.costs.push({ id: uid(), date: date, pointId: '*', catId: c.id, amount: 3000 + ci * 1500, note: 'Exemple', d: 1 });
  });
  if (M0.credit && d.points.length && d.settings.items.length) {
    var lp = d.points[d.points.length - 1], i0 = d.settings.items[0].id, i1 = (d.settings.items[1] || d.settings.items[0]).id;
    [['Chef de service Moussa', dayAgo(6), i1, 2], ['Chef de service Moussa', dayAgo(2), i0, 3], ['Mme Fati (comptabilité)', dayAgo(4), i1, 1]].forEach(function (c) {
      d.sales.push({ id: uid(), date: c[1], pointId: lp.id, itemId: c[2], qty: c[3], note: 'À crédit', credit: true, client: c[0], d: 1 });
    });
    d.payments.push({ id: uid(), date: dayAgo(1), pointId: '', client: 'Chef de service Moussa', amount: 1500, note: 'Paiement partiel', d: 1 });
  }
  d.demo = true;
}
function convertLegacy(o) {
  var d = baseDb('wifi'), s = o.settings;
  d.settings.items = s.types.map(function (t) { return { id: t.id, name: t.name, price: t.price, cost: 0, lot: t.lot !== false }; });
  d.settings.lots = { size: (s.print && s.print.pageSize) || 44, cost: (s.print && s.print.pageCost) || 50 };
  d._app = { pin: s.pin || null, logo: s.logo || null, lite: !!s.lite };
  d.points = o.points.map(function (x) { return { id: x.id, name: x.name, seller: x.seller, mode: x.mode, value: x.value, free: !!x.free, rules: x.rules || [], numNext: x.numNext || {}, numLog: x.numLog || [] }; });
  if (s.tkMode) d.settings.tkMode = s.tkMode;
  var cp = function (x) { return { id: x.id, date: x.date, pointId: x.pointId, itemId: x.typeId, qty: x.qty, note: x.note || '', ts: x.ts }; };
  d.deposits = (o.deposits || []).map(cp);
  d.sales = (o.sales || []).map(function (x) { var y = cp(x); y.soldOut = !!x.soldOut; return y; });
  d.invalids = (o.invalids || []).map(function (x) { var y = cp(x); y.kind = x.kind; return y; });
  d.cats = [{ id: 'c_power', name: 'Électricité', freq: 'month' }, { id: 'c_sub', name: 'Abonnement', freq: 'month' }];
  d.costs = (o.power || []).map(function (x) { return { id: x.id, date: x.date, pointId: x.pointId, catId: 'c_power', amount: x.amount, note: x.note || '' }; })
    .concat((o.subs || []).map(function (x) { return { id: x.id, date: x.date, pointId: x.pointId, catId: 'c_sub', amount: x.amount, note: x.note || '' }; }));
  d.demo = false;
  return d;
}

/* ================= Stockage ================= */
function normDb(d) {
  ['deposits', 'invalids', 'costs', 'cats', 'sales', 'points', 'payments'].forEach(function (c) { if (!Array.isArray(d[c])) d[c] = []; });
  if (d.cfg && d.cfg.activity === 'recharge' && d.cfg.modules && d.cfg.modules.credit === undefined) d.cfg.modules.credit = true;
  if (d.cfg && d.cfg.activity === 'wifi' && d.cfg.modules && d.cfg.modules.tickets === undefined) d.cfg.modules.tickets = true;
  if (!d.settings) d.settings = {};
  if (!Array.isArray(d.settings.items)) d.settings.items = [];
  if (!d.settings.lots) d.settings.lots = { size: 44, cost: 50 };
  if (!Array.isArray(d.cfg.kinds) || !d.cfg.kinds.length) d.cfg.kinds = ['perte'];
  return d;
}
function load() {
  try {
    var r = localStorage.getItem(KEY);
    if (r) {
      var o = JSON.parse(r);
      if (o && Array.isArray(o.activities)) { o.app = o.app || {}; o.activities = o.activities.filter(function (a) { return a && a.db && a.db.cfg; }); o.activities.forEach(function (a) { normDb(a.db); }); return o; }
      if (o && o.cfg && o.settings && o.points) {
        var app = { pin: o.settings.pin || null, logo: o.settings.logo || null, lite: !!o.settings.lite };
        delete o.settings.pin; delete o.settings.logo; delete o.settings.lite; normDb(o);
        var id = uid(); return { v: 2, app: app, activities: [{ id: id, db: o }], current: id };
      }
    }
  } catch (e) {}
  return { v: 2, app: {}, activities: [], current: '' };
}
var store = load();
function curDb() { var a = store.activities.filter(function (x) { return x.id === store.current; })[0] || store.activities[0]; if (a) store.current = a.id; return a ? a.db : null; }
var db = curDb();
var storageOk = true;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); storageOk = true; }
  catch (e) { if (storageOk) toast('Enregistrement impossible sur cet appareil. Exporte une sauvegarde dans Réglages.'); storageOk = false; }
}
var L = function (k) { return db.cfg.labels[k]; };
var M = function (k) { return !!db.cfg.modules[k]; };

/* ================= État ================= */
var S = {
  view: 'home', tab: 'sale', period: { mode: 'all', from: '', to: '' }, pointFilter: '',
  form: { amountOnly: false, credit: false, client: '', payClient: '', date: today(), month: today().slice(0, 7), pointId: '', itemId: '', catId: '', qty: '', sheets: '', amount: '', kind: '', note: '', soldOut: false },
  exportText: '', importText: '', adding: false, gper: { mode: '1', from: '', to: '' }
};

/* ================= Calculs ================= */
function range() {
  var p = S.period, now = new Date(), f, t;
  if (p.mode === 'all') return {};
  if (p.mode === 'month') { f = new Date(now.getFullYear(), now.getMonth(), 1); t = new Date(now.getFullYear(), now.getMonth() + 1, 0); return { from: ymd(f), to: ymd(t) }; }
  if (p.mode === 'prev') { f = new Date(now.getFullYear(), now.getMonth() - 1, 1); t = new Date(now.getFullYear(), now.getMonth(), 0); return { from: ymd(f), to: ymd(t) }; }
  if (p.mode === 'week') { f = new Date(now); f.setDate(f.getDate() - 6); return { from: ymd(f), to: ymd(now) }; }
  return { from: p.from || '', to: p.to || '' };
}
function inRange(date, r) { return (!r.from || date >= r.from) && (!r.to || date <= r.to); }
function itemOf(id) { return db.settings.items.filter(function (t) { return t.id === id; })[0]; }
function pointOf(id) { return db.points.filter(function (p) { return p.id === id; })[0]; }
function catOf(id) { return db.cats.filter(function (c) { return c.id === id; })[0]; }
function saleAmt(x) { return x.amountOnly ? (Number(x.amount) || 0) : x.qty * price(x.itemId); }
function price(id) { var t = itemOf(id); return t ? t.price : 0; }
function unitCost(id) { var t = itemOf(id); return t ? (Number(t.cost) || 0) : 0; }
function pointFree(pid) { var p = pointOf(pid); return !!(p && p.free); }
function isLot(id) { var t = itemOf(id); return !t || t.lot !== false; }
function sumQty(a, id) { return a.reduce(function (t, x) { return t + (x.itemId === id ? x.qty : 0); }, 0); }
function prodCost(qty, id) {
  if (!M('lots')) return 0;
  var c = db.settings.lots, size = Number(c.size) || 0;
  if (!size) return 0;
  return (isLot(id) ? qty / size : Math.ceil(qty / size - 1e-9)) * (Number(c.cost) || 0);
}
function sheetsOf(qty, id) {
  var size = Number(db.settings.lots.size) || 0;
  if (!size) return 0;
  return isLot(id) ? qty / size : Math.ceil(qty / size - 1e-9);
}
function newStats() { return { dep: 0, sold: 0, removed: 0, kinds: {}, amtOnly: 0, ca: 0, cogs: 0, missing: 0, missingValue: 0, prod: 0, costs: 0, comm: 0, net: 0, stock: 0, missingReal: 0, missingValueReal: 0, soldOut: false }; }
function stats(pid, r) {
  var f = function (a) { return a.filter(function (x) { return x.pointId === pid && inRange(x.date, r); }); };
  var dep = f(db.deposits), sal = f(db.sales), inv = f(db.invalids), cst = f(db.costs), o = newStats();
  db.cfg.kinds.forEach(function (k) { o.kinds[k] = 0; });
  dep.forEach(function (x) { o.dep += x.qty; o.prod += prodCost(x.qty, x.itemId); });
  sal.forEach(function (x) { o.sold += x.qty; o.ca += saleAmt(x); if (x.amountOnly) o.amtOnly += saleAmt(x); else if (M('margin')) o.cogs += x.qty * unitCost(x.itemId); });
  inv.forEach(function (x) { o.removed += x.qty; o.kinds[x.kind] = (o.kinds[x.kind] || 0) + x.qty; });
  if (M('stock')) db.settings.items.forEach(function (t) {
    var m = sumQty(dep, t.id) - sumQty(sal, t.id) - sumQty(inv, t.id);
    o.missing += m; o.missingValue += m * t.price;
  });
  cst.forEach(function (x) { o.costs += x.amount; });
  if (db.points.length) db.costs.forEach(function (x) { if (x.pointId === '*' && inRange(x.date, r)) o.costs += x.amount / db.points.length; });
  var key = function (x) { return x.date + '|' + String(x.ts || 0).padStart(15, '0'); };
  var lastSO = db.sales.filter(function (x) { return x.pointId === pid && x.soldOut; }).map(key).sort().pop();
  var lastDep = db.deposits.filter(function (x) { return x.pointId === pid; }).map(key).sort().pop();
  o.soldOut = M('stock') && !!lastSO && (!lastDep || lastSO >= lastDep);
  o.missingReal = o.soldOut ? o.missing : 0; o.missingValueReal = o.soldOut ? o.missingValue : 0;
  o.stock = o.soldOut ? 0 : o.missing;
  var p = pointOf(pid);
  if (p && M('commission')) o.comm = p.mode === 'fixed' ? o.sold * p.value : o.ca * p.value / 100;
  o.net = o.ca - o.cogs - o.comm - o.prod - o.costs;
  return o;
}
function sumStats(list) {
  var t = newStats();
  list.forEach(function (s) {
    Object.keys(t).forEach(function (k) { if (typeof t[k] === 'number') t[k] += s[k]; });
    Object.keys(s.kinds).forEach(function (k) { t.kinds[k] = (t.kinds[k] || 0) + s.kinds[k]; });
  });
  return t;
}
function stockOf(pid, id) {
  var f = function (a) { return a.filter(function (x) { return x.pointId === pid; }); };
  return sumQty(f(db.deposits), id) - sumQty(f(db.sales), id) - sumQty(f(db.invalids), id);
}
function commLabel(p) { return p.mode === 'fixed' ? fnum(p.value) + ' F / unité' : p.value + ' %'; }
function pName(id) { var p = pointOf(id); return id === '*' ? 'Tous (réparti)' : p ? p.name : 'Supprimé'; }

/* ================= Interface commune ================= */
var toastTimer;
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2800);
}
function armed(btn, label) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  var old = btn.textContent; btn.textContent = label || 'Confirmer ?'; btn.classList.add('armed');
  setTimeout(function () { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove('armed'); } }, 3000);
  return false;
}
function buildCoin() {
  var logo = store.app.logo, face = logo ? '<img alt="Logo" src="' + logo + '">' : iconOf(), edges = '';
  for (var z = -3; z <= 3; z++) edges += '<i class="edge" style="transform:translateZ(' + z + 'px)"></i>';
  $('#coin').innerHTML = edges + '<b class="face front">' + face + '</b><b class="face back">' + face + '</b>';
}
function buildCubes() {
  var box = $('#cubes'); box.innerHTML = '';
  for (var i = 0; i < 6; i++) {
    var s = 34 + Math.random() * 46, c = document.createElement('div');
    c.className = 'cube';
    c.style.cssText = '--s:' + s + 'px;left:' + (Math.random() * 90) + '%;top:' + (Math.random() * 85) + '%;animation-duration:' + (16 + Math.random() * 16) + 's;animation-delay:-' + (Math.random() * 20) + 's';
    c.innerHTML = '<i class="f"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="t"></i><i class="u"></i>';
    box.appendChild(c);
  }
}
function applyLite() { document.documentElement.classList.toggle('lite', !!store.app.lite); }
function countUp() {
  var reduce = store.app.lite || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  $$('[data-count]').forEach(function (el) {
    var target = Number(el.dataset.count), suffix = el.dataset.suffix || '';
    var show = function (v) { el.textContent = fnum(v) + suffix; };
    if (reduce || !isFinite(target)) { show(target); return; }
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      show(target * e);
      if (k < 1) requestAnimationFrame(step); else show(target);
    })(t0);
  });
}
function cls(n) { return n > 0 ? 'pos' : n < 0 ? 'neg' : ''; }
function periodBar() {
  var p = S.period, m = p.mode;
  var opt = function (v, l) { return '<option value="' + v + '"' + (m === v ? ' selected' : '') + '>' + l + '</option>'; };
  return '<div class="period"><label class="mute small" for="per">Période</label>' +
    '<select id="per" data-bind="period">' + opt('all', 'Tout') + opt('week', '7 derniers jours') + opt('month', 'Ce mois') + opt('prev', 'Mois précédent') + opt('custom', 'Dates au choix') + '</select>' +
    (m === 'custom' ? '<input type="date" id="pfrom" data-bind="pfrom" value="' + esc(p.from) + '" aria-label="Du"><input type="date" id="pto" data-bind="pto" value="' + esc(p.to) + '" aria-label="Au">' : '') + '</div>';
}
function head(title, sub) { return '<div class="pagehead"><h1>' + title + '</h1><p>' + sub + '</p></div>'; }
function needPoints() {
  return '<div class="card empty">Aucun ' + esc(L('point').toLowerCase()) + ' pour le moment.<br><button type="button" class="btn" data-act="nav" data-view="settings">Ajouter : ' + esc(L('point')) + '</button></div>';
}
function table(heads, rows, foot) {
  var h = '<div class="tw"><table><thead><tr>' + heads.map(function (x) { return '<th' + (x[1] ? ' class="n"' : '') + '>' + x[0] + '</th>'; }).join('') + '</tr></thead><tbody>';
  rows.forEach(function (r) { h += '<tr>' + r.map(function (c, i) { return '<td' + (heads[i][1] ? ' class="n"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; });
  h += '</tbody>';
  if (foot) h += '<tfoot><tr>' + foot.map(function (c, i) { return '<td' + (heads[i][1] ? ' class="n"' : '') + '>' + c + '</td>'; }).join('') + '</tr></tfoot>';
  return h + '</table></div>';
}
function missCls(m) { return m > 0 ? 'warnc' : m < 0 ? 'neg' : 'pos'; }

/* ================= Vues ================= */
function viewSetup() {
  var h = head(store.activities.length ? 'Nouvelle activité' : 'Que veux-tu gérer ?', store.activities.length ? 'Elle sera indépendante de tes autres activités, qui restent intactes.' : 'Choisis un modèle. Tu pourras tout renommer et régler ensuite.');
  h += '<div class="pcards">' + PRESET_ORDER.map(function (k) {
    return '<article class="card tilt pcard" data-act="pick" data-key="' + k + '" tabindex="0"><div class="pc-main"><h3>' + PRESETS[k].title + '</h3><p>' + PRESETS[k].desc + '</p></div></article>';
  }).join('') + '</div>';
  if (store.activities.length) h += '<div class="btnrow" style="margin-top:14px"><button type="button" class="btn alt" data-act="cancel-add">Annuler</button></div>';
  h += '<div class="card" style="margin-top:14px"><h2>Tu as une sauvegarde ?</h2><p class="small mute" style="margin-bottom:10px">Colle ici une sauvegarde de cette appli ou de l\'ancienne appli Salama Wifi Ventes. Une sauvegarde d\'une seule activité est ajoutée à tes activités, sans rien effacer.</p><textarea id="importBox">' + esc(S.importText) + '</textarea><div class="btnrow" style="margin-top:10px"><button type="button" class="btn alt sm" data-act="import">Restaurer cette sauvegarde</button></div></div>';
  return h;
}

function viewActivities() {
  var h = head('Mes activités', 'Chaque activité a ses propres données, indépendantes des autres.');
  h += '<div class="stack">' + store.activities.map(function (a) {
    var d = a.db, isCur = a.id === store.current, pr = PRESETS[d.cfg.activity] ? PRESETS[d.cfg.activity].title : 'Activité personnalisée';
    return '<section class="card' + (isCur ? ' curact' : '') + '"><h2>' + esc(d.cfg.name) + (isCur ? ' <span class="pill ok">En cours</span>' : '') + '</h2>' +
      '<p class="small mute" style="margin-bottom:10px">' + esc(pr) + ' · ' + d.points.length + ' ' + esc(d.cfg.labels.points.toLowerCase()) + ' · ventes saisies : ' + fmt(totalSales(d)) + '</p>' +
      '<div class="btnrow">' + (isCur ? '<button type="button" class="btn sm" data-act="nav" data-view="home">Ouvrir</button>' : '<button type="button" class="btn sm" data-act="switch" data-id="' + a.id + '">Ouvrir</button>') +
      '<button type="button" class="ghost" data-act="del-activity" data-id="' + a.id + '">Supprimer</button></div></section>';
  }).join('') + '<div class="btnrow"><button type="button" class="btn" data-act="add-activity">Ajouter une activité</button>' + (store.activities.length > 1 ? '<button type="button" class="btn alt" data-act="nav" data-view="global">Bénéfices de toutes mes activités</button>' : '<button type="button" class="btn alt" data-act="nav" data-view="global">Mes bénéfices</button>') + '</div></div>';
  return h;
}


/* ===== Bénéfices de toutes les activités ===== */
function gRange() {
  var p = S.gper, now = new Date();
  if (p.mode === 'all') return {};
  if (p.mode === 'custom') return { from: p.from || '', to: p.to || '' };
  var n = Number(p.mode) || 1, f = new Date(now.getFullYear(), now.getMonth() - n, now.getDate() + 1);
  return { from: ymd(f), to: ymd(now) };
}
function activityNet(d, r) {
  var keep = db, res;
  db = d;
  try { res = sumStats(d.points.map(function (p) { return stats(p.id, r); })); } finally { db = keep; }
  return res;
}
function gPeriodBar() {
  var m = S.gper.mode;
  var opt = function (v, l) { return '<option value="' + v + '"' + (m === v ? ' selected' : '') + '>' + l + '</option>'; };
  return '<div class="period"><label class="mute small" for="gper">Durée</label><select id="gper" data-bind="gper">' +
    opt('1', '1 mois') + opt('2', '2 mois') + opt('3', '3 mois') + opt('4', '4 mois') + opt('5', '5 mois') + opt('6', '6 mois') + opt('9', '9 mois') + opt('12', '12 mois') + opt('24', '24 mois') + opt('all', 'Depuis le début') + opt('custom', 'Dates au choix') + '</select>' +
    (m === 'custom' ? '<input type="date" id="gfrom" data-bind="gfrom" value="' + esc(S.gper.from) + '" aria-label="Du"><input type="date" id="gto" data-bind="gto" value="' + esc(S.gper.to) + '" aria-label="Au">' : '') + '</div>';
}
function viewGlobal() {
  var r = gRange(), rows = store.activities.map(function (a) { return { a: a, s: activityNet(a.db, r) }; });
  var tot = sumStats(rows.map(function (x) { return x.s; }));
  var span = r.from || r.to ? 'du ' + (r.from || '…') + ' au ' + (r.to || '…') : 'depuis le début';
  var h = head('Bénéfices globaux', 'Toutes tes activités réunies · ' + span) + gPeriodBar();
  var costs = tot.cogs + tot.comm + tot.prod + tot.costs;
  h += '<div class="kpis"><div class="kpi big"><span>Bénéfice total</span><b class="' + cls(tot.net) + '" data-count="' + tot.net + '" data-suffix=" F">' + fmt(tot.net) + '</b><small>' + rows.length + ' activité' + (rows.length > 1 ? 's' : '') + ' · ventes − toutes les dépenses</small></div>' +
    '<div class="kpi"><span>Ventes</span><b data-count="' + tot.ca + '" data-suffix=" F">' + fmt(tot.ca) + '</b><small>chiffre d\'affaires total</small></div>' +
    '<div class="kpi"><span>Dépenses</span><b data-count="' + costs + '" data-suffix=" F">' + fmt(costs) + '</b><small>achats, commissions, coûts</small></div></div>';
  h += '<div class="stack"><section class="card"><h2>Bénéfice par activité</h2>' + table(
    [['Activité'], ['Ventes', 1], ['Dépenses', 1], ['Bénéfice', 1]],
    rows.map(function (x) { var c = x.s.cogs + x.s.comm + x.s.prod + x.s.costs; return [esc(x.a.db.cfg.name), fmt(x.s.ca), fmt(c), '<b class="' + cls(x.s.net) + '">' + fmt(x.s.net) + '</b>']; }),
    ['Total', fmt(tot.ca), fmt(costs), fmt(tot.net)]) + '</section>';
  // détail par mois
  var months = [];
  if (r.from && r.to && r.from <= r.to) {
    var y = Number(r.from.slice(0, 4)), m = Number(r.from.slice(5, 7)) - 1, end = r.to.slice(0, 7);
    while (months.length < 36) {
      var key = y + '-' + String(m + 1).padStart(2, '0');
      if (key > end) break;
      months.push(key);
      m++; if (m > 11) { m = 0; y++; }
    }
  }
  if (months.length > 1) {
    var mrows = months.map(function (k) {
      var f = k + '-01', t = k + '-31';
      if (f < r.from) f = r.from; if (t > r.to) t = r.to;
      var net = 0, ca = 0;
      store.activities.forEach(function (a) { var s = activityNet(a.db, { from: f, to: t }); net += s.net; ca += s.ca; });
      return [k, fmt(ca), '<b class="' + cls(net) + '">' + fmt(net) + '</b>'];
    });
    h += '<section class="card"><h2>Mois par mois</h2>' + table([['Mois'], ['Ventes', 1], ['Bénéfice', 1]], mrows, ['Total', fmt(tot.ca), fmt(tot.net)]) + '</section>';
  }
  h += '<p class="small mute">Le bénéfice de chaque activité suit ses propres règles (commissions, impression, coûts, marge). Les coûts mensuels sans date dans la période ne sont pas comptés.</p></div>';
  return h;
}

function viewHome() {
  var r = range();
  var rows = db.points.map(function (p) { return { p: p, s: stats(p.id, r) }; });
  var t = sumStats(rows.map(function (x) { return x.s; }));
  var h = head('Tableau de bord', 'Vue d\'ensemble · ' + esc(db.cfg.name)) + periodBar();
  var costTotal = t.prod + t.costs;
  h += '<div class="kpis">' +
    '<div class="kpi big"><span>Résultat net</span><b class="' + cls(t.net) + '" data-count="' + t.net + '" data-suffix=" F">' + fmt(t.net) + '</b><small>ventes' + (M('margin') ? ' − achats' : '') + (M('commission') ? ' − commissions' : '') + (M('lots') ? ' − ' + esc(L('production').toLowerCase()) : '') + (M('costs') ? ' − coûts' : '') + '</small></div>' +
    '<div class="kpi"><span>Ventes</span><b data-count="' + t.ca + '" data-suffix=" F">' + fmt(t.ca) + '</b><small>' + fnum(t.sold) + ' ' + esc(L('items').toLowerCase()) + ' vendus</small></div>';
  if (M('margin')) h += '<div class="kpi"><span>Marge brute</span><b class="' + cls(t.ca - t.cogs) + '" data-count="' + (t.ca - t.cogs) + '" data-suffix=" F">' + fmt(t.ca - t.cogs) + '</b><small>ventes − prix d\'achat</small></div>';
  if (M('commission')) h += '<div class="kpi"><span>Commissions</span><b data-count="' + t.comm + '" data-suffix=" F">' + fmt(t.comm) + '</b><small>à verser aux ' + esc(L('seller').toLowerCase()) + 's</small></div>';
  if (M('costs') || M('lots')) h += '<div class="kpi"><span>Coûts</span><b data-count="' + costTotal + '" data-suffix=" F">' + fmt(costTotal) + '</b><small>' + (M('lots') ? esc(L('production').toLowerCase()) + ' ' + fmt(t.prod) + ' · ' : '') + 'charges ' + fmt(t.costs) + '</small></div>';
  if (M('stock')) h += '<div class="kpi"><span>Manquants à réclamer</span><b class="' + missCls(t.missingReal) + '" data-count="' + t.missingReal + '">' + fnum(t.missingReal) + '</b><small>valeur ' + fmt(t.missingValueReal) + ' · ' + fnum(t.stock) + ' encore en vente</small></div>';
  if (M('credit')) { var ow = clientBalances().filter(function (c) { return c.bal > 0.5; }); h += '<div class="kpi"><span>À encaisser (crédits)</span><b class="' + (ow.length ? 'neg' : '') + '" data-count="' + ow.reduce(function (t, c) { return t + c.bal; }, 0) + '" data-suffix=" F">' + fmt(ow.reduce(function (t, c) { return t + c.bal; }, 0)) + '</b><small>' + ow.length + ' client' + (ow.length > 1 ? 's' : '') + ' te doivent de l\'argent</small></div>'; }
  h += '</div>';
  h += '<h2 class="mute small" style="margin:18px 0 10px;font-weight:600">' + esc(L('points').toUpperCase()) + '</h2>';
  if (!rows.length) return h + needPoints();
  h += '<div class="pcards">' + rows.map(function (x) {
    var s = x.s, pct = M('stock') ? (s.dep ? s.sold / s.dep * 100 : 0) : (t.ca ? s.ca / t.ca * 100 : 0);
    pct = Math.max(0, Math.min(100, pct));
    var badge = '';
    if (M('stock')) badge = s.amtOnly && !s.soldOut ? '<span class="pill">montants notés · stock non suivi</span>' : !s.soldOut ? '<span class="pill">' + fnum(s.stock) + ' en vente</span>' : s.missing > 0 ? '<span class="pill warn">' + fnum(s.missing) + ' manquants · ' + fmt(s.missingValue) + '</span>' : s.missing < 0 ? '<span class="pill bad">Écart ' + fnum(s.missing) + '</span>' : '<span class="pill ok">Stock vendu · complet</span>';
    var sub = (x.p.seller ? esc(x.p.seller) : esc(L('seller')) + ' non renseigné') + (M('commission') ? ' · ' + commLabel(x.p) : '');
    return '<article class="card tilt pcard" data-act="goto-point" data-id="' + x.p.id + '" tabindex="0">' +
      '<div class="ring"><svg viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="22"/><circle class="fg" cx="28" cy="28" r="22" style="stroke-dasharray:' + (pct * 1.382).toFixed(1) + ' 138.2"/></svg><em>' + Math.round(pct) + '%</em></div>' +
      '<div class="pc-main"><h3>' + esc(x.p.name) + '</h3><p>' + sub + '</p>' +
      '<div class="pc-nums"><div><span class="mute">Ventes</span><b>' + fmt(s.ca) + '</b></div>' + (M('commission') ? '<div><span class="mute">Commission</span><b>' + fmt(s.comm) + '</b></div>' : '') + '<div><span class="mute">Net</span><b class="' + cls(s.net) + '">' + fmt(s.net) + '</b></div></div>' +
      (badge ? '<div style="margin-top:8px">' + badge + '</div>' : '') + '</div></article>';
  }).join('') + '</div>';
  return h;
}

function tabsList() {
  var t = [['sale', 'Vente']];
  if (M('stock')) { t.push(['deposit', L('deposit')]); t.push(['removal', L('removal')]); }
  if (M('credit')) t.push(['credit', 'Crédits']);
  if (M('costs')) t.push(['cost', 'Coûts']);
  return t;
}
var TCOLL = { sale: 'sales', deposit: 'deposits', removal: 'invalids', cost: 'costs', credit: 'payments' };
function optionsPoints(sel, all) { return (all ? '<option value="*"' + (sel === '*' ? ' selected' : '') + '>Tous (réparti à parts égales)</option>' : '') + db.points.map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); }
function optionsItems(sel) { return db.settings.items.map(function (t) { return '<option value="' + t.id + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.name) + ' (' + fmt(t.price) + ')</option>'; }).join(''); }
function optionsCats(sel) { return db.cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + (c.freq === 'month' ? ' · mensuel' : ' · ponctuel') + '</option>'; }).join(''); }
function normalizeForm() {
  var f = S.form, tabs = tabsList().map(function (x) { return x[0]; });
  if (tabs.indexOf(S.tab) < 0) S.tab = 'sale';
  if (!pointOf(f.pointId) && !(S.tab === 'cost' && f.pointId === '*')) f.pointId = db.points.length ? db.points[0].id : '';
  if (!itemOf(f.itemId)) f.itemId = db.settings.items.length ? db.settings.items[0].id : '';
  if (!catOf(f.catId)) f.catId = db.cats.length ? db.cats[0].id : '';
  if (db.cfg.kinds.indexOf(f.kind) < 0) f.kind = db.cfg.kinds[0] || '';
}
function previewHTML() {
  var f = S.form, q = parseInt(f.qty, 10) || 0, tab = S.tab, it = itemOf(f.itemId), pr = it ? it.price : 0, nm = it ? esc(it.name) : '';
  if (tab === 'credit') {
    var cb = clientBalances().filter(function (c) { return c.key === f.payClient; })[0], pa = parseFloat(f.amount) || 0;
    if (!cb) return { t: 'Aucun client avec un reste à payer.' };
    if (!pa) return { t: 'Reste à payer par ' + esc(cb.name) + ' : <b>' + fmt(cb.bal) + '</b>' };
    var left = cb.bal - pa;
    return { t: 'Après ce paiement, ' + esc(cb.name) + ' doit encore : <b>' + fmt(Math.max(0, left)) + '</b>' + (left < 0 ? '<br><span class="neg small">Attention : il paie plus que ce qu\'il doit (' + fmt(-left) + ' en trop).</span>' : ''), bad: left < 0 };
  }
  if (tab === 'sale' && f.amountOnly) {
    var am = parseFloat(f.amount) || 0, pp = pointOf(f.pointId);
    if (!am) return { t: 'Choisis la catégorie et entre le montant vendu. Les tickets que le vendeur garde ne sont pas comptés.' };
    var tt = nm + ' · montant vendu : <b>' + fmt(am) + '</b>' + (pr > 0 ? '<br><span class="small mute">Soit environ ' + fnum(Math.round(am / pr)) + ' tickets à ' + fmt(pr) + '</span>' : '');
    if (M('commission') && pp) { if (pp.mode === 'fixed') tt += '<br><span class="small mute">Commission à l\'unité : non calculée sur un montant seul.</span>'; else { var cc = am * pp.value / 100; tt += '<br><span class="small mute">Commission du vendeur (' + pp.value + ' %) : ' + fmt(cc) + ' · reste pour toi : ' + fmt(am - cc) + '</span>'; } }
    return { t: tt };
  }
  if (tab === 'sale') {
    if (!q) return { t: 'Entre la quantité vendue pour voir le montant.' };
    var t = 'Montant : <b>' + fmt(q * pr) + '</b>', bad = false;
    if (M('credit') && f.credit) t += ' · <span class="neg">à crédit' + (f.client ? ' : ' + esc(f.client) : '') + '</span>';
    if (M('margin')) t += ' · marge ' + fmt(q * (pr - unitCost(f.itemId)));
    if (M('stock')) {
      var stock = stockOf(f.pointId, f.itemId), after = stock - q;
      t += '<br><span class="small mute">Stock estimé : ' + fnum(stock) + ' → après cette vente : ' + fnum(after) + '</span>';
      if (after < 0) { bad = true; t += '<br><span class="neg small">Attention : tu vends plus que le stock confié.</span>'; }
    }
    return { t: t, bad: bad };
  }
  if (tab === 'deposit') {
    var c = db.settings.lots, size = Number(c.size) || 44, pn = esc(L('production').toLowerCase());
    if (!M('lots')) return q ? { t: '<b>' + fnum(q) + '</b> × ' + nm + ' · valeur de vente ' + fmt(q * pr) + (M('margin') ? ' · valeur d\'achat ' + fmt(q * unitCost(f.itemId)) : '') } : { t: 'Entre la quantité confiée.' };
    if (it && it.lot === false) {
      if (!q) return { t: 'Entre la quantité, une par une. Le coût (' + pn + ') est compté par feuille entamée de ' + size + ' (1 à ' + size + ' = ' + fmt(c.cost) + ', ' + (size + 1) + ' à ' + (2 * size) + ' = ' + fmt(2 * c.cost) + ').' };
      return { t: '<b>' + fnum(q) + '</b> × ' + nm + ' · valeur ' + fmt(q * pr) + '<br>' + pn + ' : <b>' + fmt(prodCost(q, f.itemId)) + '</b> <span class="small mute">(' + sheetsOf(q, f.itemId) + ' feuille(s) de ' + size + ', toute feuille entamée compte)</span>' };
    }
    if (pointFree(f.pointId)) {
      if (!q) return { t: 'Dépôt libre : entre la quantité donnée (ex. 50 ou 100). Le coût est au prorata de ' + size + ' pour ' + fmt(c.cost) + '.' };
      return { t: '<b>' + fnum(q) + '</b> × ' + nm + ' · valeur ' + fmt(q * pr) + '<br>' + pn + ' : <b>' + fmt(prodCost(q, f.itemId)) + '</b> <span class="small mute">(' + fnum(q) + ' ÷ ' + size + ' × ' + fmt(c.cost) + ')</span>' };
    }
    var sh = parseInt(f.sheets, 10) || 0;
    if (!sh) return { t: 'Entre le nombre de lots de ' + size + '.' };
    return { t: sh + ' lot(s) × ' + size + ' = <b>' + fnum(sh * size) + '</b> ' + nm + '<br>' + pn + ' : <b>' + fmt(prodCost(sh * size, f.itemId)) + '</b> <span class="small mute">(' + sh + ' × ' + fmt(c.cost) + ')</span>' };
  }
  if (tab === 'removal') {
    if (!q) return { t: 'Entre la quantité retirée du stock.' };
    return { t: 'Ces ' + fnum(q) + ' seront déduits des manquants (valeur ' + fmt(q * pr) + ').' };
  }
  var a = parseFloat(f.amount) || 0, ct = catOf(f.catId);
  if (!a) return { t: 'Entre le montant de la charge.' };
  var when = ct && ct.freq === 'month' ? monthLabel((f.month || today().slice(0, 7)) + '-01') : fd(f.date);
  return { t: (ct ? esc(ct.name) : 'Charge') + ' · ' + when + ' : <b>' + fmt(a) + '</b>' + (f.pointId === '*' ? '<br><span class="small mute">Réparti entre tes ' + db.points.length + ' : ' + fmt(a / Math.max(1, db.points.length)) + ' chacun.</span>' : '') };
}
function collOfEntry(x) {
  var names = ['sales', 'deposits', 'invalids', 'costs', 'payments'];
  for (var i = 0; i < names.length; i++) if (db[names[i]].indexOf(x) >= 0) return names[i];
  return 'sales';
}
function entryItem(x) {
  var coll = collOfEntry(x), it = itemOf(x.itemId), main, monthly = false;
  if (coll === 'costs') { var ct = catOf(x.catId); monthly = ct && ct.freq === 'month'; main = '<b>' + fmt(x.amount) + '</b> · ' + esc(ct ? ct.name : '?') + (monthly ? ' · ' + monthLabel(x.date) : ''); }
  else if (coll === 'payments') main = '<b>' + fmt(x.amount) + '</b> reçus de ' + esc(x.client);
  else if (coll === 'sales' && x.amountOnly) main = '<b>' + fmt(x.amount) + '</b> · ' + esc(it ? it.name : '?') + ' <span class="pill">montant seul</span>';
  else if (coll === 'sales') main = '<b>' + fnum(x.qty) + ' × ' + esc(it ? it.name : '?') + ' = ' + fmt(x.qty * price(x.itemId)) + '</b>' + (x.credit ? ' <span class="pill warn">crédit · ' + esc(x.client || '?') + '</span>' : '') + (x.soldOut ? ' <span class="pill warn">stock épuisé</span>' : '');
  else if (coll === 'deposits') main = '<b>' + fnum(x.qty) + ' × ' + esc(it ? it.name : '?') + '</b>' + (M('lots') ? ' · ' + esc(L('production').toLowerCase()) + ' ' + fmt(prodCost(x.qty, x.itemId)) : '');
  else main = '<b>' + fnum(x.qty) + '</b> ' + esc(it ? it.name : '?') + ' · ' + esc(x.kind);
  return '<div class="item"><div class="l">' + main + '<small>' + (monthly ? '' : fd(x.date) + (coll === 'payments' ? '' : ' · ')) + (coll === 'payments' ? '' : esc(pName(x.pointId))) + (x.note ? ' · ' + esc(x.note) : '') + '</small></div>' +
    '<button type="button" class="ghost" data-act="del" data-coll="' + coll + '" data-id="' + x.id + '">Supprimer</button></div>';
}
function recentList() {
  var coll = TCOLL[S.tab], arr = db[coll].slice().sort(function (a, b) { return (b.date + String(b.ts || 0).padStart(15, '0')).localeCompare(a.date + String(a.ts || 0).padStart(15, '0')); }).slice(0, 6);
  if (!arr.length) return '<p class="mute small">Aucune saisie pour le moment.</p>';
  return '<div class="list">' + arr.map(entryItem).join('') + '</div>';
}

/* ===== Ventes à crédit ===== */
function ckey(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function clientBalances() {
  var m = {}, get = function (name) { var k = ckey(name); return m[k] || (m[k] = { key: k, name: String(name || '').trim(), debt: 0, paid: 0, first: '', last: '', bal: 0 }); };
  db.sales.forEach(function (x) {
    if (!x.credit || !x.client) return;
    var c = get(x.client); c.debt += saleAmt(x);
    if (!c.first || x.date < c.first) c.first = x.date; if (x.date > c.last) c.last = x.date;
  });
  (db.payments || []).forEach(function (x) { get(x.client).paid += x.amount; });
  return Object.keys(m).map(function (k) { m[k].bal = m[k].debt - m[k].paid; return m[k]; })
    .filter(function (c) { return c.debt > 0 || Math.abs(c.bal) > 0.5; }).sort(function (a, b) { return b.bal - a.bal; });
}
function owedTotal() { return clientBalances().reduce(function (t, c) { return t + (c.bal > 0 ? c.bal : 0); }, 0); }
function creditTab() {
  var f = S.form, bs = clientBalances(), owing = bs.filter(function (c) { return c.bal > 0.5; });
  var h = '<div class="card"><h2>Qui me doit de l\'argent</h2>';
  if (!owing.length) h += '<p class="mute small">Personne ne te doit rien pour le moment. Pour noter un crédit, va dans l\'onglet « Vente » et coche « Vendu à crédit ».</p>';
  else {
    h += '<p class="small mute" style="margin-bottom:10px">Total à encaisser : <b class="neg">' + fmt(owing.reduce(function (t, c) { return t + c.bal; }, 0)) + '</b></p><div class="list">' + owing.map(function (c) {
      return '<div class="item"><div class="l"><b>' + esc(c.name) + '</b> · reste <b class="neg">' + fmt(c.bal) + '</b><small>crédit ' + fmt(c.debt) + ' · payé ' + fmt(c.paid) + ' · depuis le ' + fd(c.first) + '</small></div>' +
        '<div class="btnrow"><button type="button" class="btn sm" data-act="pay-all" data-key="' + esc(c.key) + '">A tout payé</button><button type="button" class="ghost" data-act="pay-pick" data-key="' + esc(c.key) + '">Partiel</button></div></div>';
    }).join('') + '</div>';
  }
  h += '</div>';
  if (owing.length && !owing.some(function (c) { return c.key === f.payClient; })) f.payClient = owing[0].key;
  if (owing.length) {
    h += '<form id="entryForm" class="card" autocomplete="off"><h2>Enregistrer un paiement reçu</h2><div class="row2"><div class="field"><label for="f-date">Date</label><input type="date" id="f-date" name="date" value="' + esc(f.date) + '" required></div>' +
      '<div class="field"><label for="f-payclient">Client</label><select id="f-payclient" name="payClient">' + owing.map(function (c) { return '<option value="' + esc(c.key) + '"' + (c.key === f.payClient ? ' selected' : '') + '>' + esc(c.name) + ' (reste ' + fmt(c.bal) + ')</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label for="f-amount">Montant reçu (F)</label><input type="number" inputmode="decimal" min="1" step="any" id="f-amount" name="amount" value="' + esc(f.amount) + '" placeholder="0" required></div>' +
      '<div class="field"><label for="f-note">Note (facultatif)</label><input type="text" id="f-note" name="note" value="' + esc(f.note) + '"></div>';
    var pv = previewHTML(); h += '<div class="preview' + (pv.bad ? ' bad' : '') + '" id="preview">' + pv.t + '</div><button class="btn" type="submit">Enregistrer le paiement</button></form>';
  }
  h += '<div class="card"><h2>Derniers paiements</h2>' + recentList() + '</div>';
  return h;
}
function viewEntry() {
  var h = head('Saisie', 'Enregistre une opération en quelques secondes');
  if (!db.points.length) return h + needPoints();
  normalizeForm();
  var f = S.form, tab = S.tab, cost = tab === 'cost', ct = catOf(f.catId), monthly = cost && ct && ct.freq === 'month';
  h += '<div class="seg">' + tabsList().map(function (k) { return '<button type="button" class="' + (k[0] === tab ? 'on' : '') + '" data-act="etab" data-tab="' + k[0] + '">' + esc(k[1]) + '</button>'; }).join('') + '</div>';
  if (tab === 'credit') return h + creditTab();
  h += '<form id="entryForm" class="card" autocomplete="off">';
  if (cost) {
    if (!db.cats.length) return h + '</form><div class="card empty">Aucune catégorie de coût.<br><button type="button" class="btn" data-act="nav" data-view="settings">Ajouter une catégorie</button></div>';
    h += '<div class="field"><label for="f-cat">Catégorie de coût</label><select id="f-cat" name="catId">' + optionsCats(f.catId) + '</select></div>';
    h += '<div class="row2">' + (monthly ? '<div class="field"><label for="f-month">Mois concerné</label><input type="month" id="f-month" name="month" value="' + esc(f.month) + '" required></div>' : '<div class="field"><label for="f-date">Date</label><input type="date" id="f-date" name="date" value="' + esc(f.date) + '" required></div>') +
      '<div class="field"><label for="f-point">' + esc(L('point')) + '</label><select id="f-point" name="pointId">' + optionsPoints(f.pointId, true) + '</select></div></div>';
    h += '<div class="field"><label for="f-amount">Montant (F)</label><input type="number" inputmode="decimal" min="0" step="any" id="f-amount" name="amount" value="' + esc(f.amount) + '" placeholder="0" required></div>';
  } else {
    h += '<div class="row2"><div class="field"><label for="f-date">Date</label><input type="date" id="f-date" name="date" value="' + esc(f.date) + '" required></div>' +
      '<div class="field"><label for="f-point">' + esc(L('point')) + '</label><select id="f-point" name="pointId">' + optionsPoints(f.pointId) + '</select></div></div>';
    var ao = tab === 'sale' && !!f.amountOnly;
    if (tab === 'sale') h += '<label class="check"><input type="checkbox" id="f-amountOnly" name="amountOnly"' + (ao ? ' checked' : '') + '><span>Je note seulement le montant vendu, par catégorie (sans la quantité)</span></label>';
    h += '<div class="field"><label for="f-item">' + (ao ? 'Catégorie de ticket' : esc(L('item'))) + '</label><select id="f-item" name="itemId">' + optionsItems(f.itemId) + '</select></div>';
    if (ao) h += '<div class="field"><label for="f-amount">Montant vendu dans cette catégorie (F)</label><input type="number" inputmode="decimal" min="1" step="any" id="f-amount" name="amount" value="' + esc(f.amount) + '" placeholder="0" required></div>';
    if (tab === 'removal') h += '<div class="field"><label for="f-kind">Motif</label><select id="f-kind" name="kind">' + db.cfg.kinds.map(function (k) { return '<option value="' + esc(k) + '"' + (f.kind === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div>';
    var lotMode = !ao && tab === 'deposit' && M('lots') && isLot(f.itemId) && !pointFree(f.pointId);
    if (ao) { }
    else if (lotMode) h += '<div class="field"><label for="f-sheets">Nombre de lots (1 lot = ' + db.settings.lots.size + ')</label><input type="number" inputmode="numeric" min="1" step="1" id="f-sheets" name="sheets" value="' + esc(f.sheets) + '" placeholder="Ex. 5 lots = ' + (5 * db.settings.lots.size) + '" required></div>';
    else h += '<div class="field"><label for="f-qty">' + (tab === 'sale' ? 'Quantité vendue' : tab === 'deposit' ? 'Quantité confiée' : 'Quantité retirée') + '</label><input type="number" inputmode="numeric" min="1" step="1" id="f-qty" name="qty" value="' + esc(f.qty) + '" placeholder="0" required></div>';
    if (tab === 'sale' && M('credit') && !ao) {
      h += '<label class="check"><input type="checkbox" id="f-credit" name="credit"' + (f.credit ? ' checked' : '') + '><span>Vendu à crédit (le client paiera plus tard)</span></label>';
      if (f.credit) h += '<div class="field"><label for="f-client">Nom du client</label><input type="text" id="f-client" name="client" list="clientlist" maxlength="40" value="' + esc(f.client) + '" placeholder="Ex. Chef de service Moussa" required><datalist id="clientlist">' + clientBalances().map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('') + '</datalist></div>';
    }
    if (tab === 'sale' && M('stock') && !ao) h += '<label class="check"><input type="checkbox" id="f-soldout" name="soldOut"' + (f.soldOut ? ' checked' : '') + '><span>Le ' + esc(L('seller').toLowerCase()) + ' n\'a plus rien (stock vendu en totalité)</span></label>';
  }
  h += '<div class="field"><label for="f-note">Note (facultatif)</label><input type="text" id="f-note" name="note" value="' + esc(f.note) + '"></div>';
  var pv = previewHTML();
  h += '<div class="preview' + (pv.bad ? ' bad' : '') + '" id="preview">' + pv.t + '</div>';
  h += '<button class="btn" type="submit">Enregistrer</button></form>';
  h += '<div class="card"><h2>Dernières saisies</h2>' + recentList() + '</div>';
  return h;
}
function submitEntry() {
  var f = S.form, tab = S.tab, q = parseInt(f.qty, 10), a = parseFloat(f.amount);
  if (tab === 'credit') {
    var cb = clientBalances().filter(function (c) { return c.key === f.payClient; })[0];
    if (!cb) { toast('Choisis un client.'); return; }
    if (!(a > 0)) { toast('Entre le montant reçu.'); return; }
    db.payments.push({ id: uid(), date: f.date || today(), pointId: '', client: cb.name, amount: a, note: (f.note || '').trim(), ts: Date.now() });
    save(); toast('Paiement enregistré · ' + cb.name); f.amount = ''; f.note = ''; render(false); return;
  }
  if (!pointOf(f.pointId) && !(tab === 'cost' && f.pointId === '*')) { toast('Choisis : ' + L('point') + '.'); return; }
  var base = { id: uid(), date: f.date || today(), pointId: f.pointId, note: (f.note || '').trim(), ts: Date.now() };
  if (tab === 'cost') {
    var ct = catOf(f.catId);
    if (!ct) { toast('Choisis une catégorie.'); return; }
    if (isNaN(a) || a < 0) { toast('Entre un montant valide.'); return; }
    if (ct.freq === 'month') { if (!f.month) { toast('Choisis le mois.'); return; } base.date = f.month + '-01'; }
    base.catId = ct.id; base.amount = a; db.costs.push(base);
  } else {
    if (tab === 'deposit' && M('lots') && isLot(f.itemId) && !pointFree(f.pointId)) {
      var shn = parseInt(f.sheets, 10);
      if (!(shn > 0)) { toast('Entre le nombre de lots (au moins 1).'); return; }
      q = shn * (Number(db.settings.lots.size) || 44);
    }
    if (tab === 'sale' && f.amountOnly) {
      if (!(a > 0)) { toast('Entre le montant vendu.'); return; }
      if (!itemOf(f.itemId)) { toast('Choisis la catégorie de ticket.'); return; }
      base.itemId = f.itemId; base.qty = 0; base.amountOnly = true; base.amount = a; base.soldOut = false; db.sales.push(base);
      save(); toast('Montant enregistré · ' + pName(f.pointId)); f.amount = ''; f.note = ''; render(false); return;
    }
    if (!(q > 0)) { toast('Entre une quantité supérieure à 0.'); return; }
    if (!itemOf(f.itemId)) { toast('Ajoute un article dans Réglages.'); return; }
    base.itemId = f.itemId; base.qty = q;
    if (tab === 'sale') {
      base.soldOut = !!f.soldOut && M('stock');
      if (f.credit && M('credit')) {
        var cn = (f.client || '').trim(); if (!cn) { toast('Entre le nom du client à crédit.'); return; }
        var known = clientBalances().filter(function (c) { return c.key === ckey(cn); })[0]; base.credit = true; base.client = known ? known.name : cn;
      }
      db.sales.push(base);
    }
    else if (tab === 'deposit') db.deposits.push(base);
    else { base.kind = f.kind || 'retrait'; db.invalids.push(base); }
  }
  save(); toast('Enregistré · ' + pName(f.pointId));
  f.qty = ''; f.sheets = ''; f.amount = ''; f.note = ''; f.soldOut = false; f.credit = false; f.client = '';
  render(false);
}

function commonCosts(r) { return db.costs.filter(function (x) { return x.pointId === '*' && inRange(x.date, r); }); }
function viewPoints() {
  var r = range(), sel = S.pointFilter;
  var h = head(L('points'), 'Toutes les opérations de chaque ' + esc(L('point').toLowerCase())) + periodBar();
  if (!db.points.length) return h + needPoints();
  h += '<div class="chips"><button type="button" class="' + (!sel ? 'on' : '') + '" data-act="pfilter" data-id="">Tous</button>' +
    db.points.map(function (p) { return '<button type="button" class="' + (sel === p.id ? 'on' : '') + '" data-act="pfilter" data-id="' + p.id + '">' + esc(p.name) + '</button>'; }).join('') + '</div>';
  var delBtn = function (coll, id) { return '<button type="button" class="ghost" data-act="del" data-coll="' + coll + '" data-id="' + id + '">Supprimer</button>'; };
  var itn = function (id) { var t = itemOf(id); return esc(t ? t.name : '?'); };
  var cn = function (id) { var c = catOf(id); return esc(c ? c.name : '?'); };
  var cm = commonCosts(r);
  var commonCard = cm.length ? '<section class="card"><h2>Charges communes</h2><p class="small mute" style="margin-bottom:10px">Réparties à parts égales entre tous.</p>' + table([['Date'], ['Catégorie'], ['Montant', 1], ['']], cm.map(function (x) { var c = catOf(x.catId); return [c && c.freq === 'month' ? monthLabel(x.date) : fd(x.date), cn(x.catId), fmt(x.amount), delBtn('costs', x.id)]; })) + '</section>' : '';
  h += '<div class="stack">' + commonCard + db.points.filter(function (p) { return !sel || p.id === sel; }).map(function (p) {
    var s = stats(p.id, r);
    var fl = function (a) { return a.filter(function (x) { return x.pointId === p.id && inRange(x.date, r); }).sort(function (a, b) { return b.date.localeCompare(a.date); }); };
    var sal = fl(db.sales), dep = fl(db.deposits), inv = fl(db.invalids), cst = fl(db.costs);
    var out = '<section class="card"><h2>' + esc(p.name) + ' <span class="mute small">· ' + esc(p.seller || 'sans ' + L('seller').toLowerCase()) + '</span></h2>';
    if (M('stock')) out += '<p class="small mute" style="margin-bottom:10px">Confiés ' + fnum(s.dep) + ' · vendus ' + fnum(s.sold) + ' · retirés ' + fnum(s.removed) + (s.amtOnly ? ' · dont ' + fmt(s.amtOnly) + ' notés en montant, sans quantité (stock non suivi)' : '') + (s.soldOut ? ' · manquants à réclamer <b class="' + missCls(s.missing) + '">' + fnum(s.missing) + ' (' + fmt(s.missingValue) + ')</b>' : ' · encore en vente <b>' + fnum(s.stock) + '</b>') + '</p>';
    out += '<h3 style="margin:6px 0">Ventes réalisées</h3>';
    out += sal.length ? table([['Date'], [esc(L('item'))], ['Qté', 1], ['Montant', 1], ['']], sal.map(function (x) { return [fd(x.date) + (x.soldOut ? ' ⚑' : ''), itn(x.itemId) + (x.amountOnly ? ' (montant)' : ''), x.amountOnly ? '–' : fnum(x.qty), fmt(saleAmt(x)), delBtn('sales', x.id)]; }), ['Total', '', fnum(s.sold), fmt(s.ca), '']) : '<p class="mute small">Aucune vente sur la période.</p>';
    if (M('stock')) {
      out += '<details><summary>' + esc(L('deposit')) + ' (' + dep.length + ')</summary>' + (dep.length ? table([['Date'], [esc(L('item'))], ['Qté', 1]].concat(M('lots') ? [[esc(L('production')), 1]] : []).concat([['']]), dep.map(function (x) { return [fd(x.date), itn(x.itemId), fnum(x.qty)].concat(M('lots') ? [fmt(prodCost(x.qty, x.itemId)) + ' (' + sheetsOf(x.qty, x.itemId) + (isLot(x.itemId) ? ' lots)' : ' feuilles)')] : []).concat([delBtn('deposits', x.id)]); })) : '<p class="mute small">Aucun dépôt.</p>') + '</details>';
      out += '<details><summary>' + esc(L('removal')) + ' (' + inv.length + ')</summary>' + (inv.length ? table([['Date'], ['Motif'], ['Qté', 1], ['']], inv.map(function (x) { return [fd(x.date), esc(x.kind), fnum(x.qty), delBtn('invalids', x.id)]; })) : '<p class="mute small">Aucun retrait.</p>') + '</details>';
    }
    if (M('costs')) {
      var share = s.costs - cst.reduce(function (t, x) { return t + x.amount; }, 0);
      out += '<details><summary>Coûts (' + cst.length + ')</summary>' + (cst.length ? table([['Date'], ['Catégorie'], ['Montant', 1], ['']], cst.map(function (x) { var c = catOf(x.catId); return [c && c.freq === 'month' ? monthLabel(x.date) : fd(x.date), cn(x.catId), fmt(x.amount), delBtn('costs', x.id)]; })) : '<p class="mute small">Aucun coût propre à ce ' + esc(L('point').toLowerCase()) + '.</p>') + (share > 0.5 ? '<p class="small mute" style="margin-top:8px">Part des charges communes : ' + fmt(share) + '</p>' : '') + '<p class="small" style="margin-top:8px"><b>Total des coûts : ' + fmt(s.costs) + '</b></p></details>';
    }
    return out + '</section>';
  }).join('') + '</div>';
  return h;
}

function reportRows() { var r = range(); return db.points.map(function (p) { return { p: p, s: stats(p.id, r) }; }); }
function reportText() {
  var rows = reportRows(), t = sumStats(rows.map(function (x) { return x.s; })), Lx = ['' + holdingName().toUpperCase() + ' · ' + db.cfg.name, ''];
  rows.forEach(function (x) {
    var s = x.s, l = '  Ventes ' + fmt(s.ca);
    if (M('margin')) l += ' · Achats ' + fmt(s.cogs);
    if (M('commission')) l += ' · Commission ' + fmt(s.comm);
    if (M('lots')) l += ' · ' + L('production') + ' ' + fmt(s.prod);
    if (M('costs')) l += ' · Coûts ' + fmt(s.costs);
    Lx.push(x.p.name + (x.p.seller ? ' (' + x.p.seller + ')' : ''), l + ' · Net ' + fmt(s.net));
    if (M('stock')) Lx.push('  Confiés ' + fnum(s.dep) + ' · Vendus ' + fnum(s.sold) + ' · Retirés ' + fnum(s.removed) + (s.soldOut ? ' · Manquants à réclamer ' + fnum(s.missing) + ' (' + fmt(s.missingValue) + ')' : ' · En vente ' + fnum(s.stock)));
  });
  Lx.push('', 'TOTAL · Ventes ' + fmt(t.ca) + (M('commission') ? ' · Commissions ' + fmt(t.comm) : '') + ' · Coûts ' + fmt(t.prod + t.costs) + ' · Net ' + fmt(t.net) + (M('stock') ? ' · Manquants à réclamer ' + fnum(t.missingReal) + ' (' + fmt(t.missingValueReal) + ')' : ''));
  return Lx.join('\n');
}
function viewReport() {
  var rows = reportRows(), r = range(), t = sumStats(rows.map(function (x) { return x.s; }));
  var h = head('Bilan', 'Résultats par ' + esc(L('point').toLowerCase())) + periodBar();
  if (!rows.length) return h + needPoints();
  h += '<div class="stack">';
  if (M('credit')) {
    var cbs = clientBalances();
    h += '<section class="card"><h2>Crédits clients</h2>' + (cbs.length ? table([['Client'], ['Crédit', 1], ['Payé', 1], ['Reste', 1]],
      cbs.map(function (c) { return [esc(c.name), fmt(c.debt), fmt(c.paid), '<b class="' + (c.bal > 0.5 ? 'neg' : 'pos') + '">' + fmt(c.bal) + '</b>']; }),
      ['Total à encaisser', fmt(cbs.reduce(function (t, c) { return t + c.debt; }, 0)), fmt(cbs.reduce(function (t, c) { return t + c.paid; }, 0)), fmt(cbs.reduce(function (t, c) { return t + Math.max(0, c.bal); }, 0))]) : '<p class="mute small">Aucun crédit enregistré.</p>') + '</section>';
  }
  if (M('commission')) h += '<section class="card"><h2>Commissions des ' + esc(L('seller').toLowerCase()) + 's</h2>' + table(
    [[esc(L('point'))], [esc(L('seller'))], ['Ventes', 1], ['Quantité', 1], ['Taux', 1], ['Commission', 1]],
    rows.map(function (x) { return [esc(x.p.name), esc(x.p.seller || '-'), fmt(x.s.ca), fnum(x.s.sold), commLabel(x.p), '<b>' + fmt(x.s.comm) + '</b>']; }),
    ['Total', '', fmt(t.ca), fnum(t.sold), '', fmt(t.comm)]) + '</section>';
  if (M('stock')) {
    var kinds = db.cfg.kinds;
    h += '<section class="card"><h2>Manquants à réclamer</h2><p class="small mute" style="margin-bottom:10px">Quand le ' + esc(L('seller').toLowerCase()) + ' n\'a plus rien (case cochée à la saisie d\'une vente), tout l\'argent doit être rendu : confiés − retirés − vendus = manquants. Tant que le stock n\'est pas épuisé, le reste est « en vente ».</p>' + table(
      [[esc(L('point'))], ['Confiés', 1], ['Vendus', 1]].concat(kinds.map(function (k) { return [esc(k), 1]; })).concat([['En vente', 1], ['Manquants', 1], ['À réclamer', 1]]),
      rows.map(function (x) { return [esc(x.p.name), fnum(x.s.dep), fnum(x.s.sold)].concat(kinds.map(function (k) { return fnum(x.s.kinds[k] || 0); })).concat([x.s.soldOut ? '–' : fnum(x.s.stock), x.s.soldOut ? '<b class="' + missCls(x.s.missing) + '">' + fnum(x.s.missing) + '</b>' : 'stock non épuisé', x.s.soldOut ? fmt(x.s.missingValue) : '–']); }),
      ['Total', fnum(t.dep), fnum(t.sold)].concat(kinds.map(function (k) { return fnum(t.kinds[k] || 0); })).concat([fnum(t.stock), fnum(t.missingReal), fmt(t.missingValueReal)])) + '</section>';
  }
  var hd = [[esc(L('point'))], ['Ventes', 1]], tf = ['Total', fmt(t.ca)];
  if (M('margin')) { hd.push(['Achats', 1]); tf.push(fmt(t.cogs)); }
  if (M('commission')) { hd.push(['Commission', 1]); tf.push(fmt(t.comm)); }
  if (M('lots')) { hd.push([esc(L('production')), 1]); tf.push(fmt(t.prod)); }
  if (M('costs')) { hd.push(['Coûts', 1]); tf.push(fmt(t.costs)); }
  hd.push(['Net', 1]); tf.push(fmt(t.net));
  h += '<section class="card"><h2>Résultat net</h2>' + table(hd, rows.map(function (x) {
    var s = x.s, row = [esc(x.p.name), fmt(s.ca)];
    if (M('margin')) row.push(fmt(s.cogs));
    if (M('commission')) row.push(fmt(s.comm));
    if (M('lots')) row.push(fmt(s.prod));
    if (M('costs')) row.push(fmt(s.costs));
    row.push('<b class="' + cls(s.net) + '">' + fmt(s.net) + '</b>');
    return row;
  }), tf) + '</section>';
  if (db.settings.items.length) {
    var its = db.settings.items, sums = function (pid, iid) { return db.sales.filter(function (x) { return x.pointId === pid && x.itemId === iid && inRange(x.date, r); }).reduce(function (a, x) { return a + saleAmt(x); }, 0); };
    var colT = its.map(function () { return 0; }), grand = 0;
    var mrows = db.points.map(function (p) { var tot = 0, cells = its.map(function (it, i) { var v = sums(p.id, it.id); colT[i] += v; tot += v; return fmt(v); }); grand += tot; return [esc(p.name)].concat(cells, ['<b>' + fmt(tot) + '</b>']); });
    h += '<section class="card"><h2>Montant vendu par ' + esc(L('point').toLowerCase()) + ' et par catégorie</h2>' + table([[esc(L('point'))]].concat(its.map(function (it) { return [esc(it.name), 1]; }), [['Total', 1]]), mrows, ['Total'].concat(colT.map(fmt), [fmt(grand)])) + '</section>';
  }
  if (M('costs')) {
    var byCat = db.cats.map(function (c) { return [esc(c.name), fmt(db.costs.filter(function (x) { return x.catId === c.id && inRange(x.date, r); }).reduce(function (s, x) { return s + x.amount; }, 0))]; });
    h += '<section class="card"><h2>Coûts par catégorie</h2>' + table([['Catégorie'], ['Total', 1]], byCat, ['Total des charges', fmt(t.costs)]) + '</section>';
  }
  h += '<div class="btnrow"><button type="button" class="btn alt" data-act="copy-report">Copier le bilan</button></div></div>';
  return h;
}

function chk(id, path, label, on, rerender) { return '<label class="check"><input type="checkbox" id="' + id + '" data-path="' + path + '"' + (on ? ' checked' : '') + (rerender ? ' data-rerender="1"' : '') + '><span>' + label + '</span></label>'; }
function txt(id, path, label, val) { return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" data-path="' + path + '" data-rerender="1" value="' + esc(val) + '"></div>'; }
function viewSettings() {
  var c = db.settings, h = head('Réglages', 'Activité, ' + esc(L('points').toLowerCase()) + ', ' + esc(L('items').toLowerCase()) + ', coûts et sauvegarde') + '<div class="stack">';
  h += '<section class="card"><h2>Activité et vocabulaire</h2><div class="formgrid">' +
    txt('a-name', 'cfg.name', 'Nom de l\'activité', db.cfg.name) +
    '<div class="row2">' + txt('l-point', 'cfg.labels.point', 'Un lieu de vente (singulier)', L('point')) + txt('l-points', 'cfg.labels.points', 'Les lieux (pluriel)', L('points')) + '</div>' +
    '<div class="row2">' + txt('l-seller', 'cfg.labels.seller', 'Le vendeur', L('seller')) + txt('l-item', 'cfg.labels.item', 'Un article', L('item')) + '</div>' +
    txt('l-items', 'cfg.labels.items', 'Les articles (pluriel)', L('items')) +
    '</div></section>';
  h += '<section class="card"><h2>Fonctions</h2><div class="formgrid">' +
    chk('m-stock', 'cfg.modules.stock', 'Stock confié aux ' + esc(L('seller').toLowerCase()) + 's, retraits et manquants', M('stock'), true) +
    chk('m-comm', 'cfg.modules.commission', 'Commissions des ' + esc(L('seller').toLowerCase()) + 's', M('commission'), true) +
    chk('m-margin', 'cfg.modules.margin', 'Marge : prix d\'achat et prix de vente', M('margin'), true) +
    chk('m-tickets', 'cfg.modules.tickets', 'Tri des tickets PDF Grandstream par tarif (onglet Tickets)', M('tickets'), true) +
    chk('m-credit', 'cfg.modules.credit', 'Ventes à crédit : suivre les clients qui me doivent de l\'argent', M('credit'), true) +
    chk('m-costs', 'cfg.modules.costs', 'Coûts personnalisés (loyer, électricité, transport…)', M('costs'), true) +
    chk('m-lots', 'cfg.modules.lots', 'Production par lots (ex. impression de tickets par feuilles de 44)', M('lots'), true) +
    (M('stock') ? '<div class="field"><label for="kinds">Motifs de retrait du stock (séparés par des virgules)</label><input id="kinds" data-special="kinds" value="' + esc(db.cfg.kinds.join(', ')) + '"></div>' + txt('l-removal', 'cfg.labels.removal', 'Nom de l\'onglet de retrait', L('removal')) + txt('l-deposit', 'cfg.labels.deposit', 'Nom de l\'onglet de dépôt', L('deposit')) : '') +
    '</div></section>';

  h += '<section class="card"><h2>' + esc(L('points')) + '</h2><div class="list">' + db.points.map(function (p) {
    return '<div class="setrow">' +
      '<div class="field"><label for="pn-' + p.id + '">Nom</label><input id="pn-' + p.id + '" data-coll="points" data-id="' + p.id + '" data-field="name" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label for="ps-' + p.id + '">' + esc(L('seller')) + '</label><input id="ps-' + p.id + '" data-coll="points" data-id="' + p.id + '" data-field="seller" value="' + esc(p.seller) + '"></div>' +
      (M('commission') ? '<div class="field"><label for="pm-' + p.id + '">Commission</label><select id="pm-' + p.id + '" data-coll="points" data-id="' + p.id + '" data-field="mode" data-rerender="1"><option value="percent"' + (p.mode === 'percent' ? ' selected' : '') + '>% des ventes</option><option value="fixed"' + (p.mode === 'fixed' ? ' selected' : '') + '>F par unité vendue</option></select></div>' +
        '<div class="field"><label for="pv-' + p.id + '">' + (p.mode === 'fixed' ? 'Francs par unité' : 'Pourcentage') + '</label><input id="pv-' + p.id + '" type="number" inputmode="decimal" min="0" step="any" data-coll="points" data-id="' + p.id + '" data-field="value" data-num="1" value="' + esc(p.value) + '"></div>' : '') +
      (M('stock') && M('lots') ? '<label class="check wide"><input type="checkbox" id="pf-' + p.id + '" data-coll="points" data-id="' + p.id + '" data-field="free"' + (p.free ? ' checked' : '') + '><span>Dépôt libre : je donne une quantité quelconque (50, 100…), pas des lots de ' + c.lots.size + '</span></label>' : '') +
      '<button type="button" class="ghost del" data-act="del-point" data-id="' + p.id + '">Supprimer</button></div>';
  }).join('') + '</div><div class="btnrow" style="margin-top:12px"><button type="button" class="btn sm" data-act="add-point">Ajouter : ' + esc(L('point')) + '</button></div></section>';

  h += '<section class="card"><h2>' + esc(L('items')) + ' et prix</h2><div class="list">' + c.items.map(function (t) {
    return '<div class="setrow"><div class="field wide"><label for="tn-' + t.id + '">Nom</label><input id="tn-' + t.id + '" data-coll="items" data-id="' + t.id + '" data-field="name" value="' + esc(t.name) + '"></div>' +
      '<div class="field"><label for="tp-' + t.id + '">Prix de vente (F)</label><input id="tp-' + t.id + '" type="number" inputmode="decimal" min="0" step="any" data-coll="items" data-id="' + t.id + '" data-field="price" data-num="1" value="' + esc(t.price) + '"></div>' +
      (M('margin') ? '<div class="field"><label for="tc-' + t.id + '">Prix d\'achat (F)</label><input id="tc-' + t.id + '" type="number" inputmode="decimal" min="0" step="any" data-coll="items" data-id="' + t.id + '" data-field="cost" data-num="1" value="' + esc(t.cost) + '"></div>' : '') +
      (M('lots') ? '<label class="check wide"><input type="checkbox" id="tl-' + t.id + '" data-coll="items" data-id="' + t.id + '" data-field="lot"' + (t.lot !== false ? ' checked' : '') + '><span>Confié par lots de ' + c.lots.size + ' (sinon à l\'unité, feuille entamée comptée)</span></label>' : '') +
      '<button type="button" class="ghost del" data-act="del-item" data-id="' + t.id + '">Supprimer</button></div>';
  }).join('') + '</div><div class="btnrow" style="margin-top:12px"><button type="button" class="btn sm" data-act="add-item">Ajouter : ' + esc(L('item')) + '</button></div></section>';

  if (M('costs')) h += '<section class="card"><h2>Catégories de coûts</h2><div class="list">' + db.cats.map(function (k) {
    return '<div class="setrow"><div class="field"><label for="cn-' + k.id + '">Nom</label><input id="cn-' + k.id + '" data-coll="cats" data-id="' + k.id + '" data-field="name" value="' + esc(k.name) + '"></div>' +
      '<div class="field"><label for="cf-' + k.id + '">Saisie</label><select id="cf-' + k.id + '" data-coll="cats" data-id="' + k.id + '" data-field="freq"><option value="month"' + (k.freq === 'month' ? ' selected' : '') + '>Une fois par mois</option><option value="once"' + (k.freq === 'once' ? ' selected' : '') + '>À la date (ponctuel)</option></select></div>' +
      '<button type="button" class="ghost del" data-act="del-cat" data-id="' + k.id + '">Supprimer</button></div>';
  }).join('') + '</div><div class="btnrow" style="margin-top:12px"><button type="button" class="btn sm" data-act="add-cat">Ajouter une catégorie</button></div></section>';

  if (M('lots')) h += '<section class="card"><h2>' + esc(L('production')) + ' par lots</h2><div class="formgrid"><div class="row2">' +
    '<div class="field"><label for="pr-size">Unités par feuille ou lot</label><input id="pr-size" type="number" inputmode="numeric" min="1" data-path="settings.lots.size" data-num="1" value="' + esc(c.lots.size) + '"></div>' +
    '<div class="field"><label for="pr-cost">Coût d\'une feuille (F)</label><input id="pr-cost" type="number" inputmode="decimal" min="0" data-path="settings.lots.cost" data-num="1" value="' + esc(c.lots.cost) + '"></div></div>' +
    '<p class="small mute">Ex. 44 unités = 50 F, 88 = 100 F. Un article « à l\'unité » compte la feuille entamée en entier.</p></div></section>';

  h += '<section class="card"><h2>Logo et affichage</h2><div class="formgrid">' +
    '<div class="field"><label for="holdName">Nom de ton holding</label><input id="holdName" type="text" maxlength="30" placeholder="Mon holding" data-path="app.holding" value="' + esc(store.app.holding || '') + '"></div>' +
    '<div class="field"><label for="logoFile">Ton logo (image)</label><input type="file" id="logoFile" accept="image/*"></div>' +
    (store.app.logo ? '<div class="btnrow"><button type="button" class="btn alt sm" data-act="logo-reset">Remettre le logo par défaut</button></div>' : '<p class="small mute">Chaque activité a son propre logo par défaut (wifi, boutique, restaurant…). Si tu choisis ton image, elle remplace le logo de toutes les activités.</p>') +
    chk('lite', 'app.lite', 'Mode léger (coupe les animations 3D, pour téléphone ancien)', store.app.lite, false) + '</div></section>';

  h += '<section class="card"><h2>Code PIN</h2><p class="small mute" style="margin-bottom:10px">' + (store.app.pin ? 'Un code est actif : l\'appli le demande à l\'ouverture et après une minute en arrière-plan.' : 'Protège l\'ouverture de l\'appli avec un code à 4 chiffres.') + ' C\'est une protection simple contre un regard indiscret, pas un chiffrement.</p><div class="formgrid">' +
    (store.app.pin ? '<div class="field"><label for="pin-cur">Code actuel</label><input id="pin-cur" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div>' : '') +
    '<div class="row2"><div class="field"><label for="pin-new">' + (store.app.pin ? 'Nouveau code (laisse vide pour ne pas changer)' : 'Choisis un code') + '</label><input id="pin-new" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div>' +
    '<div class="field"><label for="pin-new2">Confirme le code</label><input id="pin-new2" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></div></div>' +
    '<div class="field"><label for="pin-q">Question secrète (pour retrouver ton accès)</label><input id="pin-q" type="text" maxlength="60" list="pinqs" autocomplete="off" placeholder="' + (store.app.pin && store.app.pin.q ? 'Laisse vide pour garder : ' + esc(store.app.pin.q) : 'Ex. Prénom de ma mère') + '"><datalist id="pinqs"><option value="Prénom de ma mère"><option value="Ville de naissance"><option value="Nom de mon premier ami"><option value="Nom de mon école primaire"><option value="Mon plat préféré"></datalist></div>' +
    '<div class="field"><label for="pin-a">Réponse à la question</label><input id="pin-a" type="text" maxlength="40" autocomplete="off" placeholder="Ta réponse"></div>' +
    (store.app.pin && !store.app.pin.q ? '<p class="small" style="color:var(--gold)">Ton code n\'a pas encore de question secrète : ajoute-la pour pouvoir le récupérer sans rien perdre.</p>' : '<p class="small mute">Si tu oublies le code, la bonne réponse te permet d\'en choisir un nouveau sans perdre tes données. Choisis une réponse que tu retiendras (les majuscules et les accents ne comptent pas).</p>') +
    '<div class="btnrow"><button type="button" class="btn sm" data-act="pin-save">' + (store.app.pin ? 'Enregistrer les changements' : 'Activer le code') + '</button>' + (store.app.pin ? '<button type="button" class="btn alt sm" data-act="pin-remove">Supprimer le code</button>' : '') + '</div></div></section>';

  h += '<section class="card"><h2>Sauvegarde</h2><p class="small mute" style="margin-bottom:10px">Les données restent sur ce téléphone. Fais une sauvegarde régulièrement et garde-la ailleurs.</p><div class="btnrow">' +
    '<button type="button" class="btn alt sm" data-act="export-json">Sauvegarde de toutes les activités</button>' +
    '<button type="button" class="btn alt sm" data-act="export-csv">Export tableur (CSV)</button></div>' +
    '<div class="field" style="margin-top:12px"><label for="exportBox">Texte à copier ou enregistrer</label><textarea id="exportBox" readonly>' + esc(S.exportText) + '</textarea></div>' +
    '<div class="btnrow"><button type="button" class="btn alt sm" data-act="copy-export">Copier</button></div>' +
    '<div class="field" style="margin-top:16px"><label for="importFile">Restaurer depuis un fichier de sauvegarde</label><input type="file" id="importFile" accept=".json,application/json,text/plain"></div>' +
    '<div class="field" style="margin-top:10px"><label for="importBox">Ou colle ici le texte de la sauvegarde</label><textarea id="importBox">' + esc(S.importText) + '</textarea></div>' +
    '<div class="btnrow" style="margin-top:10px"><button type="button" class="btn alt sm" data-act="import">Restaurer cette sauvegarde</button></div></section>';

  h += '<section class="card"><h2>Effacer</h2><div class="btnrow">' +
    (db.demo ? '<button type="button" class="ghost" data-act="clear-demo">Effacer les données d\'exemple</button>' : '') +
    '<button type="button" class="ghost" data-act="wipe">Tout effacer</button>' +
    '<button type="button" class="ghost" data-act="nav" data-view="activities">Mes activités</button></div></section>';
  return h + '</div>';
}

/* ================= Rendu ================= */
/* ================= Tickets : tri d'un PDF par tarif ================= */
/* Les codes lus restent en mémoire vive : ils ne sont jamais enregistrés. Seules les règles de chaque point le sont (point.rules). */
var TK = { pointId: '', all: [], files: [], dup: 0, bad: 0, busy: '', start: {} };
var PER_SHEET = 44, UNIT = { m: 1, h: 60, d: 1440 };
var tkDownloads = null, tkHosted = !!(window.claude && window.claude.use);
if (tkHosted) window.claude.use('downloads').then(function (d) { tkDownloads = d; }, function () {});

function rulesOf(p) { if (!Array.isArray(p.rules)) p.rules = []; return p.rules; }
function durLabel(min) {
  var d = Math.floor(min / 1440), h = Math.floor(min % 1440 / 60), m = min % 60, o = [];
  if (d) o.push(d + (d > 1 ? ' jours' : ' jour'));
  if (h) o.push(h + ' h');
  if (m) o.push(m + ' min');
  return o.join(' ') || '?';
}
function quotaLabel(mb) {
  if (mb == null) return 'Illimité';
  var n = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
  return mb >= 1024 ? n(mb / 1024) + ' Go' : n(mb) + ' Mo';
}
function ruleMin(r) { return Math.round((Number(r.dur) || 0) * (UNIT[r.unit] || 60)); }
function ruleMb(r) { return r.gb === '' || r.gb == null ? null : Number(r.gb) * 1024; }
function ruleHit(r, k) {
  var mb = ruleMb(r);
  return ruleMin(r) === k.min && (mb == null ? k.mb == null : k.mb != null && Math.abs(mb - k.mb) < 1);
}
function typeFor(p, k) {
  var ids = {};
  rulesOf(p).forEach(function (r) { if (itemOf(r.typeId) && ruleMin(r) > 0 && ruleHit(r, k)) ids[r.typeId] = 1; });
  ids = Object.keys(ids);
  return ids.length === 1 ? ids[0] : ids.length ? '!' : '';
}

/* Lecture : chaque code est relié aux lignes situées sous lui, dans sa colonne. */
function parseItems(items) {
  var it = items.filter(function (i) { return i.str.trim(); }).map(function (i) {
    return { s: i.str.trim(), x: i.transform[4], y: i.transform[5], c: i.transform[4] + i.width / 2 };
  });
  var codes = it.filter(function (i) { return /^\d{6,14}$/.test(i.s); });
  codes.sort(function (a, b) { return Math.abs(a.y - b.y) > 3 ? b.y - a.y : a.x - b.x; });
  var pitch = 1e9;
  codes.forEach(function (a) { codes.forEach(function (b) { var d = Math.abs(a.c - b.c); if (Math.abs(a.y - b.y) < 3 && d > 20 && d < pitch) pitch = d; }); });
  if (pitch > 1e8) pitch = 174;
  return codes.map(function (c) {
    var floor = c.y - 130;
    codes.forEach(function (o) { if (Math.abs(o.c - c.c) < pitch / 2 && o.y < c.y - 5 && o.y > floor) floor = o.y + 2; });
    var txt = it.filter(function (i) { return i !== c && Math.abs(i.c - c.c) < pitch / 2 && i.y < c.y - 1 && i.y > floor; })
      .sort(function (a, b) { return Math.abs(a.y - b.y) > 2 ? b.y - a.y : a.x - b.x; })
      .map(function (i) { return i.s; }).join(' ');
    var d = /(?:Duration|Durée)\s*:?\s*((?:\d+\s*(?:days?|jours?|hours?|min|d|j|h|m)\s*)+)/i.exec(txt);
    var q = /([\d.,]+)\s*([KMGT])[Bo]\b/i.exec(txt), e = /(\d{4}-\d\d-\d\d)/.exec(txt), min = 0;
    if (d) d[1].replace(/(\d+)\s*([a-z]+)/gi, function (_, n, u) { u = u[0].toLowerCase(); min += n * UNIT[u === 'j' ? 'd' : u]; });
    return { code: c.s, min: min, mb: q ? parseFloat(q[1].replace(',', '.')) * { K: 1 / 1024, M: 1, G: 1024, T: 1048576 }[q[2].toUpperCase()] : null, exp: e ? e[1] : '' };
  });
}
function loadScript(src) {
  return new Promise(function (ok, no) {
    if ($('script[data-lib="' + src + '"]')) { ok(); return; }
    var s = document.createElement('script'); s.src = src; s.dataset.lib = src;
    s.onload = function () { ok(); }; s.onerror = function () { s.remove(); no(new Error('lib')); };
    document.head.appendChild(s);
  });
}
function tkStatus(t) { TK.busy = t; var el = $('#tkStatus'); if (el) { el.textContent = t; el.hidden = !t; } }
async function readPdfs(files) {
  if (TK.busy) return;
  tkStatus('Préparation de la lecture…');
  var seen = {}, all = [], names = [], dup = 0, bad = 0, failed = [];
  try {
    await loadScript('pdf.min.js'); await loadScript('pdf.worker.min.js');
  } catch (e) { tkStatus(''); toast('Le lecteur de PDF n\'a pas pu se charger. Connecte-toi à internet et réessaie.'); return; }
  for (var f = 0; f < files.length; f++) {
    try {
      var doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await files[f].arrayBuffer()), isEvalSupported: false }).promise, found = 0;
      for (var n = 1; n <= doc.numPages; n++) {
        tkStatus('Lecture de ' + files[f].name + ' : page ' + n + ' sur ' + doc.numPages);
        await new Promise(function (r) { setTimeout(r, 0); });
        var page = await doc.getPage(n), tc = await page.getTextContent();
        parseItems(tc.items).forEach(function (k) {
          found++;
          if (seen[k.code]) { dup++; return; }
          seen[k.code] = 1;
          if (!k.min) { bad++; return; }
          all.push(k);
        });
        page.cleanup();
      }
      doc.destroy();
      if (found) names.push(files[f].name); else failed.push(files[f].name);
    } catch (e) { failed.push(files[f].name); }
  }
  tkStatus('');
  if (!all.length && !bad) { toast('Aucun ticket trouvé. Il faut le PDF d\'origine de Grandstream, pas une photo ni un scan.'); return; }
  TK.all = all; TK.files = names; TK.dup = dup; TK.bad = bad; TK.start = {};
  if (S.view === 'tickets') render(false);
  toast(failed.length ? 'Illisible : ' + failed.join(', ') : fnum(all.length) + ' tickets lus');
}

function sortTickets(p) {
  var by = {}, other = {};
  TK.all.forEach(function (k) {
    var t = typeFor(p, k);
    if (t && t !== '!') (by[t] = by[t] || []).push(k);
    else { var g = k.min + '|' + (k.mb == null ? '' : k.mb); (other[g] = other[g] || { min: k.min, mb: k.mb, clash: t === '!', list: [] }).list.push(k); }
  });
  return { by: by, other: Object.keys(other).map(function (g) { return other[g]; }) };
}
function sheetText(n) {
  var full = Math.floor(n / PER_SHEET), rest = n % PER_SHEET, s = Math.ceil(n / PER_SHEET);
  if (s === 1 && rest) return '1 feuille incomplète';
  return fnum(s) + (s > 1 ? ' feuilles' : ' feuille') + (rest ? ', la dernière avec ' + rest + ' tickets' : '');
}
/* Numéros imprimés. En mode continu, chaque point garde un compteur par tarif (point.numNext) et le début
   des lots déjà téléchargés (point.numLog, reconnus par une empreinte, sans les codes) : refaire le même PDF redonne les mêmes numéros. */
function tkMode() { return db.settings.tkMode || 'cont'; }
function lotSig(list) { return list.length + '-' + cyrb(list.map(function (k) { return k.code; }).join(',')); }
function lotLog(p, id, list) { var g = lotSig(list); return (p.numLog || []).filter(function (x) { return x.t === id && x.g === g; })[0]; }
function lotStart(p, id, list) {
  var set = TK.start[p.id + '|' + id], log = lotLog(p, id, list);
  return set || (log && log.s) || (p.numNext && p.numNext[id]) || 1;
}
function lotCommit(p, id, list) {
  var key = p.id + '|' + id, log = lotLog(p, id, list), s = lotStart(p, id, list);
  if (log && !TK.start[key]) return;
  if (!p.numNext) p.numNext = {};
  if (!p.numLog) p.numLog = [];
  if (log) log.s = s; else p.numLog.push({ t: id, g: lotSig(list), s: s });
  p.numLog = p.numLog.slice(-200);
  p.numNext[id] = s + list.length;
  delete TK.start[key];
}
function tkNumber(i, total, start) {
  var m = tkMode();
  if (m === 'none') return '';
  if (m === 'sheet') return 'N° ' + (i % PER_SHEET + 1) + '/' + Math.min(PER_SHEET, total - Math.floor(i / PER_SHEET) * PER_SHEET);
  if (m === 'lot') start = 1;
  return 'N° ' + (start + i) + '/' + (start + total - 1);
}
function tkColor(id) {
  var pr = price(id), known = { 50: '#0B6E4F', 100: '#1D4ED8', 500: '#B42318' };
  return known[pr] || ['#7A3E9D', '#8A4B08', '#0E7490', '#374151'][Math.max(0, db.settings.items.map(function (t) { return t.id; }).indexOf(id)) % 4];
}
function viewTickets() {
  var h = head('Tickets', 'Trie un PDF Grandstream par tarif, puis imprime chaque lot');
  if (!db.points.length) return h + needPoints();
  var p = pointOf(TK.pointId) || db.points[0]; TK.pointId = p.id;
  var rules = rulesOf(p), opt = function (v, l, s) { return '<option value="' + esc(v) + '"' + (v === s ? ' selected' : '') + '>' + esc(l) + '</option>'; };
  h += '<div class="stack"><section class="card"><div class="formgrid"><div class="field"><label for="tk-point">Point de vente (nom imprimé sur les tickets)</label><select id="tk-point">' + optionsPoints(p.id) + '</select></div>' +
    '<div class="field"><label for="tk-file">PDF des tickets, un ou plusieurs</label><input type="file" id="tk-file" accept="application/pdf,.pdf" multiple></div>' +
    '<div class="preview" id="tkStatus" role="status"' + (TK.busy ? '' : ' hidden') + '>' + esc(TK.busy) + '</div></div>' +
    '<p class="small mute" style="margin-top:10px">Les codes ne sont ni envoyés ni enregistrés : ils disparaissent quand tu fermes l\'appli.</p></section>';

  if (TK.all.length || TK.bad) {
    var r = sortTickets(p), ids = db.settings.items.filter(function (t) { return r.by[t.id]; }), late = TK.all.filter(function (k) { return k.exp && k.exp < today(); }).length;
    h += '<section class="card"><h2>' + fnum(TK.all.length) + ' tickets lus</h2><p class="small mute" style="margin-bottom:10px;overflow-wrap:anywhere">' + esc(TK.files.join(', ')) + '</p>';
    if (ids.length) h += '<div class="field" style="margin-bottom:12px"><label for="tk-num">Numéro sur chaque ticket</label><select id="tk-num">' + [['cont', 'Continu d\'un PDF à l\'autre'], ['lot', 'Repart à 1 à chaque PDF'], ['sheet', 'Par feuille (ex. N° 1/44)'], ['none', 'Pas de numéro']].map(function (o) { return opt(o[0], o[1], tkMode()); }).join('') + '</select></div>';
    if (ids.length) h += '<div class="list">' + ids.map(function (t) {
      var l = r.by[t.id], cont = tkMode() === 'cont', st = cont ? lotStart(p, t.id, l) : 1;
      return '<div class="item lot"><i style="background:' + tkColor(t.id) + '">' + fmt(t.price) + '</i><div class="l"><b>' + fnum(l.length) + ' tickets</b><small>' + sheetText(l.length) + '</small></div><button type="button" class="btn sm" data-act="tk-pdf" data-id="' + t.id + '">PDF</button>' +
        (cont ? '<div class="numline"><label for="tk-s-' + t.id + '">Numéros à partir de</label><input id="tk-s-' + t.id + '" type="number" inputmode="numeric" min="1" step="1" data-tkstart="' + t.id + '" value="' + st + '"><span>jusqu\'à ' + fnum(st + l.length - 1) + '</span></div>' : '') + '</div>';
    }).join('') + '</div>' + (ids.length > 1 ? '<div class="btnrow" style="margin-top:14px"><button type="button" class="btn alt sm" data-act="tk-pdf" data-id="*">Tous les lots dans un seul PDF</button></div>' : '');
    if (r.other.length) h += '<h3 style="margin:16px 0 4px" class="warnc">À vérifier</h3><p class="small mute" style="margin-bottom:10px">Ces tickets ne correspondent à aucune règle de ' + esc(p.name) + ' et ne seront pas imprimés. Choisis leur tarif s\'ils sont corrects.</p><div class="list">' + r.other.map(function (g, i) {
      return '<div class="item group"><div class="l"><b>' + durLabel(g.min) + ' · ' + quotaLabel(g.mb) + '</b><small>' + fnum(g.list.length) + ' tickets, ex. ' + esc(g.list[0].code) + '</small></div>' +
        (g.clash ? '<small class="neg">Deux règles se contredisent : corrige-les ci-dessous.</small>' : '<select id="tk-g' + i + '" data-tkgroup="' + g.min + '|' + (g.mb == null ? '' : g.mb) + '" aria-label="Tarif de ce groupe"><option value="">Choisir le tarif</option>' + db.settings.items.map(function (t) { return opt(t.id, t.name, ''); }).join('') + '</select>') + '</div>';
    }).join('') + '</div>';
    var notes = [];
    if (TK.dup) notes.push(fnum(TK.dup) + ' doublon(s) retiré(s) : chaque code n\'est imprimé qu\'une fois.');
    if (TK.bad) notes.push(fnum(TK.bad) + ' ticket(s) sans durée lisible, mis à part.');
    if (late) notes.push(fnum(late) + ' ticket(s) déjà expiré(s).');
    if (notes.length) h += '<div class="preview bad" style="margin-top:12px">' + notes.join('<br>') + '</div>';
    h += '</section>';
  }

  h += '<section class="card"><h2>Règles de ' + esc(p.name) + '</h2><p class="small mute" style="margin-bottom:10px">Un ticket est reconnu par sa durée et ses Go ensemble. Laisse les Go vides si le ticket est illimité.</p>';
  if (rules.length) h += '<div class="list">' + rules.map(function (x) {
    var a = ' data-tkrule="' + x.id + '" data-f="';
    return '<div class="setrow"><div class="field wide"><label for="rt-' + x.id + '">Tarif</label><select id="rt-' + x.id + '"' + a + 'typeId">' + db.settings.items.map(function (t) { return opt(t.id, t.name, x.typeId); }).join('') + '</select></div>' +
      '<div class="field"><label for="rd-' + x.id + '">Durée</label><div class="duo"><input id="rd-' + x.id + '" type="number" inputmode="numeric" min="1" step="1"' + a + 'dur" value="' + esc(x.dur) + '"><select id="ru-' + x.id + '" aria-label="Unité de durée"' + a + 'unit">' + opt('m', 'min', x.unit) + opt('h', 'h', x.unit) + opt('d', 'jours', x.unit) + '</select></div></div>' +
      '<div class="field"><label for="rg-' + x.id + '">Données (Go)</label><input id="rg-' + x.id + '" type="number" inputmode="decimal" min="0" step="any"' + a + 'gb" value="' + esc(x.gb) + '" placeholder="Illimité"></div>' +
      '<button type="button" class="ghost del" data-act="tk-delrule" data-id="' + x.id + '">Supprimer</button></div>';
  }).join('') + '</div>'; else h += '<p class="mute">Aucune règle. Ajoute-les ici, ou choisis un PDF : l\'appli te montrera les groupes trouvés et tu indiqueras le tarif de chacun.</p>';
  var src = db.points.filter(function (o) { return o.id !== p.id && rulesOf(o).length; });
  h += '<div class="btnrow" style="margin-top:14px"><button type="button" class="btn sm" data-act="tk-addrule">Ajouter une règle</button></div>';
  if (src.length && !rules.length) h += '<div class="field" style="margin-top:14px"><label for="tk-copy">Ou copier les règles d\'un autre point</label><select id="tk-copy"><option value="">Choisir un point</option>' + src.map(function (o) { return opt(o.id, o.name, ''); }).join('') + '</select></div>';
  return h + '</section></div>';
}

/* Création du PDF : 4 colonnes × 11 lignes, traits de coupe communs. */
async function buildPdf(p, lots) {
  await loadScript('pdf-lib.min.js');
  var L = window.PDFLib, doc = await L.PDFDocument.create(), B = await doc.embedFont('Helvetica-Bold'), R = await doc.embedFont('Helvetica');
  var W = 792, H = 1224, MX = 28, MY = 30, CW = (W - 2 * MX) / 4, CH = (H - 2 * MY) / 11, ink = L.rgb(.08, .08, .08), white = L.rgb(1, 1, 1);
  var ok = R.getCharacterSet(), safe = function (s) { return Array.from(String(s)).map(function (c) { return ok.indexOf(c.codePointAt(0)) >= 0 ? c : /\s/.test(c) ? ' ' : '?'; }).join(''); };
  var fit = function (s, f, z, w) { while (z > 5 && f.widthOfTextAtSize(s, z) > w) z -= .5; return z; };
  var hname = safe(holdingName());
  doc.setTitle('Tickets ' + p.name);
  lots.forEach(function (lot) {
    var hex = tkColor(lot.id), col = L.rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255), tag = price(lot.id) + ' F', pg;
    var len = lot.list.length, start = lot.start || 1, wide = B.widthOfTextAtSize(tkNumber(len - 1, len, start), 8) > CW - 20 - 118;
    lot.list.forEach(function (k, i) {
      var n = i % PER_SHEET; if (!n) pg = doc.addPage([W, H]);
      var x = MX + n % 4 * CW, y = H - MY - (Math.floor(n / 4) + 1) * CH, a = x + 10, b = x + CW - 10, top = y + CH - 9;
      var t = function (s, f, z, tx, ty, c) { pg.drawText(s, { x: tx, y: ty, size: z, font: f, color: c || ink }); };
      pg.drawRectangle({ x: x, y: y, width: CW, height: CH, borderColor: L.rgb(.6, .6, .6), borderWidth: .5, borderDashArray: [3, 3] });
      var tw = B.widthOfTextAtSize(tag, 15) + 14, room = CW - 20 - tw - 6;
      pg.drawRectangle({ x: b - tw, y: top - 22, width: tw, height: 22, color: col });
      t(tag, B, 15, b - tw + 7, top - 16.3, white);
      t(hname, B, fit(hname, B, 11, room), a, top - 11);
      var pre = 'Ticket wifi - ', nm = safe(p.name), pw = R.widthOfTextAtSize(pre, 8);
      t(pre, R, 8, a, top - 22); t(nm, B, fit(nm, B, 9, room - pw), a + pw, top - 22);
      t(k.code, B, fit(k.code, B, 22, CW - 20), x + (CW - B.widthOfTextAtSize(k.code, fit(k.code, B, 22, CW - 20))) / 2, y + 42);
      pg.drawLine({ start: { x: a, y: y + 34 }, end: { x: b, y: y + 34 }, thickness: 1, color: col });
      var q = safe(quotaLabel(k.mb));
      t(durLabel(k.min), B, 10, a, y + 21.5); t(q, B, 10, b - B.widthOfTextAtSize(q, 10), y + 21.5);
      if (k.exp) t('À utiliser avant le ' + fd(k.exp), R, 8, a, y + 9.5);
      var no = tkNumber(i, len, start);
      if (no && !wide) t(no, B, 8, b - B.widthOfTextAtSize(no, 8), y + 9.5);
      else if (no) {
        var side = Math.max(B.widthOfTextAtSize(durLabel(k.min), 10), B.widthOfTextAtSize(q, 10)), nz = fit(no, B, 9, CW - 20 - 2 * side - 8);
        t(no, B, nz, x + (CW - B.widthOfTextAtSize(no, nz)) / 2, y + 21.5);
      }
    });
  });
  return doc.save();
}
async function makePdf(id) {
  if (TK.busy) return;
  var p = pointOf(TK.pointId); if (!p) return;
  var by = sortTickets(p).by, lots = db.settings.items.filter(function (t) { return by[t.id] && (id === '*' || t.id === id); }).map(function (t) { return { id: t.id, list: by[t.id], start: lotStart(p, t.id, by[t.id]) }; });
  if (!lots.length) return;
  var clean = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Point'; };
  var name = 'Tickets_' + clean(p.name) + '_' + (id === '*' ? 'tous' : price(id) + 'F') + '_' + today() + '.pdf';
  var done = function () { if (tkMode() === 'cont') { lots.forEach(function (l) { lotCommit(p, l.id, l.list); }); save(); if (S.view === 'tickets') render(false); } };
  tkStatus('Création du PDF…');
  try {
    var bytes = await buildPdf(p, lots);
    tkStatus('');
    if (tkHosted) {
      tkDownloads = tkDownloads || await window.claude.use('downloads');
      if (!tkDownloads) { toast('Le téléchargement n\'est pas disponible ici. Ouvre l\'appli dans ton navigateur.'); return; }
      await tkDownloads.save({ filename: name, data: new Blob([bytes], { type: 'application/pdf' }) });
      done(); toast('PDF enregistré : ' + name);
    } else { tryDownload(name, bytes, 'application/pdf'); done(); toast('PDF prêt : ' + name); }
  } catch (e) {
    tkStatus('');
    toast(e && e.code === 'declined' ? 'Téléchargement annulé.' : e && e.code === 'rate_limited' ? 'Attends quelques secondes et réessaie.' : 'Le PDF n\'a pas pu être enregistré. Réessaie dans ton navigateur.');
  }
}
function tkAction(a, id, b) {
  var p = pointOf(TK.pointId); if (!p) return;
  if (a === 'tk-pdf') makePdf(id);
  else if (a === 'tk-addrule') { rulesOf(p).push({ id: uid(), typeId: db.settings.items[0].id, dur: '', unit: 'h', gb: '' }); save(); render(false); }
  else if (a === 'tk-delrule') { if (!armed(b)) return; p.rules = rulesOf(p).filter(function (r) { return r.id !== id; }); save(); render(false); }
}
function tkChange(t) {
  if (t.id === 'tk-point') { TK.pointId = t.value; render(false); return true; }
  if (t.id === 'tk-num') { db.settings.tkMode = t.value; save(); render(false); return true; }
  if (t.id === 'tk-file') { if (t.files.length) readPdfs(Array.prototype.slice.call(t.files)); return true; }
  var p = pointOf(TK.pointId); if (!p) return false;
  if (t.id === 'tk-copy') { var o = pointOf(t.value); if (o) { p.rules = rulesOf(o).map(function (r) { return { id: uid(), typeId: r.typeId, dur: r.dur, unit: r.unit, gb: r.gb }; }); save(); render(false); } return true; }
  if (t.dataset.tkstart) {
    var v = parseInt(t.value, 10);
    if (v > 0) TK.start[p.id + '|' + t.dataset.tkstart] = v; else toast('Le premier numéro doit être 1 ou plus.');
    render(false); return true;
  }
  if (t.dataset.tkgroup) {
    if (!t.value) return true;
    var g = t.dataset.tkgroup.split('|'), min = Number(g[0]), u = min % 1440 === 0 ? 'd' : min % 60 === 0 ? 'h' : 'm';
    rulesOf(p).push({ id: uid(), typeId: t.value, dur: min / UNIT[u], unit: u, gb: g[1] === '' ? '' : Number(g[1]) / 1024 });
    save(); render(false); toast('Règle ajoutée pour ' + p.name); return true;
  }
  if (t.dataset.tkrule) {
    var r = rulesOf(p).filter(function (x) { return x.id === t.dataset.tkrule; })[0];
    if (r) { r[t.dataset.f] = t.value; save(); if (TK.all.length) render(false); }
    return true;
  }
  return false;
}

var VIEWS = { home: viewHome, entry: viewEntry, points: viewPoints, report: viewReport, settings: viewSettings, activities: viewActivities, global: viewGlobal, tickets: viewTickets };
function render(animate) {
  var v = $('#view'), setup = !db || S.adding;
  var ck = (db && db.cfg.activity || '') + '|' + (store.app.logo ? 1 : 0); if (ck !== S.coinKey) { S.coinKey = ck; buildCoin(); }
  applyBrand();
  document.body.classList.toggle('nodock', setup);
  $('#lockBtn').hidden = !store.app.pin;
  if (setup) {
    v.innerHTML = viewSetup(); $('#demo').hidden = true; $('#actBtn').hidden = true; $('.brandtext small').textContent = 'Gestion des ventes';
  } else {
    if (!VIEWS[S.view] || (S.view === 'tickets' && !M('tickets'))) S.view = 'home';
    v.innerHTML = VIEWS[S.view]();
    $('#demo').hidden = !db.demo || S.view === 'activities';
    var an = db.cfg.name; $('#actBtn').hidden = false; $('#actBtn').textContent = (an.length > 13 ? an.slice(0, 12) + '…' : an) + ' ▾';
    $('.brandtext small').textContent = 'Gestion des ventes';
    var nav = $$('#dock button span'), first = String(L('points')).split(' ')[0];
    if (nav[2]) nav[2].textContent = first.length > 9 ? first.slice(0, 8) + '.' : first;
  }
  var dt = $('#dockTickets'); if (dt) dt.hidden = setup || !M('tickets');
  if (animate !== false) { v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
  $$('#dock button').forEach(function (b) { b.classList.toggle('on', b.dataset.view === S.view); });
  countUp();
}
function go(view) { S.view = view; render(true); window.scrollTo(0, 0); }

/* ================= Actions ================= */
function csvCell(x) { x = String(x == null ? '' : x); return /[";\n,]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
function buildCsv() {
  var rows = [['Opération', 'Date', L('point'), L('item'), 'Quantité', 'Montant (F)', 'Motif ou note']];
  var tn = function (id) { var t = itemOf(id); return t ? t.name : ''; };
  db.sales.forEach(function (x) { rows.push(['Vente', x.date, pName(x.pointId), x.amountOnly ? tn(x.itemId) + ' (montant seul)' : tn(x.itemId), x.amountOnly ? '' : x.qty, saleAmt(x), x.note]); });
  db.deposits.forEach(function (x) { rows.push([L('deposit'), x.date, pName(x.pointId), tn(x.itemId), x.qty, M('lots') ? prodCost(x.qty, x.itemId) : '', x.note || (M('lots') ? 'montant = ' + L('production') : '')]); });
  db.invalids.forEach(function (x) { rows.push([L('removal'), x.date, pName(x.pointId), tn(x.itemId), x.qty, '', x.kind + (x.note ? ' · ' + x.note : '')]); });
  db.costs.forEach(function (x) { var c = catOf(x.catId); rows.push(['Coût · ' + (c ? c.name : '?'), x.date, pName(x.pointId), '', '', x.amount, x.note]); });
  var head0 = rows.shift(); rows.sort(function (a, b) { return String(a[1]).localeCompare(String(b[1])); }); rows.unshift(head0);
  return rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\n');
}
function tryDownload(name, text, mime) {
  try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } catch (e) {}
}
function copyText(text, okMsg) {
  var fallback = function () {
    try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); toast(ok ? okMsg : 'Copie impossible : sélectionne le texte à la main.'); }
    catch (e) { toast('Copie impossible : sélectionne le texte à la main.'); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback); else fallback();
}
function removeFrom(coll, id) { db[coll] = db[coll].filter(function (x) { return x.id !== id; }); }
function clearDemo() {
  ['points', 'deposits', 'sales', 'invalids', 'costs', 'payments'].forEach(function (c) { db[c] = db[c].filter(function (x) { return !x.d; }); });
  db.demo = false; save(); toast('Exemples effacés. À toi de jouer !'); render(false);
}
function resetNav() { TK.all = []; TK.files = []; TK.start = {}; TK.pointId = ''; S.view = 'home'; S.tab = 'sale'; S.pointFilter = ''; S.adding = false; S.form.pointId = ''; S.form.itemId = ''; S.form.catId = ''; S.form.kind = ''; S.form.credit = false; S.form.client = ''; S.form.payClient = ''; S.form.amount = ''; S.form.amountOnly = false; }
function mergeApp(app) {
  if (!app) return;
  if (app.pin && !store.app.pin) store.app.pin = app.pin;
  if (app.logo && !store.app.logo) store.app.logo = app.logo;
  if (app.lite && store.app.lite === undefined) store.app.lite = app.lite;
}
function addActivity(d) {
  mergeApp(d._app); delete d._app; normDb(d);
  var id = uid(); store.activities.push({ id: id, db: d }); store.current = id; db = d;
  resetNav(); save(); applyLite(); buildCoin(); render(true); window.scrollTo(0, 0);
}
function switchTo(id) {
  store.current = id; db = curDb(); resetNav(); save(); render(true); window.scrollTo(0, 0);
}
function totalSales(d) { return d.sales.reduce(function (t, x) { var it = d.settings.items.filter(function (i) { return i.id === x.itemId; })[0]; return t + (x.amountOnly ? (Number(x.amount) || 0) : x.qty * (it ? it.price : 0)); }, 0); }
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]');
  if (!b) return;
  var a = b.dataset.act, id = b.dataset.id;
  if (a === 'key') { pinKey(b.dataset.k); return; }
  if (a === 'tk-pdf' || a === 'tk-addrule' || a === 'tk-delrule') { if (db) tkAction(a, id, b); return; }
  if (a === 'lock-now') { if (store.app.pin) showLock(); return; }
  if (a === 'forgot') { showRecover(); return; }
  if (a === 'rec-back') { hideRecover(); return; }
  if (a === 'rec-check') {
    if (Date.now() < recUntil) { toast('Trop d\'essais. Attends un peu.'); return; }
    var p0 = store.app.pin;
    if (p0 && p0.q && pinHash(normAns($('#rec-a').value), p0.qs) === p0.qh) { recFails = 0; recStep2(); return; }
    recFails++; if (recFails >= 5) { recUntil = Date.now() + 60000; recFails = 0; toast('Trop d\'essais. Réessaie dans 1 minute.'); } else toast('Mauvaise réponse.');
    return;
  }
  if (a === 'rec-newpin') {
    var r1 = $('#rec-n1').value, r2 = $('#rec-n2').value;
    if (!/^\d{4}$/.test(r1)) { toast('Le code doit avoir exactement 4 chiffres.'); return; }
    if (r1 !== r2) { toast('Les deux codes ne sont pas identiques.'); return; }
    store.app.pin.salt = uid(); store.app.pin.hash = pinHash(r1, store.app.pin.salt); save(); hideRecover(); unlock(); toast('Nouveau code enregistré. Tes données sont intactes.'); return;
  }
  if (a === 'rec-erase') { recErase(); return; }
  if (a === 'rec-copy') { copyText(recBackup(), 'Sauvegarde copiée'); tryDownload('sauvegarde-avant-effacement-' + today() + '.json', recBackup(), 'application/json'); recSaved = true; return; }
  if (a === 'rec-wipe') {
    if (store.activities.length && !recSaved && !($('#rec-ok') && $('#rec-ok').checked)) { toast('Copie ou télécharge d\'abord ta sauvegarde.'); return; }
    if (!armed(b, 'Effacer définitivement ?')) return;
    wipeAll(); return;
  }
  if (a === 'pick') {
    var d = baseDb(b.dataset.key); addActivity(d); toast('Modèle « ' + PRESETS[b.dataset.key].title + ' » prêt. Tout est à zéro : ajoute tes points de vente.'); return;
  }
  if (a === 'pin-save') {
    var cur = $('#pin-cur') ? $('#pin-cur').value : '', n1 = $('#pin-new').value, n2 = $('#pin-new2').value;
    var qv = $('#pin-q').value.trim(), av = $('#pin-a').value;
    if (store.app.pin && !pinOk(cur)) { toast('Code actuel incorrect.'); return; }
    var hadPin = !!store.app.pin, oldQ = hadPin ? store.app.pin : null;
    if (n1 || !hadPin) {
      if (!/^\d{4}$/.test(n1)) { toast('Le nouveau code doit avoir exactement 4 chiffres.'); return; }
      if (n1 !== n2) { toast('Les deux codes ne sont pas identiques.'); return; }
    }
    var wantQ = !!(qv || normAns(av));
    if (wantQ && (!qv || !normAns(av))) { toast('Remplis la question ET la réponse.'); return; }
    if (!wantQ && !(oldQ && oldQ.q)) { toast('Choisis une question secrète et sa réponse.'); return; }
    if (!n1 && !wantQ) { toast('Rien à changer.'); return; }
    var np = { salt: oldQ ? oldQ.salt : '', hash: oldQ ? oldQ.hash : '', q: oldQ ? oldQ.q : '', qs: oldQ ? oldQ.qs : '', qh: oldQ ? oldQ.qh : '' };
    if (n1) { np.salt = uid(); np.hash = pinHash(n1, np.salt); }
    if (wantQ) { np.q = qv; np.qs = uid(); np.qh = pinHash(normAns(av), np.qs); }
    store.app.pin = np; save(); toast(hadPin ? 'Modifications enregistrées' : 'Code PIN enregistré'); render(false); return;
  }
  if (a === 'pin-remove') {
    var c2 = $('#pin-cur') ? $('#pin-cur').value : '';
    if (!pinOk(c2)) { toast('Entre ton code actuel pour le supprimer.'); return; }
    if (!armed(b, 'Supprimer le code ?')) return;
    delete store.app.pin; save(); toast('Code PIN supprimé'); render(false); return;
  }
  if (a === 'import') {
    var box = $('#importBox'), t = box ? box.value.trim() : '';
    if (!t) { toast('Choisis un fichier ou colle le texte de la sauvegarde.'); return; }
    var o; try { o = JSON.parse(t); } catch (err) { toast('Ce texte n\'est pas une sauvegarde valide.'); return; }
    if (o && Array.isArray(o.activities)) {
      var acts = o.activities.filter(function (x) { return x && x.db && x.db.cfg && x.db.settings && Array.isArray(x.db.points); });
      if (!acts.length) { toast('Sauvegarde incomplète : rien n\'a été changé.'); return; }
      if (store.activities.length && !armed(b, 'Remplacer toutes mes activités ?')) return;
      acts.forEach(function (x) { normDb(x.db); });
      var keepApp = store.app; o.activities = acts; o.app = o.app || {};
      ['pin', 'logo', 'lite'].forEach(function (k) { if (o.app[k] === undefined || o.app[k] === null) o.app[k] = keepApp[k]; });
      store = o; db = curDb(); S.importText = ''; resetNav(); save(); applyLite(); buildCoin(); render(true); toast('Activités restaurées'); return;
    }
    if (o && o.settings && Array.isArray(o.settings.types) && Array.isArray(o.points) && !o.cfg) o = convertLegacy(o);
    else if (o && o.cfg && o.settings) { o._app = { pin: o.settings.pin || null, logo: o.settings.logo || null, lite: !!o.settings.lite }; delete o.settings.pin; delete o.settings.logo; delete o.settings.lite; }
    if (!o || !o.cfg || !o.settings || !Array.isArray(o.points) || !Array.isArray(o.sales) || !Array.isArray(o.settings.items)) { toast('Sauvegarde incomplète : rien n\'a été changé.'); return; }
    S.importText = ''; addActivity(o); toast('Activité ajoutée : ' + o.cfg.name); return;
  }
  if (a === 'add-activity') { S.adding = true; render(true); window.scrollTo(0, 0); return; }
  if (a === 'cancel-add') { S.adding = false; render(true); return; }
  if (a === 'switch') { switchTo(id); toast('Activité : ' + db.cfg.name); return; }
  if (a === 'del-activity') {
    if (!armed(b, 'Supprimer cette activité et ses données ?')) return;
    store.activities = store.activities.filter(function (x) { return x.id !== id; });
    if (store.current === id) store.current = store.activities.length ? store.activities[0].id : '';
    db = curDb(); resetNav(); S.view = db ? 'activities' : 'home'; save(); toast('Activité supprimée'); render(true); return;
  }
  if (!db) return;
  if (a === 'nav') go(b.dataset.view);
  else if (a === 'pay-all') {
    var pc = clientBalances().filter(function (c) { return c.key === b.dataset.key; })[0];
    if (!pc || pc.bal <= 0) return;
    if (!armed(b, 'Confirmer ' + fmt(pc.bal) + ' ?')) return;
    db.payments.push({ id: uid(), date: today(), pointId: '', client: pc.name, amount: pc.bal, note: 'Payé en totalité', ts: Date.now() }); save(); toast(pc.name + ' a tout payé'); render(false);
  }
  else if (a === 'pay-pick') { S.form.payClient = b.dataset.key; S.form.amount = ''; render(false); var fp = $('#f-amount'); if (fp) { fp.scrollIntoView({ block: 'center' }); fp.focus(); } }
  else if (a === 'etab') { S.tab = b.dataset.tab; S.form.qty = ''; S.form.sheets = ''; S.form.amount = ''; render(false); }
  else if (a === 'pfilter') { S.pointFilter = id; render(false); }
  else if (a === 'goto-point') { S.pointFilter = id; go('points'); }
  else if (a === 'del') { if (!armed(b)) return; removeFrom(b.dataset.coll, id); save(); toast('Supprimé'); render(false); }
  else if (a === 'add-point') { db.points.push({ id: uid(), name: 'Nouveau', seller: '', mode: 'percent', value: 10, free: false }); save(); render(false); toast('Ajouté : renomme-le ci-dessous'); }
  else if (a === 'del-point') {
    if (!armed(b, 'Supprimer aussi ses saisies ?')) return;
    db.points = db.points.filter(function (p) { return p.id !== id; });
    ['deposits', 'sales', 'invalids', 'costs'].forEach(function (c) { db[c] = db[c].filter(function (x) { return x.pointId !== id; }); });
    if (S.pointFilter === id) S.pointFilter = '';
    save(); render(false);
  }
  else if (a === 'add-item') { db.settings.items.push({ id: uid(), name: 'Nouveau', price: 1000, cost: 0, lot: true }); save(); render(false); }
  else if (a === 'del-item') {
    var used = ['deposits', 'sales', 'invalids'].some(function (c) { return db[c].some(function (x) { return x.itemId === id; }); });
    if (used) { toast('Utilisé par des saisies : supprime-les d\'abord.'); return; }
    if (db.settings.items.length < 2) { toast('Garde au moins un article.'); return; }
    if (!armed(b)) return;
    db.settings.items = db.settings.items.filter(function (t) { return t.id !== id; }); save(); render(false);
  }
  else if (a === 'add-cat') { db.cats.push({ id: uid(), name: 'Nouvelle catégorie', freq: 'month' }); save(); render(false); }
  else if (a === 'del-cat') {
    if (db.costs.some(function (x) { return x.catId === id; })) { toast('Cette catégorie a des saisies : supprime-les d\'abord.'); return; }
    if (!armed(b)) return;
    db.cats = db.cats.filter(function (c) { return c.id !== id; }); save(); render(false);
  }
  else if (a === 'logo-reset') { store.app.logo = null; save(); buildCoin(); render(false); }
  else if (a === 'copy-report') copyText(reportText(), 'Bilan copié');
  else if (a === 'export-json') { S.exportText = recBackup(); tryDownload('salama-ventes-sauvegarde-' + today() + '.json', S.exportText, 'application/json'); render(false); toast('Sauvegarde prête ci-dessous'); }
  else if (a === 'export-csv') { S.exportText = buildCsv(); tryDownload('salama-ventes-' + today() + '.csv', S.exportText, 'text/csv'); render(false); toast('Export prêt ci-dessous'); }
  else if (a === 'copy-export') { if (!S.exportText) { toast('Génère d\'abord une sauvegarde.'); return; } copyText(S.exportText, 'Texte copié'); }
  else if (a === 'clear-demo') { if (b.closest('.demo') || armed(b, 'Confirmer ?')) clearDemo(); }
  else if (a === 'wipe') {
    if (!armed(b, 'Tout effacer, sûr ?')) return;
    db.points = []; db.deposits = []; db.sales = []; db.invalids = []; db.costs = []; db.demo = false;
    save(); toast('Tout est effacé (réglages gardés)'); render(false);
  }
});
document.addEventListener('keydown', function (e) {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.pcard')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('submit', function (e) { if (e.target.id === 'entryForm') { e.preventDefault(); submitEntry(); } });
function refreshPreview() { var pv = previewHTML(), el = $('#preview'); if (el) { el.innerHTML = pv.t; el.classList.toggle('bad', !!pv.bad); } }
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t.closest && t.closest('#entryForm') && t.name) { S.form[t.name] = t.type === 'checkbox' ? t.checked : t.value; refreshPreview(); }
  if (t.id === 'importBox') S.importText = t.value;
  if (t.id === 'holdName') { store.app.holding = t.value; save(); applyBrand(); }
});
function setPath(root, path, val) {
  var parts = path.split('.'), o = root;
  for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = val;
}
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!db) return;
  if (S.view === 'tickets' && t.dataset && tkChange(t)) return;
  if (t.closest && t.closest('#entryForm') && t.name) {
    S.form[t.name] = t.type === 'checkbox' ? t.checked : t.value;
    if ((t.name === 'itemId' || t.name === 'pointId') && S.tab === 'deposit') { render(false); return; }
    if (t.name === 'catId' || t.name === 'credit' || t.name === 'amountOnly') { render(false); return; }
    refreshPreview(); return;
  }
  var bind = t.dataset && t.dataset.bind;
  if (bind === 'period') { S.period.mode = t.value; render(false); return; }
  if (bind === 'pfrom') { S.period.from = t.value; render(false); return; }
  if (bind === 'pto') { S.period.to = t.value; render(false); return; }
  if (bind === 'gper') { S.gper.mode = t.value; render(false); return; }
  if (bind === 'gfrom') { S.gper.from = t.value; render(false); return; }
  if (bind === 'gto') { S.gper.to = t.value; render(false); return; }
  if (t.dataset && t.dataset.special === 'kinds') {
    var ks = t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    db.cfg.kinds = ks.length ? ks : ['perte']; save(); render(false); return;
  }
  if (t.dataset && t.dataset.coll) {
    var item = db[t.dataset.coll === 'items' ? 'settings' : t.dataset.coll];
    var list = t.dataset.coll === 'items' ? db.settings.items : item;
    var rec = list.filter(function (x) { return x.id === t.dataset.id; })[0];
    if (rec) { rec[t.dataset.field] = t.type === 'checkbox' ? t.checked : t.dataset.num ? (parseFloat(t.value) || 0) : t.value; save(); if (t.dataset.rerender) render(false); }
    return;
  }
  if (t.dataset && t.dataset.path) {
    var val = t.type === 'checkbox' ? t.checked : t.dataset.num ? (parseFloat(t.value) || 0) : t.value;
    setPath(t.dataset.path.indexOf('app.') === 0 ? store : db, t.dataset.path, val); save();
    if (t.dataset.path === 'app.lite') { applyLite(); buildCubes(); }
    if (t.dataset.path === 'app.holding') applyBrand();
    if (t.dataset.rerender) render(false);
    return;
  }
  if (t.id === 'logoFile' && t.files && t.files[0]) {
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = 160, cv = document.createElement('canvas'), k = Math.min(s / img.width, s / img.height);
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        store.app.logo = cv.toDataURL('image/png'); save(); buildCoin(); render(false); toast('Logo mis à jour');
      };
      img.onerror = function () { toast('Image illisible, essaie un autre fichier.'); };
      img.src = rd.result;
    };
    rd.readAsDataURL(t.files[0]); return;
  }
  if (t.id === 'importFile' && t.files && t.files[0]) {
    var r2 = new FileReader();
    r2.onload = function () { S.importText = String(r2.result); render(false); toast('Fichier chargé : appuie sur Restaurer'); };
    r2.readAsText(t.files[0]);
  }
});
document.addEventListener('input', function (e) { if (!db && e.target.id === 'importBox') S.importText = e.target.value; });

/* Inclinaison 3D des cartes */
function tiltMove(e) {
  var el = e.target.closest && e.target.closest('.tilt');
  if (!el || store.app.lite) return;
  var pt = e.touches ? e.touches[0] : e, b = el.getBoundingClientRect();
  var x = (pt.clientX - b.left) / b.width, y = (pt.clientY - b.top) / b.height;
  el.style.setProperty('--ry', ((x - .5) * 14).toFixed(1) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 12).toFixed(1) + 'deg');
  el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%'); el.style.setProperty('--go', '1');
}
function tiltEnd(e) {
  var el = e.target.closest && e.target.closest('.tilt');
  if (!el) return;
  el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--go', '0');
}
document.addEventListener('pointermove', tiltMove); document.addEventListener('pointerout', tiltEnd);
document.addEventListener('touchmove', tiltMove, { passive: true }); document.addEventListener('touchend', tiltEnd);

/* ================= Code PIN ================= */
function cyrb(str) {
  var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function pinHash(pin, salt) { var h = salt + pin; for (var i = 0; i < 3000; i++) h = cyrb(h + salt + i); return h; }
function pinOk(pin) { var p = store.app.pin; return !!p && pinHash(pin, p.salt) === p.hash; }
var locked = false, pinBuf = '', fails = 0, lockUntil = 0, hiddenAt = 0;
function lockDots() { $$('#dots i').forEach(function (d, i) { d.classList.toggle('on', i < pinBuf.length); }); }
var recFails = 0, recUntil = 0, recSaved = false;
function normAns(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function recBackup() { var c = JSON.parse(JSON.stringify(store)); if (c.app) delete c.app.pin; return JSON.stringify(c); }
function hideRecover() { $('#recbox').hidden = true; $('#lockbox').hidden = false; }
function showRecover() {
  var p = store.app.pin; $('#lockbox').hidden = true; var rb = $('#recbox'); rb.hidden = false; recSaved = false;
  if (!p || !p.q) { recErase(); return; }
  rb.innerHTML = '<b class="locktitle">Retrouver mon accès</b><p class="mute">Réponds à ta question secrète :</p><p><b>' + esc(p.q) + '</b></p>' +
    '<div class="field" style="width:100%"><input id="rec-a" type="text" autocomplete="off" placeholder="Ta réponse"></div>' +
    '<button type="button" class="btn" data-act="rec-check">Valider</button>' +
    '<button type="button" class="ghost" data-act="rec-erase">Je ne connais pas la réponse</button>' +
    '<button type="button" class="ghost" data-act="rec-back">Retour</button>';
}
function recStep2() {
  $('#recbox').innerHTML = '<b class="locktitle">Bonne réponse</b><p class="mute">Choisis un nouveau code à 4 chiffres. Tes données ne sont pas touchées.</p>' +
    '<div class="field" style="width:100%"><input id="rec-n1" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Nouveau code"></div>' +
    '<div class="field" style="width:100%"><input id="rec-n2" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Confirme le code"></div>' +
    '<button type="button" class="btn" data-act="rec-newpin">Enregistrer le nouveau code</button>';
}
function recErase() {
  var has = store.activities.length > 0;
  $('#lockbox').hidden = true; $('#recbox').hidden = false;
  $('#recbox').innerHTML = '<b class="locktitle">Effacer et recommencer</b><p class="mute">' + (has ? 'Tout sera effacé de ce téléphone. Sauvegarde d\'abord tes activités : après l\'effacement tu pourras les restaurer (sans l\'ancien code).' : 'Il n\'y a aucune donnée à perdre.') + '</p>' +
    (has ? '<textarea readonly id="rec-box" style="width:100%">' + esc(recBackup()) + '</textarea><button type="button" class="btn alt" data-act="rec-copy">Copier et télécharger la sauvegarde</button>' +
    '<label class="check"><input type="checkbox" id="rec-ok"> J\'ai bien gardé ma sauvegarde ailleurs</label>' : '') +
    '<button type="button" class="ghost" data-act="rec-wipe">Effacer et recommencer</button><button type="button" class="ghost" data-act="rec-back">Retour</button>';
}
function wipeAll() {
  try { localStorage.removeItem(KEY); } catch (err) {}
  store = { v: 2, app: {}, activities: [], current: '' }; db = null; S.adding = false; hideRecover(); unlock(); applyLite(); buildCoin(); render(true);
  toast('Application réinitialisée. Restaure ta sauvegarde ou choisis une activité.');
}
function showLock(msg) {
  locked = true; pinBuf = ''; lockDots(); hideRecover();
  $('#lockmark').innerHTML = ICONS.vierge; $('#lockmsg').textContent = msg || 'Entre ton code à 4 chiffres';
  $('#lock').hidden = false; $('#view').setAttribute('aria-hidden', 'true');
}
function unlock() { locked = false; recFails = 0; $('#lock').hidden = true; $('#view').removeAttribute('aria-hidden'); fails = 0; }
function pinKey(k) {
  if (!locked) return;
  if (Date.now() < lockUntil) { $('#lockmsg').textContent = 'Trop d\'essais. Attends quelques secondes.'; return; }
  if (k === 'del') pinBuf = pinBuf.slice(0, -1); else if (/^\d$/.test(k) && pinBuf.length < 4) pinBuf += k;
  lockDots();
  if (pinBuf.length === 4) {
    if (pinOk(pinBuf)) { unlock(); return; }
    fails++; pinBuf = '';
    var box = $('#lockbox'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; $('#lockmsg').textContent = 'Trop d\'essais. Réessaie dans 30 secondes.'; } else $('#lockmsg').textContent = 'Code incorrect';
    setTimeout(lockDots, 250);
  }
}
document.addEventListener('keydown', function (e) {
  if (!locked) return;
  if (/^\d$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('del');
});
document.addEventListener('visibilitychange', function () {
  if (document.hidden) hiddenAt = Date.now();
  else if (store.app.pin && !locked && hiddenAt && Date.now() - hiddenAt > 60000) showLock();
});

/* ================= Réseau et installation ================= */
function netState() {
  var c = $('#netChip'), on = navigator.onLine !== false;
  c.textContent = on ? 'En ligne' : 'Hors ligne · ça marche'; c.classList.toggle('off', !on);
}
window.addEventListener('online', netState); window.addEventListener('offline', netState);
var deferredInstall = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; $('#installBtn').hidden = false; });
$('#installBtn').addEventListener('click', function () {
  if (!deferredInstall) return;
  deferredInstall.prompt(); deferredInstall.userChoice.then(function () { deferredInstall = null; $('#installBtn').hidden = true; });
});
window.addEventListener('appinstalled', function () { $('#installBtn').hidden = true; toast('Application installée'); });
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});

/* ================= Démarrage ================= */
applyLite(); buildCoin(); buildCubes(); netState(); render(true);
if (store.app.pin) showLock();
})();
