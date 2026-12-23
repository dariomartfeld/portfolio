/* =========================================================
   personagem.js — animação do topo da página de serviços

   - O meu personagem (img/personagem.jpg) desenhado com os
     mesmos pontos do buraco negro do portfólio
   - Os pontos saem do centro e montam o desenho
   - Os olhos seguem o mouse e piscam de vez em quando;
     parado, ele olha para o título
   - Os fones são azuis e soltam ondas de som
   - A boca reta do desenho é trocada por um sorriso
   - No computador ele fica logo depois do texto; no celular, em cima
   - Espalha no clique ou toque; na troca de página, gira e é sugado
   ========================================================= */

(function () {
  const cv = document.getElementById("personagem");
  if (!cv) { return; }
  const ctx = cv.getContext("2d");

  /* O desenho é lido numa "prancheta" de 400x500 (o mesmo formato da imagem) */
  const BW = 400, BH = 500;

  let W = 0, H = 0, dpr = 1;
  let E = 1;              // escala: prancheta -> canvas
  let D = 1;              // tamanho de referência do desenho no canvas (base das outras medidas)
  let cx = 0, cy = 0;     // centro do desenho no canvas
  let pts = [], estrelas = [];
  let T = 0, inicio = 0;

  const ponteiro = seguirPonteiro(cv, explodir);
  const mouse = ponteiro.mouse, tilt = ponteiro.tilt;
  const progressoMergulho = ouvirMergulho();

  const img = new Image();
  let imgPronta = false;
  img.onload = function () { imgPronta = true; if (W) { montar(); } };
  img.src = "img/personagem.jpg";

  /* ---------- Partes do rosto ----------
     Medidas tiradas do desenho original (1604x2000) e convertidas para a prancheta */
  const PE = BW / 1604;
  const OLHOS = [
    { x0: 690 * PE, x1: 805 * PE, y0: 838 * PE, y1: 900 * PE, palpebra: 830 * PE },
    { x0: 1000 * PE, x1: 1115 * PE, y0: 838 * PE, y1: 900 * PE, palpebra: 830 * PE }
  ];
  /* os fones: um segmento e uma largura (os pontos perto dele ficam azuis) */
  const FONES = [
    { a: [418 * PE, 885 * PE], b: [500 * PE, 1050 * PE], r: 30 * PE, lado: -1 },
    { a: [1222 * PE, 900 * PE], b: [1212 * PE, 1045 * PE], r: 22 * PE, lado: 1 }
  ];
  /* a boca reta do desenho é apagada e refeita em pontos, sorrindo */
  const BOCA = { x0: 848 * PE, x1: 998 * PE, y0: 1088 * PE, y1: 1124 * PE,
    cx: 923 * PE, cy: 1105 * PE, meia: 74 * PE, curva: 4.2 };

  let olhar = { x: 0, y: 0 }, piscarEm = 120, piscando = -1;

  function distSeg(x, y, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)));
    const dx = x - (a[0] + vx * t), dy = y - (a[1] + vy * t);
    return Math.sqrt(dx * dx + dy * dy);
  }

  function novoPonto(x, y) {
    /* cada ponto nasce no centro com um empurrão para fora; a mola leva até o lugar dele */
    const ang = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * D * 0.03;
    return { bx: x, by: y, px: x, py: y, pz: 0, sh: 1, az: false, fill: false, olho: -1, j: Math.random() * 6.28,
      x: 0, y: 0, z: 0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vz: 0 };
  }

  /* ---------- Criação dos pontos ---------- */
  function montar() {
    estrelas = criarEstrelas(W < 700 * dpr ? 45 : 90, W, H);
    inicio = T;
    pts = [];
    if (!imgPronta) { return; }
    const passo = W < 700 * dpr ? 3 : 2;

    const off = document.createElement("canvas");
    off.width = BW;
    off.height = BH;
    const o = off.getContext("2d");
    o.fillStyle = "#fff";
    o.fillRect(0, 0, BW, BH);
    o.drawImage(img, 0, 0, BW, BH);
    o.fillRect(BOCA.x0, BOCA.y0, BOCA.x1 - BOCA.x0, BOCA.y1 - BOCA.y0);   // apaga a boca reta
    const d = o.getImageData(0, 0, BW, BH).data;

    const escuro = new Uint8Array(BW * BH);
    for (let i = 0; i < BW * BH; i++) { escuro[i] = d[i * 4] < 110 ? 1 : 0; }
    /* borda = pixel escuro com algum pixel claro por perto (os traços finos contam inteiros) */
    function borda(x, y) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= BW || yy >= BH) { continue; }
          if (!escuro[yy * BW + xx]) { return true; }
        }
      }
      return false;
    }

    for (let y = 0; y < BH; y += passo) {
      for (let x = 0; x < BW; x += passo) {
        if (!escuro[y * BW + x]) { continue; }
        /* a camiseta vai sumindo embaixo */
        const some = y < 360 ? 1 : Math.max(0, 1 - (y - 360) / 130);
        if (some < 0.06) { continue; }
        let olho = -1;
        OLHOS.forEach(function (e, k) { if (x >= e.x0 && x <= e.x1 && y >= e.y0 && y <= e.y1) { olho = k; } });
        const ehBorda = olho >= 0 || borda(x, y);
        /* o cabelo (área preenchida) usa uma grade mais aberta */
        if (!ehBorda && (x % (passo * 2) !== 0 || y % (passo * 2) !== 0)) { continue; }
        let fone = false;
        FONES.forEach(function (f) { if (distSeg(x, y, f.a, f.b) < f.r) { fone = true; } });
        const p = novoPonto(x - BW / 2, y - BH / 2);
        p.pz = ehBorda ? 0 : 10;
        p.sh = (ehBorda ? 0.95 : 0.42) * some;
        p.az = fone;
        p.fill = !ehBorda;
        p.olho = olho;
        pts.push(p);
      }
    }

    /* o sorriso: uma curva com duas fileiras de pontos, pontas para cima */
    const n = Math.round(BOCA.meia * 2.3 / (passo * 0.9));
    [-0.9, 0.9].forEach(function (fila) {
      for (let i = 0; i <= n; i++) {
        const u = 2 * i / n - 1;
        const y = BOCA.cy + BOCA.curva * (1 - u * u) - BOCA.curva * 0.45 + fila;
        const p = novoPonto(BOCA.cx + u * BOCA.meia - BW / 2, y - BH / 2);
        p.sh = 0.95;
        pts.push(p);
      }
    });
  }

  /* ---------- Onde o desenho fica ---------- */
  function posicionar() {
    const celular = window.matchMedia("(max-width: 820px)").matches;
    /* o busto sobe da base do topo, como um retrato */
    const by0 = (celular ? 0.09 : 0.1) * H, by1 = H * 1.01;
    E = Math.min((celular ? 0.88 * W : W) / BW, (by1 - by0) / BH);
    D = 480 * E;
    cy = by1 - BH * E / 2;
    if (celular) { cx = W / 2; avisarCentro(); return; }

    /* no computador: logo depois do fim do texto, como se fosse parte dele.
       Mede onde as linhas terminam de verdade (a caixa do texto é mais larga) */
    const cr = cv.getBoundingClientRect();
    let dir = 0;
    const andar = document.createTreeWalker(document.querySelector(".hero-text"), NodeFilter.SHOW_TEXT);
    while (andar.nextNode()) {
      if (!andar.currentNode.textContent.trim()) { continue; }
      const r = document.createRange();
      r.selectNodeContents(andar.currentNode);
      Array.prototype.forEach.call(r.getClientRects(), function (q) { dir = Math.max(dir, q.right); });
    }
    const textoDir = (dir - cr.left) * dpr;
    const CABELO = 52, BORDA_DIR = 370;                             // onde o desenho começa e termina na prancheta
    /* em telas mais estreitas (ou altas) ele diminui para caber entre o texto e a borda */
    const livre = W * 0.97 - (textoDir + W * 0.03);
    E = Math.min(E, livre / (BORDA_DIR - CABELO));
    D = 480 * E;
    cy = by1 - BH * E / 2;
    const perto = textoDir + W * 0.03 + (BW / 2 - CABELO) * E;      // encostado no texto
    const meio = textoDir + (W - textoDir) / 2;                     // no meio do espaço livre
    /* fica perto do texto, mas anda um pouco para o meio em telas largas */
    cx = meio > perto ? perto + (meio - perto) * 0.3 : perto;
    cx = Math.min(cx, W - (BW / 2 - 30) * E);                       // sem passar da borda direita
    avisarCentro();
  }

  /* a troca de página (js/transicao.js) abre o buraco no centro do desenho */
  function avisarCentro() {
    cv.dataset.cx = String(cx / dpr);
    cv.dataset.cy = String(cy / dpr);
  }

  function redimensionar() {
    const m = medirCanvas(cv);
    dpr = m.dpr; W = m.W; H = m.H;
    cv.dataset.raio = "0"; // sem furo: a transição começa de um ponto
    posicionar();
    montar();
  }
  /* a posição depende da largura do texto: confere de novo quando a fonte chega */
  if (document.fonts) {
    document.fonts.ready.then(function () { if (W) { posicionar(); } });
  }

  function explodir() {
    if (reduzirMov) { return; }
    espalhar(pts, D * 0.2, D * 0.035);
  }

  /* ---------- Olhos: seguem o mouse e piscam ---------- */
  function animarOlhos(dt, mx, my) {
    if (!reduzirMov) {
      if (piscando < 0 && T > piscarEm) { piscando = 0; }
      if (piscando >= 0) {
        piscando += dt;
        if (piscando > 16) { piscando = -1; piscarEm = T + 180 + Math.random() * 260; }
      }
    }
    const fecha = piscando >= 0 ? Math.sin(Math.PI * Math.min(1, piscando / 16)) : 0;
    let ax = -0.6, ay = 0.1;   // parado: olha para o título, à esquerda
    if (mouse.ativo && !reduzirMov) {
      const olhoX = cx + (900 * PE - BW / 2) * E, olhoY = cy + (860 * PE - BH / 2) * E;
      ax = Math.max(-1, Math.min(1, (mx - olhoX) / (D * 0.6)));
      ay = Math.max(-1, Math.min(1, (my - olhoY) / (D * 0.6)));
    }
    olhar.x += (ax - olhar.x) * 0.08 * dt;
    olhar.y += (ay - olhar.y) * 0.08 * dt;
    pts.forEach(function (p) {
      if (p.olho < 0) { return; }
      const e = OLHOS[p.olho];
      const yAberto = p.by + BH / 2 + Math.max(0, olhar.y) * 2.5;
      p.px = p.bx + olhar.x * 7;
      p.py = e.palpebra + (yAberto - e.palpebra) * (1 - fecha * 0.92) - BH / 2;
    });
  }

  /* ---------- Cada quadro ---------- */
  function desenhar(agora, dt) {
    ctx.clearRect(0, 0, W, H);

    /* mergulho (indo para o portfólio): o desenho gira e é sugado para o centro */
    const col = progressoMergulho(agora);
    const colE = col * col;
    if (!reduzirMov) { T += dt * (1 + colE * 10); }
    const amort = Math.pow(0.86, dt);
    ponteiro.suavizar(dt);
    apagarAoRolar(cv);
    const claro = temaClaro();
    const lutC = claro ? CINZA_CLA : CINZA_ESC;
    const lutA = claro ? AZUL_CLA : AZUL_ESC;

    /* giro leve em 3D: o rosto fica um pouco virado para o texto */
    let ry = 0.12 + tilt.x * 0.32 + colE * 4;
    if (!reduzirMov) { ry += Math.sin(T * 0.006) * 0.05; }
    const rx = tilt.y * 0.12;
    const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
    const F = D * 2.2, k = 1 - colE * 0.97, raioMouse = D * 0.12;
    const mx = mouse.x * dpr, my = mouse.y * dpr;
    const flut = reduzirMov ? 0 : Math.sin(T * 0.02) * D * 0.008;   // flutuação leve

    function girar(bx, by, bz) {
      const ax = bx * E * k, ay = by * E * k, az = bz * E * k;
      const x1 = ax * cY + az * sY, z1 = -ax * sY + az * cY;
      return [x1, ay * cX - z1 * sX + flut, ay * sX + z1 * cX];
    }

    /* estrelas de fundo, como as do portfólio */
    ctx.fillStyle = claro ? "#0B0D12" : "#E6E9F0";
    estrelas.forEach(function (e) {
      let al = 0.12 + 0.25 * e.b;
      if (!reduzirMov) { al = al * (0.7 + 0.3 * Math.sin(T * 0.03 + e.b * 40)); }
      ctx.globalAlpha = al;
      const sz = Math.max(1, Math.round(dpr * (0.8 + e.b)));
      ctx.fillRect(Math.round(cx + e.x + tilt.x * D * 0.03 * e.b), Math.round(cy + e.y + tilt.y * D * 0.02 * e.b), sz, sz);
    });
    ctx.globalAlpha = 1;

    animarOlhos(dt, mx, my);

    /* física: mola até o lugar + empurrão do mouse */
    pts.forEach(function (p) {
      const g = girar(p.px, p.py, p.pz);
      if (reduzirMov) {
        p.x = g[0]; p.y = g[1]; p.z = g[2];
        return;
      }
      const mola = 0.07 * dt * (1 + col * 2);
      p.vx += (g[0] - p.x) * mola; p.vy += (g[1] - p.y) * mola; p.vz += (g[2] - p.z) * mola;
      if (mouse.ativo) {
        const sc0 = F / (F + p.z);
        const dx = cx + p.x * sc0 - mx, dy = cy + p.y * sc0 - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < raioMouse && dist > 0.1) {
          const f = (1 - dist / raioMouse) * D * 0.012 * dt;
          p.vx += (dx / dist) * f; p.vy += (dy / dist) * f;
        }
      }
      p.vx *= amort; p.vy *= amort; p.vz *= amort;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    });

    /* ondas de som saindo dos fones */
    if (!reduzirMov && T - inicio > 120) {
      FONES.forEach(function (f, n) {
        for (let j = 0; j < 3; j++) {
          const fr = ((T * 0.008 + j / 3 + n * 0.17) % 1 + 1) % 1;
          const r = 14 + fr * 36;
          const fx = (f.a[0] + f.b[0]) / 2 - BW / 2, fy = (f.a[1] + f.b[1]) / 2 - BH / 2;
          ctx.fillStyle = lutA[54];
          ctx.globalAlpha = Math.sin(fr * Math.PI) * 0.75 * k;
          for (let i = -4; i <= 4; i++) {
            const a = (f.lado < 0 ? Math.PI : 0) + i * 0.14;
            const g = girar(fx + Math.cos(a) * r, fy + Math.sin(a) * r, 0);
            const sc = F / (F + g[2]);
            const tam = Math.max(2, Math.round(E * 2.2 * sc));
            ctx.fillRect(Math.round(cx + g[0] * sc - tam / 2), Math.round(cy + g[1] * sc - tam / 2), tam, tam);
          }
        }
      });
      ctx.globalAlpha = 1;
    }

    /* pontos */
    pts.forEach(function (p) {
      const sc = F / (F + p.z);
      let sh = p.sh;
      if (!reduzirMov) { sh = sh * (0.88 + 0.12 * Math.sin(T * 0.05 + p.j)); } // cintilar
      const tam = Math.max(2, Math.round(E * (p.fill ? 1.5 : 1.75) * sc));
      const lut = p.az ? lutA : lutC;
      ctx.fillStyle = lut[Math.max(0, Math.min(63, Math.round(sh * 63)))];
      ctx.fillRect(Math.round(cx + p.x * sc - tam / 2), Math.round(cy + p.y * sc - tam / 2), tam, tam);
    });
  }

  rodarCanvas(cv, redimensionar, desenhar);
})();
