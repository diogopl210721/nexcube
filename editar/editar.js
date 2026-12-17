/* Editor do site institucional NexCube — /editar
   Catálogo (categorias + itens com foto) e textos da landing. Só superadministrador edita. */
(function () {
  const NC = window.NC, C = window.NC_CONFIG, e = NC.esc, ic = NC.icon;
  const root = NC.$("#root");
  const S = { me: null, cats: [], items: [], texts: {}, view: "inicio" };

  const VIEWS = [
    { id: "inicio", label: "Início", icon: "home" },
    { id: "catalogo", label: "Catálogo", icon: "catalog" },
    { id: "textos", label: "Textos do site", short: "Textos", icon: "edit" }
  ];
  const EMOJIS = ["🎄", "⛄", "🎅", "🦌", "✨", "⭐", "🔑", "✝️", "🙏", "🎁", "🎉", "🎂", "💍", "👶", "🏠", "🌸", "⚽", "🐾", "🧸", "🎮", "📲", "🏢", "💡", "🧊"];

  /* Textos editáveis da landing: chave → rótulo e texto original (o que aparece se ficar vazio) */
  const TEXTS = [
    { g: "Topo do site", ic: "home", f: [
      { k: "hero_eyebrow", l: "Frase pequena acima do título", d: "NexCube · Impressão 3D" },
      { k: "hero_l1", l: "Título — linha 1", d: "Imaginou?" },
      { k: "hero_l2", l: "Título — linha 2 (colorida)", d: "A gente" },
      { k: "hero_l3", l: "Título — linha 3 (colorida)", d: "imprime." },
      { k: "hero_lead", l: "Texto de apresentação", d: "Peças em 3D feitas sob medida: decoração, chaveiros, lembranças, brindes para empresas e tags inteligentes com NFC. Do arquivo à sua mão, camada por camada.", area: true },
      { k: "hero_cta", l: "Texto do botão principal", d: "Fazer minha encomenda" },
      { k: "chips", l: "Etiquetas abaixo do botão", d: "🎄 Natal, 🔑 Chaveiros, ✝️ Linha católica, 🎁 Brindes, 📲 Tags NFC", hint: "Separe por vírgula" },
      { k: "marquee", l: "Faixa que corre na tela", d: "Decoração de Natal, Chaveiros personalizados, Linha católica, Brindes para empresas, Tags NFC + QR Code, Lembrancinhas, Encomendas sob medida", hint: "Separe por vírgula", area: true }
    ] },
    { g: "Catálogo", ic: "catalog", f: [
      { k: "cat_eyebrow", l: "Frase pequena acima do título", d: "Catálogo" },
      { k: "cat_t1", l: "Título — linha 1", d: "Feito em 3D," },
      { k: "cat_t2", l: "Título — linha 2 (colorida)", d: "feito pra você." },
      { k: "cat_lead", l: "Texto ao lado do título", d: "Escolha uma linha e chame no WhatsApp. Todas as peças podem ser personalizadas em cor, tamanho e nome.", area: true }
    ] },
    { g: "Final da página", ic: "rocket", f: [
      { k: "final_t1", l: "Título — linha 1", d: "Bora tirar sua ideia" },
      { k: "final_t2", l: "Título — linha 2 (colorida)", d: "do papel para o 3D?" },
      { k: "final_lead", l: "Texto abaixo do título", d: "Mande uma mensagem agora e receba seu orçamento sem compromisso.", area: true }
    ] },
    { g: "WhatsApp e redes", ic: "whatsapp", f: [
      { k: "whatsapp", l: "WhatsApp que recebe os pedidos", d: "(41) 99623-9421", hint: "DDD + número", phone: true },
      { k: "wa_item_msg", l: "Mensagem quando o cliente pede um item", d: "Olá NexCube! Vi no site e tenho interesse neste item:", hint: "O nome do item e o link da foto entram logo depois", area: true },
      { k: "wa_cat_msg", l: "Mensagem quando a categoria não tem itens", d: "Olá NexCube! Vi no site e quero saber mais sobre:", hint: "O nome da categoria entra logo depois" },
    ], socials: true }
  ];

  /* Redes sociais do rodapé: guardadas em nc_site_texts.socials, uma por linha "tipo|valor" ("none" = nenhuma) */
  const NETS = [
    { id: "instagram", l: "Instagram", ask: "handle", ph: "nex.cube3d" },
    { id: "tiktok", l: "TikTok", ask: "handle", ph: "nex.cube3d" },
    { id: "facebook", l: "Facebook", ask: "url", ph: "facebook.com/suapagina" },
    { id: "youtube", l: "YouTube", ask: "url", ph: "youtube.com/@seucanal" },
    { id: "pinterest", l: "Pinterest", ask: "url", ph: "pinterest.com/seuperfil" },
    { id: "linkedin", l: "LinkedIn", ask: "url", ph: "linkedin.com/company/suaempresa" },
    { id: "site", l: "Outro site", ask: "url", ph: "www.seusite.com.br" }
  ];
  const parseSocials = () => {
    const raw = S.texts.socials;
    if (raw === undefined || raw === "") return [{ t: "instagram", v: S.texts.instagram || "nex.cube3d" }];
    if (raw === "none") return [];
    return raw.split("\n").map((l) => { const i = l.indexOf("|"); return { t: l.slice(0, i), v: l.slice(i + 1) }; }).filter((x) => NETS.some((n) => n.id === x.t));
  };

  /* ---------------- acesso ---------------- */
  async function boot() {
    const s = await NC.getProfile();
    if (!s) return NC.renderLogin(root, { title: "Editar o site", subtitle: "Editor do site", onDone: boot });
    if (!s.profile || s.profile.role !== "superadmin") {
      await NC.sb.auth.signOut();
      NC.toast("Esse telefone não tem permissão para editar o site.", "err");
      return NC.renderLogin(root, { title: "Editar o site", subtitle: "Editor do site", onDone: boot });
    }
    S.me = s;
    try { await load(); } catch (x) { return NC.err(x); }
    shell();
    addEventListener("hashchange", () => { const h = location.hash.replace("#", ""); if (h && h !== S.view) go(h); });
    go(location.hash.replace("#", "") || "inicio");
  }

  async function load() {
    const [c, i, t] = await Promise.all([
      NC.sb.from("nc_site_categories").select("*").order("sort_order").order("created_at"),
      NC.sb.from("nc_site_items").select("*").order("sort_order").order("created_at"),
      NC.sb.from("nc_site_texts").select("*")
    ]);
    if (c.error || i.error || t.error) throw c.error || i.error || t.error;
    S.cats = c.data; S.items = i.data; S.texts = {};
    t.data.forEach((r) => (S.texts[r.key] = r.value));
  }

  function shell() {
    root.innerHTML = `
    <div class="mtop"><button class="icon-btn" id="mOpen" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.2)" aria-label="Menu">${ic("menuBars")}</button>
      <b style="font-size:.95rem">Editar o site</b><img src="/assets/logo-cube.png" alt=""></div>
    <div class="app">
      <aside class="side" id="side">
        <div class="brand"><img src="/assets/logo-cube.png" alt=""><div><b>NEX<span>CUBE</span> 3D</b><small>EDITAR O SITE</small></div></div>
        ${VIEWS.map((v) => `<button class="nav-a" data-go="${v.id}">${ic(v.icon)} ${v.label}</button>`).join("")}
        <a class="nav-a" href="/#produtos" target="_blank" rel="noopener">${ic("eye")} Ver o site</a>
        <div class="spacer"></div>
        <button class="nav-a" id="chPin">${ic("lock")} Trocar meu PIN</button>
        <button class="nav-a" id="logout">${ic("logout")} Sair</button>
        <div class="who">${e(NC.fmtPhone(NC.userPhone(S.me.user)))}</div>
      </aside>
      <main class="main" id="view"></main>
    </div>
    <nav class="bnav">${VIEWS.map((v) => `<button data-go="${v.id}">${ic(v.icon, 22)}<span>${v.short || v.label}</span></button>`).join("")}
      <a class="bnav-a" href="/#produtos" target="_blank" rel="noopener">${ic("eye", 22)}<span>Ver site</span></a></nav>`;
    NC.$$("[data-go]").forEach((b) => (b.onclick = () => { go(b.dataset.go); NC.$("#side").classList.remove("open"); }));
    NC.$("#logout").onclick = async () => { await NC.sb.auth.signOut(); location.hash = ""; boot(); };
    NC.$("#chPin").onclick = () => NC.changePin(NC.userPhone(S.me.user));
    NC.$("#mOpen").onclick = (ev) => { ev.stopPropagation(); NC.$("#side").classList.toggle("open"); };
    document.addEventListener("click", (ev) => { const sd = NC.$("#side"); if (sd && sd.classList.contains("open") && !sd.contains(ev.target)) sd.classList.remove("open"); });
  }

  function go(id) {
    if (!VIEWS.find((v) => v.id === id)) id = "inicio";
    S.view = id; if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    NC.$$("[data-go]").forEach((b) => b.classList.toggle("on", b.dataset.go === id));
    window.scrollTo(0, 0);
    ({ inicio, catalogo, textos })[id](NC.$("#view"));
  }

  /* ---------------- INÍCIO ---------------- */
  function inicio(v) {
    const vis = S.items.filter((i) => i.is_visible).length;
    v.innerHTML = `
      <div class="hello"><h1>Olá! 👋 Aqui você muda o site da NexCube.</h1>
        <p>Tudo o que você salvar aqui aparece no site na hora. Não precisa publicar nada.</p>
        <div class="row"><button class="btn white" data-q="catalogo">${ic("catalog", 18)} Editar o catálogo</button>
          <a class="btn" href="/#produtos" target="_blank" rel="noopener">${ic("eye", 18)} Ver o site</a></div></div>
      <div class="cards">
        <div class="kpi click" data-q="catalogo"><span>${ic("catalog", 16)} Categorias</span><b>${S.cats.length}</b><small>${S.cats.filter((c) => c.is_visible).length} aparecendo no site</small></div>
        <div class="kpi click" data-q="catalogo"><span>${ic("tag", 16)} Itens com foto</span><b>${S.items.length}</b><small>${vis} aparecendo no site</small></div>
        <div class="kpi click" data-q="textos"><span>${ic("edit", 16)} Textos alterados</span><b>${Object.values(S.texts).filter((x) => x && x.trim()).length}</b><small>de ${TEXTS.reduce((n, g) => n + g.f.length, 0)} possíveis</small></div>
      </div>
      <div class="split">
        <div class="card"><h3>Como funciona o catálogo</h3>
          <div class="how">
            <div><span><b>Categorias</b> são as abas do site (ex.: Coleção de Natal, Kits, Chaveiros).</span></div>
            <div><span>Dentro de cada categoria você coloca os <b>itens</b>: foto, nome e uma frase curta.</span></div>
            <div><span>O visitante toca no item, vê a foto grande e o botão <b>“Quero este no WhatsApp”</b>.</span></div>
            <div><span>Você recebe no WhatsApp o <b>nome do item e o link da foto</b> que a pessoa escolheu.</span></div>
          </div></div>
        <div class="card"><h3>Dicas</h3>
          <div class="stack small">
            <p>📸 Fotos em pé (retrato) e com fundo limpo ficam mais bonitas. Pode tirar direto pelo celular.</p>
            <p>👁️ Quer tirar um item do site sem apagar? Desligue a chavinha <b>“aparece no site”</b>.</p>
            <p>↕️ Use as setas para mudar a ordem. O primeiro aparece antes.</p>
            <p>🗂️ Categoria sem itens aparece como um cartão que chama no WhatsApp.</p>
          </div></div>
      </div>`;
    NC.$$("[data-q]", v).forEach((b) => (b.onclick = () => go(b.dataset.q)));
  }

  /* ---------------- CATÁLOGO ---------------- */
  const sorted = (arr) => arr.slice().sort((a, b) => a.sort_order - b.sort_order || String(a.created_at).localeCompare(String(b.created_at)));
  const itemsOf = (cid) => sorted(S.items.filter((i) => i.category_id === cid));

  function catalogo(v) {
    const cats = sorted(S.cats);
    v.innerHTML = `
      <div class="topbar"><div><h1>Catálogo</h1><p class="muted">Categorias (abas do site) e os itens com foto de cada uma.</p></div>
        <div class="row"><button class="btn primary" id="newCat">${ic("plus", 18)} Nova categoria</button></div></div>
      ${cats.length ? cats.map((c, ci) => {
        const its = itemsOf(c.id);
        return `<div class="card ed-cat ${c.is_visible ? "" : "off"}">
          <div class="ed-cat-h">
            <div class="emo">${e(c.emoji || "🧊")}</div>
            <div class="t"><b>${e(c.name)}</b><small>${its.length} ${its.length === 1 ? "item" : "itens"}${c.badge ? " · selo “" + e(c.badge) + "”" : ""}${c.is_visible ? "" : " · escondida do site"}</small></div>
            <div class="ed-acts">
              <button class="icon-btn" data-cup="${c.id}" ${ci === 0 ? "disabled" : ""} aria-label="Subir categoria" title="Subir">${ic("up", 18)}</button>
              <button class="icon-btn" data-cdown="${c.id}" ${ci === cats.length - 1 ? "disabled" : ""} aria-label="Descer categoria" title="Descer">${ic("down", 18)}</button>
              <label class="switch" title="${c.is_visible ? "Aparece no site" : "Escondida"}"><input type="checkbox" data-ctog="${c.id}" ${c.is_visible ? "checked" : ""} aria-label="Aparece no site"><span></span></label>
              <button class="icon-btn" data-cedit="${c.id}" aria-label="Editar categoria" title="Editar">${ic("edit", 18)}</button>
              <button class="icon-btn danger" data-cdel="${c.id}" aria-label="Excluir categoria" title="Excluir">${ic("trash", 18)}</button>
            </div>
          </div>
          <div class="ed-items">
            ${its.map((it, ii) => `<div class="ed-item ${it.is_visible ? "" : "off"}">
              <div class="ph" data-iedit="${it.id}" style="${it.image_url ? `background-image:url('${e(it.image_url)}')` : ""}">${it.image_url ? "" : e(c.emoji || "🧊")}${it.is_visible ? "" : `<span class="badge hid">Escondido</span>`}</div>
              <div class="nm">${e(it.name)}</div>
              <label class="vis"><span class="switch"><input type="checkbox" data-itog="${it.id}" ${it.is_visible ? "checked" : ""}><span></span></span> No site</label>
              <div class="ed-acts">
                <button class="icon-btn" data-iup="${it.id}" ${ii === 0 ? "disabled" : ""} aria-label="Mover para antes" title="Antes">${ic("up", 16)}</button>
                <button class="icon-btn" data-idown="${it.id}" ${ii === its.length - 1 ? "disabled" : ""} aria-label="Mover para depois" title="Depois">${ic("down", 16)}</button>
                <button class="icon-btn" data-iedit="${it.id}" aria-label="Editar item" title="Editar">${ic("edit", 16)}</button>
                <button class="icon-btn danger" data-idel="${it.id}" aria-label="Excluir item" title="Excluir">${ic("trash", 16)}</button>
              </div></div>`).join("")}
            <button class="ed-add" data-iadd="${c.id}">${ic("plus", 26)}<span>Adicionar item</span></button>
          </div></div>`;
      }).join("") : `<div class="card"><div class="empty">${ic("catalog", 34)}Nenhuma categoria ainda.<br>Comece criando uma, por exemplo <b>Coleção de Natal</b>.</div></div>`}`;

    NC.$("#newCat", v).onclick = () => catForm(null);
    const on = (attr, fn) => NC.$$(`[data-${attr}]`, v).forEach((b) => b.addEventListener(b.type === "checkbox" ? "change" : "click", () => fn(b.dataset[attr], b)));
    on("cedit", (id) => catForm(S.cats.find((c) => c.id === id)));
    on("cdel", delCat);
    on("ctog", (id, b) => toggle("nc_site_categories", S.cats, id, b));
    on("cup", (id) => move("nc_site_categories", sorted(S.cats), id, -1));
    on("cdown", (id) => move("nc_site_categories", sorted(S.cats), id, 1));
    on("iadd", (cid) => itemForm(null, cid));
    on("iedit", (id) => itemForm(S.items.find((i) => i.id === id)));
    on("idel", delItem);
    on("itog", (id, b) => toggle("nc_site_items", S.items, id, b));
    on("iup", (id) => { const it = S.items.find((i) => i.id === id); move("nc_site_items", itemsOf(it.category_id), id, -1); });
    on("idown", (id) => { const it = S.items.find((i) => i.id === id); move("nc_site_items", itemsOf(it.category_id), id, 1); });
  }
  const redraw = () => go(S.view);

  async function toggle(table, list, id, box) {
    const r = list.find((x) => x.id === id);
    const { error } = await NC.sb.from(table).update({ is_visible: box.checked }).eq("id", id);
    if (error) { box.checked = !box.checked; return NC.err(error); }
    r.is_visible = box.checked;
    NC.toast(box.checked ? "Agora aparece no site." : "Escondido do site (não foi apagado).");
    redraw();
  }

  async function move(table, list, id, dir) {
    const i = list.findIndex((x) => x.id === id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((x, k) => (x.sort_order = k));
    redraw();
    const res = await Promise.all(list.map((x) => NC.sb.from(table).update({ sort_order: x.sort_order }).eq("id", x.id)));
    const bad = res.find((r) => r.error); if (bad) NC.err(bad.error);
  }

  /* ----- categoria ----- */
  function catForm(c) {
    const isNew = !c; c = c || { name: "", badge: "", description: "", emoji: "🎄", is_visible: true };
    NC.modal({
      title: isNew ? "Nova categoria" : "Editar categoria",
      body: `<form class="stack" id="fCat" onsubmit="return false">
        <label>Nome da categoria<input name="name" maxlength="60" required value="${e(c.name)}" placeholder="Ex.: Coleção de Natal"></label>
        <label>Ícone <small>Aparece na aba e quando a categoria não tem foto</small>
          <div class="emojis">${EMOJIS.map((x) => `<button type="button" data-emo="${x}" class="${x === c.emoji ? "on" : ""}">${x}</button>`).join("")}</div>
          <input name="emoji" maxlength="8" value="${e(c.emoji || "")}" placeholder="Ou cole outro emoji aqui" style="max-width:220px"></label>
        <label>Selo <small>(opcional) Etiqueta no canto da foto, ex.: “Coleção 2026”, “Novidade”</small><input name="badge" maxlength="30" value="${e(c.badge || "")}"></label>
        <label>Descrição curta <small>(opcional) Aparece quando a categoria ainda não tem itens</small><textarea name="description" maxlength="220" style="min-height:70px">${e(c.description || "")}</textarea></label>
        <label class="row" style="display:flex;gap:.6rem;align-items:center"><span class="switch"><input type="checkbox" name="vis" ${c.is_visible ? "checked" : ""}><span></span></span> Aparece no site</label>
      </form>`,
      onOpen: (w) => {
        const f = NC.$("#fCat", w);
        NC.$$("[data-emo]", w).forEach((b) => (b.onclick = () => { f.emoji.value = b.dataset.emo; NC.$$("[data-emo]", w).forEach((x) => x.classList.toggle("on", x === b)); }));
      },
      actions: [{ label: "Cancelar", cls: "ghost" }, { label: isNew ? "Criar categoria" : "Salvar", cls: "primary", onClick: async (w) => {
        const f = NC.$("#fCat", w);
        const row = { name: f.name.value.trim(), emoji: f.emoji.value.trim() || null, badge: f.badge.value.trim() || null, description: f.description.value.trim() || null, is_visible: f.vis.checked };
        if (!row.name) { NC.toast("Dê um nome para a categoria.", "err"); return false; }
        if (isNew) row.sort_order = S.cats.length ? Math.max(...S.cats.map((x) => x.sort_order)) + 1 : 0;
        const q = isNew ? NC.sb.from("nc_site_categories").insert(row).select().single() : NC.sb.from("nc_site_categories").update(row).eq("id", c.id).select().single();
        const { data, error } = await q;
        if (error) { NC.err(error); return false; }
        if (isNew) S.cats.push(data); else Object.assign(c, data);
        NC.toast(isNew ? "Categoria criada! Agora adicione os itens." : "Categoria salva."); redraw();
      } }]
    });
  }

  async function delCat(id) {
    const c = S.cats.find((x) => x.id === id), its = itemsOf(id);
    const msg = its.length ? `A categoria "${c.name}" e os ${its.length} itens dentro dela serão apagados. Se quiser só tirar do site, use a chavinha. Apagar mesmo?` : `Apagar a categoria "${c.name}"?`;
    if (!(await NC.confirm("Apagar categoria", msg, "Apagar"))) return;
    const { error } = await NC.sb.from("nc_site_categories").delete().eq("id", id);
    if (error) return NC.err(error);
    its.forEach((i) => removePhoto(i.image_url));
    S.cats = S.cats.filter((x) => x.id !== id); S.items = S.items.filter((x) => x.category_id !== id);
    NC.toast("Categoria apagada."); redraw();
  }

  /* ----- item ----- */
  function itemForm(it, catId) {
    const isNew = !it;
    it = it || { name: "", description: "", badge: "", price_text: "", image_url: null, is_visible: true, category_id: catId };
    let file = null;
    const cat = S.cats.find((c) => c.id === it.category_id) || {};
    NC.modal({
      title: isNew ? "Novo item" : "Editar item",
      body: `<form class="stack" id="fIt" onsubmit="return false">
        <div class="ph-pick">
          <div class="pv" id="pv" style="${it.image_url ? `background-image:url('${e(it.image_url)}')` : ""}">${it.image_url ? "" : "📷"}</div>
          <div class="stack" style="gap:.5rem">
            <b>Foto do item</b>
            <span class="muted small">Tire uma foto ou escolha da galeria. A gente ajusta o tamanho sozinho.</span>
            <label class="btn primary" style="display:inline-flex;width:max-content">${ic("plus", 18)} ${it.image_url ? "Trocar foto" : "Escolher foto"}<input type="file" name="photo" accept="image/*"></label>
          </div>
        </div>
        <label>Nome do item<input name="name" maxlength="80" required value="${e(it.name)}" placeholder="Ex.: Anjo luminária"></label>
        <label>Categoria<select name="cat">${sorted(S.cats).map((c) => `<option value="${c.id}" ${c.id === it.category_id ? "selected" : ""}>${e((c.emoji ? c.emoji + " " : "") + c.name)}</option>`).join("")}</select></label>
        <label>Frase curta <small>(opcional) Ex.: “Vazado, vira luminária com luz dentro”</small><textarea name="description" maxlength="300" style="min-height:70px">${e(it.description || "")}</textarea></label>
        <div class="grid2">
          <label>Selo <small>(opcional) Ex.: “Novidade”</small><input name="badge" maxlength="30" value="${e(it.badge || "")}" placeholder="${e(cat.badge || "")}"></label>
          <label>Preço <small>(opcional) Ex.: “A partir de R$ 49”</small><input name="price" maxlength="40" value="${e(it.price_text || "")}"></label>
        </div>
        <label class="row" style="display:flex;gap:.6rem;align-items:center"><span class="switch"><input type="checkbox" name="vis" ${it.is_visible ? "checked" : ""}><span></span></span> Aparece no site</label>
      </form>`,
      onOpen: (w) => {
        const f = NC.$("#fIt", w);
        f.photo.onchange = async () => {
          const fl = f.photo.files[0]; if (!fl) return;
          if (!/^image\//.test(fl.type)) return NC.toast("Escolha um arquivo de imagem (foto).", "err");
          try { file = await shrink(fl); } catch (x) { file = null; return NC.toast("Não consegui abrir essa foto. Tente outra (JPG ou PNG).", "err"); }
          const pv = NC.$("#pv", w); pv.style.backgroundImage = `url('${URL.createObjectURL(file)}')`; pv.textContent = "";
        };
      },
      actions: [{ label: "Cancelar", cls: "ghost" }, { label: isNew ? "Adicionar item" : "Salvar", cls: "primary", onClick: async (w, btn) => {
        const f = NC.$("#fIt", w);
        const row = { name: f.name.value.trim(), category_id: f.cat.value, description: f.description.value.trim() || null, badge: f.badge.value.trim() || null, price_text: f.price.value.trim() || null, is_visible: f.vis.checked };
        if (!row.name) { NC.toast("Dê um nome para o item.", "err"); return false; }
        if (isNew && !file && !(await NC.confirm("Item sem foto", "Esse item vai aparecer sem foto, só com o ícone da categoria. Continuar?", "Continuar", false))) return false;
        const old = it.image_url;
        btn.textContent = "Salvando…";
        if (file) {
          try { row.image_url = await upload(file); } catch (x) { btn.textContent = "Salvar"; NC.err(x); return false; }
        }
        if (isNew || row.category_id !== it.category_id) {
          const same = S.items.filter((x) => x.category_id === row.category_id && x.id !== it.id);
          row.sort_order = same.length ? Math.max(...same.map((x) => x.sort_order)) + 1 : 0;
        }
        const q = isNew ? NC.sb.from("nc_site_items").insert(row).select().single() : NC.sb.from("nc_site_items").update(row).eq("id", it.id).select().single();
        const { data, error } = await q;
        if (error) { btn.textContent = "Salvar"; if (row.image_url) removePhoto(row.image_url); NC.err(error); return false; }
        if (file && old && old !== data.image_url) removePhoto(old);
        if (isNew) S.items.push(data); else Object.assign(it, data);
        NC.toast(isNew ? "Item adicionado! Já está no site." : "Item salvo."); redraw();
      } }]
    });
  }

  async function delItem(id) {
    const it = S.items.find((x) => x.id === id);
    if (!(await NC.confirm("Apagar item", `Apagar "${it.name}"? Se quiser só tirar do site, use a chavinha.`, "Apagar"))) return;
    const { error } = await NC.sb.from("nc_site_items").delete().eq("id", id);
    if (error) return NC.err(error);
    removePhoto(it.image_url);
    S.items = S.items.filter((x) => x.id !== id);
    NC.toast("Item apagado."); redraw();
  }

  /* ----- fotos: reduz no navegador e envia para o Storage (pasta site/) ----- */
  function shrink(fileIn, max = 1600) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(fileIn);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
        const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        const tryQ = (q) => cv.toBlob((b) => { if (!b) return rej(new Error("img")); if (b.size > 1.9 * 1024 * 1024 && q > 0.5) return tryQ(q - 0.1); res(b); }, "image/jpeg", q);
        tryQ(0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
      img.src = url;
    });
  }
  async function upload(blob) {
    const path = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await NC.sb.storage.from(C.bucket).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
    if (error) throw error;
    return NC.fileUrl(path);
  }
  function removePhoto(url) {
    const pre = NC.fileUrl("site/");
    if (url && url.startsWith(pre)) NC.sb.storage.from(C.bucket).remove([url.slice(NC.fileUrl("").length)]).then(() => {}, () => {});
  }

  /* ---------------- TEXTOS ---------------- */
  function textos(v) {
    const val = (k) => S.texts[k] || "";
    v.innerHTML = `
      <div class="topbar"><div><h1>Textos do site</h1><p class="muted">Deixe um campo vazio para usar o texto original. Depois clique em <b>Salvar textos</b>.</p></div>
        <div class="row"><a class="btn sm" href="/" target="_blank" rel="noopener">${ic("eye", 16)} Ver o site</a></div></div>
      <form id="fTx">
        ${TEXTS.map((g) => `<div class="card tx-group"><h3>${ic(g.ic, 18)} ${e(g.g)}</h3><div class="stack">
          ${g.f.map((x) => `<label>${e(x.l)}${x.hint ? ` <small>${e(x.hint)}</small>` : ""}
            ${x.area ? `<textarea name="${x.k}" maxlength="600" placeholder="${e(x.d)}" style="min-height:70px">${e(val(x.k))}</textarea>`
              : `<input name="${x.k}" maxlength="${x.phone ? 20 : 200}" ${x.phone ? 'type="tel" inputmode="tel"' : ""} placeholder="${e(x.d)}" value="${e(x.phone && val(x.k) ? NC.fmtPhone(val(x.k)) : val(x.k))}">`}
            <span class="tx-orig">Original: “${e(x.d)}”${val(x.k) ? `<button type="button" data-reset="${x.k}">voltar ao original</button>` : ""}</span></label>`).join("")}
        </div>${g.socials ? `<div class="stack" style="margin-top:1rem"><div><b style="font-size:.86rem">Redes sociais no rodapé do site</b><br><small class="muted">Só aparecem no site as redes que estiverem nesta lista.</small></div>
          <div class="stack" id="socList" style="gap:.5rem"></div>
          <button type="button" class="btn" id="socAdd" style="width:max-content">${ic("plus", 18)} Adicionar rede social</button></div>` : ""}</div>`).join("")}
        <div class="savebar"><button class="btn primary" id="saveTx">${ic("check", 18)} Salvar textos</button></div>
      </form>`;
    const f = NC.$("#fTx", v);
    if (f.whatsapp) NC.maskPhone(f.whatsapp);
    let socs = parseSocials();
    const drawSoc = () => {
      const box = NC.$("#socList", v);
      box.innerHTML = socs.length ? socs.map((x, i) => { const n = NETS.find((k) => k.id === x.t) || NETS[0]; return `<div class="row" style="flex-wrap:nowrap">
        <select data-st="${i}" style="max-width:150px" aria-label="Rede social">${NETS.map((k) => `<option value="${k.id}" ${k.id === x.t ? "selected" : ""}>${k.l}</option>`).join("")}</select>
        <input data-sv="${i}" value="${e(x.v)}" placeholder="${e(n.ask === "handle" ? "@" + n.ph : n.ph)}" aria-label="Endereço">
        <button type="button" class="icon-btn danger" data-sd="${i}" aria-label="Remover" title="Remover">${ic("trash", 16)}</button></div>`; }).join("")
        : `<p class="muted small">Nenhuma rede social. O rodapé fica sem links de redes.</p>`;
      NC.$$("[data-st]", box).forEach((el) => (el.onchange = () => { socs[el.dataset.st].t = el.value; drawSoc(); }));
      NC.$$("[data-sv]", box).forEach((el) => (el.oninput = () => (socs[el.dataset.sv].v = el.value)));
      NC.$$("[data-sd]", box).forEach((el) => (el.onclick = () => { socs.splice(+el.dataset.sd, 1); drawSoc(); }));
    };
    drawSoc();
    NC.$("#socAdd", v).onclick = () => { socs.push({ t: socs.some((x) => x.t === "instagram") ? "facebook" : "instagram", v: "" }); drawSoc(); const ins = NC.$$("[data-sv]", v); ins[ins.length - 1].focus(); };
    NC.$$("[data-reset]", v).forEach((b) => (b.onclick = () => { f[b.dataset.reset].value = ""; b.remove(); NC.toast("Campo limpo. Clique em Salvar textos para confirmar."); }));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const rows = [];
      for (const g of TEXTS) for (const x of g.f) {
        let value = f[x.k].value.trim();
        if (x.phone && value) {
          const d = NC.phoneDigits(value);
          if (!NC.validPhone(d)) return NC.toast("WhatsApp inválido. Use DDD + número.", "err");
          value = d;
        }
        if ((S.texts[x.k] || "") !== value) rows.push({ key: x.k, value });
      }
      const lines = [];
      for (const x of socs) {
        const n = NETS.find((k) => k.id === x.t); let val = (x.v || "").trim();
        if (!val) continue;
        if (n.ask === "handle") {
          val = val.replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com)\/@?/i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
          if (!/^[A-Za-z0-9._]{1,30}$/.test(val)) return NC.toast(`${n.l} inválido. Coloque só o @ (ex.: ${n.ph}).`, "err");
        } else {
          const u = NC.normalizeUrl(val);
          if (!u || !/^https:/.test(u)) return NC.toast(`Endereço do ${n.l} inválido.`, "err");
          val = u;
        }
        lines.push(n.id + "|" + val);
      }
      const socVal = lines.length ? lines.join("\n") : "none";
      if (socVal.length > 600) return NC.toast("Redes sociais demais. Tire uma ou use endereços mais curtos.", "err");
      const curSoc = S.texts.socials === undefined || S.texts.socials === "" ? null : S.texts.socials;
      if (socVal !== curSoc && !(curSoc === null && socVal === "instagram|" + (S.texts.instagram || "nex.cube3d"))) rows.push({ key: "socials", value: socVal });
      if (!rows.length) return NC.toast("Nada mudou.");
      const btn = NC.$("#saveTx", v); btn.disabled = true;
      const { error } = await NC.sb.from("nc_site_texts").upsert(rows, { onConflict: "key" });
      btn.disabled = false;
      if (error) return NC.err(error);
      rows.forEach((r) => (S.texts[r.key] = r.value));
      NC.toast("Textos salvos! Já estão no site."); textos(v);
    };
  }

  boot();
})();
