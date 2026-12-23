/* =========================================================
   transicao.js — troca de página "entrando no buraco negro"

   - Saída: links com o atributo data-mergulho sugam a tela
     para um furo que cresce até cobrir tudo; só então a
     outra página abre
   - Chegada: a página nova se abre em círculo a partir do
     centro, com partículas sendo cuspidas para fora (o
     "outro lado" do buraco)
   - Ctrl+clique continua abrindo em outra aba, e quem
     prefere menos movimento troca de página direto

   Como as duas páginas conversam: antes de sair, a página
   grava "mergulho" no sessionStorage. O script no <head>
   da página nova vê essa marca e começa com a tela preta
   (classe .chegada), e a função chegar() abre o círculo.
   ========================================================= */

(function () {
  const AZUL_RGB = "46,91,255";
  const poucos = window.innerWidth < 700;   // menos partículas no celular
  let camadaAtual = null;
  let mergulhando = false;


  /* ---------- Peças das duas animações ---------- */

  /* canvas que cobre a tela inteira durante a transição */
  function criarCamada() {
    const c = document.createElement("canvas");
    c.className = "camada-transicao";
    c.setAttribute("aria-hidden", "true");
    const d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * d);
    c.height = Math.round(window.innerHeight * d);
    document.body.appendChild(c);
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0); // a partir daqui, desenha em pixels de CSS
    camadaAtual = c;
    return g;
  }

  function removerCamada() {
    if (camadaAtual) {
      camadaAtual.remove();
      camadaAtual = null;
    }
  }

  /* centro do efeito: a animação do topo (se estiver na tela) ou o meio da tela.
     A animação pode dizer onde fica o centro do desenho (data-cx e data-cy, em px);
     sem isso, vale o meio do canvas */
  function centroDaCena() {
    const cv = document.querySelector("canvas.escultura");
    const vw = window.innerWidth, vh = window.innerHeight;
    if (cv) {
      const r = cv.getBoundingClientRect();
      const x = r.left + (cv.dataset.cx ? parseFloat(cv.dataset.cx) : r.width / 2);
      const y = r.top + (cv.dataset.cy ? parseFloat(cv.dataset.cy) : r.height / 2);
      if (y > vh * 0.15 && y < vh * 0.85) {
        return { x: x, y: y, raio: parseFloat(cv.dataset.raio) || 0 };
      }
    }
    return { x: vw / 2, y: vh / 2, raio: 0 };
  }

  /* distância do centro até o canto mais longe da tela */
  function raioMax(c) {
    return Math.hypot(Math.max(c.x, window.innerWidth - c.x), Math.max(c.y, window.innerHeight - c.y));
  }

  /* rastros de partículas: ângulo (a), distância relativa (f), giro (w), brilho (b), azul ou não (az) */
  function criarRastros(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({
        a: Math.random() * Math.PI * 2,
        f: 0.15 + Math.random() * 0.95,
        w: 0.006 + Math.random() * 0.012,
        b: 0.35 + Math.random() * 0.65,
        az: Math.random() < 0.08,
        r: 0
      });
    }
    return out;
  }

  function corRastro() {
    return temaClaro() ? "11,13,18" : "230,233,240";
  }


  /* ---------- Saída ---------- */
  function mergulhar(url) {
    if (mergulhando) { return; }
    mergulhando = true;
    const g = criarCamada();
    const centro = centroDaCena(), diag = raioMax(centro), base = corRastro();
    const rastros = criarRastros(poucos ? 220 : 420);
    rastros.forEach(function (q) { q.r = diag * q.f; });
    document.dispatchEvent(new CustomEvent("mergulho")); // avisa as animações para serem sugadas também

    const t0 = performance.now();
    let ult = t0, foi = false;

    function irPara() {
      if (foi || !mergulhando) { return; }
      foi = true;
      clearTimeout(timerSeguranca);
      try { sessionStorage.setItem("mergulho", "1"); } catch (e) {}
      window.location.href = url;
    }
    /* segurança: se a animação falhar ou a aba for para segundo plano, troca de página mesmo assim */
    const timerSeguranca = setTimeout(irPara, DUR_MERGULHO + 700);

    function passo(agora) {
      if (!mergulhando || foi) { return; } // cancelado (a pessoa voltou pelo botão "voltar")
      /* o horário do quadro pode ser um pouco ANTERIOR ao clique: por isso o limite em 0
         (sem ele o progresso ficava negativo, o raio do furo também, e a animação quebrava) */
      const p = limitar01((agora - t0) / DUR_MERGULHO);
      const dt = Math.min(3, Math.max(0, (agora - ult) / 16.667));
      ult = agora;
      try { desenhar(p, dt); } catch (err) { irPara(); return; }
      if (p < 1) { requestAnimationFrame(passo); } else { irPara(); }
    }

    function desenhar(p, dt) {
      const vw = window.innerWidth, vh = window.innerHeight;
      g.clearRect(0, 0, vw, vh);

      /* a página escurece aos poucos */
      g.fillStyle = "rgba(0,0,0," + (0.65 * p * p) + ")";
      g.fillRect(0, 0, vw, vh);

      /* rastros sendo sugados em espiral, cada vez mais rápido */
      const rFuro = centro.raio + (diag * 1.05 - centro.raio) * p * p * p;
      const entrada = Math.min(1, p * 3);
      g.lineWidth = 1.4;
      g.lineCap = "round";
      rastros.forEach(function (q) {
        const x0 = centro.x + Math.cos(q.a) * q.r, y0 = centro.y + Math.sin(q.a) * q.r;
        q.r -= q.r * (0.012 + 0.1 * p * p) * dt;
        q.a += q.w * dt * (1 + 5 * p) * Math.min(5, diag * 0.35 / (q.r + diag * 0.05));
        if (q.r < rFuro) { return; } // já caiu no furo
        const x1 = centro.x + Math.cos(q.a) * q.r, y1 = centro.y + Math.sin(q.a) * q.r;
        g.strokeStyle = "rgba(" + (q.az ? AZUL_RGB : base) + "," + (entrada * (0.15 + 0.7 * p) * q.b) + ")";
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      });

      /* o furo cresce até engolir a tela */
      g.fillStyle = "#000";
      g.beginPath();
      g.arc(centro.x, centro.y, Math.max(0, rFuro), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(255,255,255," + (0.22 * (1 - p)) + ")";
      g.lineWidth = 1.5;
      g.stroke();
      if (p >= 1) { g.fillRect(0, 0, vw, vh); } // último quadro: tela toda preta
    }

    requestAnimationFrame(passo);
  }

  document.querySelectorAll("a[data-mergulho]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      /* Ctrl/Cmd/Shift/Alt ou botão do meio continuam abrindo em outra aba normalmente */
      if (reduzirMov || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      e.preventDefault();
      mergulhar(a.href);
    });
  });

  /* voltou pelo botão "voltar" e o navegador restaurou a página do cache: limpa o efeito */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      mergulhando = false;
      removerCamada();
      document.dispatchEvent(new CustomEvent("mergulho-reset"));
    }
  });


  /* ---------- Chegada ---------- */
  function chegar() {
    if (!root.classList.contains("chegada")) { return; }
    const g = criarCamada();
    g.fillStyle = "#000";
    g.fillRect(0, 0, window.innerWidth, window.innerHeight);
    root.classList.remove("chegada"); // a página volta a aparecer, ainda coberta pela camada preta

    const centro = centroDaCena(), diag = raioMax(centro), base = corRastro();
    const rastros = criarRastros(poucos ? 160 : 320);
    const t0 = performance.now();
    let fim = false;

    function terminar() {
      if (fim) { return; }
      fim = true;
      removerCamada();
      root.classList.remove("chegada", "chegada-pausa");
    }
    /* segurança: se a animação falhar ou a aba estiver em segundo plano, a página aparece mesmo assim */
    setTimeout(terminar, DUR_CHEGADA + 700);

    function passo(agora) {
      if (fim) { return; }
      const p = limitar01((agora - t0) / DUR_CHEGADA);
      try { desenhar(p); } catch (err) { terminar(); return; }
      if (p > 0.3) { root.classList.remove("chegada-pausa"); } // o texto do topo começa a subir
      if (p < 1) { requestAnimationFrame(passo); } else { terminar(); }
    }

    function desenhar(p) {
      const e = 1 - Math.pow(1 - p, 3);
      const vw = window.innerWidth, vh = window.innerHeight;
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, vw, vh);
      g.fillStyle = "#000";
      g.fillRect(0, 0, vw, vh);

      /* abre um círculo de borda suave no meio do preto */
      const R = diag * 1.15 * e;
      if (R > 1) {
        g.globalCompositeOperation = "destination-out";
        const grad = g.createRadialGradient(centro.x, centro.y, R * 0.7, centro.x, centro.y, R);
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.arc(centro.x, centro.y, R, 0, Math.PI * 2);
        g.fill();
      }

      /* partículas cuspidas para fora, em leve espiral */
      g.globalCompositeOperation = "source-over";
      g.lineWidth = 1.4;
      g.lineCap = "round";
      rastros.forEach(function (q) {
        const r1 = diag * 1.2 * e * q.f, r0 = r1 * (0.86 - 0.1 * (1 - p));
        const a = q.a + q.w * 40 * (1 - e);
        g.strokeStyle = "rgba(" + (q.az ? AZUL_RGB : base) + "," + ((1 - p) * q.b * 0.8) + ")";
        g.beginPath();
        g.moveTo(centro.x + Math.cos(a) * r0, centro.y + Math.sin(a) * r0);
        g.lineTo(centro.x + Math.cos(a) * r1, centro.y + Math.sin(a) * r1);
        g.stroke();
      });
    }

    requestAnimationFrame(passo);
  }

  try {
    chegar();
  } catch (err) {
    removerCamada();
    root.classList.remove("chegada", "chegada-pausa");
  }
})();
