// Elementos principais da tela
const arena = document.getElementById("arena");
const camadaItens = document.getElementById("camada-itens");
const pietro = document.getElementById("pietro");
const pietroRosto = pietro.querySelector(".pietro-rosto");

const textoFase = document.getElementById("texto-fase");
const textoPontos = document.getElementById("texto-pontos");
const textoVidas = document.getElementById("texto-vidas");
const barraDica = document.getElementById("barra-dica");

const telaInicial = document.getElementById("tela-inicial");
const telaFinal = document.getElementById("tela-final");
const tituloFinal = document.getElementById("titulo-final");
const mensagemFinal = document.getElementById("mensagem-final");
const finalPontos = document.getElementById("final-pontos");
const finalFase = document.getElementById("final-fase");

const btnIniciar = document.getElementById("btn-iniciar");
const btnReiniciar = document.getElementById("btn-reiniciar");
const btnTema = document.getElementById("btn-tema");
const btnEsquerda = document.getElementById("btn-esquerda");
const btnDireita = document.getElementById("btn-direita");

// Banco de alimentos saudáveis (Ciência da Nutrição)
const alimentosSaudaveis = [
  { emoji: "🍎", nome: "Maçã", dica: "A maçã tem fibras que ajudam na digestão e dão energia!" },
  { emoji: "🍌", nome: "Banana", dica: "A banana é rica em potássio, ótimo para os músculos!" },
  { emoji: "🥦", nome: "Brócolis", dica: "O brócolis tem vitaminas e cálcio que fortalecem o corpo!" },
  { emoji: "🥕", nome: "Cenoura", dica: "A cenoura tem vitamina A, que faz bem para a visão e a pele!" },
  { emoji: "💧", nome: "Água", dica: "A água hidrata o corpo e ajuda todos os órgãos a funcionarem!" },
  { emoji: "🍉", nome: "Melancia", dica: "A melancia tem muita água e vitaminas refrescantes!" },
  { emoji: "🥗", nome: "Salada", dica: "Folhas verdes trazem minerais essenciais para a saúde!" },
  { emoji: "🍊", nome: "Laranja", dica: "A laranja é fonte de vitamina C, que protege contra gripes!" },
  { emoji: "🥚", nome: "Ovo", dica: "O ovo tem proteínas que ajudam o corpo a crescer forte!" },
  { emoji: "🍇", nome: "Uva", dica: "A uva tem antioxidantes naturais que protegem nossas células!" }
];

// Banco de itens não saudáveis ou lixo (para desviar)
const itensNaoSaudaveis = [
  { emoji: "🥤", nome: "Refrigerante", dica: "Refrigerante tem excesso de açúcar e não hidrata como a água!" },
  { emoji: "🍟", nome: "Fritura", dica: "Muita gordura saturada faz mal ao coração quando comemos sempre!" },
  { emoji: "🍭", nome: "Pirulito", dica: "Doces ultraprocessados têm muito açúcar e causam cáries!" },
  { emoji: "🥫", nome: "Latinha", dica: "Lixo não é comida! Devemos jogar na lixeira reciclável!" },
  { emoji: "🍔", nome: "Ultraprocessado", dica: "Lanches industrializados têm excesso de sódio e conservantes!" },
  { emoji: "🗑️", nome: "Saco de Lixo", dica: "Opa! Lixo polui o piquenique e faz mal à saúde!" },
  { emoji: "🍩", nome: "Rosquinha", dica: "Ultraprocessados com muito açúcar dão energia rápida, mas sem nutrientes!" }
];

// Configurações das 5 fases (50 comidas saudáveis no total)
const TOTAL_FASES = 5;
const COMIDAS_POR_FASE = 10;
const META_TOTAL = TOTAL_FASES * COMIDAS_POR_FASE;

// Estado atual do jogo
let pontos = 0;
let vidas = 3;
let faseAtual = 1;
let jogoAtivo = false;
let arrastando = false;
let posicaoPietroX = 0;
let itensNaTela = [];
let tempoUltimoSpawn = 0;
let tempoUltimoQuadro = 0;
let tempoInicioPartida = 0;
let idAnimacao = null;

// Ajusta a altura para o portal que hospeda o jogo
function avisarAlturaPortal() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

// Aplica tema claro ou escuro
function aplicarTema(tema) {
  if (tema === "dark" || tema === "escuro") {
    document.body.classList.add("tema-escuro");
  } else {
    document.body.classList.remove("tema-escuro");
  }
  avisarAlturaPortal();
}

// Escuta mensagens enviadas pelo portal (tema e tela cheia)
window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    aplicarTema(dados.theme || dados.value);
  }

  if (dados.type === "vrgame:fullscreen") {
    if (dados.fullscreen && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!dados.fullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(avisarAlturaPortal, 150);
  }
});

// Botão interno para alternar tema claro/escuro
btnTema.addEventListener("click", () => {
  document.body.classList.toggle("tema-escuro");
  avisarAlturaPortal();
});

// Atualiza textos de fase, pontos e vidas na tela
function atualizarPainel() {
  textoFase.textContent = `${faseAtual} / ${TOTAL_FASES}`;
  textoPontos.textContent = `${pontos} / ${META_TOTAL}`;

  if (vidas > 0) {
    textoVidas.textContent = "❤️".repeat(vidas);
    textoVidas.setAttribute("aria-label", `${vidas} vidas restantes`);
  } else {
    textoVidas.textContent = "💔";
    textoVidas.setAttribute("aria-label", "Nenhuma vida restante");
  }
}

// Mostra uma mensagem educativa curta com cor de acerto ou erro
function mostrarDica(texto, tipo) {
  barraDica.textContent = texto;
  barraDica.className = `barra-dica ${tipo}`;
}

// Posiciona o Pietro dentro dos limites da arena
function moverPietroPara(novoX) {
  const larguraArena = arena.clientWidth;
  const metadePietro = pietro.offsetWidth / 2;
  const limiteMin = metadePietro + 6;
  const limiteMax = larguraArena - metadePietro - 6;

  posicaoPietroX = Math.max(limiteMin, Math.min(limiteMax, novoX));
  pietro.style.left = `${posicaoPietroX}px`;
}

// Eventos de clique e arraste (funciona tanto no mouse quanto no toque do celular)
arena.addEventListener("pointerdown", (evento) => {
  if (!jogoAtivo) return;
  arrastando = true;
  const retangulo = arena.getBoundingClientRect();
  moverPietroPara(evento.clientX - retangulo.left);
});

window.addEventListener("pointermove", (evento) => {
  if (!arrastando || !jogoAtivo) return;
  const retangulo = arena.getBoundingClientRect();
  moverPietroPara(evento.clientX - retangulo.left);
});

window.addEventListener("pointerup", () => {
  arrastando = false;
});

// Controles pelo teclado (setas esquerda e direita)
window.addEventListener("keydown", (evento) => {
  if (!jogoAtivo) return;
  if (evento.key === "ArrowLeft" || evento.key === "a" || evento.key === "A") {
    moverPietroPara(posicaoPietroX - 36);
  } else if (evento.key === "ArrowRight" || evento.key === "d" || evento.key === "D") {
    moverPietroPara(posicaoPietroX + 36);
  }
});

// Controles pelos botões inferiores
btnEsquerda.addEventListener("click", () => {
  if (jogoAtivo) moverPietroPara(posicaoPietroX - 42);
});

btnDireita.addEventListener("click", () => {
  if (jogoAtivo) moverPietroPara(posicaoPietroX + 42);
});

// Limpa todos os itens que estão caindo na tela
function limparItens() {
  itensNaTela.forEach((item) => item.elemento.remove());
  itensNaTela = [];
}

// Cria um novo item no topo do céu
function criarItemCaindo() {
  const larguraArena = arena.clientWidth;
  const ehSaudavel = Math.random() < 0.65;
  const lista = ehSaudavel ? alimentosSaudaveis : itensNaoSaudaveis;
  const sorteado = lista[Math.floor(Math.random() * lista.length)];

  const elemento = document.createElement("div");
  elemento.className = "item-caindo";
  elemento.innerHTML = `
    <span class="item-emoji">${sorteado.emoji}</span>
    <span class="item-rotulo">${sorteado.nome}</span>
  `;

  const margem = 36;
  const posX = margem + Math.random() * (larguraArena - margem * 2);
  const posY = -50;

  elemento.style.left = `${posX - 29}px`;
  elemento.style.top = `${posY}px`;
  camadaItens.appendChild(elemento);

  const velocidadeBase = 115 + (faseAtual - 1) * 28;
  const variacao = Math.random() * 25;

  itensNaTela.push({
    elemento,
    x: posX,
    y: posY,
    velocidade: velocidadeBase + variacao,
    saudavel: ehSaudavel,
    dica: sorteado.dica,
    nome: sorteado.nome
  });
}

// Verifica se o Pietro encostou no item
function verificarColisao(item) {
  const pietroTopo = arena.clientHeight - 18 - pietro.offsetHeight;
  const pietroBase = arena.clientHeight - 18;
  const itemCentroY = item.y + 29;

  const bateuVertical = itemCentroY + 22 >= pietroTopo && itemCentroY - 22 <= pietroBase;
  const distanciaHorizontal = Math.abs(item.x - posicaoPietroX);
  const bateuHorizontal = distanciaHorizontal < 54;

  return bateuVertical && bateuHorizontal;
}

// Muda a expressão do Pietro rapidamente
function animarRostoPietro(emoji) {
  pietroRosto.textContent = emoji;
  setTimeout(() => {
    if (jogoAtivo) pietroRosto.textContent = "😋";
  }, 600);
}

// Encerra o jogo (vitória ou derrota) e avisa o portal
function encerrarJogo(venceu) {
  jogoAtivo = false;
  cancelAnimationFrame(idAnimacao);
  limparItens();

  const tempoEmMs = Math.max(1000, Math.round(performance.now() - tempoInicioPartida));

  if (venceu) {
    tituloFinal.textContent = "🎉 Parabéns! Piquenique Completo!";
    mensagemFinal.textContent =
      "Você alimentou o Pietro com 50 comidas saudáveis e mostrou que entende tudo de alimentação equilibrada!";
    pietroRosto.textContent = "🥳";
  } else {
    tituloFinal.textContent = "😅 Fim de Jogo!";
    mensagemFinal.textContent =
      "As vidas acabaram! Lembre-se: pegue todas as comidas saudáveis antes que caiam no chão e desvie dos ultraprocessados e do lixo.";
    pietroRosto.textContent = "😵";
  }

  finalPontos.textContent = pontos;
  finalFase.textContent = faseAtual;
  telaFinal.classList.remove("oculto");
  avisarAlturaPortal();

  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontos,
      maxScore: META_TOTAL,
      timeMs: tempoEmMs,
      detail: {
        jogo: "alimente-seu-pietro",
        faseAlcancada: faseAtual,
        venceu: venceu
      }
    },
    "*"
  );
}

// Loop principal de animação do jogo
function loopJogo(tempoAtual) {
  if (!jogoAtivo) return;

  const deltaSegundos = Math.min(0.05, (tempoAtual - tempoUltimoQuadro) / 1000);
  tempoUltimoQuadro = tempoAtual;

  const intervaloSpawn = Math.max(700, 1450 - (faseAtual - 1) * 160);
  if (tempoAtual - tempoUltimoSpawn >= intervaloSpawn) {
    criarItemCaindo();
    tempoUltimoSpawn = tempoAtual;
  }

  const alturaChao = arena.clientHeight - 36;

  for (let i = itensNaTela.length - 1; i >= 0; i--) {
    const item = itensNaTela[i];
    item.y += item.velocidade * deltaSegundos;
    item.elemento.style.top = `${item.y}px`;

    // 1. Verifica se o Pietro pegou o item
    if (verificarColisao(item)) {
      item.elemento.remove();
      itensNaTela.splice(i, 1);

      if (item.saudavel) {
        pontos += 1;
        animarRostoPietro("😄");
        mostrarDica(`✅ ${item.nome}: ${item.dica}`, "acerto");

        const novaFase = Math.min(TOTAL_FASES, Math.floor(pontos / COMIDAS_POR_FASE) + 1);
        if (novaFase > faseAtual && pontos < META_TOTAL) {
          faseAtual = novaFase;
          mostrarDica(`⭐ Fase ${faseAtual}! Os alimentos vão cair um pouco mais rápido!`, "acerto");
        }

        atualizarPainel();

        if (pontos >= META_TOTAL) {
          encerrarJogo(true);
          return;
        }
      } else {
        vidas -= 1;
        animarRostoPietro("🤢");
        mostrarDica(`❌ ${item.nome}: ${item.dica}`, "erro");
        atualizarPainel();

        if (vidas <= 0) {
          encerrarJogo(false);
          return;
        }
      }
      continue;
    }

    // 2. Verifica se o item caiu no chão sem ser pego
    if (item.y + 45 >= alturaChao) {
      item.elemento.remove();
      itensNaTela.splice(i, 1);

      if (item.saudavel) {
        vidas -= 1;
        animarRostoPietro("😢");
        mostrarDica(`⚠️ ${item.nome} caiu no chão! Não deixe comida saudável desperdiçar!`, "erro");
        atualizarPainel();

        if (vidas <= 0) {
          encerrarJogo(false);
          return;
        }
      }
    }
  }

  idAnimacao = requestAnimationFrame(loopJogo);
}

// Inicia ou reinicia uma partida
function iniciarPartida() {
  pontos = 0;
  vidas = 3;
  faseAtual = 1;
  jogoAtivo = true;
  limparItens();

  telaInicial.classList.add("oculto");
  telaFinal.classList.add("oculto");
  pietroRosto.textContent = "😋";

  moverPietroPara(arena.clientWidth / 2);
  atualizarPainel();
  mostrarDica("Fase 1: Arraste o Pietro para pegar alimentos saudáveis!", "neutra");

  tempoInicioPartida = performance.now();
  tempoUltimoQuadro = tempoInicioPartida;
  tempoUltimoSpawn = tempoInicioPartida - 700;

  avisarAlturaPortal();
  idAnimacao = requestAnimationFrame(loopJogo);
}

btnIniciar.addEventListener("click", iniciarPartida);
btnReiniciar.addEventListener("click", iniciarPartida);

// Ajusta posição do Pietro se a janela mudar de tamanho
window.addEventListener("resize", () => {
  moverPietroPara(posicaoPietroX || arena.clientWidth / 2);
  avisarAlturaPortal();
});

// Inicialização ao carregar a página
window.addEventListener("load", () => {
  moverPietroPara(arena.clientWidth / 2);
  atualizarPainel();
  avisarAlturaPortal();
  window.parent.postMessage({ type: "vrgame:ready" }, "*");
});