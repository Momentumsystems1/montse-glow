(function () {
  "use strict";

  // Commercial presentation: no network requests, no accounts, no real bookings or payments.
  var products = {
    serum: { name: "Sérum Luminosidad Vitamina C", category: "Facial", type: "LUMINOSIDAD", price: 39, size: "30 ml", image: "/assets/product-gold.jpg", description: "Una propuesta de cuidado iluminador para tu ritual diario. La idoneidad se determina con una valoración profesional." },
    crema: { name: "Crema Hidratante Hialurónica", category: "Facial", type: "HIDRATACIÓN", price: 34, size: "50 ml", image: "/assets/product-cream.jpg", description: "Cuidado de confort e hidratación como parte de una rutina personalizada de cosmética." },
    antimanchas: { name: "Crema Despigmentante Anti-manchas", category: "Facial", type: "TONO", price: 42, size: "50 ml", image: "/assets/product-rose.jpg", description: "Una propuesta cosmética para el cuidado del tono. La evaluación de manchas requiere criterio profesional." },
    limpiador: { name: "Gel Limpiador Suave", category: "Facial", type: "LIMPIEZA", price: 22, size: "150 ml", image: "/assets/product-aqua.jpg", description: "Un primer paso de limpieza suave dentro del ritual diario de cuidado." },
    ojos: { name: "Contorno de Ojos Péptidos", category: "Facial", type: "MIRADA", price: 29, size: "15 ml", image: "/assets/product-blue.jpg", description: "Cuidado cosmético de la delicada zona del contorno de ojos, según necesidades individuales." },
    aceite: { name: "Aceite Corporal Reafirmante", category: "Corporal", type: "RITUAL CORPORAL", price: 31, size: "100 ml", image: "/assets/product-green.jpg", description: "Un ritual de cuidado corporal con una experiencia sensorial de aplicación." }
  };
  var services = {
    valoracion: { name: "Valoración inicial de la piel", shortName: "Valoración de piel", duration: 30, price: "Precio a confirmar" },
    facial: { name: "Higiene facial profunda", shortName: "Higiene facial", duration: 60, price: "45 €" },
    hidratacion: { name: "Facial hidratación intensa", shortName: "Hidratación intensa", duration: 45, price: "40 €" },
    manchas: { name: "Tratamiento antimanchas", shortName: "Tratamiento antimanchas", duration: 75, price: "65 €" }
  };
  var validScreens = new Set(["welcome", "onboarding", "choice", "centro", "cita", "pendiente", "panel", "confirmacion", "tienda", "producto", "bolsa", "piel"]);
  var dates = [];
  var state = {
    screen: "welcome",
    tour: 0,
    service: "valoracion",
    day: null,
    time: "12:00",
    proposal: null,
    status: "empty",
    product: "serum",
    cart: {},
    skinNeed: null,
    filter: "Todo"
  };
  var toastTimer;

  function el(id) { return document.getElementById(id); }
  function htmlEscape(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function money(n) { return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n); }
  function shortDate(date) {
    return new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short" }).format(date);
  }
  function initialDates() {
    var now = new Date();
    now.setHours(12, 0, 0, 0);
    dates = [];
    for (var i = 1; dates.length < 4 && i < 13; i++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      if (day.getDay() === 0 || day.getDay() === 6) continue;
      dates.push({ id: String(day.getFullYear()) + "-" + String(day.getMonth() + 1).padStart(2, "0") + "-" + String(day.getDate()).padStart(2, "0"), label: shortDate(day) });
    }
    state.day = dates[0].id;
  }
  function renderDates() {
    el("date-options").innerHTML = dates.map(function (d) {
      return '<button class="pill' + (state.day === d.id ? ' selected' : '') + '" data-date="' + d.id + '" aria-pressed="' + (state.day === d.id) + '">' + htmlEscape(d.label) + '</button>';
    }).join("");
  }
  function proposalText() {
    var s = services[state.service] || services.valoracion;
    var d = dates.find(function (item) { return item.id === state.day; });
    return s.name + " · " + (d ? d.label : "Próximo día") + " · " + state.time;
  }
  function renderBooking() {
    document.querySelectorAll("[data-service]").forEach(function (b) {
      var yes = b.getAttribute("data-service") === state.service;
      b.classList.toggle("selected", yes);
      b.setAttribute("aria-pressed", String(yes));
    });
    document.querySelectorAll("[data-time]").forEach(function (b) {
      var yes = b.getAttribute("data-time") === state.time;
      b.classList.toggle("selected", yes);
      b.setAttribute("aria-pressed", String(yes));
    });
    renderDates();
    el("proposal-line").textContent = proposalText();
  }
  function renderProposal() {
    var label = state.proposal || proposalText();
    el("pending-line").textContent = label;
    el("review-line").textContent = label;
    el("confirm-line").textContent = label;
  }
  function renderApproval() {
    renderProposal();
    var approved = state.status === "approved";
    var rejected = state.status === "rejected";
    var confirmed = state.status === "confirmed";
    el("confirm-symbol").textContent = rejected ? "×" : "✓";
    el("confirm-symbol").classList.toggle("status-success", approved || confirmed);
    el("confirm-title").innerHTML = rejected ? "Montse ha propuesto <em>otra opción.</em>" : confirmed ? "La clienta ha <em>confirmado.</em>" : "Montse ha aprobado <em>tu propuesta.</em>";
    el("confirm-description").textContent = rejected
      ? "La agenda ofrece alternativas. La clienta puede escoger otra propuesta para que el centro vuelva a revisarla."
      : confirmed
        ? "En la aplicación real, la cita quedaría bloqueada solo después de la aprobación del centro y la confirmación de la clienta."
        : "La propuesta ha pasado la revisión humana. Ahora la clienta puede confirmar la cita.";
    el("confirm-status").textContent = rejected ? "Rechazada · se propone otro momento" : confirmed ? "Confirmada por ambas partes · demostración" : "Aprobada por el centro · pendiente de clienta";
    el("client-accept").hidden = confirmed;
    var btn = el("client-accept");
    var label = rejected ? "Elegir otra propuesta" : "Confirmar como clienta";
    btn.firstChild.textContent = label + " ";
  }
  function renderCart() {
    var keys = Object.keys(state.cart).filter(function (k) { return state.cart[k] > 0; });
    var count = keys.reduce(function (sum, k) { return sum + state.cart[k]; }, 0);
    var total = keys.reduce(function (sum, k) { return sum + state.cart[k] * products[k].price; }, 0);
    el("bag-counter").textContent = String(count);
    el("nav-cart").textContent = String(count);
    el("cart-total").textContent = money(total);
    if (!keys.length) {
      el("cart-items").innerHTML = '<p class="empty-note">Todavía no has añadido productos. Explora la colección para crear tu selección.</p>';
      return;
    }
    el("cart-items").innerHTML = keys.map(function (id) {
      var p = products[id], quantity = state.cart[id];
      return '<div class="cart-line"><img src="' + p.image + '" alt=""><div><strong>' + htmlEscape(p.name) + '</strong><small>' + htmlEscape(p.size) + ' · ' + quantity + ' ud. · ' + money(quantity * p.price) + '</small></div><button data-remove="' + id + '" aria-label="Quitar ' + htmlEscape(p.name) + '">Quitar</button></div>';
    }).join("");
  }
  function renderProduct() {
    var p = products[state.product];
    el("detail-image").src = p.image;
    el("detail-image").alt = "Imagen conceptual de " + p.name;
    el("detail-type").textContent = p.type + " · " + p.category.toUpperCase();
    el("detail-title").textContent = p.name;
    el("detail-desc").textContent = p.description;
    el("detail-price").textContent = money(p.price);
    el("detail-size").textContent = p.size;
    el("detail-add").setAttribute("data-add", state.product);
  }
  function renderFilters() {
    document.querySelectorAll("[data-filter]").forEach(function (b) {
      var active = b.getAttribute("data-filter") === state.filter;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll(".product-card").forEach(function (card) {
      card.hidden = state.filter !== "Todo" && card.getAttribute("data-category") !== state.filter;
    });
  }
  function renderSkin() {
    document.querySelectorAll("[data-need]").forEach(function (b) {
      var selected = b.getAttribute("data-need") === state.skinNeed;
      b.classList.toggle("selected", selected);
      b.setAttribute("aria-pressed", String(selected));
    });
    el("skin-selection").textContent = state.skinNeed
      ? "Te interesa: " + state.skinNeed + ". La valoración final la realizará Montse."
      : "Selecciona una necesidad para preparar tu primera visita.";
  }
  function renderTour() {
    document.querySelectorAll("[data-slide]").forEach(function (a) {
      a.hidden = Number(a.getAttribute("data-slide")) !== state.tour;
    });
    document.querySelectorAll("[data-dot]").forEach(function (d) {
      d.classList.toggle("on", Number(d.getAttribute("data-dot")) === state.tour);
    });
    el("tour-progress").style.width = ((state.tour + 1) / 3 * 100) + "%";
    el("step-label").textContent = "0" + (state.tour + 1) + " / 03 — TU EXPERIENCIA";
    el("tour-next").innerHTML = (state.tour === 2 ? "Elegir experiencia" : "Siguiente") + " <span>→</span>";
  }
  function toast(message) {
    var n = el("toast");
    clearTimeout(toastTimer);
    n.textContent = message;
    n.hidden = false;
    toastTimer = setTimeout(function () { n.hidden = true; }, 2800);
  }
  function show(screen, setHash) {
    if (!validScreens.has(screen)) screen = "welcome";
    clearTimeout(toastTimer);
    el("toast").hidden = true;
    if (screen === "onboarding" && state.screen !== "onboarding") state.tour = 0;
    state.screen = screen;
    document.querySelectorAll(".screen[data-screen]").forEach(function (s) {
      var active = s.getAttribute("data-screen") === screen;
      s.hidden = !active;
      s.classList.toggle("screen-active", active);
    });
    document.body.className = "screen-" + screen;
    if (screen === "onboarding") renderTour();
    if (screen === "cita") renderBooking();
    if (screen === "pendiente" || screen === "panel") renderProposal();
    if (screen === "confirmacion") renderApproval();
    if (screen === "producto") renderProduct();
    if (screen === "bolsa" || screen === "tienda") renderCart();
    if (screen === "tienda") renderFilters();
    if (screen === "piel") renderSkin();
    var mapped = screen === "producto" || screen === "bolsa" ? "tienda" : ["cita", "pendiente", "panel", "confirmacion"].includes(screen) ? "centro" : screen;
    document.querySelectorAll(".nav-item").forEach(function (btn) {
      var active = btn.getAttribute("data-go") === mapped;
      btn.classList.toggle("active", active);
      if (active) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
    });
    if (setHash && location.hash.slice(1) !== screen) location.hash = screen;
    window.scrollTo(0, 0);
  }
  function openProduct(id) {
    if (!products[id]) return;
    state.product = id;
    show("producto", true);
  }
  function addProduct(id) {
    if (!products[id]) return;
    state.cart[id] = Math.min(10, (state.cart[id] || 0) + 1);
    renderCart();
    toast(products[id].name + " añadido a tu selección");
  }
  function respond(action) {
    if (action === "tour-next") {
      if (state.tour < 2) { state.tour += 1; renderTour(); }
      else show("choice", true);
    } else if (action === "submit-booking") {
      state.proposal = proposalText();
      state.status = "pending";
      show("pendiente", true);
    } else if (action === "approve-booking" || action === "reject-booking") {
      state.status = action === "approve-booking" ? "approved" : "rejected";
      show("confirmacion", true);
    } else if (action === "client-confirm") {
      if (state.status === "rejected") {
        state.status = "empty";
        show("cita", true);
      } else {
        state.status = "confirmed";
        renderApproval();
        toast("Confirmación de demostración completada");
      }
    } else if (action === "cart-checkout") {
      if (!Object.keys(state.cart).some(function (k) { return state.cart[k] > 0; })) {
        toast("Elige primero un producto de la colección");
      } else {
        toast("Esta es una demostración: no se realiza ninguna compra ni cargo");
      }
    } else if (action === "skin-booking") {
      state.service = "valoracion";
      show("cita", true);
    }
  }
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("button");
    if (!btn) return;
    var a = btn.getAttribute("data-action"), g = btn.getAttribute("data-go"),
        book = btn.getAttribute("data-book"), id = btn.getAttribute("data-product"),
        add = btn.getAttribute("data-add"), remove = btn.getAttribute("data-remove"),
        date = btn.getAttribute("data-date"), time = btn.getAttribute("data-time"),
        service = btn.getAttribute("data-service"), filter = btn.getAttribute("data-filter"),
        need = btn.getAttribute("data-need");
    if (a) { respond(a); return; }
    if (g) { show(g, true); return; }
    if (book) { if (services[book]) state.service = book; show("cita", true); return; }
    if (id) { openProduct(id); return; }
    if (add) { addProduct(add); return; }
    if (remove) { delete state.cart[remove]; renderCart(); toast("Producto retirado de tu selección"); return; }
    if (date) { state.day = date; renderBooking(); return; }
    if (time) { state.time = time; renderBooking(); return; }
    if (service) { state.service = service; renderBooking(); return; }
    if (filter) { state.filter = filter; renderFilters(); return; }
    if (need) { state.skinNeed = state.skinNeed === need ? null : need; renderSkin(); }
  });
  window.addEventListener("hashchange", function () {
    var path = location.hash.slice(1);
    if (validScreens.has(path) && state.screen !== path) show(path, false);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (state.screen === "producto" || state.screen === "bolsa") show("tienda", true);
      else if (state.screen !== "welcome") show("choice", true);
    }
  });
  initialDates();
  renderCart();
  renderSkin();
  renderTour();
  show(validScreens.has(location.hash.slice(1)) ? location.hash.slice(1) : "welcome", false);
})();
