/* دكان — Dukkan store catalogue and orders. Static app, data in localStorage. */
(function () {
  'use strict';

  var KEY = 'dukkan.v1';

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function t(k) {
    var d = I18N[state.lang] || I18N.ar;
    return (d && d[k]) || I18N.ar[k] || k;
  }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ' + t('unit.currency'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(ts) {
    var d = new Date(ts);
    var loc = state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
  }
  function pName(p) { return state.lang === 'ar' ? p.name_ar : p.name_en; }
  function pDesc(p) { return state.lang === 'ar' ? p.desc_ar : p.desc_en; }
  function catName(id) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) return state.lang === 'ar' ? state.categories[i].ar : state.categories[i].en;
    }
    return '';
  }
  function productById(id) {
    for (var i = 0; i < state.products.length; i++) if (state.products[i].id === id) return state.products[i];
    return null;
  }

  /* ---------- data ---------- */
  var DEFAULT = {
    lang: 'ar',
    store: { name_ar: 'دكان', name_en: 'Dukkan', phone: '01001234567', delivery: 40, freeOver: 500 },
    categories: [
      { id: 'all', ar: 'الكل', en: 'All' },
      { id: 'perfume', ar: 'عطور', en: 'Perfume' },
      { id: 'candles', ar: 'شموع', en: 'Candles' },
      { id: 'accessories', ar: 'إكسسوارات', en: 'Accessories' },
      { id: 'gifts', ar: 'هدايا', en: 'Gifts' }
    ],
    products: [
      { id: 'p1', name_ar: 'عطر عود ومِسك', name_en: 'Oud and musk perfume', desc_ar: '50 مل، ثبات 8 ساعات.', desc_en: '50 ml, eight-hour wear.', price: 480, cat: 'perfume', emoji: '🫧', stock: 12 },
      { id: 'p2', name_ar: 'عطر ياسمين', name_en: 'Jasmine perfume', desc_ar: '30 مل، خفيف للنهار.', desc_en: '30 ml, light for daytime.', price: 320, cat: 'perfume', emoji: '🌼', stock: 8 },
      { id: 'p3', name_ar: 'شمعة فانيليا', name_en: 'Vanilla candle', desc_ar: 'شمعة صويا 200 جم.', desc_en: '200 g soy candle.', price: 180, cat: 'candles', emoji: '🕯️', stock: 20 },
      { id: 'p4', name_ar: 'شمعة لافندر', name_en: 'Lavender candle', desc_ar: 'شمعة صويا 200 جم.', desc_en: '200 g soy candle.', price: 180, cat: 'candles', emoji: '🪻', stock: 15 },
      { id: 'p5', name_ar: 'سلسلة فضة', name_en: 'Silver necklace', desc_ar: 'فضة 925، طول 45 سم.', desc_en: '925 silver, 45 cm.', price: 650, cat: 'accessories', emoji: '📿', stock: 6 },
      { id: 'p6', name_ar: 'إسورة خرز', name_en: 'Beaded bracelet', desc_ar: 'مصنوعة يدوي، مقاس مرن.', desc_en: 'Handmade, one size.', price: 220, cat: 'accessories', emoji: '🧵', stock: 18 },
      { id: 'p7', name_ar: 'بوكس هدية', name_en: 'Gift box', desc_ar: 'علبة مع كارت وشريطة.', desc_en: 'Box with card and ribbon.', price: 150, cat: 'gifts', emoji: '🎁', stock: 30 },
      { id: 'p8', name_ar: 'طقم عطر وشمعة', name_en: 'Perfume and candle set', desc_ar: 'عطر 30 مل + شمعة صغيرة.', desc_en: '30 ml perfume plus a small candle.', price: 700, cat: 'gifts', emoji: '🎀', stock: 5 }
    ],
    orders: []
  };

  function seedOrders() {
    var now = Date.now();
    return [
      {
        id: 'o1', code: 'DK-4H7Q', ts: now - 1000 * 60 * 90,
        items: [{ pid: 'p1', name_ar: 'عطر عود ومِسك', name_en: 'Oud and musk perfume', price: 480, qty: 1 },
                { pid: 'p3', name_ar: 'شمعة فانيليا', name_en: 'Vanilla candle', price: 180, qty: 2 }],
        subtotal: 840, delivery: 0, total: 840,
        name: 'منة الله حسن', phone: '01001122334', address: 'المعادي، شارع 9، عمارة 12، الدور 3', note: 'بعد الساعة 6',
        status: 'preparing'
      },
      {
        id: 'o2', code: 'DK-9T2W', ts: now - 1000 * 60 * 25,
        items: [{ pid: 'p7', name_ar: 'بوكس هدية', name_en: 'Gift box', price: 150, qty: 1 }],
        subtotal: 150, delivery: 40, total: 190,
        name: 'أحمد فؤاد', phone: '01233445566', address: 'مدينة نصر، عباس العقاد، برج 4، الدور 7', note: '',
        status: 'new'
      }
    ];
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.products && d.categories && d.orders) return d;
      }
    } catch (e) { /* ignore */ }
    var fresh = JSON.parse(JSON.stringify(DEFAULT));
    fresh.orders = seedOrders();
    try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch (e) {}
    return fresh;
  }

  var state = load();
  var ui = {
    mode: 'shop', step: 'shop', cat: 'all', query: '',
    cart: {}, done: null, errors: {}, ownerFilter: 'all', cartOpen: false
  };

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- cart maths ---------- */
  function cartLines() {
    var out = [];
    Object.keys(ui.cart).forEach(function (pid) {
      var qty = ui.cart[pid];
      var p = productById(pid);
      if (p && qty > 0) out.push({ p: p, qty: qty });
    });
    return out;
  }
  function cartCount() {
    var n = 0;
    Object.keys(ui.cart).forEach(function (pid) { n += ui.cart[pid]; });
    return n;
  }
  function totals() {
    var sub = 0;
    cartLines().forEach(function (l) { sub += l.p.price * l.qty; });
    var fee = sub === 0 ? 0 : (sub >= state.store.freeOver ? 0 : state.store.delivery);
    return { sub: sub, fee: fee, total: sub + fee };
  }

  /* ---------- shop ---------- */
  function visibleProducts() {
    var q = ui.query.trim().toLowerCase();
    return state.products.filter(function (p) {
      if (ui.cat !== 'all' && p.cat !== ui.cat) return false;
      if (!q) return true;
      return (p.name_ar + ' ' + p.name_en + ' ' + p.desc_ar + ' ' + p.desc_en).toLowerCase().indexOf(q) !== -1;
    });
  }

  function productCard(p) {
    var out = p.stock <= 0;
    var inCart = ui.cart[p.id] || 0;
    return '<article class="product' + (out ? ' is-out' : '') + '">' +
      '<div class="thumb">' + esc(p.emoji || '🛍️') + '<span class="ph">placeholder</span></div>' +
      '<div class="body">' +
        '<div class="name">' + esc(pName(p)) + '</div>' +
        '<div class="desc">' + esc(pDesc(p)) + '</div>' +
        '<div class="row"><span class="price">' + esc(money(p.price)) + '</span><span class="cat">' + esc(catName(p.cat)) + '</span></div>' +
        '<button class="btn btn-primary btn-sm btn-block" type="button" data-action="add" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' +
          (out ? esc(t('shop.out')) : (inCart ? esc(t('shop.added')) + ' (' + inCart + ')' : esc(t('shop.add'))) ) +
        '</button>' +
      '</div></article>';
  }

  function productsHtml() {
    var list = visibleProducts();
    if (!list.length) return '<div class="card"><div class="empty">' + esc(t('shop.empty')) + '</div></div>';
    return '<div class="products">' + list.map(productCard).join('') + '</div>';
  }

  function chipsHtml() {
    return state.categories.map(function (c) {
      return '<button class="chip" type="button" data-action="cat" data-cat="' + esc(c.id) + '" aria-pressed="' + (ui.cat === c.id) + '">' +
        esc(state.lang === 'ar' ? c.ar : c.en) + '</button>';
    }).join('');
  }

  function renderShop() {
    var h = '';
    h += '<div class="hero"><h1>' + esc(state.lang === 'ar' ? state.store.name_ar : state.store.name_en) + '</h1><p>' + esc(t('shop.sub')) + '</p></div>';
    h += '<div class="toolbar">' +
      '<div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>' +
      '<input id="q" type="search" placeholder="' + esc(t('shop.search')) + '" value="' + esc(ui.query) + '" aria-label="' + esc(t('shop.search')) + '"></div>' +
      '<div class="chips" id="chips">' + chipsHtml() + '</div></div>';
    h += '<div id="products">' + productsHtml() + '</div>';
    return h;
  }

  /* ---------- checkout ---------- */
  function renderCheckout() {
    var tt = totals(), lines = cartLines();
    var h = '<div class="hero"><h1>' + esc(t('checkout.title')) + '</h1><p>' + esc(t('cart.items')) + ': ' + cartCount() + '</p></div>';
    h += '<div class="two-col"><div class="card card-pad">';
    h += '<form id="orderForm" novalidate>';
    h += '<div class="field"><label for="cName">' + esc(t('checkout.name')) + '</label>' +
      '<input class="input' + (ui.errors.name ? ' is-bad' : '') + '" id="cName" name="name" autocomplete="name" placeholder="' + esc(t('checkout.phName')) + '" value="' + esc(ui.form && ui.form.name || '') + '">' +
      (ui.errors.name ? '<div class="err">' + esc(t('checkout.errName')) + '</div>' : '') + '</div>';
    h += '<div class="field"><label for="cPhone">' + esc(t('checkout.phone')) + '</label>' +
      '<input class="input' + (ui.errors.phone ? ' is-bad' : '') + '" id="cPhone" name="phone" inputmode="tel" autocomplete="tel" placeholder="' + esc(t('checkout.phPhone')) + '" value="' + esc(ui.form && ui.form.phone || '') + '">' +
      (ui.errors.phone ? '<div class="err">' + esc(t('checkout.errPhone')) + '</div>' : '') + '</div>';
    h += '<div class="field"><label for="cAddr">' + esc(t('checkout.address')) + '</label>' +
      '<textarea class="input' + (ui.errors.address ? ' is-bad' : '') + '" id="cAddr" name="address" placeholder="' + esc(t('checkout.phAddress')) + '">' + esc(ui.form && ui.form.address || '') + '</textarea>' +
      (ui.errors.address ? '<div class="err">' + esc(t('checkout.errAddress')) + '</div>' : '') + '</div>';
    h += '<div class="field"><label for="cNote">' + esc(t('checkout.note')) + '</label>' +
      '<input class="input" id="cNote" name="note" placeholder="' + esc(t('checkout.phNote')) + '" value="' + esc(ui.form && ui.form.note || '') + '"></div>';
    h += '<div class="actions" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost" type="button" data-action="back-cart">' + esc(t('checkout.back')) + '</button>' +
      '<button class="btn btn-primary" type="submit">' + esc(t('checkout.place')) + '</button></div>';
    h += '</form></div>';

    h += '<aside class="card card-pad order-sum"><div class="section-label">' + esc(t('cart.title')) + '</div>';
    lines.forEach(function (l) {
      h += '<div class="sum-row"><span>' + esc(pName(l.p)) + ' × ' + l.qty + '</span><span>' + esc(money(l.p.price * l.qty)) + '</span></div>';
    });
    h += '<div class="sum-row"><span>' + esc(t('cart.subtotal')) + '</span><span>' + esc(money(tt.sub)) + '</span></div>';
    h += '<div class="sum-row"><span>' + esc(t('cart.delivery')) + '</span><span>' + (tt.fee ? esc(money(tt.fee)) : esc(t('cart.free'))) + '</span></div>';
    h += '<div class="sum-row total"><span>' + esc(t('cart.total')) + '</span><span>' + esc(money(tt.total)) + '</span></div>';
    h += '</aside></div>';
    return h;
  }

  function renderDone() {
    var o = ui.done;
    var h = '<div class="card done-card">';
    h += '<div class="done-icon"><svg viewBox="0 0 24 24"><path d="m4 12.5 5 5L20 6.5"/></svg></div>';
    h += '<h2>' + esc(t('done.title')) + '</h2><p>' + esc(t('done.sub')) + '</p>';
    h += '<div class="code-box"><div class="k">' + esc(t('done.code')) + '</div><div class="v">' + esc(o.code) + '</div></div>';
    h += '<div style="text-align:start;margin-top:18px">';
    o.items.forEach(function (it) {
      var nm = state.lang === 'ar' ? it.name_ar : it.name_en;
      h += '<div class="sum-row"><span>' + esc(nm) + ' × ' + it.qty + '</span><span>' + esc(money(it.price * it.qty)) + '</span></div>';
    });
    h += '<div class="sum-row"><span>' + esc(t('cart.delivery')) + '</span><span>' + (o.delivery ? esc(money(o.delivery)) : esc(t('cart.free'))) + '</span></div>';
    h += '<div class="sum-row total"><span>' + esc(t('cart.total')) + '</span><span>' + esc(money(o.total)) + '</span></div>';
    h += '</div>';
    h += '<div style="display:flex;gap:10px;justify-content:center;margin-top:20px;flex-wrap:wrap">' +
      '<button class="btn btn-primary" type="button" data-action="new-order">' + esc(t('done.new')) + '</button>' +
      '<button class="btn" type="button" data-action="goto-owner">' + esc(t('done.owner')) + '</button></div>';
    h += '</div>';
    return h;
  }

  /* ---------- owner ---------- */
  function statusBadge(s) {
    var cls = s === 'new' ? 'new' : s === 'preparing' ? 'warn' : s === 'delivered' ? 'ok' : 'bad';
    return '<span class="badge ' + cls + '">' + esc(t('status.' + s)) + '</span>';
  }

  function renderOwner() {
    var all = state.orders.slice().sort(function (a, b) { return b.ts - a.ts; });
    var live = all.filter(function (o) { return o.status !== 'cancelled'; });
    var open = live.filter(function (o) { return o.status === 'new' || o.status === 'preparing'; });
    var revenue = live.reduce(function (s, o) { return s + o.total; }, 0);
    var list = ui.ownerFilter === 'all' ? all : all.filter(function (o) { return o.status === ui.ownerFilter; });

    var h = '<div class="hero"><h1>' + esc(t('owner.title')) + '</h1><p>' + esc(t('brand.tag')) + '</p></div>';
    h += '<div class="stats">' +
      '<div class="card stat"><div class="k">' + esc(t('owner.statOrders')) + '</div><div class="v">' + live.length + '</div></div>' +
      '<div class="card stat"><div class="k">' + esc(t('owner.statOpen')) + '</div><div class="v">' + open.length + '</div></div>' +
      '<div class="card stat"><div class="k">' + esc(t('owner.statRevenue')) + '</div><div class="v">' + esc(money(revenue)) + '</div></div>' +
      '</div>';

    h += '<div class="filters">';
    ['all', 'new', 'preparing', 'delivered', 'cancelled'].forEach(function (f) {
      var label = f === 'all' ? t('owner.all') : t('status.' + f);
      h += '<button class="chip" type="button" data-action="owner-filter" data-filter="' + f + '" aria-pressed="' + (ui.ownerFilter === f) + '">' + esc(label) + '</button>';
    });
    h += '</div>';

    h += '<div class="card">';
    if (!list.length) {
      h += '<div class="empty">' + esc(t('owner.empty')) + '</div>';
    } else {
      list.forEach(function (o) {
        h += '<div class="order">';
        h += '<div class="order-head"><div><span class="order-id">' + esc(o.code) + '</span> ' +
          '<span class="order-meta">· ' + esc(fmtDate(o.ts)) + '</span></div>' + statusBadge(o.status) + '</div>';
        h += '<div class="order-body"><div class="order-items">';
        o.items.forEach(function (it) {
          h += '<span>' + esc(state.lang === 'ar' ? it.name_ar : it.name_en) + ' × ' + it.qty + '</span>';
        });
        h += '</div><div class="order-total">' + esc(money(o.total)) + '</div></div>';
        h += '<div class="order-cust">' + esc(t('owner.customer')) + ': ' + esc(o.name) + ' · <a href="tel:' + esc(o.phone) + '">' + esc(o.phone) + '</a><br>' +
          esc(o.address) + (o.note ? '<br>' + esc(t('checkout.note')) + ': ' + esc(o.note) : '') + '</div>';
        h += '<div class="order-actions">';
        if (o.status === 'new') h += '<button class="btn btn-sm btn-ok" type="button" data-action="set-status" data-id="' + esc(o.id) + '" data-status="preparing">' + esc(t('action.prepare')) + '</button>';
        if (o.status === 'new' || o.status === 'preparing') {
          h += '<button class="btn btn-sm btn-ok" type="button" data-action="set-status" data-id="' + esc(o.id) + '" data-status="delivered">' + esc(t('action.deliver')) + '</button>';
          h += '<button class="btn btn-sm btn-danger" type="button" data-action="set-status" data-id="' + esc(o.id) + '" data-status="cancelled">' + esc(t('action.cancel')) + '</button>';
        }
        if (o.status === 'cancelled') h += '<button class="btn btn-sm" type="button" data-action="set-status" data-id="' + esc(o.id) + '" data-status="new">' + esc(t('action.restore')) + '</button>';
        h += '</div></div>';
      });
    }
    h += '</div>';

    h += '<div class="card card-pad" style="margin-top:18px"><div class="section-label">' + esc(t('owner.products')) + '</div><div class="svc-table">';
    state.products.forEach(function (p) {
      h += '<div class="svc-row"><span>' + esc(p.emoji) + ' ' + esc(pName(p)) + '</span><span class="m">' + esc(money(p.price)) + ' · ' + p.stock + '</span></div>';
    });
    h += '</div></div>';
    return h;
  }

  /* ---------- cart drawer ---------- */
  function renderCart() {
    var lines = cartLines(), tt = totals();
    var el = document.getElementById('drawer');
    var scrim = document.getElementById('scrim');
    el.hidden = !ui.cartOpen;
    scrim.hidden = !ui.cartOpen;
    if (!ui.cartOpen) return;
    var h = '<div class="drawer-head"><h2>' + esc(t('cart.title')) + '</h2>' +
      '<button class="close-btn" type="button" data-action="close-cart" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>';
    h += '<div class="drawer-body">';
    if (!lines.length) {
      h += '<div class="empty">' + esc(t('cart.empty')) + '</div>';
    } else {
      lines.forEach(function (l) {
        h += '<div class="citem"><div class="thumb">' + esc(l.p.emoji || '🛍️') + '</div>' +
          '<div><div class="n">' + esc(pName(l.p)) + '</div><div class="p">' + esc(money(l.p.price)) + '</div></div>' +
          '<div class="qty"><button type="button" data-action="dec" data-id="' + esc(l.p.id) + '" aria-label="-">−</button>' +
          '<span>' + l.qty + '</span>' +
          '<button type="button" data-action="inc" data-id="' + esc(l.p.id) + '" aria-label="+">+</button></div></div>';
      });
    }
    h += '</div>';
    h += '<div class="drawer-foot">';
    h += '<div class="sum-row"><span>' + esc(t('cart.subtotal')) + '</span><span>' + esc(money(tt.sub)) + '</span></div>';
    h += '<div class="sum-row"><span>' + esc(t('cart.delivery')) + '</span><span>' + (tt.fee ? esc(money(tt.fee)) : esc(t('cart.free'))) + '</span></div>';
    h += '<div class="sum-row total"><span>' + esc(t('cart.total')) + '</span><span>' + esc(money(tt.total)) + '</span></div>';
    h += '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button class="btn btn-primary" style="flex:1 1 auto" type="button" data-action="checkout"' + (lines.length ? '' : ' disabled') + '>' + esc(t('cart.checkout')) + '</button>' +
      '<button class="btn btn-ghost" style="flex:0 0 auto" type="button" data-action="close-cart">' + esc(t('cart.continue')) + '</button></div>';
    h += '</div>';
    el.innerHTML = h;
  }

  /* ---------- render ---------- */
  function render() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    var view = document.getElementById('view');
    if (ui.mode === 'owner') view.innerHTML = renderOwner();
    else if (ui.step === 'done') view.innerHTML = renderDone();
    else if (ui.step === 'checkout') view.innerHTML = renderCheckout();
    else view.innerHTML = renderShop();

    document.getElementById('brandName').textContent = t('brand.name');
    document.getElementById('brandTag').textContent = t('brand.tag');
    document.getElementById('langLabel').textContent = t('lang.toggle');
    document.getElementById('footNote').textContent = t('foot.note');
    document.getElementById('segShop').textContent = t('mode.shop');
    document.getElementById('segOwner').textContent = t('mode.owner');
    document.getElementById('segShop').setAttribute('aria-selected', String(ui.mode === 'shop'));
    document.getElementById('segOwner').setAttribute('aria-selected', String(ui.mode === 'owner'));
    var count = cartCount();
    var badge = document.getElementById('cartCount');
    badge.textContent = count;
    badge.hidden = count === 0;
    document.title = t('brand.name') + ' — ' + t('brand.tag');
    renderCart();
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  /* ---------- events ---------- */
  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'q') {
      ui.query = ev.target.value;
      var box = document.getElementById('products');
      if (box) box.innerHTML = productsHtml();
    }
  });

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var a = el.getAttribute('data-action');

    if (a === 'mode') {
      ev.preventDefault();
      ui.mode = el.getAttribute('data-mode') === 'owner' ? 'owner' : 'shop';
      ui.cartOpen = false;
      render();
      return;
    }

    if (a === 'lang') {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      save();
      render();
      return;
    }

    if (a === 'cat') {
      ui.cat = el.getAttribute('data-cat');
      var chips = document.getElementById('chips');
      if (chips) chips.innerHTML = chipsHtml();
      var box = document.getElementById('products');
      if (box) box.innerHTML = productsHtml();
      return;
    }

    if (a === 'add') {
      var id = el.getAttribute('data-id');
      var p = productById(id);
      if (!p || p.stock <= 0) return;
      ui.cart[id] = (ui.cart[id] || 0) + 1;
      if (ui.cart[id] > p.stock) ui.cart[id] = p.stock;
      render();
      toast(t('shop.added'));
      return;
    }

    if (a === 'inc' || a === 'dec') {
      var pid = el.getAttribute('data-id');
      var prod = productById(pid);
      var qty = (ui.cart[pid] || 0) + (a === 'inc' ? 1 : -1);
      if (prod && qty > prod.stock) qty = prod.stock;
      if (qty <= 0) delete ui.cart[pid]; else ui.cart[pid] = qty;
      render();
      return;
    }

    if (a === 'open-cart') { ui.cartOpen = true; renderCart(); return; }
    if (a === 'close-cart') { ui.cartOpen = false; renderCart(); return; }

    if (a === 'checkout') {
      if (!cartCount()) return;
      ui.step = 'checkout';
      ui.mode = 'shop';
      ui.cartOpen = false;
      ui.errors = {};
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (a === 'back-cart') { ui.step = 'shop'; ui.cartOpen = true; render(); return; }

    if (a === 'new-order') { ui.step = 'shop'; ui.done = null; ui.errors = {}; ui.form = null; render(); return; }

    if (a === 'goto-owner') { ui.mode = 'owner'; ui.step = 'shop'; ui.done = null; render(); return; }

    if (a === 'owner-filter') {
      ui.ownerFilter = el.getAttribute('data-filter');
      render();
      return;
    }

    if (a === 'set-status') {
      var oid = el.getAttribute('data-id'), st = el.getAttribute('data-status');
      state.orders.forEach(function (o) { if (o.id === oid) o.status = st; });
      save();
      render();
      toast(t('toast.saved'));
      return;
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (!form || form.id !== 'orderForm') return;
    ev.preventDefault();
    var name = form.querySelector('[name="name"]').value.trim();
    var phoneRaw = form.querySelector('[name="phone"]').value.trim();
    var address = form.querySelector('[name="address"]').value.trim();
    var note = form.querySelector('[name="note"]').value.trim();
    var digits = phoneRaw.replace(/[^\d]/g, '');
    ui.form = { name: name, phone: phoneRaw, address: address, note: note };
    ui.errors = {};
    if (name.length < 2) ui.errors.name = true;
    if (digits.length < 8 || digits.length > 15) ui.errors.phone = true;
    if (address.length < 6) ui.errors.address = true;
    if (ui.errors.name || ui.errors.phone || ui.errors.address) { render(); return; }

    var lines = cartLines(), tt = totals();
    var code = 'DK-' + (function () {
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
      for (var i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
      return out;
    })();
    var order = {
      id: 'o' + Date.now().toString(36), code: code, ts: Date.now(),
      items: lines.map(function (l) {
        return { pid: l.p.id, name_ar: l.p.name_ar, name_en: l.p.name_en, price: l.p.price, qty: l.qty };
      }),
      subtotal: tt.sub, delivery: tt.fee, total: tt.total,
      name: name, phone: phoneRaw, address: address, note: note,
      status: 'new'
    };
    state.orders.push(order);
    lines.forEach(function (l) {
      var p = productById(l.p.id);
      if (p) p.stock = Math.max(0, p.stock - l.qty);
    });
    ui.cart = {};
    ui.form = null;
    ui.done = order;
    ui.step = 'done';
    save();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  render();
})();
