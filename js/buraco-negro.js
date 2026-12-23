/* =========================================================
   buraco-negro.js — animação do topo do portfólio

   - Partículas finas em tons de cinza (grafite -> branco),
     com poucas partículas azuis espalhadas como detalhe
   - Lente gravitacional (equação da lente pontual) que
     distorce o disco e as estrelas de fundo
   - Reage ao mouse e espalha os pontos no clique ou toque
   - O disco passa por trás do título: perto das letras, as
     partículas vão sumindo suavemente
   - Na troca de página, tudo é sugado para dentro do furo
   ========================================================= */

(function () {
  const cv = document.getElementById("sculpt");
  if (!cv) { return; }
  const ctx = cv.getContext("2d");

  /* ---------- Ajustes (medidas em múltiplos de S, que acompanha o tamanho do canvas) ---------- */
  const RAIO_FURO = 0.85;                  // horizonte de eventos
  const DISCO_INT = 1.6, DISCO_EXT = 4.6;  // bordas do disco de acreção
  const EINSTEIN = 0.25;                   // força da lente
  const ANEIS = 28;                        // anéis orbitais
  const FOCO = 18;                         // perspectiva
  const PROP_AZUL = 0.07;                  // fração de partículas azuis (0 = nenhuma)

  let W = 0, H = 0, S = 1, dpr = 1;
  let pts = [], estrelas = [];
  let T = 0, quadroN = 0;

  const ponteiro = seguirPonteiro(cv, explodir);
  const mouse = ponteiro.mouse, tilt = ponteiro.tilt;
  const progressoMergulho = ouvirMergulho();

  /* ---------- Criação dos pontos ---------- */

  /* cada ponto nasce no centro e se abre em espiral até a sua órbita (entrada suave) */
  function criar(r, a, h, w, calor) {
    const azul = calor < 0.55 && Math.random() < PROP_AZUL;
    return { r: r * S, a: a, h: h, w: w, calor: calor, az: azul, j: (Math.random() - 0.5) * 0.2, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sh: 0 };
  }

  function montar() {
    let total = 7500, nEstrelas = 200;
    if (W < 700 * dpr) { total = 3200; nEstrelas = 90; }
    pts = [];

    /* anéis do disco, cada um com uma densidade */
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

    /* poeira solta entre os anéis */
    const poeira = Math.round(total * 0.16);
    for (j = 0; j < poeira; j++) {
      const f = Math.pow(Math.random(), 1.4);
      rr = DISCO_INT + (DISCO_EXT - DISCO_INT) * f;
      pts.push(criar(rr, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.1 * S, 0.012 * Math.pow(DISCO_INT / rr, 1.5), Math.pow(1 - f, 0.8)));
    }

    estrelas = criarEstrelas(nEstrelas, W, H);
  }

  function redimensionar() {
    const m = medirCanvas(cv);
    dpr = m.dpr; W = m.W; H = m.H;
    S = Math.min(W * 0.092, H * 0.23);
    cv.dataset.raio = String(S * RAIO_FURO / dpr); // raio do furo na tela, usado pela transição
    montar();
    montarMascaraTitulo();
  }

  function explodir() {
    if (reduzirMov) { return; }
    espalhar(pts, S, S * 0.16);
  }

  /* ---------- Cada quadro ---------- */
  function desenhar(agora, dt) {
    ctx.clearRect(0, 0, W, H);

    /* mergulho: as órbitas encolhem e giram cada vez mais rápido, e o furo cresce */
    const col = progressoMergulho(agora);
    const colE = col * col;
    if (!reduzirMov) { T += dt * (1 + colE * 14); }
    const amort = Math.pow(0.88, dt);
    ponteiro.suavizar(dt);

    /* ao rolar, o disco se inclina e o canvas some aos poucos */
    const prog = apagarAoRolar(cv);

    const rx = Math.max(0.12, 0.30 + Math.sin(T * 0.004) * 0.03 + tilt.y * 0.12 + prog * 0.35);
    const rz = -0.12 + tilt.x * 0.3;
    const cosx = Math.cos(rx), sinx = Math.sin(rx), cosz = Math.cos(rz), sinz = Math.sin(rz);
    const cx = W * 0.5, cy = H * 0.5, F = S * FOCO, raioMouse = S * 1.1, E0 = EINSTEIN * S;
    const mx = mouse.x * dpr, my = mouse.y * dpr;

    let lutC = CINZA_ESC, lutA = AZUL_ESC, corFuro = "#000000", corEstrela = "#E6E9F0", corBorda = "rgba(255,255,255,0.10)";
    if (temaClaro()) {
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
      if (!reduzirMov) { al = al * (0.7 + 0.3 * Math.sin(T * 0.03 + e.b * 40)); }
      const sz = Math.max(1, Math.round(dpr * (0.8 + e.b)));
      ctx.globalAlpha = al;
      ctx.fillRect(Math.round(cx + (bx / b) * rp), Math.round(cy + (by / b) * rp), sz, sz);
      if (rs > S * RAIO_FURO) { ctx.fillRect(Math.round(cx - (bx / b) * rs), Math.round(cy - (by / b) * rs), sz, sz); }
    });
    ctx.globalAlpha = 1;

    /* 2) Física dos pontos: cada um é puxado por uma mola até o seu lugar na órbita */
    pts.forEach(function (p) {
      const fase = p.a + p.w * T;
      const c = Math.cos(fase), s = Math.sin(fase);
      const rr = p.r * (1 - colE * 0.97);
      const x0 = rr * c, z0 = rr * s;
      const y1 = p.h * cosx - z0 * sinx;
      const alvoZ = p.h * sinx + z0 * cosx;
      const alvoX = x0 * cosz - y1 * sinz;
      const alvoY = x0 * sinz + y1 * cosz;
      const mola = 0.08 * dt * (1 + col * 2);
      p.vx += (alvoX - p.x) * mola; p.vy += (alvoY - p.y) * mola; p.vz += (alvoZ - p.z) * mola;
      /* o mouse empurra os pontos próximos */
      if (mouse.ativo) {
        const sc = F / (F + p.z);
        const dx = cx + p.x * sc - mx, dy = cy + p.y * sc - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < raioMouse && dist > 0.1) {
          const f = (1 - dist / raioMouse) * S * 0.035 * dt;
          p.vx += (dx / dist) * f; p.vy += (dy / dist) * f;
        }
      }
      p.vx *= amort; p.vy *= amort; p.vz *= amort;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      /* brilho: mais quente perto do furo, e o lado que se aproxima (esquerda) mais claro */
      p.sh = limitar01(p.calor * 0.6 + Math.pow(0.5 - 0.5 * c, 1.3) * 0.45 + p.j);
    });

    quadroN += 1;
    if (quadroN % 2 === 0) { pts.sort(function (a, b) { return b.z - a.z; }); } // os mais longe primeiro

    /* 3) Desenho. O furo entra na profundidade z = 0 (na frente do que está atrás dele) */
    let furoFeito = false;
    function desenharFuro() {
      ctx.fillStyle = corFuro;
      ctx.beginPath();
      ctx.arc(cx, cy, S * RAIO_FURO * (1 + colE * 1.8), 0, Math.PI * 2);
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
      const tt = limitar01((p.z + 0.4 * S) / (1.6 * S));
      const g = tt * tt * (3 - 2 * tt);
      const E = E0 * g;
      const b = Math.sqrt(bx * bx + by * by) || 0.001;
      const q = Math.sqrt(b * b + 4 * E * E);
      const rp = 0.5 * (b + q); // imagem principal: empurrada para fora (arco por cima)
      let sh = p.sh;
      if (g > 0.5 && rp < 2.2 * S) { sh = Math.min(1, sh + 0.25); } // anel de luz mais brilhante
      const tam = Math.max(2, Math.round(S * 0.022 * sc * (0.8 + 0.5 * p.calor)));
      const lut = p.az ? lutA : lutC;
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

    /* 4) O disco passa por trás do título */
    apagarAtrasDoTitulo();
  }


  /* ---------- O disco passa por trás do título ----------
     Uma máscara com o formato das letras e uma borda esfumada em volta apaga,
     em cada quadro, o que o canvas desenhou embaixo do título. Assim as
     partículas vão sumindo quando chegam perto das letras. A máscara só é
     montada quando o tamanho muda; em cada quadro é um único desenho. */
  const titulo = document.querySelector(".hero h1");
  const heroTexto = document.querySelector(".hero-text");
  const SUMICO = 0.14;   // largura da área em que as partículas vão sumindo, em tamanhos de fonte
  const mascaraTitulo = document.createElement("canvas");
  let mascaraFolga = 0;  // quanto a máscara passa do título em cada lado, em px da tela

  function montarMascaraTitulo() {
    mascaraTitulo.width = 0;
    if (!titulo) { return; }
    const t = titulo.getBoundingClientRect();
    const linhas = titulo.querySelectorAll(".ln > span");
    if (!t.width || !linhas.length) { return; }
    const estilo = getComputedStyle(titulo);
    const fonte = parseFloat(estilo.fontSize);
    const borda = fonte * SUMICO;
    mascaraFolga = borda * 2.5;
    mascaraTitulo.width = Math.ceil((t.width + mascaraFolga * 2) * dpr);
    mascaraTitulo.height = Math.ceil((t.height + mascaraFolga * 2) * dpr);

    /* as letras são escritas com a mesma fonte do título; a sombra borrada
       de cada letra é a borda esfumada */
    const m = mascaraTitulo.getContext("2d");
    m.font = estilo.fontWeight + " " + (fonte * dpr) + "px " + estilo.fontFamily;
    if ("letterSpacing" in m) { m.letterSpacing = ((parseFloat(estilo.letterSpacing) || 0) * dpr) + "px"; }
    m.fillStyle = "#000";
    m.shadowColor = "#000";
    const faixa = document.createRange();
    linhas.forEach(function (span) {
      const caixa = span.parentElement.getBoundingClientRect(); // a linha (não se mexe na entrada)
      const bloco = span.getBoundingClientRect();               // o texto pode estar no meio da entrada
      faixa.selectNodeContents(span);
      const texto = faixa.getBoundingClientRect();
      const frase = span.textContent;
      const medida = m.measureText(frase);
      if (!medida.width) { return; }
      const sobe = medida.fontBoundingBoxAscent || fonte * dpr * 0.97; // do topo do texto até a linha de base
      const x = (texto.left - t.left + mascaraFolga) * dpr;
      const y = (caixa.top + (texto.top - bloco.top) - t.top + mascaraFolga) * dpr + sobe;
      const esc = (texto.width * dpr) / medida.width; // acerta pequenas diferenças de largura
      m.save();
      m.translate(x, y);
      m.scale(esc, 1);
      m.shadowBlur = borda * dpr * 2;    // sumiço largo e suave
      m.fillText(frase, 0, 0);
      m.shadowBlur = borda * dpr * 0.7;  // perto das letras, some quase tudo
      m.fillText(frase, 0, 0);
      m.restore();
    });
  }

  function apagarAtrasDoTitulo() {
    if (!mascaraTitulo.width) { return; }
    /* acompanha o texto do topo, que desce e some ao rolar a página */
    const forca = heroTexto ? parseFloat(heroTexto.style.opacity || "1") : 1;
    if (forca < 0.02) { return; }
    const c = cv.getBoundingClientRect(), t = titulo.getBoundingClientRect();
    const x = Math.round((t.left - c.left - mascaraFolga) * dpr);
    const y = Math.round((t.top - c.top - mascaraFolga) * dpr);
    if (x >= W || y >= H || x + mascaraTitulo.width <= 0 || y + mascaraTitulo.height <= 0) { return; }
    ctx.save();
    ctx.globalAlpha = forca;
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(mascaraTitulo, x, y);
    ctx.restore();
  }

  /* a largura do título muda quando a fonte termina de carregar */
  if (document.fonts) { document.fonts.ready.then(montarMascaraTitulo); }

  rodarCanvas(cv, redimensionar, desenhar);
})();
