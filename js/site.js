/* Landing NexCube — conteúdo editável pelo /editar (catálogo + textos).
   Lê do Supabase só o que está marcado como visível (chave pública/anon, somente leitura).
   Se o banco não responder, o HTML original continua na tela. */
(function () {
  const C = window.NC_CONFIG;
  if (!C) return;
  const API = C.supabaseUrl + "/rest/v1/";
  const H = { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey };
  const CACHE = "nc-site-v1";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeImg = (u) => (/^https:\/\/[^\s"<>]+$/.test(u || "") ? u : "");
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const waNum = (s) => { let d = digits(s); if (d && d.length <= 11) d = "55" + d; return d; };

  let T = {};          // textos editados (vazio = usa o texto original do HTML)
  let CATS = [], ITEMS = [];
  let current = "all";

  const wa = () => waNum(T.whatsapp) || window.NEXCUBE_WHATSAPP;
  const waLink = (msg) => "https://wa.me/" + wa() + "?text=" + encodeURIComponent(msg);

  /* ---------- textos ---------- */
  function applyTexts() {
    document.querySelectorAll("[data-k]").forEach((el) => {
      const k = el.dataset.k;
      if (!el.dataset.orig) el.dataset.orig = el.textContent;
      const v = (T[k] || "").trim();
      el.textContent = v || el.dataset.orig;
    });
    document.querySelectorAll("[data-list]").forEach((el) => {
      const v = (T[el.dataset.list] || "").split(/\n|,/).map((s) => s.trim()).filter(Boolean);
      if (!el.dataset.orig) el.dataset.orig = el.innerHTML;
      if (!v.length) { el.innerHTML = el.dataset.orig; return; }
      if (el.dataset.list === "chips") el.innerHTML = v.map((s) => `<span class="chip">${esc(s)}</span>`).join("");
      else el.innerHTML = v.concat(v).map((s) => `<span>${esc(s)}</span>`).join("");
    });
    const soc = document.querySelector("[data-socials]");
    if (soc && T.socials) {
      const NAMES = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", youtube: "YouTube", pinterest: "Pinterest", linkedin: "LinkedIn", site: "Site" };
      const links = T.socials === "none" ? [] : T.socials.split("\n").map((l) => {
        const i = l.indexOf("|"), t = l.slice(0, i), v = l.slice(i + 1);
        if (!NAMES[t]) return "";
        if (t === "instagram" || t === "tiktok") {
          if (!/^[A-Za-z0-9._]{1,30}$/.test(v)) return "";
          const href = t === "instagram" ? "https://www.instagram.com/" + v + "/" : "https://www.tiktok.com/@" + v;
          return `<a href="${esc(href)}" target="_blank" rel="noopener">${NAMES[t]} @${esc(v)}</a>`;
        }
        if (!/^https:\/\/[^\s"<>]+$/.test(v)) return "";
        return `<a href="${esc(v)}" target="_blank" rel="noopener">${NAMES[t]}</a>`;
      }).filter(Boolean);
      soc.innerHTML = links.join('<span class="sep">·</span>');
    }
    if (T.whatsapp && waNum(T.whatsapp)) window.NEXCUBE_WHATSAPP = waNum(T.whatsapp);
    document.querySelectorAll(".js-wa").forEach((a) => (a.href = waLink(a.dataset.msg || "Olá NexCube!")));
  }

  /* ---------- catálogo ---------- */
  const catOf = (id) => CATS.find((c) => c.id === id) || {};
  const itemsOf = (id) => ITEMS.filter((i) => i.category_id === id);

  function itemCard(it) {
    const cat = catOf(it.category_id), img = safeImg(it.image_url);
    return `<button type="button" class="cat item ${img ? "" : "ico"}" data-item="${esc(it.id)}" aria-label="${esc(it.name)}: ver detalhes">
      ${img ? `<img src="${esc(img)}" alt="${esc(it.name)}" loading="lazy">` : `<span class="glyph">${esc(cat.emoji || "🧊")}</span>`}
      ${it.badge || cat.badge ? `<span class="tag">${esc(it.badge || cat.badge)}</span>` : ""}
      <div class="in"><h3>${esc(it.name)}</h3>${it.description ? `<p>${esc(it.description)}</p>` : ""}
        <span class="more">${it.price_text ? `<b>${esc(it.price_text)}</b> · ` : ""}Ver e pedir →</span></div>
    </button>`;
  }
  function catCard(cat) {
    return `<a class="cat ico" href="${esc(waLink((T.wa_cat_msg || "Olá NexCube! Vi no site e quero saber mais sobre:") + " " + cat.name))}" target="_blank" rel="noopener">
      <span class="glyph">${esc(cat.emoji || "🧊")}</span>
      ${cat.badge ? `<span class="tag">${esc(cat.badge)}</span>` : ""}
      <div class="in"><h3>${esc(cat.name)}</h3>${cat.description ? `<p>${esc(cat.description)}</p>` : ""}<span class="more">Pedir no WhatsApp →</span></div>
    </a>`;
  }

  function renderCatalog() {
    const grid = document.getElementById("catalogo"), tabs = document.getElementById("ctabs");
    if (!grid || !CATS.length) return;
    if (current !== "all" && !CATS.find((c) => c.id === current)) current = "all";
    const n2 = (n) => (n ? String(n).padStart(2, "0") : "");
    const prevInk = tabs.querySelector(".ink");
    tabs.innerHTML = `<button type="button" data-cat="all" class="${current === "all" ? "on" : ""}">Todos<sup>${n2(ITEMS.length)}</sup></button>` +
      CATS.map((c) => `<button type="button" data-cat="${esc(c.id)}" class="${current === c.id ? "on" : ""}">${esc(c.name)}<sup>${n2(itemsOf(c.id).length)}</sup></button>`).join("") +
      `<span class="ink" aria-hidden="true"></span>`;
    tabs.setAttribute("role", "tablist");
    tabs.querySelectorAll("button").forEach((b) => { b.setAttribute("role", "tab"); b.setAttribute("aria-selected", b.classList.contains("on")); });
    const ink = tabs.querySelector(".ink"), on = tabs.querySelector("button.on");
    const place = () => { if (on && on.offsetWidth) { ink.style.width = on.offsetWidth + "px"; ink.style.transform = `translateX(${on.offsetLeft}px)`; } };
    if (prevInk && prevInk.style.width) { ink.style.transition = "none"; ink.style.width = prevInk.style.width; ink.style.transform = prevInk.style.transform; void ink.offsetWidth; ink.style.transition = ""; }
    requestAnimationFrame(place);
    if (!tabs.dataset.rs) { tabs.dataset.rs = 1; addEventListener("resize", () => { const o = tabs.querySelector("button.on"), k = tabs.querySelector(".ink"); if (o && k) { k.style.width = o.offsetWidth + "px"; k.style.transform = `translateX(${o.offsetLeft}px)`; } }); if (document.fonts) document.fonts.ready.then(() => dispatchEvent(new Event("resize"))); }
    if (on && on.scrollIntoView && tabs.dataset.clicked) on.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    tabs.hidden = false;
    const list = current === "all" ? CATS : CATS.filter((c) => c.id === current);
    let html = "";
    list.forEach((c) => { const its = itemsOf(c.id); html += its.length ? its.map(itemCard).join("") : catCard(c); });
    grid.classList.add("dyn");
    grid.innerHTML = html;
    tabs.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => { current = b.dataset.cat; tabs.dataset.clicked = 1; renderCatalog(); }));
    grid.querySelectorAll("[data-item]").forEach((b) => (b.onclick = () => openItem(b.dataset.item)));
    grid.querySelectorAll(".cat").forEach((c, i) => { c.style.animationDelay = Math.min(i, 8) * 60 + "ms"; });
    if (matchMedia("(hover:hover)").matches) grid.querySelectorAll(".cat").forEach((c) => {
      c.addEventListener("mousemove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; });
      c.addEventListener("mouseleave", () => (c.style.transform = ""));
    });
  }

  /* ---------- detalhe do item + WhatsApp com a foto ---------- */
  function openItem(id) {
    /* navega pelas peças que estão na tela (aba atual), na mesma ordem do catálogo */
    const list = [...document.querySelectorAll("#catalogo [data-item]")].map((el) => el.dataset.item);
    let idx = Math.max(0, list.indexOf(id));
    const many = list.length > 1;
    const box = document.createElement("div");
    box.className = "lb"; box.setAttribute("data-lenis-prevent", "");
    box.innerHTML = `<div class="lb-card" role="dialog" aria-modal="true"><button type="button" class="lb-x" aria-label="Fechar">✕</button><div class="lb-body"></div></div>
      ${many ? `<button type="button" class="lb-nav prev" aria-label="Peça anterior">‹</button><button type="button" class="lb-nav next" aria-label="Próxima peça">›</button>` : ""}`;
    const body = box.querySelector(".lb-body"), card = box.querySelector(".lb-card");
    let full = null;
    const draw = () => {
      const it = ITEMS.find((x) => x.id === list[idx]) || ITEMS.find((x) => x.id === id);
      const cat = catOf(it.category_id), img = safeImg(it.image_url);
      const msg = (T.wa_item_msg || "Olá NexCube! Vi no site e tenho interesse neste item:") +
        `\n\n*${it.name}*` + (cat.name ? ` (${cat.name})` : "") + (it.price_text ? `\n${it.price_text}` : "") + (img ? `\nFoto: ${img}` : "");
      card.setAttribute("aria-label", it.name);
      body.innerHTML = `
      <div class="lb-img">${img ? `<img src="${esc(img)}" alt="${esc(it.name)}"><span class="lb-zoom">🔍 Toque na foto para ampliar</span>` : `<span class="glyph">${esc(cat.emoji || "🧊")}</span>`}
        ${many ? `<span class="lb-count">${idx + 1} / ${list.length}</span>` : ""}</div>
      <div class="lb-info">
        ${cat.name ? `<span class="eyebrow">${esc(cat.name)}</span>` : ""}
        <h3>${esc(it.name)}</h3>
        ${it.description ? `<p>${esc(it.description)}</p>` : ""}
        ${it.price_text ? `<p class="lb-price">${esc(it.price_text)}</p>` : ""}
        <a class="btn btn-p" target="_blank" rel="noopener" href="${esc(waLink(msg))}">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11.8 11.8 0 0 0 1.7 17.6L0 24l6.6-1.7A11.8 11.8 0 0 0 20.5 3.5Zm-8.6 18.1c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.9 1 1-3.8-.2-.4a9.8 9.8 0 1 1 8.5 4.8Z"/></svg>
          Quero este no WhatsApp</a>
        ${many ? `<div class="lb-steps"><button type="button" data-step="-1">‹ Anterior</button><button type="button" data-step="1">Próxima ›</button></div>` : ""}
        <small>Todas as peças podem ser personalizadas em cor, tamanho e nome.</small>
      </div>`;
      const pic = body.querySelector(".lb-img img");
      if (pic) pic.onclick = () => openFull(img, it.name);
      body.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => step(+b.dataset.step)));
      if (full) { if (img) full.querySelector("img").src = img; else { full.remove(); full = null; } }
      const nxt = ITEMS.find((x) => x.id === list[(idx + 1) % list.length]);
      if (nxt && safeImg(nxt.image_url)) new Image().src = safeImg(nxt.image_url);
    };
    const step = (d) => { if (!many) return; idx = (idx + d + list.length) % list.length; card.scrollTop = 0; draw(); };
    const openFull = (img, name) => {
      full = document.createElement("div");
      full.className = "lb-full"; full.setAttribute("data-lenis-prevent", "");
      full.innerHTML = `<img src="${esc(img)}" alt="${esc(name)}"><span>Toque para voltar</span>
        ${many ? `<button type="button" class="lb-nav prev" aria-label="Peça anterior">‹</button><button type="button" class="lb-nav next" aria-label="Próxima peça">›</button>` : ""}`;
      full.onclick = (e) => { const n = e.target.closest(".lb-nav"); if (n) { step(n.classList.contains("next") ? 1 : -1); return; } full.remove(); full = null; };
      swipe(full);
      box.appendChild(full);
    };
    /* deslizar o dedo para os lados no celular */
    function swipe(el) {
      let x0 = null, y0 = 0;
      el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener("touchend", (e) => {
        if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.stopPropagation(); step(dx < 0 ? 1 : -1); }
      });
    }
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; };
    const onKey = (e) => {
      if (e.key === "ArrowRight") return step(1);
      if (e.key === "ArrowLeft") return step(-1);
      if (e.key !== "Escape") return;
      if (full) { full.remove(); full = null; } else close();
    };
    box.addEventListener("click", (e) => {
      if (e.target === box) return close();
      const n = e.target.closest(".lb > .lb-nav"); if (n) step(n.classList.contains("next") ? 1 : -1);
    });
    box.querySelector(".lb-x").onclick = close;
    swipe(body);
    draw();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    document.body.appendChild(box);
    box.querySelector(".lb-info .btn").focus({ preventScroll: true });
  }

  /* ---------- carregar ---------- */
  function use(d) {
    T = {}; (d.texts || []).forEach((r) => (T[r.key] = r.value));
    CATS = d.cats || []; ITEMS = (d.items || []).filter((i) => CATS.some((c) => c.id === i.category_id));
    applyTexts(); renderCatalog();
  }
  try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c) use(c); } catch (e) {}

  const get = (q) => fetch(API + q, { headers: H }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  Promise.all([
    get("nc_site_texts?select=key,value"),
    get("nc_site_categories?select=id,name,badge,description,emoji,sort_order&is_visible=eq.true&order=sort_order,created_at"),
    get("nc_site_items?select=id,category_id,name,description,badge,price_text,image_url,sort_order&is_visible=eq.true&order=sort_order,created_at")
  ]).then(([texts, cats, items]) => {
    const d = { texts, cats, items };
    try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) {}
    use(d);
  }).catch((e) => console.warn("Catálogo indisponível, mantendo conteúdo padrão.", e));
})();
