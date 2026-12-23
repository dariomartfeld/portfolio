/* =========================================================
   animacao-base.js — peças compartilhadas pelas animações

   Usado pelo buraco negro (js/buraco-negro.js), pelo personagem
   da página de serviços (js/personagem.js) e pela transição
   entre as páginas (js/transicao.js).

   1. Durações da troca de página
   2. Paletas de cor dos pontos
   3. Ferramentas dos canvas de partículas
   4. Texto de ajuda em telas de toque
   ========================================================= */


/* ---------- 1. Durações da troca de página ---------- */

const DUR_MERGULHO = 1100;   // "entrada no buraco negro" antes de sair da página (ms)
const DUR_CHEGADA = 950;     // abertura em círculo na página nova (ms)


/* ---------- 2. Paletas de cor dos pontos ----------
   Cada paleta vira uma lista de 64 tons, do mais apagado ao mais brilhante.
   O brilho de cada ponto (0 a 1) escolhe o tom: lista[Math.round(brilho * 63)]. */

function criarLUT(cores) {
  function rgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  const c = cores.map(rgb);
  const tons = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 63) * (c.length - 1);
    const a = Math.floor(t);
    const b = Math.min(a + 1, c.length - 1);
    const f = t - a;
    const r = Math.round(c[a][0] + (c[b][0] - c[a][0]) * f);
    const g = Math.round(c[a][1] + (c[b][1] - c[a][1]) * f);
    const bl = Math.round(c[a][2] + (c[b][2] - c[a][2]) * f);
    tons.push("rgb(" + r + "," + g + "," + bl + ")");
  }
  return tons;
}

const CINZA_ESC = criarLUT(["#16171C", "#4B4E58", "#9A9EAA", "#E6E9F0", "#FFFFFF"]);  // tema escuro
const CINZA_CLA = criarLUT(["#D3D6DD", "#9296A2", "#555966", "#22242B", "#0A0B0E"]);  // tema claro
const AZUL_ESC = criarLUT(["#0F1E5E", "#2E5BFF", "#B8D0FF"]);
const AZUL_CLA = criarLUT(["#B9C8F7", "#2E5BFF", "#1633B8"]);


/* ---------- 3. Ferramentas dos canvas de partículas ---------- */

/* limita um número entre 0 e 1 */
function limitar01(v) {
  return Math.min(1, Math.max(0, v));
}

/* Ajusta a resolução do canvas à tela. A densidade de pixels é limitada
   (1.5 no celular, 2 no computador) para a animação não pesar. */
function medirCanvas(cv) {
  const limite = window.innerWidth < 700 ? 1.5 : 2;
  const dpr = Math.min(window.devicePixelRatio || 1, limite);
  const W = Math.round(cv.clientWidth * dpr);
  const H = Math.round(cv.clientHeight * dpr);
  cv.width = W;
  cv.height = H;
  return { dpr: dpr, W: W, H: H };
}

/* Estrelas de fundo espalhadas pelo canvas (posição relativa ao centro, b = brilho de 0 a 1) */
function criarEstrelas(n, W, H) {
  const estrelas = [];
  for (let i = 0; i < n; i++) {
    estrelas.push({ x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H, b: Math.random() });
  }
  return estrelas;
}

/* Clique/toque: dá um empurrão em cada ponto, para fora.
   A "mola" de cada animação traz os pontos de volta depois. */
function espalhar(pts, folga, forca) {
  pts.forEach(function (p) {
    const dx = p.x + (Math.random() - 0.5) * folga;
    const dy = p.y + (Math.random() - 0.5) * folga;
    const dz = p.z + (Math.random() - 0.5) * folga;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const v = forca * (0.4 + Math.random());
    p.vx += (dx / l) * v;
    p.vy += (dy / l) * v;
    p.vz += (dz / l) * v;
  });
}

/* Mouse e toque sobre o canvas.
   - mouse: posição do ponteiro em px de CSS, relativa ao canvas
   - tilt: inclinação que o ponteiro provoca (x, y de -1 a 1), indo aos poucos até o alvo (tx, ty)
   - clique do mouse, ou toque rápido sem arrastar, chama explodir() */
function seguirPonteiro(cv, explodir) {
  const mouse = { x: 0, y: 0, ativo: false };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const toque = { x: 0, y: 0, t: 0 };

  function atualizar(e) {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.ativo = true;
    tilt.tx = (mouse.x / r.width - 0.5) * 2;
    tilt.ty = (mouse.y / r.height - 0.5) * 2;
  }

  function soltar() {
    mouse.ativo = false;
    tilt.tx = 0;
    tilt.ty = 0;
  }

  cv.addEventListener("pointermove", atualizar);
  cv.addEventListener("pointerdown", function (e) {
    atualizar(e);
    toque.x = e.clientX;
    toque.y = e.clientY;
    toque.t = performance.now();
    if (e.pointerType === "mouse") { explodir(); }
  });
  cv.addEventListener("pointerup", function (e) {
    if (e.pointerType === "mouse") { return; }
    /* no toque, só espalha se foi rápido e sem arrastar (arrastar é rolar a página) */
    const moveu = Math.hypot(e.clientX - toque.x, e.clientY - toque.y);
    if (moveu < 10 && performance.now() - toque.t < 400) { explodir(); }
    soltar();
  });
  cv.addEventListener("pointerleave", soltar);
  cv.addEventListener("pointercancel", soltar);

  return {
    mouse: mouse,
    tilt: tilt,
    /* chamado a cada quadro: a inclinação persegue o alvo aos poucos */
    suavizar: function (dt) {
      const suav = 1 - Math.pow(0.94, dt);
      tilt.x += (tilt.tx - tilt.x) * suav;
      tilt.y += (tilt.ty - tilt.y) * suav;
    }
  };
}

/* Mergulho: quando a troca de página começa, o js/transicao.js avisa com o evento
   "mergulho" e a animação é sugada para o centro. Devolve uma função que diz
   o progresso do mergulho (0 = parado, 1 = terminou) no horário de cada quadro. */
function ouvirMergulho() {
  let inicio = 0;
  document.addEventListener("mergulho", function () { inicio = performance.now(); });
  document.addEventListener("mergulho-reset", function () { inicio = 0; });
  return function (agora) {
    if (!inicio) { return 0; }
    /* limite em 0: o horário do quadro pode ser um pouco anterior ao clique */
    return limitar01((agora - inicio) / DUR_MERGULHO);
  };
}

/* Ao rolar a página, o canvas vai sumindo. Devolve quanto já rolou (0 a 1). */
function apagarAoRolar(cv) {
  const prog = limitar01(window.scrollY / (window.innerHeight * 0.9));
  cv.style.opacity = String(1 - prog * 0.85);
  return prog;
}

/* Liga a animação de um canvas:
   - mede o canvas e chama redimensionar() no começo e quando a largura da tela muda
   - chama desenhar(agora, dt) a cada quadro, só enquanto o canvas está na tela
   dt = tempo desde o último quadro, em "quadros de 60 fps" (1 = normal; no máximo 3) */
function rodarCanvas(cv, redimensionar, desenhar) {
  let visivel = true;
  let ultimo = 0;
  let larguraAnt = window.innerWidth;
  let timer = 0;

  new IntersectionObserver(function (en) { visivel = en[0].isIntersecting; }).observe(cv);

  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      /* só a largura: no celular a altura muda o tempo todo com a barra do navegador */
      if (window.innerWidth !== larguraAnt) {
        larguraAnt = window.innerWidth;
        redimensionar();
      }
    }, 200);
  });

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!visivel) { ultimo = 0; return; }
    let dt = 1;
    if (ultimo > 0) { dt = (agora - ultimo) / 16.667; }
    ultimo = agora;
    if (dt > 3) { dt = 3; }
    desenhar(agora, dt);
  }

  redimensionar();
  requestAnimationFrame(quadro);
}


/* ---------- 4. Texto de ajuda em telas de toque ---------- */
(function () {
  const dica = document.getElementById("hintTxt");
  if (dica && window.matchMedia("(pointer: coarse)").matches) {
    dica.textContent = "TOQUE PARA ESPALHAR";
  }
})();
