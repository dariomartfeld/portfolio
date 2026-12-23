/* =========================================================
   site.js — interface das duas páginas

    1. Peças usadas pelos outros arquivos
    2. Links de contato (data-link)
    3. E-mail: copiar o endereço ao clicar
    4. Tema claro/escuro
    5. Relógio de Salvador
    6. Menu em tela cheia
    7. Revelar ao rolar
    8. Luz que segue o cursor
    9. Luz dentro dos cards
   10. Botões "magnéticos"
   11. Seletor Portfólio / Negócios
   12. Rolagem: cabeçalho, barra de progresso e texto do topo

   Cada parte fica dentro de uma função que roda na hora,
   (function () { ... })(), para que as variáveis de uma
   não se misturem com as das outras.
   ========================================================= */


/* ---------- 1. Peças usadas pelos outros arquivos ---------- */

const root = document.documentElement;
const reduzirMov = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function temaClaro() {
  return root.getAttribute("data-theme") === "light";
}


/* ---------- 2. Links de contato (data-link) ---------- */
(function () {
  const LINKS = {
    wa: "https://wa.me/" + CONFIG.WHATSAPP_NUMERO + "?text=" + encodeURIComponent(CONFIG.WHATSAPP_MENSAGEM),
    email: "mailto:" + CONFIG.EMAIL_CONTATO,
    ig: CONFIG.INSTAGRAM_URL,
    gh: CONFIG.GITHUB_URL,
    li: CONFIG.LINKEDIN_URL
  };

  document.querySelectorAll("[data-link]").forEach(function (el) {
    const url = LINKS[el.dataset.link];
    if (!url) { return; }
    el.setAttribute("href", url);
    /* links externos abrem em outra aba */
    if (url.indexOf("http") === 0) {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });
})();


/* ---------- 3. E-mail: copiar o endereço ao clicar ----------
   Além de abrir o app de e-mail, copia o endereço. Quem usa Gmail no navegador
   muitas vezes não tem app de e-mail configurado, e aí o link "mailto:" não faz
   nada; copiando, o clique sempre tem resultado. */
(function () {
  /* método mais antigo, que funciona em qualquer navegador e copia na hora */
  function copiarAntigo(texto) {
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
    /* 1º: método clássico, que copia ainda dentro do clique */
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

  document.querySelectorAll('[data-link="email"]').forEach(function (link) {
    /* em botões com seta, só o texto (data-email-txt) muda, e a seta fica */
    const el = link.querySelector("[data-email-txt]") || link;
    const textoOriginal = el.textContent;
    let timer = 0;

    link.addEventListener("click", function (e) {
      /* copia ANTES de abrir o app de e-mail: se o Windows abrir uma janela,
         a página perde o foco e o navegador bloqueia a cópia */
      e.preventDefault();
      copiarTexto(CONFIG.EMAIL_CONTATO).then(function (ok) {
        /* se não deu para copiar, mostra o endereço para a pessoa ver e selecionar */
        el.textContent = ok ? "E-mail copiado ✓" : CONFIG.EMAIL_CONTATO;
        clearTimeout(timer);
        timer = setTimeout(function () { el.textContent = textoOriginal; }, ok ? 2500 : 8000);
        window.location.href = "mailto:" + CONFIG.EMAIL_CONTATO;
      });
    });
  });
})();


/* ---------- 4. Tema claro/escuro ----------
   O tema salvo é aplicado antes da página aparecer, pelo script no <head> do HTML.
   Aqui fica só o botão, com o novo tema "abrindo" em círculo a partir dele. */
(function () {
  const botao = document.getElementById("themeBtn");
  const corBarra = document.querySelector('meta[name="theme-color"]');

  function aplicarTema(novo) {
    root.setAttribute("data-theme", novo);
    /* cor da barra do navegador no celular acompanha o tema */
    if (corBarra) { corBarra.setAttribute("content", novo === "light" ? "#F4F5F7" : "#06070A"); }
    try { localStorage.setItem("tema", novo); } catch (e) {}
  }

  botao.addEventListener("click", function () {
    const novo = temaClaro() ? "dark" : "light";
    /* sem suporte à View Transitions (ou com movimento reduzido): troca direta */
    if (!document.startViewTransition || reduzirMov) { aplicarTema(novo); return; }

    const r = botao.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transicao = document.startViewTransition(function () { aplicarTema(novo); });
    transicao.ready.then(function () {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + raio + "px at " + x + "px " + y + "px)"] },
        { duration: 750, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
  });
})();


/* ---------- 5. Relógio de Salvador ---------- */
(function () {
  const relogio = document.getElementById("clock");
  const formato = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Bahia", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit"
  });

  function atualizar() {
    relogio.textContent = "SALVADOR " + formato.format(new Date()) + " BRT";
  }
  atualizar();
  setInterval(atualizar, 1000);
})();


/* ---------- 6. Menu em tela cheia ---------- */
(function () {
  const menu = document.getElementById("menu");
  const botao = document.getElementById("menuBtn");
  const foraDoMenu = [document.querySelector("main"), document.querySelector("footer")];

  function setMenu(aberto) {
    const estava = menu.classList.contains("open");
    menu.classList.toggle("open", aberto);
    menu.setAttribute("aria-hidden", String(!aberto));
    botao.setAttribute("aria-expanded", String(aberto));
    botao.textContent = aberto ? "FECHAR ×" : "MENU =";
    /* com o menu aberto, a página atrás não rola */
    document.body.style.overflow = aberto ? "hidden" : "";
    /* teclado: com o menu aberto, o Tab só passa pelo cabeçalho e pelos links do menu */
    foraDoMenu.forEach(function (el) { if (el) { el.inert = aberto; } });

    /* ao abrir, o foco vai para o primeiro link */
    if (aberto && !estava) {
      const primeiro = menu.querySelector("a");
      if (primeiro) { primeiro.focus({ preventScroll: true }); }
    }
    /* ao fechar, o foco volta para o botão (só se ele estava dentro do menu) */
    if (!aberto && estava && menu.contains(document.activeElement)) {
      botao.focus({ preventScroll: true });
    }
  }

  botao.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setMenu(false); }
  });
})();


/* ---------- 7. Revelar ao rolar ----------
   Elementos com a classe .reveal aparecem quando entram na tela.
   Irmãos que aparecem juntos entram um depois do outro (0s, 0.09s, 0.18s...). */
(function () {
  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add("in");
        observador.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll(".reveal").forEach(function (el) {
    const irmaos = el.parentElement.querySelectorAll(":scope > .reveal");
    const posicao = Array.prototype.indexOf.call(irmaos, el);
    el.style.setProperty("--d", (posicao * 0.09) + "s");
    observador.observe(el);
  });
})();


/* ---------- 8. Luz que segue o cursor ----------
   Liga assim que o site detecta um mouse (ou caneta) se movendo.
   Telas de toque (pointerType "touch") são ignoradas. */
(function () {
  const luz = document.getElementById("luz");
  if (!luz) { return; }
  const alvo = { x: 0, y: 0 };
  const atual = { x: 0, y: 0 };
  let rodando = false;
  let primeira = true;

  function seguir() {
    if (reduzirMov) {
      /* movimento reduzido: sem atraso, a luz fica colada no cursor */
      atual.x = alvo.x;
      atual.y = alvo.y;
    } else {
      /* a luz persegue o cursor com um pequeno atraso (0.14 = mais rápido, 0.05 = mais lento) */
      atual.x += (alvo.x - atual.x) * 0.14;
      atual.y += (alvo.y - atual.y) * 0.14;
    }
    luz.style.transform = "translate3d(" + atual.x + "px," + atual.y + "px,0)";
    if (Math.abs(alvo.x - atual.x) > 0.5 || Math.abs(alvo.y - atual.y) > 0.5) {
      requestAnimationFrame(seguir);
    } else {
      rodando = false;
    }
  }

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") { return; }
    alvo.x = e.clientX;
    alvo.y = e.clientY;
    if (primeira) {
      /* na primeira vez (ou ao voltar para a janela) a luz aparece direto no cursor */
      atual.x = alvo.x;
      atual.y = alvo.y;
      primeira = false;
      luz.classList.add("on");
    }
    if (!rodando) {
      rodando = true;
      requestAnimationFrame(seguir);
    }
  }, { passive: true });

  /* mouse saiu da janela: a luz se apaga */
  root.addEventListener("mouseleave", function () {
    luz.classList.remove("on");
    primeira = true;
  });
})();


/* ---------- 9. Luz dentro dos cards (segue o mouse) ---------- */
(function () {
  if (!window.matchMedia("(hover: hover)").matches) { return; }
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();


/* ---------- 10. Botões "magnéticos" ----------
   Seguem um pouco o cursor. Só com mouse e sem movimento reduzido. */
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || reduzirMov) { return; }
  document.querySelectorAll(".btn:not(.btn-sm)").forEach(function (b) {
    b.addEventListener("pointermove", function (e) {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--bx", (((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(1) + "px");
      b.style.setProperty("--by", (((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", function () {
      b.style.setProperty("--bx", "0px");
      b.style.setProperty("--by", "0px");
    });
  });
})();


/* ---------- 11. Seletor Portfólio / Negócios ----------
   Quando a troca de página começa, o bloco azul desliza para o lado do destino.
   Se a pessoa voltar pelo botão "voltar", ele volta para o lugar. */
(function () {
  const troca = document.querySelector(".troca");
  if (!troca) { return; }
  const links = troca.querySelectorAll("a");
  const ladoInicial = troca.classList.contains("lado-2");
  const ativoInicial = Array.prototype.map.call(links, function (a) { return a.classList.contains("ativo"); });

  function marcar(trocado) {
    troca.classList.toggle("lado-2", trocado ? !ladoInicial : ladoInicial);
    links.forEach(function (a, i) {
      a.classList.toggle("ativo", trocado ? !ativoInicial[i] : ativoInicial[i]);
    });
  }

  document.addEventListener("mergulho", function () { marcar(true); });
  document.addEventListener("mergulho-reset", function () { marcar(false); });
})();


/* ---------- 12. Rolagem: cabeçalho, barra de progresso e texto do topo ---------- */
(function () {
  const cabecalho = document.querySelector(".top");
  const barra = document.getElementById("progress");
  const heroTexto = document.querySelector(".hero-text");

  function aoRolar() {
    const y = window.scrollY;

    /* cabeçalho com vidro fosco depois de rolar um pouco */
    cabecalho.classList.toggle("scrolled", y > 24);

    /* barra de progresso de leitura */
    const total = root.scrollHeight - window.innerHeight;
    const lido = total > 0 ? Math.min(1, y / total) : 0;
    barra.style.transform = "scaleX(" + lido + ")";

    /* o texto do topo desce mais devagar e some ao rolar (parallax) */
    if (heroTexto && !reduzirMov) {
      const h = Math.min(1, Math.max(0, y / (window.innerHeight * 0.8)));
      heroTexto.style.transform = "translateY(" + (h * 70) + "px)";
      heroTexto.style.opacity = String(1 - h);
    }
  }

  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", aoRolar);
  aoRolar(); // roda uma vez no carregamento (caso a página abra já rolada)
})();
