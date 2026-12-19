/* =====================================================
   CONFIG — edite aqui seus dados de contato e links
   ===================================================== */
const CONFIG = {
  WHATSAPP_NUMERO: "5571983629890",   // DDI + DDD + número, só dígitos
  WHATSAPP_MENSAGEM: "Olá, Dario! Vi seu site e quero conversar sobre um projeto.",
  EMAIL_CONTATO: "dariomartfeld2004@gmail.com",
  INSTAGRAM_URL: "https://www.instagram.com/dariomartfeld/",
  GITHUB_URL: "https://github.com/dariomartfeld",
  DEMO_VEICULOS_URL: "#",             // link da demo de veículos, quando existir
  DEMO_IMOVEIS_URL: "#"               // link da demo de imóveis, quando existir
};

/* ---------- Links configuráveis (data-link="...") ---------- */
const LINKS = {
  "wa": "https://wa.me/" + CONFIG.WHATSAPP_NUMERO + "?text=" + encodeURIComponent(CONFIG.WHATSAPP_MENSAGEM),
  "email": "mailto:" + CONFIG.EMAIL_CONTATO,
  "ig": CONFIG.INSTAGRAM_URL,
  "gh": CONFIG.GITHUB_URL,
  "demo-veiculos": CONFIG.DEMO_VEICULOS_URL,
  "demo-imoveis": CONFIG.DEMO_IMOVEIS_URL
};
document.querySelectorAll("[data-link]").forEach(function (el) {
  const url = LINKS[el.dataset.link];
  if (url) {
    el.setAttribute("href", url);
    if (url.indexOf("http") === 0) {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  }
});

/* ---------- E-mail: além de abrir o app de e-mail, copia o endereço ----------
   (quem usa Gmail no navegador muitas vezes não tem app de e-mail configurado,
   e aí o link "mailto:" não faz nada; copiando, o clique sempre tem resultado) */
function copiarAntigo(texto) {
  /* método mais antigo, para navegadores sem a API de área de transferência */
  const ta = document.createElement("textarea");
  ta.value = texto;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
  return ok;
}
function copiarTexto(texto) {
  /* 1º: método clássico, que copia na hora, ainda dentro do clique */
  if (copiarAntigo(texto)) { return Promise.resolve(true); }
  /* 2º: API moderna, com limite de 1s para nunca ficar sem resposta */
  if (!(navigator.clipboard && window.isSecureContext)) { return Promise.resolve(false); }
  const tentativa = navigator.clipboard.writeText(texto).then(
    function () { return true; },
    function () { return false; }
  );
  const limite = new Promise(function (r) { setTimeout(function () { r(false); }, 1000); });
  return Promise.race([tentativa, limite]);
}
document.querySelectorAll('[data-link="email"]').forEach(function (el) {
  const textoOriginal = el.textContent;
  let timerEmail = 0;
  el.addEventListener("click", function (e) {
    /* copia ANTES de abrir o app de e-mail: se o Windows abrir uma janela,
       a página perde o foco e o navegador bloqueia a cópia */
    e.preventDefault();
    copiarTexto(CONFIG.EMAIL_CONTATO).then(function (ok) {
      /* se não deu para copiar, mostra o endereço para a pessoa ver/selecionar */
      el.textContent = ok ? "E-mail copiado ✓" : CONFIG.EMAIL_CONTATO;
      clearTimeout(timerEmail);
      timerEmail = setTimeout(function () { el.textContent = textoOriginal; }, ok ? 2500 : 8000);
      window.location.href = "mailto:" + CONFIG.EMAIL_CONTATO;
    });
  });
});

/* ---------- Tema claro/escuro (com transição circular) ---------- */
const root = document.documentElement;
const reduzirMov = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const themeBtn = document.getElementById("themeBtn");
function aplicarTema(novo) {
  root.setAttribute("data-theme", novo);
  try { localStorage.setItem("tema", novo); } catch (e) {}
}
themeBtn.addEventListener("click", function () {
  let novo = "light";
  if (root.getAttribute("data-theme") === "light") { novo = "dark"; }
  /* sem suporte à View Transitions (ou movimento reduzido): troca direta */
  if (!document.startViewTransition || reduzirMov) { aplicarTema(novo); return; }
  /* o novo tema "abre" em círculo a partir do centro do botão */
  const r = themeBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const raio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const t = document.startViewTransition(function () { aplicarTema(novo); });
  t.ready.then(function () {
    root.animate(
      { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + raio + "px at " + x + "px " + y + "px)"] },
      { duration: 750, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(function () {});
});

/* ---------- Relógio de Salvador ---------- */
const fmtRelogio = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Bahia", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit"
});
const relogio = document.getElementById("clock");
function tick() { relogio.textContent = "SALVADOR " + fmtRelogio.format(new Date()) + " BRT"; }
tick();
setInterval(tick, 1000);

/* ---------- Menu em tela cheia ---------- */
const menu = document.getElementById("menu");
const menuBtn = document.getElementById("menuBtn");
function setMenu(aberto) {
  menu.classList.toggle("open", aberto);
  menu.setAttribute("aria-hidden", String(!aberto));
  menuBtn.setAttribute("aria-expanded", String(aberto));
  if (aberto) { menuBtn.textContent = "FECHAR ×"; } else { menuBtn.textContent = "MENU ="; }
  document.body.style.overflow = "";
  if (aberto) { document.body.style.overflow = "hidden"; }
}
menuBtn.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); } });

/* ---------- Revelar ao rolar (escalonado) ---------- */
const io = new IntersectionObserver(function (entradas) {
  entradas.forEach(function (en) {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(function (el) {
  /* atraso escalonado entre irmãos que se revelam juntos (0s, 0.09s, 0.18s...) */
  const irmaos = el.parentElement.querySelectorAll(":scope > .reveal");
  const pos = Array.prototype.indexOf.call(irmaos, el);
  el.style.setProperty("--d", (pos * 0.09) + "s");
  io.observe(el);
});

/* ---------- Luz suave que segue o cursor no site todo ---------- */
let luz = document.getElementById("luz");
if (!luz) {
  /* garante que a luz exista mesmo se o index.html não tiver o elemento */
  luz = document.createElement("div");
  luz.id = "luz";
  luz.className = "luz";
  luz.setAttribute("aria-hidden", "true");
  document.body.appendChild(luz);
}
/* Sem condições de ativação por media query: a luz liga assim que o site detecta
   um mouse (ou caneta) se movendo. Telas de toque (pointerType "touch") são ignoradas. */
const alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
let luzRodando = false, luzPrimeira = true;
function seguirLuz() {
  if (reduzirMov) {
    /* movimento reduzido: sem atraso, a luz fica colada no cursor */
    atual.x = alvo.x; atual.y = alvo.y;
  } else {
    /* easing: a luz persegue o cursor com um pequeno atraso (0.14 = mais rápido, 0.05 = mais lento) */
    atual.x += (alvo.x - atual.x) * 0.14;
    atual.y += (alvo.y - atual.y) * 0.14;
  }
  luz.style.transform = "translate3d(" + atual.x + "px," + atual.y + "px,0)";
  if (Math.abs(alvo.x - atual.x) > 0.5 || Math.abs(alvo.y - atual.y) > 0.5) {
    requestAnimationFrame(seguirLuz);
  } else {
    luzRodando = false;
  }
}
window.addEventListener("pointermove", function (e) {
  if (e.pointerType === "touch") { return; }
  alvo.x = e.clientX; alvo.y = e.clientY;
  if (luzPrimeira) {
    /* na primeira vez (ou ao voltar para a janela) a luz aparece direto no cursor */
    atual.x = alvo.x; atual.y = alvo.y;
    luzPrimeira = false;
    luz.classList.add("on");
  }
  if (!luzRodando) { luzRodando = true; requestAnimationFrame(seguirLuz); }
}, { passive: true });
/* mouse saiu da janela: a luz se apaga */
document.documentElement.addEventListener("mouseleave", function () {
  luz.classList.remove("on");
  luzPrimeira = true;
});

/* ---------- Luz que acompanha o mouse nos cards ---------- */
if (window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
}


const cabecalho = document.querySelector(".top");
const barra = document.getElementById("progress");
const heroTexto = document.querySelector(".hero-text");
function aoRolar() {
  const y = window.scrollY;
  /* cabeçalho com vidro fosco depois de rolar um pouco */
  if (y > 24) { cabecalho.classList.add("scrolled"); } else { cabecalho.classList.remove("scrolled"); }
  /* barra de progresso de leitura */
  const total = document.documentElement.scrollHeight - window.innerHeight;
  let p = 0;
  if (total > 0) { p = y / total; }
  if (p > 1) { p = 1; }
  barra.style.transform = "scaleX(" + p + ")";
  /* texto do hero sobe mais devagar e some ao rolar (parallax) */
  if (!reduzirMov) {
    let h = y / (window.innerHeight * 0.8);
    if (h < 0) { h = 0; }
    if (h > 1) { h = 1; }
    heroTexto.style.transform = "translateY(" + (h * 70) + "px)";
    heroTexto.style.opacity = String(1 - h);
  }
}
window.addEventListener("scroll", aoRolar, { passive: true });
window.addEventListener("resize", aoRolar);
aoRolar(); // roda uma vez no carregamento (caso a página recarregue já rolada)

/* =====================================================
   ESCULTURA CANVAS 2D — buraco negro em tons de cinza
   - Partículas finas (sem grade de pixels), paleta grafite -> branco
   - Poucas partículas azuis espalhadas como detalhe
   - Lente gravitacional (equação da lente pontual) + estrelas distorcidas
   ===================================================== */
(function () {
  const cv = document.getElementById("sculpt");
  const ctx = cv.getContext("2d");
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = window.matchMedia("(pointer: coarse)").matches;
  if (toque) { document.getElementById("hintTxt").textContent = "TOQUE PARA ESPALHAR"; }

  /* Medidas em múltiplos de S (S se ajusta ao tamanho do canvas) */
  const RAIO_FURO = 0.85;                  // horizonte de eventos
  const DISCO_INT = 1.6, DISCO_EXT = 4.6;  // bordas do disco de acreção
  const EINSTEIN = 0.25;                   // força da lente
  const ANEIS = 28;                        // anéis orbitais
  const FOCO = 18;                         // perspectiva
  const PROP_AZUL = 0.07;                  // fração de partículas azuis (0 = nenhuma)

  let W = 0, H = 0, S = 1, dpr = 1, pts = [], estrelas = [], visivel = true, T = 0, ultimo = 0, quadroN = 0;
  const mouse = { x: 0, y: 0, ativo: false };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  /* Paletas (apagado -> brilhante) */
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function criarLUT(cores) {
    const c = cores.map(hex), out = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 63) * (c.length - 1);
      const a = Math.floor(t);
      const b = Math.min(a + 1, c.length - 1);
      const f = t - a;
      const r = Math.round(c[a][0] + (c[b][0] - c[a][0]) * f);
      const g = Math.round(c[a][1] + (c[b][1] - c[a][1]) * f);
      const bl = Math.round(c[a][2] + (c[b][2] - c[a][2]) * f);
      out.push("rgb(" + r + "," + g + "," + bl + ")");
    }
    return out;
  }
  const CINZA_ESC = criarLUT(["#16171C", "#4B4E58", "#9A9EAA", "#E6E9F0", "#FFFFFF"]);
  const CINZA_CLA = criarLUT(["#D3D6DD", "#9296A2", "#555966", "#22242B", "#0A0B0E"]);
  const AZUL_ESC = criarLUT(["#0F1E5E", "#2E5BFF", "#B8D0FF"]);
  const AZUL_CLA = criarLUT(["#B9C8F7", "#2E5BFF", "#1633B8"]);

  /* Os pontos nascem no centro e se abrem em espiral até a órbita (entrada suave) */
  function criar(r, a, h, w, calor) {
    const azul = calor < 0.55 && Math.random() < PROP_AZUL;
    return { r: r * S, a: a, h: h, w: w, calor: calor, az: azul, j: (Math.random() - 0.5) * 0.2, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sh: 0 };
  }

  function montar() {
    let total = 7500, nEstrelas = 200;
    if (W < 700 * dpr) { total = 3200; nEstrelas = 90; }
    pts = []; estrelas = [];
    const raios = [], pesos = [];
    let soma = 0, k, j, rr;
    for (k = 0; k < ANEIS; k++) {
      rr = DISCO_INT + (DISCO_EXT - DISCO_INT) * Math.pow(k / (ANEIS - 1), 1.3);
      raios.push(rr);
      let pw = Math.pow(rr, 0.7) * (0.5 + Math.random());   // densidade variada entre anéis
      if (k === 15 || k === 16) { pw = 0; }                  // vão escuro no disco
      pesos.push(pw);
      soma += pw;
    }
    for (k = 0; k < ANEIS; k++) {
      const cnt = Math.round(total * 0.84 * pesos[k] / soma);
      const calor = Math.pow(1 - (raios[k] - DISCO_INT) / (DISCO_EXT - DISCO_INT), 0.8);
      const w = 0.012 * Math.pow(DISCO_INT / raios[k], 1.5);  // Kepler: mais rápido por dentro
      for (j = 0; j < cnt; j++) {
        const a = (j / cnt) * Math.PI * 2 + k * 1.7 + (Math.random() - 0.5) * 0.08;
        pts.push(criar(raios[k] + (Math.random() - 0.5) * 0.04, a, (Math.random() - 0.5) * 0.07 * S, w, calor));
      }
    }
    const poeira = Math.round(total * 0.16);
    for (j = 0; j < poeira; j++) {
      const f = Math.pow(Math.random(), 1.4);
      rr = DISCO_INT + (DISCO_EXT - DISCO_INT) * f;
      pts.push(criar(rr, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.1 * S, 0.012 * Math.pow(DISCO_INT / rr, 1.5), Math.pow(1 - f, 0.8)));
    }
    for (j = 0; j < nEstrelas; j++) {
      estrelas.push({ x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H, b: Math.random() });
    }
  }

  function redimensionar() {
    let limite = 2;
    if (window.innerWidth < 700) { limite = 1.5; }
    dpr = Math.min(window.devicePixelRatio || 1, limite);
    W = Math.round(cv.clientWidth * dpr);
    H = Math.round(cv.clientHeight * dpr);
    cv.width = W; cv.height = H;
    S = Math.min(W * 0.092, H * 0.23);
    montar();
  }

  /* Clique/toque: espalha os pontos; a mola traz de volta */
  function explodir() {
    if (reduzir) { return; }
    const forca = S * 0.16;
    pts.forEach(function (p) {
      const dx = p.x + (Math.random() - 0.5) * S, dy = p.y + (Math.random() - 0.5) * S, dz = p.z + (Math.random() - 0.5) * S;
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const v = forca * (0.4 + Math.random());
      p.vx += (dx / l) * v; p.vy += (dy / l) * v; p.vz += (dz / l) * v;
    });
  }

  function atualizarMouse(e) {
    const r = cv.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * dpr;
    mouse.y = (e.clientY - r.top) * dpr;
    mouse.ativo = true;
    tilt.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    tilt.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }
  cv.addEventListener("pointermove", atualizarMouse);
  const toqueIni = { x: 0, y: 0, t: 0 };
  function soltar() { mouse.ativo = false; tilt.tx = 0; tilt.ty = 0; }
  cv.addEventListener("pointerdown", function (e) {
    atualizarMouse(e);
    toqueIni.x = e.clientX; toqueIni.y = e.clientY; toqueIni.t = performance.now();
    if (e.pointerType === "mouse") { explodir(); }
  });
  cv.addEventListener("pointerup", function (e) {
    if (e.pointerType !== "mouse") {
      const moveu = Math.hypot(e.clientX - toqueIni.x, e.clientY - toqueIni.y);
      if (moveu < 10 && performance.now() - toqueIni.t < 400) { explodir(); } // só toque de verdade
      soltar();
    }
  });
  cv.addEventListener("pointerleave", soltar);
  cv.addEventListener("pointercancel", soltar);

  new IntersectionObserver(function (en) { visivel = en[0].isIntersecting; }).observe(cv);
  let larguraAnt = window.innerWidth, timerResize = 0;
  window.addEventListener("resize", function () {
    clearTimeout(timerResize);
    timerResize = setTimeout(function () {
      if (window.innerWidth !== larguraAnt) { larguraAnt = window.innerWidth; redimensionar(); }
    }, 200);
  });

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!visivel) { ultimo = 0; return; }
    let dt = 1;
    if (ultimo > 0) { dt = (agora - ultimo) / 16.667; }
    ultimo = agora;
    if (dt > 3) { dt = 3; }
    ctx.clearRect(0, 0, W, H);
    if (!reduzir) { T += dt; }
    const suav = 1 - Math.pow(0.94, dt), amort = Math.pow(0.88, dt);
    tilt.x += (tilt.tx - tilt.x) * suav;
    tilt.y += (tilt.ty - tilt.y) * suav;
    /* efeito de rolagem: o disco se inclina e o canvas some aos poucos */
    let prog = window.scrollY / (window.innerHeight * 0.9);
    if (prog < 0) { prog = 0; }
    if (prog > 1) { prog = 1; }
    cv.style.opacity = String(1 - prog * 0.85);

    const rx = Math.max(0.12, 0.30 + Math.sin(T * 0.004) * 0.03 + tilt.y * 0.12 + prog * 0.35);
    const rz = -0.12 + tilt.x * 0.3;
    const cosx = Math.cos(rx), sinx = Math.sin(rx), cosz = Math.cos(rz), sinz = Math.sin(rz);
    const cx = W * 0.5, cy = H * 0.5, F = S * FOCO, raioMouse = S * 1.1, E0 = EINSTEIN * S;
    let lutC = CINZA_ESC, lutA = AZUL_ESC, corFuro = "#000000", corEstrela = "#E6E9F0", corBorda = "rgba(255,255,255,0.10)";
    if (root.getAttribute("data-theme") === "light") {
      lutC = CINZA_CLA; lutA = AZUL_CLA; corFuro = "#05060C"; corEstrela = "#0B0D12"; corBorda = "rgba(11,13,18,0.16)";
    }

    /* 1) Estrelas de fundo (imagem principal + imagem refletida pela lente) */
    ctx.fillStyle = corEstrela;
    estrelas.forEach(function (e) {
      const bx = e.x + tilt.x * S * 0.12 * (0.4 + e.b), by = e.y + tilt.y * S * 0.08 * (0.4 + e.b);
      const b = Math.sqrt(bx * bx + by * by) || 0.001;
      const q = Math.sqrt(b * b + 4 * E0 * E0);
      const rp = 0.5 * (b + q), rs = 0.5 * (q - b);
      let al = 0.18 + 0.3 * e.b;
      if (!reduzir) { al = al * (0.7 + 0.3 * Math.sin(T * 0.03 + e.b * 40)); }
      const sz = Math.max(1, Math.round(dpr * (0.8 + e.b)));
      ctx.globalAlpha = al;
      ctx.fillRect(Math.round(cx + (bx / b) * rp), Math.round(cy + (by / b) * rp), sz, sz);
      if (rs > S * RAIO_FURO) { ctx.fillRect(Math.round(cx - (bx / b) * rs), Math.round(cy - (by / b) * rs), sz, sz); }
    });
    ctx.globalAlpha = 1;

    /* 2) Física dos pontos */
    pts.forEach(function (p) {
      const fase = p.a + p.w * T;
      const c = Math.cos(fase), s = Math.sin(fase);
      const x0 = p.r * c, z0 = p.r * s;
      const y1 = p.h * cosx - z0 * sinx;
      const alvoZ = p.h * sinx + z0 * cosx;
      const alvoX = x0 * cosz - y1 * sinz;
      const alvoY = x0 * sinz + y1 * cosz;
      const mola = 0.08 * dt;
      p.vx += (alvoX - p.x) * mola; p.vy += (alvoY - p.y) * mola; p.vz += (alvoZ - p.z) * mola;
      if (mouse.ativo) {
        const sc = F / (F + p.z);
        const dx = cx + p.x * sc - mouse.x, dy = cy + p.y * sc - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < raioMouse && dist > 0.1) {
          const f = (1 - dist / raioMouse) * S * 0.035 * dt;
          p.vx += (dx / dist) * f; p.vy += (dy / dist) * f;
        }
      }
      p.vx *= amort; p.vy *= amort; p.vz *= amort;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      /* brilho: quente perto do furo + lado que se aproxima (esquerda) mais claro */
      let sh = p.calor * 0.6 + Math.pow(0.5 - 0.5 * c, 1.3) * 0.45 + p.j;
      if (sh < 0) { sh = 0; }
      if (sh > 1) { sh = 1; }
      p.sh = sh;
    });

    quadroN += 1;
    if (quadroN % 2 === 0) { pts.sort(function (a, b) { return b.z - a.z; }); } // longe primeiro

    /* 3) Desenho. O furo entra na profundidade z = 0 */
    let furoFeito = false;
    function desenharFuro() {
      ctx.fillStyle = corFuro;
      ctx.beginPath();
      ctx.arc(cx, cy, S * RAIO_FURO, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = corBorda;
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      ctx.stroke();
      furoFeito = true;
    }
    pts.forEach(function (p) {
      if (!furoFeito && p.z <= 0) { desenharFuro(); }
      const sc = F / (F + p.z);
      const bx = p.x * sc, by = p.y * sc;
      /* lente: só age em quem está atrás do furo (g de 0 a 1, suave) */
      let tt = (p.z + 0.4 * S) / (1.6 * S);
      if (tt < 0) { tt = 0; }
      if (tt > 1) { tt = 1; }
      const g = tt * tt * (3 - 2 * tt);
      const E = E0 * g;
      const b = Math.sqrt(bx * bx + by * by) || 0.001;
      const q = Math.sqrt(b * b + 4 * E * E);
      const rp = 0.5 * (b + q); // imagem principal: empurrada para fora (arco por cima)
      let sh = p.sh;
      if (g > 0.5 && rp < 2.2 * S) { sh = Math.min(1, sh + 0.25); } // anel de luz mais brilhante
      const tam = Math.max(2, Math.round(S * 0.022 * sc * (0.8 + 0.5 * p.calor)));
      let lut = lutC;
      if (p.az) { lut = lutA; }
      ctx.fillStyle = lut[Math.round(sh * 63)];
      ctx.fillRect(Math.round(cx + (bx / b) * rp - tam / 2), Math.round(cy + (by / b) * rp - tam / 2), tam, tam);
      if (g > 0.3) {
        const rs = 0.5 * (q - b); // imagem secundária: lado oposto, mais fraca (arco por baixo)
        const ts = Math.max(1, Math.round(tam * 0.7));
        ctx.fillStyle = lut[Math.round(sh * 0.65 * 63)];
        ctx.fillRect(Math.round(cx - (bx / b) * rs - ts / 2), Math.round(cy - (by / b) * rs - ts / 2), ts, ts);
      }
    });
    if (!furoFeito) { desenharFuro(); }
  }

  redimensionar();
  requestAnimationFrame(quadro);
})();