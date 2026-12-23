/* =========================================================
   site-particulas.js — animação do topo da página de serviços

   - Um site no computador e no celular, desenhado com os
     mesmos pontos do buraco negro do portfólio
   - Os pontos saem do centro (como se viessem do buraco)
     e montam o desenho
   - Reage ao mouse e espalha no clique ou toque
   - Na troca de página, o desenho gira e é sugado para o centro
   ========================================================= */

(function () {
  const cv = document.getElementById("site3d");
  if (!cv) { return; }
  const ctx = cv.getContext("2d");

  /* O desenho é feito numa "prancheta" de 640x480 e depois lido ponto a ponto */
  const PW = 640, PH = 480;
  const CEL = { x: 432, y: 150, w: 132, h: 290 }; // onde o celular fica na prancheta

  let W = 0, H = 0, dpr = 1;
  let E = 1;              // escala: prancheta -> canvas
  let D = 1;              // largura do desenho no canvas (base das outras medidas)
  let cx = 0, cy = 0;     // centro do desenho no canvas
  let pts = [], estrelas = [];
  let T = 0;

  const ponteiro = seguirPonteiro(cv, explodir);
  const mouse = ponteiro.mouse, tilt = ponteiro.tilt;
  const progressoMergulho = ouvirMergulho();

  /* ---------- O desenho ----------
     A cor de cada forma guarda informações para a leitura:
     R = brilho, G = tipo (255 = contorno ou cheio, 120 = preenchimento espaçado), B = azul */
  function cor(brilho, tipo, azul) {
    return "rgb(" + brilho + "," + tipo + "," + (azul ? 255 : 0) + ")";
  }
  function forma(o, x, y, w, h, r) {
    o.beginPath();
    if (o.roundRect) { o.roundRect(x, y, w, h, r); } else { o.rect(x, y, w, h); }
  }
  /* linha em volta (pontos juntos) */
  function contorno(o, x, y, w, h, r, brilho, azul) {
    o.strokeStyle = cor(brilho, 255, azul);
    o.lineWidth = 3;
    forma(o, x, y, w, h, r);
    o.stroke();
  }
  /* área de imagem (pontos espaçados) */
  function bloco(o, x, y, w, h, r, brilho, azul) {
    o.fillStyle = cor(brilho, 120, azul);
    forma(o, x, y, w, h, r);
    o.fill();
  }
  /* textos e botões (pontos juntos) */
  function cheio(o, x, y, w, h, r, brilho, azul) {
    o.fillStyle = cor(brilho, 255, azul);
    forma(o, x, y, w, h, r);
    o.fill();
  }

  function desenharComputador(o) {
    contorno(o, 16, 56, 460, 330, 12, 190);                  // janela do navegador
    o.fillStyle = cor(150, 255);
    o.fillRect(16, 86, 460, 3);                              // barra do topo
    [36, 52, 68].forEach(function (x) {                      // três bolinhas da janela
      o.fillStyle = cor(170, 255);
      o.beginPath();
      o.arc(x, 71, 4, 0, Math.PI * 2);
      o.fill();
    });
    contorno(o, 96, 63, 220, 16, 8, 110);                    // endereço do site
    bloco(o, 40, 104, 412, 92, 4, 95);                       // imagem de destaque
    cheio(o, 40, 212, 250, 12, 2, 240);                      // título
    cheio(o, 40, 232, 180, 6, 2, 120);                       // subtítulo
    cheio(o, 40, 250, 110, 22, 3, 210, true);                // botão (azul)
    [40, 180, 320].forEach(function (x) {                    // três cartões
      contorno(o, x, 290, 132, 76, 6, 150);
      bloco(o, x + 10, 300, 112, 30, 3, 80);
      cheio(o, x + 10, 340, 70, 5, 2, 150);
    });
  }

  function desenharCelular(o) {
    contorno(o, CEL.x, CEL.y, CEL.w, CEL.h, 20, 220);                  // corpo
    cheio(o, CEL.x + 46, CEL.y + 12, 40, 5, 3, 140);                   // alto-falante
    bloco(o, CEL.x + 12, CEL.y + 28, CEL.w - 24, 74, 4, 100);          // imagem
    cheio(o, CEL.x + 12, CEL.y + 114, 96, 9, 2, 240);                  // título
    cheio(o, CEL.x + 12, CEL.y + 130, 70, 5, 2, 120);                  // texto
    [0, 38, 76].forEach(function (dx) {                                // fichas
      contorno(o, CEL.x + 12 + dx, CEL.y + 146, 32, 16, 3, 140);
    });
    bloco(o, CEL.x + 12, CEL.y + 174, CEL.w - 24, 50, 4, 75);          // segunda imagem
    cheio(o, CEL.x + 12, CEL.y + 244, CEL.w - 24, 24, 4, 210, true);   // botão do WhatsApp (azul)
  }

  /* Desenha numa prancheta escondida e devolve os pontos:
     contornos e cheios numa grade densa, preenchimentos numa grade mais aberta */
  function ler(desenho, camada, passo, pularCelular) {
    const off = document.createElement("canvas");
    off.width = PW;
    off.height = PH;
    const o = off.getContext("2d");
    desenho(o);
    const d = o.getImageData(0, 0, PW, PH).data;
    const out = [];
    for (let y = 0; y < PH; y += passo) {
      for (let x = 0; x < PW; x += passo) {
        const i = (y * PW + x) * 4, tipo = d[i + 1];
        if (d[i + 3] < 128 || tipo < 60) { continue; }
        if (tipo < 200 && (x % (passo * 2) !== 0 || y % (passo * 2) !== 0)) { continue; }
        /* o celular fica na frente: some com o pedaço do computador que estaria atrás dele */
        if (pularCelular && x > CEL.x - 8 && x < CEL.x + CEL.w + 8 && y > CEL.y - 8 && y < CEL.y + CEL.h + 8) { continue; }
        out.push({ px: x - PW / 2, py: y - PH / 2, camada: camada, sh: d[i] / 255, az: d[i + 2] > 128 });
      }
    }
    return out;
  }

  /* ---------- Criação dos pontos ---------- */
  function montar() {
    const passo = W < 700 * dpr ? 4 : 3;
    /* camada 1 = computador (atrás), camada -1 = celular (na frente) */
    const alvos = ler(desenharComputador, 1, passo, true).concat(ler(desenharCelular, -1, passo, false));
    /* cada ponto nasce no centro com um empurrão para fora; a mola leva até o lugar dele */
    pts = alvos.map(function (a) {
      const ang = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * D * 0.03;
      return { px: a.px, py: a.py, camada: a.camada, sh: a.sh, az: a.az, j: Math.random() * 6.28,
        x: 0, y: 0, z: 0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vz: 0 };
    });
    estrelas = criarEstrelas(W < 700 * dpr ? 45 : 90, W, H);
  }

  function redimensionar() {
    const m = medirCanvas(cv);
    dpr = m.dpr; W = m.W; H = m.H;
    /* área onde o desenho cabe (no celular o canvas ocupa a largura toda, no topo) */
    const larguraToda = cv.clientWidth > window.innerWidth * 0.9;
    const ax0 = (larguraToda ? 0.06 : 0.1) * W, ax1 = (larguraToda ? 0.94 : 0.97) * W;
    const ay0 = (larguraToda ? 0.12 : 0.1) * H, ay1 = (larguraToda ? 0.94 : 0.8) * H;
    E = Math.min((ax1 - ax0) / PW, (ay1 - ay0) / PH);
    D = PW * E;
    cx = (ax0 + ax1) / 2;
    cy = (ay0 + ay1) / 2;
    cv.dataset.raio = "0"; // sem furo: a transição começa de um ponto
    montar();
  }

  function explodir() {
    if (reduzirMov) { return; }
    espalhar(pts, D * 0.2, D * 0.035);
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

    /* giro leve em 3D: o computador fica atrás e o celular na frente */
    let ry = -0.22 + tilt.x * 0.35 + colE * 4;
    if (!reduzirMov) { ry += Math.sin(T * 0.006) * 0.06; }
    const rx = 0.08 + tilt.y * 0.18;
    const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
    const F = D * 2.2, prof = D * 0.11, k = 1 - colE * 0.97, raioMouse = D * 0.12;
    const mx = mouse.x * dpr, my = mouse.y * dpr;
    const flut = reduzirMov ? 0 : Math.sin(T * 0.02) * D * 0.008;   // flutuação leve
    const claro = temaClaro();
    const lutC = claro ? CINZA_CLA : CINZA_ESC;
    const lutA = claro ? AZUL_CLA : AZUL_ESC;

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

    pts.forEach(function (p) {
      /* lugar do ponto no desenho, girado em 3D */
      const ax = p.px * E * k, ay = p.py * E * k, az = p.camada * prof * k;
      const x1 = ax * cY + az * sY, z1 = -ax * sY + az * cY;
      const alvoX = x1, alvoY = ay * cX - z1 * sX + flut, alvoZ = ay * sX + z1 * cX;

      if (reduzirMov) {
        /* movimento reduzido: desenho parado, já montado */
        p.x = alvoX; p.y = alvoY; p.z = alvoZ;
      } else {
        /* mola até o lugar + empurrão do mouse */
        const mola = 0.07 * dt * (1 + col * 2);
        p.vx += (alvoX - p.x) * mola; p.vy += (alvoY - p.y) * mola; p.vz += (alvoZ - p.z) * mola;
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
      }

      const sc = F / (F + p.z);
      let sh = p.sh;
      if (!reduzirMov) { sh = sh * (0.88 + 0.12 * Math.sin(T * 0.05 + p.j)); } // cintilar
      const tam = Math.max(2, Math.round(D * 0.0042 * sc));
      const lut = p.az ? lutA : lutC;
      ctx.fillStyle = lut[Math.round(sh * 63)];
      ctx.fillRect(Math.round(cx + p.x * sc - tam / 2), Math.round(cy + p.y * sc - tam / 2), tam, tam);
    });
  }

  rodarCanvas(cv, redimensionar, desenhar);
})();
