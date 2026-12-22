/**
 * ============================================================================
 * LÓGICA DO PORTAL DA EQUIPE DIRIGENTE — XXI SGM 2027 (TODAS AS PASTAS)
 * Paróquia São Judas Tadeu - Taguatinga (Arquidiocese de Brasília)
 * ============================================================================
 * Este arquivo controla:
 * 1. Login protegido por senha da Equipe Dirigente (validada no Google Apps Script)
 * 2. Sincronização em nuvem (Google Planilhas) + Modo Local automático para testes
 * 3. Página Principal do SGM (alinhada ao DNS 2025 e MIV) + Calendário Oficial 2027
 * 4. Pasta de Finanças:
 *    - Submódulo Solicitações de Camisetas (Modelo 6 vencedor, quantitativo para
 *      malharia, divisão/encaminhamento por Equipe de Trabalho e controle individual
 *      de Pedido, Pago e Entregue + Preço de Custo editável)
 *    - Submódulos Eventos para Lucrar, Caixa & Orçamento e Escola do Encontro
 * 5. Pasta de Fichas:
 *    - Submódulo Pré-Inscrições Recebidas (integração com formulário público,
 *      triagem de idade/paróquia, botão WhatsApp 1-clique e status da Ficha Oficial)
 * 6. Pastas de Montagem, Palestras e Pós-Encontro (estruturadas para expansão futura)
 */

const CHAVES_LOCAL = {
  SENHA_SESSAO: "sgm2027_ed_senha_sessao",
  CAMISETAS: "sgm2027_ed_pedidos_camisetas_local",
  PRE_INSCRICOES: "sgm2027_ed_pre_inscricoes_local",
  ESTADO_ED: "sgm2027_ed_estado_geral_local"
};

// Estado central em memória durante o uso do Portal
const ESTADO_PORTAL = {
  senhaAtiva: "",
  modoNuvem: false,
  submoduloAtual: "inicio_sgm",
  modoQuantitativoMalharia: "todos", // "todos" ou "nao_pedidos"
  filtrosCamisetas: {
    equipe: "TODAS",
    status: "TODOS",
    busca: ""
  },
  filtrosFichas: {
    status: "TODOS",
    busca: ""
  },
  pedidosCamisetas: [],
  preInscricoes: [],
  dadosED: criarDadosEDPadrao()
};

// URL oficial do Google Agenda incorporado no site da Paróquia São Judas Tadeu (Taguatinga-DF)
const URL_GOOGLE_AGENDA_PAROQUIA =
  "https://calendar.google.com/calendar/embed?wkst=1&ctz=America%2FSao_Paulo&hl=pt_BR&showTitle=0&showPrint=0&showTz=0&bgcolor=%23ffffff&src=Y183ODUxZWViMzIwYWIwOTI2M2NhY2I2OWFmMTkzYjdiMjU5ZmIyYmQ0MDVlYzRiYjNiODU2MjBjMDhkMzBkODcxQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y184YzRjMDNiNTEzOWZlNDJlNmM2ZjlkZjVmNDk4NzMzZWFjMDM0MTA1YzIwZDUwODA3YzQyYjk4MDQ2NzNiZGY5QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y18yYmEyYzA3MzQxYTMyNDZiMDljNzJjZjU5ZDEzYzFjYzQ4ZjZhY2FmOTg0OGM1Yzk3YWU3Y2M2NDYzZTFhNjU1QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19hMWI0YWI3NDM1NjQwZmNjMDZmODI4ZDRlMTNlYWEwOGMyMGU3ZmYzMTQxNGYzZTBhNDFmNWY4OWEzMWU0NGUzQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19lN2RlZjBmNDJlMWQ2YTllNDFiYWFjN2I3MTkzNjJjNjk0ZDMxMTE4ODViNDBkY2VlYWZkZWFhNTljNmRkOGE1QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19lOGRjYzc5N2U2ODVhNmJhNmZhMGNlNjEzYjJlMzlkYzc4MTJjZDY0ODg4NWYzNmFjMDE2NTU2MzQxNDQ3MmI1QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19jNmViN2Y4OTZlYjg4ODFiMTYyNWFkYmNmMDQ3OGUwYzEzMzZkNDRjOWVjZWI2ZGFkMDI2MTBjYzdkOTg4NmZkQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y182MDEwYzI0MzdlNmJkMWIyOTcxMGJjNDk3ZGIyNDY5YjBmYjE2MTdjYWY2NDZjN2UxMmViMmU4ZThkMTdjNDQxQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y182YzY3MzZkN2YwNTZhZGEzYThiYzM2ZGZjM2ExNjJhOGM1MTFkYjRlM2E3NmY0MWVlM2E5ODk1MzRiZDc2MTY5QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19mYWY2YTQwYTA2MTU2OTdmMTdhMTkwNzZjNDJiZDA4Mzk0NGRhNjI0MGJiMmUyMTE0MmEwMWMxMmQ5Yjk1OGY1QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y18xZDdhODBjZmEyMmI0OTA2NzMyZmExZWQ0MGU3MzY5OGYyODYxZmJmOTczMGVlYzgxZmUzMDJkYzM3NDk2NGIwQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y183YTQ2NTE5ZjVlZTgwZDFmNjE1OTkwNTQ0NGY0ODViNDQ2YjRhM2MzY2VlYjhlMjdmODg4NmU0MjQ1ZmUyZGYzQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y181ZDZkODRiMTk0ZTFlMzliNmM5OWQ0YjgxZThkYWE1OGUzZjUzNWYyNmUyYjg4Y2FkNjEzM2VmOTkxMjRlOGY2QGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=Y19kMjVhMjFhNzcxZjMwZGU3MGVjNjViN2Q4NThkODQ3YzQ2MTI0MjdiMzM2Y2NhNmNhY2I3MmNmY2MzZmJjMTkzQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&color=%23d50000&color=%234fc3f7&color=%23ab47bc&color=%23202124&color=%23ec407a&color=%230f9d58&color=%23795548&color=%237cb342&color=%234285f4&color=%23f9ab00&color=%239e9e9e&color=%23673ab7&color=%23d7ccc8&color=%23f8bbd0&mode=MONTH";

/**
 * Datas oficiais do XXI Segue-me e marcos principais extraídos do Calendário Paroquial 2027
 */
function criarCalendarioOficial2027() {
  return [
    { id: "sgm-01", titulo: "💰 BARRACÃO - SEGUE-ME (Ação de Renda)", dataInicio: "2027-02-14", dataFim: "2027-02-14", origem: "sgm", categoria: "evento_lucro", status: "confirmado", observacoes: "Domingo de Barracão reservado para o Segue-me no Calendário Paroquial." },
    { id: "sgm-02", titulo: "Formação do Grupo Executivo / Segue-me", dataInicio: "2027-02-21", dataFim: "2027-02-21", origem: "sgm", categoria: "formacao", status: "confirmado", observacoes: "Formação oficial da equipe executiva (Comando e Espiritualizadores)." },
    { id: "sgm-03", titulo: "Formação de Coordenadores / Segue-me", dataInicio: "2027-03-14", dataFim: "2027-03-14", origem: "sgm", categoria: "formacao", status: "confirmado", observacoes: "Formação dos coordenadores das equipes de trabalho." },
    { id: "sgm-04", titulo: "1ª Espiritualização + 💰 BARRACÃO - SEGUE-ME", dataInicio: "2027-04-04", dataFim: "2027-04-04", origem: "sgm", categoria: "evento_lucro", status: "confirmado", observacoes: "1ª Espiritualização do XXI Encontro e 2º domingo de Barracão do Segue-me." },
    { id: "sgm-05", titulo: "2ª Espiritualização / Segue-me", dataInicio: "2027-04-18", dataFim: "2027-04-18", origem: "sgm", categoria: "espiritualizacao", status: "confirmado", observacoes: "Preparação espiritual das equipes do XXI Encontro." },
    { id: "sgm-06", titulo: "Formação Tios Táxi / Segue-me", dataInicio: "2027-05-02", dataFim: "2027-05-02", origem: "sgm", categoria: "formacao", status: "confirmado", observacoes: "Alinhamento com os Tios Táxi do XXI Encontro." },
    { id: "sgm-07", titulo: "3ª Espiritualização / Segue-me", dataInicio: "2027-05-08", dataFim: "2027-05-08", origem: "sgm", categoria: "espiritualizacao", status: "confirmado", observacoes: "Sábado — 3ª Espiritualização oficial." },
    { id: "sgm-08", titulo: "Prévia do Ensaio Geral / Segue-me", dataInicio: "2027-05-16", dataFim: "2027-05-16", origem: "sgm", categoria: "ensaio", status: "confirmado", observacoes: "Alinhamento prévio das equipes para o Ensaio Geral." },
    { id: "sgm-09", titulo: "4ª Espiritualização / Segue-me", dataInicio: "2027-05-30", dataFim: "2027-05-30", origem: "sgm", categoria: "espiritualizacao", status: "confirmado", observacoes: "Última espiritualização antes do Ensaio Geral." },
    { id: "sgm-10", titulo: "Ensaio Geral / Segue-me", dataInicio: "2027-06-06", dataFim: "2027-06-06", origem: "sgm", categoria: "ensaio", status: "confirmado", observacoes: "Ensaio Geral com todas as equipes de trabalho." },
    { id: "sgm-11", titulo: "Hora Santa / Segue-me", dataInicio: "2027-06-11", dataFim: "2027-06-11", origem: "sgm", categoria: "espiritualizacao", status: "confirmado", observacoes: "Adoração e oração pelo XXI Encontro." },
    { id: "sgm-12", titulo: "Conversa com os Pais / Segue-me", dataInicio: "2027-06-12", dataFim: "2027-06-12", origem: "sgm", categoria: "reuniao_ed", status: "confirmado", observacoes: "Encontro de orientação com os pais dos encontristas." },
    { id: "sgm-13", titulo: "Missa de Entrega / Segue-me", dataInicio: "2027-06-16", dataFim: "2027-06-16", origem: "sgm", categoria: "missa", status: "confirmado", observacoes: "Quarta-feira — Missa de entrega das equipes antes do encontro." },
    { id: "sgm-14", titulo: "🌟 XXI ENCONTRO DO SEGUE-ME (Data Oficial)", dataInicio: "2027-06-18", dataFim: "2027-06-20", origem: "sgm", categoria: "retiro", status: "confirmado", observacoes: "Sexta a Domingo — XXI Encontro do Segue-me • Padroeira: Nossa Senhora Aparecida." },
    { id: "sgm-15", titulo: "Missa de Avaliação / Segue-me (1ª)", dataInicio: "2027-06-23", dataFim: "2027-06-23", origem: "sgm", categoria: "missa", status: "confirmado", observacoes: "Quarta-feira após o XXI Encontro." },
    { id: "sgm-16", titulo: "Missa de Avaliação / Segue-me (2ª)", dataInicio: "2027-06-30", dataFim: "2027-06-30", origem: "sgm", categoria: "missa", status: "confirmado", observacoes: "Encerramento das avaliações do XXI Encontro." },
    { id: "sgm-17", titulo: "💰 ALMOÇO - SEGUE-ME (Ação de Renda)", dataInicio: "2027-07-04", dataFim: "2027-07-04", origem: "sgm", categoria: "evento_lucro", status: "confirmado", observacoes: "Almoço paroquial reservado para o Segue-me no Calendário Paroquial." },
    { id: "par-01", titulo: "Festa e Missa de Nossa Senhora Aparecida (Padroeira do XXI SGM)", dataInicio: "2027-10-12", dataFim: "2027-10-12", origem: "paroquia", categoria: "festa_paroquial", status: "confirmado", observacoes: "Missa às 08h na Paróquia São Judas Tadeu." },
    { id: "par-02", titulo: "Festa do Padroeiro São Judas Tadeu (+ Barracão)", dataInicio: "2027-10-28", dataFim: "2027-10-28", origem: "paroquia", categoria: "festa_paroquial", status: "confirmado", observacoes: "Novena de 19 a 27/10; festa com barraquinhas em 23 e 24/10; dia do padroeiro em 28/10." }
  ];
}

/**
 * Cria a estrutura inicial limpa do XXI Encontro (saldo inicial R$ 0,00 e
 * custo da camiseta R$ 0,00 aguardando cotação na malharia).
 */
function criarDadosEDPadrao() {
  return {
    custoCamisetaMalharia: 0,
    fornecedorMalharia: "",
    dataEncontroTexto: "18, 19 e 20 de Junho de 2027 (Confirmado no Calendário Paroquial)",
    calendario2027: criarCalendarioOficial2027(),
    eventosLucro: [
      {
        id: "ev-1",
        nome: "Noite do Pastel / Pizza Pós-Missa",
        tipo: "Barraca / Gastronomia",
        status: "aguardando_calendario",
        mesDesejado: "2027-03",
        qtdEstimada: 250,
        precoUnitario: 20,
        custoEstimado: 1800,
        observacoes: "Giro rápido após as missas de domingo para formar o caixa inicial."
      },
      {
        id: "ev-2",
        nome: "Ação entre Amigos / Rifa XXI SGM",
        tipo: "Rifa / Sorteio",
        status: "planejado",
        mesDesejado: "2027-04",
        qtdEstimada: 500,
        precoUnitario: 10,
        custoEstimado: 500,
        observacoes: "Buscar prêmios doados para maximizar o lucro líquido do encontro."
      },
      {
        id: "ev-3",
        nome: "Almoço Paroquial em Prol do XXI Encontro",
        tipo: "Almoço Comunitário",
        status: "aguardando_calendario",
        mesDesejado: "2027-06",
        qtdEstimada: 200,
        precoUnitario: 45,
        custoEstimado: 3500,
        observacoes: "Reservar salão paroquial assim que sair o calendário oficial."
      }
    ],
    orcamentoCategorias: [
      { id: "orc-1", categoria: "Cozinha e Alimentação (3 dias)", valorOrcado: 6500 },
      { id: "orc-2", categoria: "Escola do Encontro (Limpeza, Vigia e Adaptações)", valorOrcado: 2500 },
      { id: "orc-3", categoria: "Montagem, Som e Iluminação", valorOrcado: 2200 },
      { id: "orc-4", categoria: "Secretaria, Gráfica e Fichas", valorOrcado: 1500 },
      { id: "orc-5", categoria: "Liturgia, Vigília e Espiritualidade", valorOrcado: 900 },
      { id: "orc-6", categoria: "Reserva de Segurança Financeira", valorOrcado: 1400 }
    ],
    movimentacoesCaixa: [],
    escolas: [
      {
        id: "esc-1",
        nome: "Opção 1 — Escola na Região de Taguatinga (Editar nome)",
        endereco: "Próxima à Paróquia São Judas Tadeu",
        contato: "Direção Escolar",
        custoTotalEstimado: 2300,
        qtdSalas: 8,
        status: "Em mapeamento",
        observacoes: "Verificar disponibilidade de quadra/auditório, cozinha e salas para os círculos."
      }
    ]
  };
}

// Títulos amigáveis exibidos na barra superior para cada submódulo
const TITULOS_SUBMODULOS = {
  inicio_sgm: { pasta: "inicio", titulo: "Apresentação do Segue-me & XXI Encontro (2027)" },
  inicio_calendario: { pasta: "inicio", titulo: "Calendário Oficial 2027 — SGM & Paróquia São Judas Tadeu" },
  fin_camisetas: { pasta: "financas", titulo: "Pasta de Finanças • Solicitações de Camisetas (Modelo 6)" },
  fin_eventos: { pasta: "financas", titulo: "Pasta de Finanças • Eventos para Lucrar" },
  fin_caixa: { pasta: "financas", titulo: "Pasta de Finanças • Livro Caixa & Orçamento" },
  fin_escola: { pasta: "financas", titulo: "Pasta de Finanças • Escola do Encontro" },
  fic_pre_inscricao: { pasta: "fichas", titulo: "Pasta de Fichas • Pré-Inscrições Recebidas" },
  pasta_montagem: { pasta: "montagem", titulo: "Pasta de Montagem • Espaço da Equipe Dirigente" },
  pasta_palestras: { pasta: "palestras", titulo: "Pasta de Palestras • Espaço da Equipe Dirigente" },
  pasta_pos_encontro: { pasta: "pos_encontro", titulo: "Pasta de Pós-Encontro • Espaço da Equipe Dirigente" }
};

/* ============================================================================
   1. INICIALIZAÇÃO, AUTENTICAÇÃO COM SENHA E COMUNICAÇÃO COM A PLANILHA
   ============================================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const urlApi = (CONFIG_SGM.URL_API_PLANILHA || "").trim();
  ESTADO_PORTAL.modoNuvem = urlApi.startsWith("https://script.google.com/");

  // Eventos fixos da interface
  document.getElementById("formLoginED").addEventListener("submit", processarLoginED);
  document.getElementById("btnSincronizarAgora").addEventListener("click", () => sincronizarDadosCompletos(true));
  document.getElementById("btnModoSigiloED").addEventListener("click", alternarModoSigilo);
  document.getElementById("btnSairED").addEventListener("click", sairDoPortal);
  document.getElementById("btnFecharModalED").addEventListener("click", fecharModalED);
  document.getElementById("modalFundoED").addEventListener("click", (e) => {
    if (e.target.id === "modalFundoED") fecharModalED();
  });
  document.getElementById("btnMenuMobile").addEventListener("click", () => {
    document.getElementById("sidebarED").classList.toggle("aberta");
  });

  // Se o membro da ED já digitou a senha nesta sessão do navegador, restaura automaticamente
  const senhaSalva = sessionStorage.getItem(CHAVES_LOCAL.SENHA_SESSAO);
  if (senhaSalva) {
    tentarAutenticarECarregar(senhaSalva, true);
  } else if (!ESTADO_PORTAL.modoNuvem) {
    // Em modo de demonstração local (antes de colar a URL da planilha), avisa a senha padrão de teste
    const aviso = document.getElementById("erroLoginED");
    aviso.style.background = "#FEF3C7";
    aviso.style.color = "#92400E";
    aviso.textContent = "🧪 Modo de Teste Local ativo: use a senha padrão sgm2027 para testar todo o portal antes de conectar a Planilha Google.";
    aviso.classList.remove("oculto");
  }
});

async function processarLoginED(e) {
  e.preventDefault();
  const senha = document.getElementById("inputSenhaED").value.trim();
  if (!senha) return;
  await tentarAutenticarECarregar(senha, false);
}

async function tentarAutenticarECarregar(senha, silencioso) {
  const btn = document.getElementById("btnEntrarED");
  const erroEl = document.getElementById("erroLoginED");
  btn.disabled = true;
  btn.textContent = "⏳ Verificando acesso...";
  if (!silencioso) erroEl.classList.add("oculto");

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      const resposta = await chamarApiPlanilha({
        acao: "carregar_tudo",
        senha
      });
      aplicarDadosRecebidosNuvem(resposta);
    } else {
      // Validação apenas para teste local no computador enquanto URL_API_PLANILHA está vazia
      if (senha !== "sgm2027") {
        throw new Error("No modo local de teste, a senha padrão é: sgm2027");
      }
      carregarDadosLocais();
    }

    ESTADO_PORTAL.senhaAtiva = senha;
    sessionStorage.setItem(CHAVES_LOCAL.SENHA_SESSAO, senha);

    document.getElementById("telaLoginED").classList.add("oculto");
    document.getElementById("portalAplicacao").classList.remove("oculto");

    atualizarIndicadorSincronizacao(
      ESTADO_PORTAL.modoNuvem
        ? "✓ Conectado à Planilha Google em tempo real"
        : "🧪 Modo Local (conecte a Planilha em config-portal.js para uso online)"
    );
    atualizarContadoresMenu();
    renderizarSubmoduloAtual();
  } catch (erro) {
    sessionStorage.removeItem(CHAVES_LOCAL.SENHA_SESSAO);
    erroEl.style.background = "";
    erroEl.style.color = "";
    erroEl.textContent = erro.message || "Não foi possível validar a senha.";
    erroEl.classList.remove("oculto");
  } finally {
    btn.disabled = false;
    btn.textContent = "🔒 Entrar no Portal da ED";
  }
}

/**
 * Envia requisições POST para o Google Apps Script usando text/plain para evitar
 * bloqueios de segurança CORS nos navegadores de celular e computador.
 */
async function chamarApiPlanilha(pacote) {
  const urlApi = (CONFIG_SGM.URL_API_PLANILHA || "").trim();
  const resp = await fetch(urlApi, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      ...pacote,
      senha: pacote.senha || ESTADO_PORTAL.senhaAtiva
    })
  });
  const json = await resp.json();
  if (!json.ok) {
    throw new Error(json.mensagem || "Erro retornado pela Planilha Google.");
  }
  return json;
}

function aplicarDadosRecebidosNuvem(resposta) {
  ESTADO_PORTAL.pedidosCamisetas = Array.isArray(resposta.pedidosCamisetas)
    ? resposta.pedidosCamisetas.map(normalizarItemCamiseta)
    : [];
  ESTADO_PORTAL.preInscricoes = Array.isArray(resposta.preInscricoes)
    ? resposta.preInscricoes.map(normalizarPreInscricao)
    : [];

  const padrao = criarDadosEDPadrao();
  const salvo = resposta.estadoED && typeof resposta.estadoED === "object" ? resposta.estadoED : {};
  const calendarioSalvo = Array.isArray(salvo.calendario2027) ? salvo.calendario2027 : [];
  const ehCalendarioProvisorioAntigo =
    calendarioSalvo.length === 0 ||
    calendarioSalvo.every((i) => ["cal-1", "cal-2", "cal-3"].includes(i.id));

  ESTADO_PORTAL.dadosED = {
    ...padrao,
    ...salvo,
    dataEncontroTexto:
      !salvo.dataEncontroTexto || String(salvo.dataEncontroTexto).includes("A definir")
        ? padrao.dataEncontroTexto
        : salvo.dataEncontroTexto,
    calendario2027: ehCalendarioProvisorioAntigo ? padrao.calendario2027 : calendarioSalvo,
    eventosLucro: Array.isArray(salvo.eventosLucro) ? salvo.eventosLucro : padrao.eventosLucro,
    orcamentoCategorias: Array.isArray(salvo.orcamentoCategorias) ? salvo.orcamentoCategorias : padrao.orcamentoCategorias,
    movimentacoesCaixa: Array.isArray(salvo.movimentacoesCaixa) ? salvo.movimentacoesCaixa : padrao.movimentacoesCaixa,
    escolas: Array.isArray(salvo.escolas) ? salvo.escolas : padrao.escolas
  };
}

function carregarDadosLocais() {
  const camisetasSalvas = JSON.parse(localStorage.getItem(CHAVES_LOCAL.CAMISETAS) || "[]");
  const fichasSalvas = JSON.parse(localStorage.getItem(CHAVES_LOCAL.PRE_INSCRICOES) || "[]");
  const estadoSalvo = JSON.parse(localStorage.getItem(CHAVES_LOCAL.ESTADO_ED) || "null");

  ESTADO_PORTAL.pedidosCamisetas = camisetasSalvas.map(normalizarItemCamiseta);
  ESTADO_PORTAL.preInscricoes = fichasSalvas.map(normalizarPreInscricao);
  const padrao = criarDadosEDPadrao();
  if (estadoSalvo) {
    const cal = Array.isArray(estadoSalvo.calendario2027) ? estadoSalvo.calendario2027 : [];
    const ehAntigo = cal.length === 0 || cal.every((i) => ["cal-1", "cal-2", "cal-3"].includes(i.id));
    ESTADO_PORTAL.dadosED = {
      ...padrao,
      ...estadoSalvo,
      dataEncontroTexto:
        !estadoSalvo.dataEncontroTexto || String(estadoSalvo.dataEncontroTexto).includes("A definir")
          ? padrao.dataEncontroTexto
          : estadoSalvo.dataEncontroTexto,
      calendario2027: ehAntigo ? padrao.calendario2027 : cal
    };
  } else {
    ESTADO_PORTAL.dadosED = padrao;
  }
}

function salvarDadosLocais() {
  localStorage.setItem(CHAVES_LOCAL.CAMISETAS, JSON.stringify(ESTADO_PORTAL.pedidosCamisetas));
  localStorage.setItem(CHAVES_LOCAL.PRE_INSCRICOES, JSON.stringify(ESTADO_PORTAL.preInscricoes));
  localStorage.setItem(CHAVES_LOCAL.ESTADO_ED, JSON.stringify(ESTADO_PORTAL.dadosED));
}

function normalizarBooleano(v) {
  if (typeof v === "boolean") return v;
  const txt = String(v || "").trim().toUpperCase();
  return txt === "TRUE" || txt === "SIM" || txt === "1";
}

function normalizarItemCamiseta(item) {
  const corTexto = String(item.cor || "Branca");
  return {
    id: String(item.id || "cam-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
    pedidoGrupoId: String(item.pedidoGrupoId || ""),
    dataHora: String(item.dataHora || new Date().toLocaleString("pt-BR")),
    equipe: String(item.equipe || "Equipe Dirigente (ED)"),
    nome: String(item.nome || ""),
    telefone: String(item.telefone || ""),
    cor: corTexto.toLowerCase().includes("marinho") ? "Azul-Marinho" : "Branca",
    tamanho: String(item.tamanho || "M").toUpperCase(),
    formaPagamento: String(item.formaPagamento || "PIX"),
    valorUnitario: Number(item.valorUnitario) || 35,
    pedidoMalharia: normalizarBooleano(item.pedidoMalharia),
    pago: normalizarBooleano(item.pago),
    entregue: normalizarBooleano(item.entregue)
  };
}

function normalizarPreInscricao(item) {
  const dataNasc = String(item.dataNascimento || "");
  const idadeCalc = CONFIG_SGM.calcularIdade(dataNasc);
  return {
    id: String(item.id || "pre-" + Date.now()),
    dataHora: String(item.dataHora || new Date().toLocaleString("pt-BR")),
    nome: String(item.nome || ""),
    dataNascimento: dataNasc,
    idade: idadeCalc !== "" ? idadeCalc : (item.idade ?? ""),
    telefone: String(item.telefone || ""),
    telefone2: String(item.telefone2 || ""),
    endereco: String(item.endereco || ""),
    paroquia: String(item.paroquia || ""),
    statusContato: String(item.statusContato || "aguardando_contato"),
    observacoes: String(item.observacoes || "")
  };
}

async function sincronizarDadosCompletos(mostrarAviso) {
  try {
    atualizarIndicadorSincronizacao("⏳ Sincronizando dados...");
    if (ESTADO_PORTAL.modoNuvem) {
      const resp = await chamarApiPlanilha({ acao: "carregar_tudo" });
      aplicarDadosRecebidosNuvem(resp);
      atualizarIndicadorSincronizacao("✓ Dados atualizados da Planilha Google");
    } else {
      carregarDadosLocais();
      atualizarIndicadorSincronizacao("🧪 Dados locais recarregados");
    }
    atualizarContadoresMenu();
    renderizarSubmoduloAtual();
    if (mostrarAviso) mostrarToast("🔄 Dados atualizados com sucesso!");
  } catch (erro) {
    atualizarIndicadorSincronizacao("⚠️ Falha ao sincronizar");
    mostrarToast("Erro ao sincronizar: " + erro.message);
  }
}

async function persistirEstadoGeralED(mensagemSucesso) {
  try {
    atualizarIndicadorSincronizacao("⏳ Salvando alterações...");
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "salvar_estado_ed",
        estadoED: ESTADO_PORTAL.dadosED
      });
      atualizarIndicadorSincronizacao("✓ Salvo na Planilha Google");
    } else {
      salvarDadosLocais();
      atualizarIndicadorSincronizacao("🧪 Salvo localmente");
    }
    if (mensagemSucesso) mostrarToast(mensagemSucesso);
  } catch (erro) {
    atualizarIndicadorSincronizacao("⚠️ Erro ao salvar");
    mostrarToast("Não foi possível salvar: " + erro.message);
  }
}

function atualizarIndicadorSincronizacao(texto) {
  const el = document.getElementById("statusSincronizacao");
  if (el) el.textContent = texto;
}

function atualizarContadoresMenu() {
  const elCam = document.getElementById("badgeMenuCamisetas");
  const elFic = document.getElementById("badgeMenuFichas");
  if (elCam) elCam.textContent = ESTADO_PORTAL.pedidosCamisetas.length;
  if (elFic) {
    const pendentes = ESTADO_PORTAL.preInscricoes.filter((p) => p.statusContato === "aguardando_contato").length;
    elFic.textContent = pendentes > 0 ? `${pendentes} novas` : ESTADO_PORTAL.preInscricoes.length;
  }
}

function alternarModoSigilo() {
  const ativo = document.body.classList.toggle("modo-sigilo");
  document.getElementById("btnModoSigiloED").textContent = ativo
    ? "🙈 Sigilo: Ligado"
    : "👁️ Sigilo: Desligado";
}

function sairDoPortal() {
  sessionStorage.removeItem(CHAVES_LOCAL.SENHA_SESSAO);
  ESTADO_PORTAL.senhaAtiva = "";
  document.getElementById("inputSenhaED").value = "";
  document.getElementById("portalAplicacao").classList.add("oculto");
  document.getElementById("telaLoginED").classList.remove("oculto");
}

/* ============================================================================
   2. NAVEGAÇÃO ENTRE PASTAS DA ED E SUBMÓDULOS
   ============================================================================ */

function selecionarSubmodulo(codigoSubmodulo) {
  ESTADO_PORTAL.submoduloAtual = codigoSubmodulo;
  const info = TITULOS_SUBMODULOS[codigoSubmodulo] || TITULOS_SUBMODULOS.inicio_sgm;

  document.getElementById("tituloSubmoduloAtual").textContent = info.titulo;

  // Destaca a pasta e o submódulo ativos no menu lateral esquerdo
  document.querySelectorAll(".titulo-pasta").forEach((btn) => {
    btn.classList.toggle("ativo", btn.dataset.pasta === info.pasta);
  });
  document.querySelectorAll(".item-submodulo").forEach((btn) => {
    btn.classList.toggle("ativo", btn.dataset.sub === codigoSubmodulo);
  });

  // Fecha o menu lateral automaticamente em telas de celular
  document.getElementById("sidebarED").classList.remove("aberta");

  renderizarSubmoduloAtual();
}

function renderizarSubmoduloAtual() {
  const palco = document.getElementById("conteudoPortalED");
  const sub = ESTADO_PORTAL.submoduloAtual;

  if (sub === "inicio_sgm") palco.innerHTML = htmlInicioSGM();
  else if (sub === "inicio_calendario") palco.innerHTML = htmlCalendarioOficial();
  else if (sub === "fin_camisetas") palco.innerHTML = htmlFinancasCamisetas();
  else if (sub === "fin_eventos") palco.innerHTML = htmlFinancasEventos();
  else if (sub === "fin_caixa") palco.innerHTML = htmlFinancasCaixa();
  else if (sub === "fin_escola") palco.innerHTML = htmlFinancasEscola();
  else if (sub === "fic_pre_inscricao") palco.innerHTML = htmlFichasPreInscricao();
  else if (sub === "pasta_montagem") palco.innerHTML = htmlPastaFutura("Pasta de Montagem", "🛠️", "Infraestrutura física, layout da escola, som, iluminação e logística de montagem do XXI Encontro.");
  else if (sub === "pasta_palestras") palco.innerHTML = htmlPastaFutura("Pasta de Palestras", "🎤", "Acompanhamento sigiloso de temas, convites e preparação dos palestrantes conforme as diretrizes do DNS.");
  else if (sub === "pasta_pos_encontro") palco.innerHTML = htmlPastaFutura("Pasta de Pós-Encontro", "🌱", "Perseverança dos novos seguidores, integração nas pastorais paroquiais e calendário de reuniões pós-encontro.");
}

/* ============================================================================
   3. MÓDULO PRINCIPAL: PÁGINA INTRODUTÓRIA DO SGM & CALENDÁRIO OFICIAL 2027
   ============================================================================ */

function obterUrlPublica(arquivoHtml) {
  return new URL("./" + arquivoHtml, window.location.href).href;
}

function copiarTextoAreaTransferencia(texto, mensagemFeedback) {
  navigator.clipboard.writeText(texto).then(() => {
    mostrarToast(mensagemFeedback || "📋 Copiado para a área de transferência!");
  }).catch(() => {
    // Alternativa caso o navegador peça confirmação manual
    window.prompt("Copie o texto abaixo (Ctrl+C):", texto);
  });
}

function htmlInicioSGM() {
  const esc = CONFIG_SGM.escaparHtml;
  const urlCamisetas = obterUrlPublica("camisetas.html");
  const urlPreInscricao = obterUrlPublica("pre-inscricao.html");
  const qtdCamisetas = ESTADO_PORTAL.pedidosCamisetas.length;
  const qtdPreInscritos = ESTADO_PORTAL.preInscricoes.length;
  const proximasDatas = [...ESTADO_PORTAL.dadosED.calendario2027]
    .sort((a, b) => String(a.dataInicio).localeCompare(String(b.dataInicio)))
    .slice(0, 4);

  return `
    <section class="hero-intro">
      <span class="etiqueta-dourada">${esc(CONFIG_SGM.ARQUIDIOCESE)} • ${esc(CONFIG_SGM.PAROQUIA)}</span>
      <h2>${esc(CONFIG_SGM.ENCONTRO)} (${CONFIG_SGM.ANO})</h2>
      <p>
        Bem-vindos ao Portal Integrado da <strong>Equipe Dirigente (ED)</strong>. O <strong>Segue-me</strong> — nascido na Arquidiocese de Brasília em 1979 — é um movimento paroquial de evangelização da juventude em comunhão com a família e a comunidade, regido pelo <strong>Documento Nacional do Segue-me (DNS)</strong>.
      </p>
      <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
        <span class="etiqueta etiqueta-bege">🙏 Padroeira do XXI Encontro: <strong>${esc(CONFIG_SGM.PADROEIRA)}</strong></span>
        <span class="etiqueta etiqueta-bege">📅 Data do Encontro: <strong>${esc(ESTADO_PORTAL.dadosED.dataEncontroTexto)}</strong></span>
      </div>
    </section>

    <div class="grade-metricas">
      <div class="cartao-metrica destaque">
        <span class="rotulo">Camiseta Oficial (Modelo 6)</span>
        <strong class="valor">${qtdCamisetas} peça(s)</strong>
        <small>Solicitadas pelas Equipes de Trabalho</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Pré-Inscrições (Fichas)</span>
        <strong class="valor">${qtdPreInscritos} jovem(ns)</strong>
        <small>Cadastrados para contato da Pasta de Fichas</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Calendário Oficial 2027</span>
        <strong class="valor">${ESTADO_PORTAL.dadosED.calendario2027.length} marco(s)</strong>
        <small>Datas do SGM e da Paróquia São Judas Tadeu</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Pastas da ED Integradas</span>
        <strong class="valor">5 Pastas</strong>
        <small>Finanças, Fichas, Montagem, Palestras e Pós</small>
      </div>
    </div>

    <div class="grade-2">
      <!-- VITRINE DA CAMISETA OFICIAL ELEITA PELA ED -->
      <div class="cartao">
        <div class="cabecalho-secao">
          <div>
            <span class="etiqueta etiqueta-sucesso">🏆 Modelo Vencedor da Votação da ED</span>
            <h3 style="margin-top:4px;">Camiseta Oficial XXI SGM — Modelo 6</h3>
            <p>Milagre dos Pescadores (Nossa Senhora Aparecida) • 100% Poliéster</p>
          </div>
          <button type="button" class="botao botao-primario botao-pequeno" onclick="selecionarSubmodulo('fin_camisetas')">
            Abrir Controle de Pedidos →
          </button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
          <div style="background:var(--mariano-azul);padding:8px;border-radius:10px;text-align:center;color:#fff;">
            <img src="./assets/imagens/camiseta-oficial-branca.jpg" alt="Camiseta Branca" style="width:100%;border-radius:7px;aspect-ratio:16/10;object-fit:cover;" />
            <small style="font-weight:700;display:block;margin-top:4px;">Branca (Traço Marinho)</small>
          </div>
          <div style="background:var(--mariano-azul);padding:8px;border-radius:10px;text-align:center;color:#fff;">
            <img src="./assets/imagens/camiseta-oficial-marinho.jpg" alt="Camiseta Azul-Marinho" style="width:100%;border-radius:7px;aspect-ratio:16/10;object-fit:cover;" />
            <small style="font-weight:700;display:block;margin-top:4px;">Azul-Marinho (Traço Branco)</small>
          </div>
        </div>

        <div class="barra-link-form" style="margin-bottom:0;">
          <div>
            <strong style="font-size:0.86rem;color:var(--sgm-marrom-escuro);">🔗 Formulário Público de Camisetas (por Equipe)</strong>
            <div style="font-size:0.77rem;color:var(--texto-suave);">PIX/Dinheiro: R$ 35 (2+ por R$ 30) • Crédito: R$ 40 (2+ por R$ 35)</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="botao botao-dourado botao-pequeno" onclick="copiarLinkCamisetasWhatsApp()">
              📲 Copiar Convite p/ WhatsApp
            </button>
            <a href="./camisetas.html" target="_blank" class="botao botao-contorno botao-pequeno">Abrir Form ↗</a>
          </div>
        </div>
      </div>

      <!-- FORMULÁRIO DE PRÉ-INSCRIÇÃO & RESUMO DO CALENDÁRIO -->
      <div class="cartao">
        <div class="cabecalho-secao">
          <div>
            <span class="etiqueta etiqueta-info">📋 Captação de Encontristas</span>
            <h3 style="margin-top:4px;">Formulário de Pré-Inscrição (Pasta de Fichas)</h3>
            <p>Coleta Nome, Nascimento/Idade, Telefone(s), Endereço e Paróquia para posterior preenchimento da Ficha Oficial.</p>
          </div>
          <button type="button" class="botao botao-primario botao-pequeno" onclick="selecionarSubmodulo('fic_pre_inscricao')">
            Ver Pré-Inscritos →
          </button>
        </div>

        <div class="barra-link-form">
          <div>
            <strong style="font-size:0.86rem;color:var(--sgm-marrom-escuro);">🔗 Link Público de Pré-Inscrição XXI SGM</strong>
            <div style="font-size:0.77rem;color:var(--texto-suave);">Pronto para divulgar após as missas e nos grupos da juventude</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="botao botao-dourado botao-pequeno" onclick="copiarLinkFichasWhatsApp()">
              📲 Copiar Link p/ WhatsApp
            </button>
            <a href="./pre-inscricao.html" target="_blank" class="botao botao-contorno botao-pequeno">Abrir Form ↗</a>
          </div>
        </div>

        <div class="cabecalho-secao" style="margin-top:16px;margin-bottom:8px;">
          <h3>📅 Próximos Marcos do Calendário 2027</h3>
          <button type="button" class="botao botao-secundario botao-pequeno" onclick="selecionarSubmodulo('inicio_calendario')">
            Gerenciar Calendário Oficial
          </button>
        </div>

        ${proximasDatas.length === 0
          ? `<p style="font-size:0.85rem;color:var(--texto-suave);">Nenhuma data cadastrada ainda.</p>`
          : `<div style="display:flex;flex-direction:column;gap:8px;">
              ${proximasDatas.map((item) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 11px;background:var(--sgm-fundo);border:1px solid var(--borda);border-radius:10px;gap:8px;">
                  <div>
                    <strong style="font-size:0.86rem;">${esc(item.titulo)}</strong>
                    <div style="font-size:0.76rem;color:var(--texto-suave);">${formatarDataBR(item.dataInicio)} • ${item.origem === "paroquia" ? "⛪ Paróquia" : "✝️ SGM"}</div>
                  </div>
                  <span class="etiqueta ${item.status === "confirmado" ? "etiqueta-sucesso" : "etiqueta-alerta"}">
                    ${item.status === "confirmado" ? "Confirmado" : "Aguardando Paróquia"}
                  </span>
                </div>
              `).join("")}
            </div>`
        }
      </div>
    </div>

    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>🏛️ Diretrizes do Movimento Segue-me (DNS & Sigilo)</h3>
          <p>Resumo institucional para alinhamento de todas as Pastas da Equipe Dirigente</p>
        </div>
      </div>
      <div class="grade-metricas" style="margin-bottom:0;">
        <div style="padding:12px;background:var(--sgm-fundo);border-radius:12px;border:1px solid var(--borda);">
          <strong style="color:var(--sgm-marrom-escuro);font-size:0.9rem;">✝️ Espiritualidade & Paróquia</strong>
          <p style="font-size:0.82rem;color:var(--texto-suave);margin-top:4px;">Todo o trabalho do XXI Encontro serve à evangelização dos jovens em unidade com o Pároco e o Diretor Espiritual da Paróquia São Judas Tadeu.</p>
        </div>
        <div style="padding:12px;background:var(--sgm-fundo);border-radius:12px;border:1px solid var(--borda);">
          <strong style="color:var(--sgm-marrom-escuro);font-size:0.9rem;">🔒 Sigilo e Discrição (DNS)</strong>
          <p style="font-size:0.82rem;color:var(--texto-suave);margin-top:4px;">Use o botão <strong>"👁️ Sigilo"</strong> no topo sempre que for projetar a tela em reuniões abertas para ocultar nomes e telefones sensíveis.</p>
        </div>
        <div style="padding:12px;background:var(--sgm-fundo);border-radius:12px;border:1px solid var(--borda);">
          <strong style="color:var(--sgm-marrom-escuro);font-size:0.9rem;">🤝 Gratuidade e Partilha</strong>
          <p style="font-size:0.82rem;color:var(--texto-suave);margin-top:4px;">Os eventos de arrecadação e camisetas sustentam os custos do encontro com transparência e espírito comunitário.</p>
        </div>
      </div>
    </div>
  `;
}

function copiarLinkCamisetasWhatsApp() {
  const url = obterUrlPublica("camisetas.html");
  const texto =
    `👕 *SOLICITAÇÃO DA CAMISETA OFICIAL — XXI SGM (2027)*\n` +
    `Paróquia São Judas Tadeu • Padroeira: Nossa Senhora Aparecida\n\n` +
    `Pessoal, o *Modelo 6 (Milagre dos Pescadores)* foi o escolhido! Já está aberto o formulário para pedir sua camiseta nas cores *Branca* e/ou *Azul-Marinho*:\n\n` +
    `💰 *Valores:*\n` +
    `• PIX ou Dinheiro: *R$ 35,00* (pedindo *2 ou mais* no mesmo pedido sai a *R$ 30,00 cada*!)\n` +
    `• Cartão de Crédito: *R$ 40,00* (pedindo *2 ou mais* sai a *R$ 35,00 cada*)\n\n` +
    `👉 *Faça seu pedido aqui escolhendo sua Equipe de Trabalho:*\n${url}`;
  copiarTextoAreaTransferencia(texto, "📲 Texto + Link do Formulário de Camisetas copiado para o WhatsApp!");
}

function copiarLinkFichasWhatsApp() {
  const url = obterUrlPublica("pre-inscricao.html");
  const texto =
    `✨ *PRÉ-INSCRIÇÃO — XXI ENCONTRO DO SEGUE-ME (2027)*\n` +
    `Paróquia São Judas Tadeu - Taguatinga\n\n` +
    `Quer participar do próximo Encontro do Segue-me? Preencha seus dados rápidos de pré-inscrição para que nossa Equipe de Fichas entre em contato com você:\n\n` +
    `👉 ${url}`;
  copiarTextoAreaTransferencia(texto, "📲 Texto + Link de Pré-Inscrição copiado para o WhatsApp!");
}

/* --- Submódulo: Calendário Oficial 2027 --- */

function htmlCalendarioOficial() {
  const esc = CONFIG_SGM.escaparHtml;
  const lista = [...ESTADO_PORTAL.dadosED.calendario2027].sort((a, b) =>
    String(a.dataInicio).localeCompare(String(b.dataInicio))
  );

  // Detecta automaticamente choques de data entre eventos do SGM e datas da Paróquia
  const datasParoquia = new Set(
    lista.filter((i) => i.origem === "paroquia").map((i) => i.dataInicio)
  );

  return `
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>📅 Calendário Oficial 2027 — XXI Segue-me (Datas Confirmadas)</h3>
          <p>Datas oficiais do XXI Encontro, espiritualizações, formações e ações de renda sincronizadas com o calendário da Paróquia São Judas Tadeu.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="botao botao-contorno botao-pequeno" onclick="restaurarDatasOficiaisParoquia()">
            🔄 Recarregar Datas Oficiais 2027
          </button>
          <button type="button" class="botao botao-secundario" onclick="abrirModalDataEncontro()">
            📌 Editar Data do XXI Encontro
          </button>
          <button type="button" class="botao botao-primario" onclick="abrirModalEventoCalendario()">
            + Adicionar Data
          </button>
        </div>
      </div>

      <div style="padding:12px 15px;background:var(--sgm-dourado-claro);border:1px solid var(--sgm-dourado);border-radius:12px;margin-bottom:16px;font-size:0.9rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>🌟 <strong>Data Oficial do XXI Encontro:</strong> ${esc(ESTADO_PORTAL.dadosED.dataEncontroTexto)}</div>
        <span class="etiqueta etiqueta-sucesso">💰 Barracões SGM: 14/02 e 04/04 • Almoço: 04/07</span>
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Data</th>
              <th>Origem</th>
              <th>Compromisso / Marco</th>
              <th>Status</th>
              <th>Observações</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${lista.length === 0
              ? `<tr><td colspan="6" style="text-align:center;color:var(--texto-suave);padding:22px;">Nenhuma data cadastrada ainda. Clique em "+ Adicionar Data".</td></tr>`
              : lista.map((ev) => {
                  const temChoque = ev.origem === "sgm" && datasParoquia.has(ev.dataInicio);
                  return `
                    <tr>
                      <td><strong>${formatarDataBR(ev.dataInicio)}</strong>${ev.dataFim && ev.dataFim !== ev.dataInicio ? ` a ${formatarDataBR(ev.dataFim)}` : ""}</td>
                      <td>
                        <span class="etiqueta ${ev.origem === "paroquia" ? "etiqueta-info" : "etiqueta-bege"}">
                          ${ev.origem === "paroquia" ? "⛪ Paróquia" : "✝️ Segue-me"}
                        </span>
                      </td>
                      <td>
                        <strong>${esc(ev.titulo)}</strong>
                        ${temChoque ? `<div><span class="etiqueta etiqueta-perigo">⚠️ Coincide com data da Paróquia</span></div>` : ""}
                      </td>
                      <td>
                        <button type="button" class="toggle-status ${ev.status === "confirmado" ? "sim" : "nao"}" onclick="alternarConfirmacaoCalendario('${esc(ev.id)}')">
                          ${ev.status === "confirmado" ? "✅ Confirmado" : "⏳ Aguardando"}
                        </button>
                      </td>
                      <td style="font-size:0.81rem;color:var(--texto-suave);">${esc(ev.observacoes || "—")}</td>
                      <td>
                        <button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirItemCalendario('${esc(ev.id)}')">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join("")
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- GOOGLE AGENDA AO VIVO DA PARÓQUIA SÃO JUDAS TADEU (ATUALIZAÇÃO AUTOMÁTICA) -->
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>⛪ Calendário Paroquial Completo ao Vivo (Paróquia São Judas Tadeu)</h3>
          <p>Conectado diretamente ao Google Agenda oficial da paróquia (<code>saojudastaguatinga.com.br</code>). Navegue pelos meses de 2027 para conferir todos os eventos e domingos de <strong>BARRACÃO - DISPONÍVEL</strong>.</p>
        </div>
        <a href="${URL_GOOGLE_AGENDA_PAROQUIA}" target="_blank" rel="noopener" class="botao botao-dourado botao-pequeno">
          📅 Abrir em Tela Cheia ↗
        </a>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;font-size:0.75rem;font-weight:700;">
        <span style="background:#f9ab00;color:#1E1B18;padding:3px 9px;border-radius:99px;">Retiros / Encontros</span>
        <span style="background:#f8bbd0;color:#1E1B18;padding:3px 9px;border-radius:99px;">Vendas / Barracão</span>
        <span style="background:#4fc3f7;color:#1E1B18;padding:3px 9px;border-radius:99px;">Atividades Pastorais</span>
        <span style="background:#7cb342;color:#FFFFFF;padding:3px 9px;border-radius:99px;">Missas Especiais</span>
        <span style="background:#d50000;color:#FFFFFF;padding:3px 9px;border-radius:99px;">Arquidiocese</span>
        <span style="background:#ec407a;color:#FFFFFF;padding:3px 9px;border-radius:99px;">Feriados</span>
        <span style="background:#202124;color:#FFFFFF;padding:3px 9px;border-radius:99px;">Eventos</span>
      </div>

      <div style="border:1.5px solid var(--borda);border-radius:12px;overflow:hidden;background:#FFFFFF;">
        <iframe
          src="${URL_GOOGLE_AGENDA_PAROQUIA}"
          title="Calendário Paroquial da Paróquia São Judas Tadeu - Taguatinga"
          style="width:100%;height:640px;border:0;display:block;"
          loading="lazy"
        ></iframe>
      </div>
    </div>
  `;
}

async function restaurarDatasOficiaisParoquia() {
  if (!window.confirm("Deseja recarregar todas as datas oficiais de 2027 do XXI Segue-me (conforme o Calendário Paroquial)?")) return;
  ESTADO_PORTAL.dadosED.dataEncontroTexto = "18, 19 e 20 de Junho de 2027 (Confirmado no Calendário Paroquial)";
  ESTADO_PORTAL.dadosED.calendario2027 = criarCalendarioOficial2027();
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("📅 Datas oficiais de 2027 sincronizadas!");
}

function abrirModalDataEncontro() {
  abrirModalED("📌 Data Oficial do XXI Encontro (2027)", `
    <form id="formDataEncontroOficial" class="form-grade">
      <div class="campo-ed total">
        <label>Texto da Data Oficial (ex: 17, 18 e 19 de Setembro de 2027)</label>
        <input type="text" id="campoTextoDataEncontro" value="${CONFIG_SGM.escaparHtml(ESTADO_PORTAL.dadosED.dataEncontroTexto)}" required />
      </div>
      <div class="campo-ed total" style="margin-top:8px;">
        <button type="submit" class="botao botao-primario largura-total">Salvar Data Oficial</button>
      </div>
    </form>
  `);
  document.getElementById("formDataEncontroOficial").addEventListener("submit", async (e) => {
    e.preventDefault();
    ESTADO_PORTAL.dadosED.dataEncontroTexto = document.getElementById("campoTextoDataEncontro").value.trim();
    fecharModalED();
    renderizarSubmoduloAtual();
    await persistirEstadoGeralED("📌 Data do encontro atualizada!");
  });
}

function abrirModalEventoCalendario() {
  abrirModalED("📅 Nova Data no Calendário 2027", `
    <form id="formNovoCalendario" class="form-grade">
      <div class="campo-ed total">
        <label>Título do Evento / Reunião / Data Paroquial *</label>
        <input type="text" id="calTitulo" required placeholder="Ex: Reunião Geral das Equipes ou Festa Paroquial" />
      </div>
      <div class="campo-ed">
        <label>Data Inicial *</label>
        <input type="date" id="calInicio" required value="2027-02-14" />
      </div>
      <div class="campo-ed">
        <label>Data Final (opcional)</label>
        <input type="date" id="calFim" />
      </div>
      <div class="campo-ed">
        <label>Origem</label>
        <select id="calOrigem">
          <option value="sgm">✝️ Calendário do Segue-me</option>
          <option value="paroquia">⛪ Calendário da Paróquia São Judas Tadeu</option>
        </select>
      </div>
      <div class="campo-ed">
        <label>Situação</label>
        <select id="calStatus">
          <option value="confirmado">✅ Confirmado</option>
          <option value="aguardando_paroquia">⏳ Provisório / Aguardando Paróquia</option>
        </select>
      </div>
      <div class="campo-ed total">
        <label>Observações</label>
        <input type="text" id="calObs" placeholder="Local, horário ou responsável..." />
      </div>
      <div class="campo-ed total" style="margin-top:8px;">
        <button type="submit" class="botao botao-primario largura-total">Adicionar ao Calendário</button>
      </div>
    </form>
  `);

  document.getElementById("formNovoCalendario").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inicio = document.getElementById("calInicio").value;
    ESTADO_PORTAL.dadosED.calendario2027.push({
      id: "cal-" + Date.now(),
      titulo: document.getElementById("calTitulo").value.trim(),
      dataInicio: inicio,
      dataFim: document.getElementById("calFim").value || inicio,
      origem: document.getElementById("calOrigem").value,
      status: document.getElementById("calStatus").value,
      observacoes: document.getElementById("calObs").value.trim()
    });
    fecharModalED();
    renderizarSubmoduloAtual();
    await persistirEstadoGeralED("📅 Data adicionada ao calendário!");
  });
}

async function alternarConfirmacaoCalendario(id) {
  const item = ESTADO_PORTAL.dadosED.calendario2027.find((i) => i.id === id);
  if (!item) return;
  item.status = item.status === "confirmado" ? "aguardando_paroquia" : "confirmado";
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("Status da data atualizado!");
}

async function excluirItemCalendario(id) {
  if (!window.confirm("Deseja remover esta data do calendário?")) return;
  ESTADO_PORTAL.dadosED.calendario2027 = ESTADO_PORTAL.dadosED.calendario2027.filter((i) => i.id !== id);
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("Data removida do calendário.");
}

/* ============================================================================
   4. PASTA DE FINANÇAS -> SUBMÓDULO SOLICITAÇÕES DE CAMISETAS (MODELO 6)
   ============================================================================ */

function htmlFinancasCamisetas() {
  const esc = CONFIG_SGM.escaparHtml;
  const todos = ESTADO_PORTAL.pedidosCamisetas;
  const custoUnit = Number(ESTADO_PORTAL.dadosED.custoCamisetaMalharia) || 0;

  // Métricas gerais
  const totalPecas = todos.length;
  const totalBrancas = todos.filter((p) => p.cor === "Branca").length;
  const totalMarinho = todos.filter((p) => p.cor === "Azul-Marinho").length;
  const qtdPedidasMalharia = todos.filter((p) => p.pedidoMalharia).length;
  const qtdPagas = todos.filter((p) => p.pago).length;
  const qtdEntregues = todos.filter((p) => p.entregue).length;

  const receitaTotalPrevista = todos.reduce((acc, p) => acc + (Number(p.valorUnitario) || 0), 0);
  const receitaJaPaga = todos.filter((p) => p.pago).reduce((acc, p) => acc + (Number(p.valorUnitario) || 0), 0);
  const custoTotalMalharia = totalPecas * custoUnit;
  const lucroProjetado = receitaTotalPrevista - custoTotalMalharia;

  // Grade Quantitativa para a Malharia (podendo ver TODAS ou APENAS NÃO PEDIDAS — ótimo para lotes!)
  const baseMalharia = ESTADO_PORTAL.modoQuantitativoMalharia === "nao_pedidos"
    ? todos.filter((p) => !p.pedidoMalharia)
    : todos;

  const tamanhosOrdem = CONFIG_SGM.CAMISETA_OFICIAL.tamanhos;
  const linhasGrade = [
    { rotulo: "⚪ Branca (Estampa Azul-Marinho)", cor: "Branca" },
    { rotulo: "🔵 Azul-Marinho (Estampa Branca)", cor: "Azul-Marinho" }
  ];

  // Resumo agrupado por Equipe de Trabalho para encaminhar aos coordenadores
  const mapaEquipes = new Map();
  todos.forEach((p) => {
    if (!mapaEquipes.has(p.equipe)) {
      mapaEquipes.set(p.equipe, { equipe: p.equipe, qtd: 0, pedidas: 0, pagas: 0, entregues: 0, valorTotal: 0, valorPago: 0 });
    }
    const g = mapaEquipes.get(p.equipe);
    g.qtd++;
    if (p.pedidoMalharia) g.pedidas++;
    if (p.pago) { g.pagas++; g.valorPago += Number(p.valorUnitario) || 0; }
    if (p.entregue) g.entregues++;
    g.valorTotal += Number(p.valorUnitario) || 0;
  });
  const resumoEquipes = Array.from(mapaEquipes.values()).sort((a, b) => b.qtd - a.qtd);

  // Aplicação dos filtros na tabela detalhada
  const f = ESTADO_PORTAL.filtrosCamisetas;
  const filtrados = todos.filter((p) => {
    if (f.equipe !== "TODAS" && p.equipe !== f.equipe) return false;
    if (f.status === "NAO_PEDIDO" && p.pedidoMalharia) return false;
    if (f.status === "NAO_PAGO" && p.pago) return false;
    if (f.status === "NAO_ENTREGUE" && p.entregue) return false;
    if (f.busca) {
      const termo = f.busca.toLowerCase();
      if (!p.nome.toLowerCase().includes(termo) && !p.equipe.toLowerCase().includes(termo)) return false;
    }
    return true;
  });

  return `
    <!-- BARRA DE DIVULGAÇÃO DO FORMULÁRIO E LANÇAMENTO MANUAL -->
    <div class="barra-link-form">
      <div>
        <strong style="color:var(--sgm-marrom-escuro);">👕 Formulário de Solicitação de Camisetas (Modelo 6 — 100% Poliéster)</strong>
        <div style="font-size:0.81rem;color:var(--texto-suave);">
          Valores automáticos: <strong>R$ 35</strong> PIX/Dinheiro | <strong>R$ 40</strong> Crédito | <strong>2+ peças no mesmo pedido: R$ 30</strong> (PIX/Dinheiro) ou <strong>R$ 35</strong> (Crédito)
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="botao botao-whatsapp" onclick="copiarLinkCamisetasWhatsApp()">
          📲 Copiar Convite p/ Equipes (WhatsApp)
        </button>
        <a href="./camisetas.html" target="_blank" class="botao botao-contorno">Abrir Formulário ↗</a>
        <button type="button" class="botao botao-primario" onclick="abrirModalNovoPedidoManual()">
          + Lançar Pedido Manual
        </button>
      </div>
    </div>

    <!-- INDICADORES FINANCEIROS E OPERACIONAIS DAS CAMISETAS -->
    <div class="grade-metricas">
      <div class="cartao-metrica destaque">
        <span class="rotulo">Total Solicitado</span>
        <strong class="valor">${totalPecas} peça(s)</strong>
        <small>⚪ ${totalBrancas} Brancas • 🔵 ${totalMarinho} Azul-Marinho</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Controle Operacional</span>
        <strong class="valor">${qtdPedidasMalharia}/${totalPecas} pedidas</strong>
        <small>👕 Entregues: <strong>${qtdEntregues}</strong> de ${totalPecas}</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Receita das Camisetas</span>
        <strong class="valor">${CONFIG_SGM.moeda(receitaJaPaga)}</strong>
        <small>Pago (${qtdPagas} pçs) de <strong>${CONFIG_SGM.moeda(receitaTotalPrevista)}</strong> total</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Lucro Líquido Estimado</span>
        <strong class="valor">${custoUnit > 0 ? CONFIG_SGM.moeda(lucroProjetado) : "A cotar"}</strong>
        <small>${custoUnit > 0 ? `Custo malharia: ${CONFIG_SGM.moeda(custoTotalMalharia)} (${CONFIG_SGM.moeda(custoUnit)}/un)` : "Informe o preço de custo abaixo após cotar"}</small>
      </div>
    </div>

    <!-- COTAÇÃO DO PREÇO DE CUSTO NA MALHARIA -->
    <div class="cartao" style="padding:15px 20px;">
      <form id="formCustoMalharia" onsubmit="salvarCotacaoMalharia(event)" style="display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div class="campo-ed" style="min-width:210px;">
          <label>🏷️ Preço de Custo Unitário na Malharia (R$)</label>
          <input type="number" step="0.01" min="0" id="inputCustoMalharia" value="${custoUnit || ""}" placeholder="Ex: 24.50 (deixe vazio enquanto cota)" />
        </div>
        <div class="campo-ed" style="flex:1;min-width:220px;">
          <label>Fornecedor / Malharia Cotada (opcional)</label>
          <input type="text" id="inputFornecedorMalharia" value="${esc(ESTADO_PORTAL.dadosED.fornecedorMalharia || "")}" placeholder="Nome e contato da malharia..." />
        </div>
        <button type="submit" class="botao botao-secundario">💾 Salvar Custo</button>
      </form>
    </div>

    <!-- MATRIZ QUANTITATIVA PARA ENVIAR À MALHARIA -->
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>🏭 Quantitativo Exato para Pedido na Malharia (PP ao EXG)</h3>
          <p>Grade somada automaticamente por Cor e Tamanho (Camiseta Transfer Anti Pilling — 100% Poliéster).</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="botao botao-contorno botao-pequeno" onclick="abrirModalTabelaMedidasED()">
            📏 Ver Tabela de Medidas
          </button>
          <select onchange="alterarModoQuantitativoMalharia(this.value)" style="padding:7px 10px;border-radius:8px;border:1px solid var(--borda);font-weight:700;">
            <option value="todos" ${ESTADO_PORTAL.modoQuantitativoMalharia === "todos" ? "selected" : ""}>Ver Todas as Peças (${totalPecas})</option>
            <option value="nao_pedidos" ${ESTADO_PORTAL.modoQuantitativoMalharia === "nao_pedidos" ? "selected" : ""}>Ver Apenas AINDA NÃO PEDIDAS (${totalPecas - qtdPedidasMalharia})</option>
          </select>
          <button type="button" class="botao botao-dourado botao-pequeno" onclick="copiarPedidoParaMalharia()">
            📋 Copiar Grade p/ Malharia
          </button>
        </div>
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Cor da Camiseta</th>
              ${tamanhosOrdem.map((t) => `<th style="text-align:center;">${t}</th>`).join("")}
              <th style="text-align:center;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${linhasGrade.map((linha) => {
              let somaLinha = 0;
              const colunas = tamanhosOrdem.map((tam) => {
                const qtd = baseMalharia.filter((p) => p.cor === linha.cor && p.tamanho === tam).length;
                somaLinha += qtd;
                return `<td style="text-align:center;font-weight:${qtd > 0 ? "800" : "400"};color:${qtd > 0 ? "var(--sgm-marrom-escuro)" : "#aaa"};">${qtd}</td>`;
              }).join("");
              return `
                <tr>
                  <td><strong>${linha.rotulo}</strong></td>
                  ${colunas}
                  <td style="text-align:center;font-weight:800;background:var(--sgm-fundo);">${somaLinha}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <!-- DIVISÃO POR EQUIPE DE TRABALHO (ENCAMINHAMENTO EM 1 CLIQUE NO WHATSAPP) -->
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>👥 Resumo e Encaminhamento por Equipe de Trabalho</h3>
          <p>Clique em "📲 Copiar Lista" em qualquer equipe para encaminhar a relação nominal de pedidos, pagamentos e entregas no WhatsApp daquela equipe.</p>
        </div>
      </div>

      ${resumoEquipes.length === 0
        ? `<p style="font-size:0.86rem;color:var(--texto-suave);">Assim que os pedidos chegarem pelo formulário, eles aparecerão divididos automaticamente por Equipe de Trabalho aqui.</p>`
        : `<div class="tabela-wrap">
            <table class="tabela-ed">
              <thead>
                <tr>
                  <th>Equipe de Trabalho</th>
                  <th>Peças</th>
                  <th>Pedidas à Malharia</th>
                  <th>Pagas</th>
                  <th>Entregues</th>
                  <th>Total / Falta Receber</th>
                  <th>Encaminhar</th>
                </tr>
              </thead>
              <tbody>
                ${resumoEquipes.map((g) => `
                  <tr>
                    <td>
                      <strong style="cursor:pointer;text-decoration:underline;" onclick="filtrarPorEquipeCamiseta('${esc(g.equipe)}')">${esc(g.equipe)}</strong>
                    </td>
                    <td><strong>${g.qtd}</strong></td>
                    <td>${g.pedidas}/${g.qtd}</td>
                    <td>${g.pagas}/${g.qtd}</td>
                    <td>${g.entregues}/${g.qtd}</td>
                    <td>
                      <strong>${CONFIG_SGM.moeda(g.valorTotal)}</strong>
                      <div style="font-size:0.75rem;color:${g.valorTotal - g.valorPago > 0 ? "var(--alerta)" : "var(--sucesso)"};">
                        ${g.valorTotal - g.valorPago > 0 ? `Falta: ${CONFIG_SGM.moeda(g.valorTotal - g.valorPago)}` : "Tudo pago ✓"}
                      </div>
                    </td>
                    <td>
                      <button type="button" class="botao botao-whatsapp botao-pequeno" onclick="copiarRelatorioEquipeWhatsApp('${esc(g.equipe)}')">
                        📲 Copiar Lista da Equipe
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>`
      }
    </div>

    <!-- LISTA INDIVIDUAL COM INTERRUPTORES DE 1 CLIQUE: PEDIDO / PAGO / ENTREGUE -->
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>📋 Controle Individual: Pedido, Pagamento e Entrega (${filtrados.length} exibidos)</h3>
          <p>Clique direto nos botões de cada linha para marcar se já foi <strong>Pedido à malharia</strong>, <strong>Pago</strong> e <strong>Entregue</strong>.</p>
        </div>
        ${filtrados.some((p) => !p.pedidoMalharia)
          ? `<button type="button" class="botao botao-secundario botao-pequeno" onclick="marcarLoteComoPedidoMalharia()">
              📦 Marcar filtrados pendentes como "Pedido ✅"
            </button>`
          : ""
        }
      </div>

      <!-- FILTROS -->
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <select onchange="atualizarFiltroCamisetas('equipe', this.value)" style="padding:8px 10px;border-radius:8px;border:1px solid var(--borda);">
          <option value="TODAS">Todas as Equipes (${todos.length})</option>
          ${CONFIG_SGM.EQUIPES_TRABALHO.map((eq) => {
            const c = todos.filter((p) => p.equipe === eq).length;
            return `<option value="${esc(eq)}" ${f.equipe === eq ? "selected" : ""}>${esc(eq)} (${c})</option>`;
          }).join("")}
        </select>

        <select onchange="atualizarFiltroCamisetas('status', this.value)" style="padding:8px 10px;border-radius:8px;border:1px solid var(--borda);">
          <option value="TODOS" ${f.status === "TODOS" ? "selected" : ""}>Todos os Status</option>
          <option value="NAO_PEDIDO" ${f.status === "NAO_PEDIDO" ? "selected" : ""}>📦 Ainda NÃO pedidos à malharia</option>
          <option value="NAO_PAGO" ${f.status === "NAO_PAGO" ? "selected" : ""}>💰 Pagamento pendente</option>
          <option value="NAO_ENTREGUE" ${f.status === "NAO_ENTREGUE" ? "selected" : ""}>👕 Entrega pendente</option>
        </select>

        <input
          type="search"
          placeholder="Buscar por nome..."
          value="${esc(f.busca)}"
          oninput="atualizarFiltroCamisetas('busca', this.value)"
          style="padding:8px 12px;border-radius:8px;border:1px solid var(--borda);flex:1;min-width:180px;"
        />
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Equipe</th>
              <th>Nome & Contato</th>
              <th>Cor & Tamanho</th>
              <th>Pagamento & Valor</th>
              <th>1. Pedido?</th>
              <th>2. Pago?</th>
              <th>3. Entregue?</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${filtrados.length === 0
              ? `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--texto-suave);">Nenhuma solicitação encontrada para este filtro.</td></tr>`
              : filtrados.map((p) => {
                  const linkZap = gerarLinkWhatsApp(p.telefone, `Olá, ${p.nome}! Tudo bem? Aqui é da Pasta de Finanças do XXI SGM sobre sua camiseta (${p.cor} - Tam. ${p.tamanho}, valor ${CONFIG_SGM.moeda(p.valorUnitario)}).`);
                  return `
                    <tr>
                      <td><span class="etiqueta etiqueta-bege">${esc(p.equipe)}</span></td>
                      <td>
                        <strong class="dado-sigiloso">${esc(p.nome)}</strong>
                        ${p.telefone
                          ? `<div style="font-size:0.76rem;" class="dado-sigiloso">
                              ${esc(p.telefone)}
                              ${linkZap ? ` • <a href="${linkZap}" target="_blank" style="color:#16A34A;font-weight:700;text-decoration:none;">💬 WhatsApp</a>` : ""}
                            </div>`
                          : ""
                        }
                      </td>
                      <td>
                        <strong>${p.cor === "Azul-Marinho" ? "🔵 Azul-Marinho" : "⚪ Branca"}</strong>
                        <div style="font-size:0.78rem;color:var(--texto-suave);">Tamanho <strong>${esc(p.tamanho)}</strong></div>
                      </td>
                      <td>
                        <strong>${CONFIG_SGM.moeda(p.valorUnitario)}</strong>
                        <div style="font-size:0.76rem;color:var(--texto-suave);">${esc(p.formaPagamento)}</div>
                      </td>
                      <td>
                        <button type="button" class="toggle-status ${p.pedidoMalharia ? "sim" : "nao"}" onclick="alternarStatusCamiseta('${esc(p.id)}', 'pedidoMalharia')">
                          ${p.pedidoMalharia ? "📦 Pedido ✅" : "📦 Não pedido"}
                        </button>
                      </td>
                      <td>
                        <button type="button" class="toggle-status ${p.pago ? "sim" : "nao"}" onclick="alternarStatusCamiseta('${esc(p.id)}', 'pago')">
                          ${p.pago ? "💰 Pago ✅" : "💰 Pendente"}
                        </button>
                      </td>
                      <td>
                        <button type="button" class="toggle-status ${p.entregue ? "sim" : "nao"}" onclick="alternarStatusCamiseta('${esc(p.id)}', 'entregue')">
                          ${p.entregue ? "👕 Entregue ✅" : "👕 Aguardando"}
                        </button>
                      </td>
                      <td>
                        <div style="display:flex;gap:4px;">
                          <button type="button" class="botao botao-contorno botao-pequeno" onclick="abrirModalEditarCamiseta('${esc(p.id)}')">✏️</button>
                          <button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirItemCamiseta('${esc(p.id)}')">✕</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function alterarModoQuantitativoMalharia(modo) {
  ESTADO_PORTAL.modoQuantitativoMalharia = modo;
  renderizarSubmoduloAtual();
}

function atualizarFiltroCamisetas(campo, valor) {
  ESTADO_PORTAL.filtrosCamisetas[campo] = valor;
  renderizarSubmoduloAtual();
}

function filtrarPorEquipeCamiseta(equipe) {
  ESTADO_PORTAL.filtrosCamisetas.equipe = equipe;
  renderizarSubmoduloAtual();
}

async function salvarCotacaoMalharia(e) {
  e.preventDefault();
  ESTADO_PORTAL.dadosED.custoCamisetaMalharia = Number(document.getElementById("inputCustoMalharia").value) || 0;
  ESTADO_PORTAL.dadosED.fornecedorMalharia = document.getElementById("inputFornecedorMalharia").value.trim();
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("🏷️ Cotação de custo da malharia atualizada!");
}

async function alternarStatusCamiseta(id, campo) {
  const item = ESTADO_PORTAL.pedidosCamisetas.find((p) => p.id === id);
  if (!item) return;
  item[campo] = !item[campo];
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "atualizar_pedido_camiseta",
        operacao: "editar",
        item
      });
    } else {
      salvarDadosLocais();
    }
  } catch (erro) {
    // Desfaz em caso de falha de rede
    item[campo] = !item[campo];
    renderizarSubmoduloAtual();
    mostrarToast("Erro ao salvar status: " + erro.message);
  }
}

async function marcarLoteComoPedidoMalharia() {
  const f = ESTADO_PORTAL.filtrosCamisetas;
  const pendentes = ESTADO_PORTAL.pedidosCamisetas.filter((p) => {
    if (p.pedidoMalharia) return false;
    if (f.equipe !== "TODAS" && p.equipe !== f.equipe) return false;
    return true;
  });
  if (pendentes.length === 0) return;
  if (!window.confirm(`Deseja marcar ${pendentes.length} camiseta(s) como JÁ PEDIDAS à malharia?`)) return;

  pendentes.forEach((p) => { p.pedidoMalharia = true; });
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "atualizar_pedido_camiseta",
        operacao: "lote_editar",
        itens: pendentes
      });
    } else {
      salvarDadosLocais();
    }
    mostrarToast(`📦 ${pendentes.length} camiseta(s) marcadas como Pedidas à Malharia!`);
  } catch (erro) {
    mostrarToast("Erro ao atualizar lote: " + erro.message);
  }
}

function abrirModalTabelaMedidasED() {
  const tab = CONFIG_SGM.CAMISETA_OFICIAL.tabelaMedidas;
  abrirModalED(`📏 ${tab.titulo}`, `
    <p style="font-size:0.86rem;color:var(--texto-suave);margin-bottom:12px;">${CONFIG_SGM.escaparHtml(tab.instrucao)}</p>
    <div class="tabela-wrap" style="margin-bottom:12px;">
      <table class="tabela-ed" style="text-align:center;">
        <thead>
          <tr>
            <th style="text-align:center;">TAMANHO (CM)</th>
            ${tab.colunas.map((c) => `<th style="text-align:center;">${c}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${tab.linhas.map((l) => `
            <tr>
              <td><strong>${l.medida}</strong></td>
              ${l.valores.map((v) => `<td><strong>${v}</strong></td>`).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <p style="font-size:0.82rem;color:var(--perigo);font-weight:700;text-align:center;">${CONFIG_SGM.escaparHtml(tab.avisoVariacao)}</p>
  `);
}

function copiarPedidoParaMalharia() {
  const base = ESTADO_PORTAL.modoQuantitativoMalharia === "nao_pedidos"
    ? ESTADO_PORTAL.pedidosCamisetas.filter((p) => !p.pedidoMalharia)
    : ESTADO_PORTAL.pedidosCamisetas;

  if (base.length === 0) {
    mostrarToast("Não há camisetas neste filtro para gerar o pedido da malharia.");
    return;
  }

  const tamanhos = CONFIG_SGM.CAMISETA_OFICIAL.tamanhos;
  const grupos = [
    { titulo: "BRANCA (Estampa Azul-Marinho)", cor: "Branca" },
    { titulo: "AZUL-MARINHO (Estampa Branca)", cor: "Azul-Marinho" }
  ];

  let texto = `🏭 *PEDIDO PARA MALHARIA — CAMISETA XXI SGM (100% Poliéster Anti Pilling)*\n`;
  texto += `Paróquia São Judas Tadeu - Taguatinga\n`;
  texto += `Filtro: ${ESTADO_PORTAL.modoQuantitativoMalharia === "nao_pedidos" ? "Lote de peças ainda não pedidas" : "Total geral"}\n\n`;

  grupos.forEach((g) => {
    const partes = [];
    let subtotal = 0;
    tamanhos.forEach((t) => {
      const q = base.filter((p) => p.cor === g.cor && p.tamanho === t).length;
      if (q > 0) {
        partes.push(`${t}: ${q}`);
        subtotal += q;
      }
    });
    if (subtotal > 0) {
      texto += `*${g.titulo}* (${subtotal} un.)\n• ${partes.join(" | ")}\n\n`;
    }
  });

  texto += `*TOTAL DO PEDIDO: ${base.length} camiseta(s)*`;
  copiarTextoAreaTransferencia(texto, "📋 Grade para a malharia copiada!");
}

function copiarRelatorioEquipeWhatsApp(equipe) {
  const itens = ESTADO_PORTAL.pedidosCamisetas.filter((p) => p.equipe === equipe);
  if (itens.length === 0) return;

  const totalValor = itens.reduce((a, p) => a + (Number(p.valorUnitario) || 0), 0);
  const totalPago = itens.filter((p) => p.pago).reduce((a, p) => a + (Number(p.valorUnitario) || 0), 0);

  let txt = `👕 *CAMISETAS XXI SGM — ${equipe.toUpperCase()}*\n`;
  txt += `Total: ${itens.length} peça(s) • Valor Total: ${CONFIG_SGM.moeda(totalValor)} (Pago: ${CONFIG_SGM.moeda(totalPago)})\n\n`;

  itens.forEach((p, i) => {
    const statusPago = p.pago ? "Pago ✅" : "Pgto Pendente ⏳";
    const statusEntrega = p.entregue ? "Entregue 👕" : "A entregar";
    txt += `${i + 1}. *${p.nome}* — ${p.cor} • Tam. *${p.tamanho}* (${CONFIG_SGM.moeda(p.valorUnitario)} - ${p.formaPagamento}) • _${statusPago} | ${statusEntrega}_\n`;
  });

  copiarTextoAreaTransferencia(txt, `📲 Lista da equipe "${equipe}" copiada para o WhatsApp!`);
}

function abrirModalNovoPedidoManual() {
  const esc = CONFIG_SGM.escaparHtml;
  abrirModalED("👕 Lançar Solicitação Manual de Camiseta", `
    <form id="formManualCamiseta" class="form-grade">
      <div class="campo-ed total">
        <label>Equipe de Trabalho *</label>
        <select id="manEquipe" required>
          ${CONFIG_SGM.EQUIPES_TRABALHO.map((eq) => `<option value="${esc(eq)}">${esc(eq)}</option>`).join("")}
        </select>
      </div>
      <div class="campo-ed">
        <label>Nome Completo *</label>
        <input type="text" id="manNome" required placeholder="Nome do membro da equipe" />
      </div>
      <div class="campo-ed">
        <label>Telefone / WhatsApp</label>
        <input type="tel" id="manTelefone" placeholder="(61) 99999-9999" />
      </div>
      <div class="campo-ed">
        <label>Quantidade no mesmo pedido</label>
        <select id="manQtd" onchange="atualizarPreviaManualCamiseta()">
          <option value="1">1 Camiseta</option>
          <option value="2">2 Camisetas (Ativa Desconto!)</option>
        </select>
      </div>
      <div class="campo-ed">
        <label>Forma de Pagamento</label>
        <select id="manPagamento" onchange="atualizarPreviaManualCamiseta()">
          <option value="PIX">PIX</option>
          <option value="Dinheiro">Dinheiro</option>
          <option value="Cartão de Crédito">Cartão de Crédito</option>
        </select>
      </div>

      <div class="campo-ed total" style="background:var(--sgm-fundo);padding:10px;border-radius:10px;border:1px solid var(--borda);">
        <strong style="font-size:0.84rem;">Peça #1</strong>
        <div class="form-grade" style="margin-top:6px;">
          <div class="campo-ed">
            <label>Cor</label>
            <select id="manCor1">
              <option value="Branca">Branca</option>
              <option value="Azul-Marinho">Azul-Marinho</option>
            </select>
          </div>
          <div class="campo-ed">
            <label>Tamanho (PP ao EXG)</label>
            <select id="manTam1">
              ${gerarOpcoesTamanho("M")}
            </select>
          </div>
        </div>
      </div>

      <div id="blocoManualPeca2" class="campo-ed total oculto" style="background:var(--sgm-fundo);padding:10px;border-radius:10px;border:1px solid var(--borda);">
        <strong style="font-size:0.84rem;">Peça #2 (Mesmo Pedido — Promoção Ativa)</strong>
        <div class="form-grade" style="margin-top:6px;">
          <div class="campo-ed">
            <label>Cor</label>
            <select id="manCor2">
              <option value="Azul-Marinho">Azul-Marinho</option>
              <option value="Branca">Branca</option>
            </select>
          </div>
          <div class="campo-ed">
            <label>Tamanho (PP ao EXG)</label>
            <select id="manTam2">
              ${gerarOpcoesTamanho("M")}
            </select>
          </div>
        </div>
      </div>

      <div class="campo-ed total" id="resumoManualPreco" style="font-weight:800;color:var(--sgm-marrom-escuro);"></div>

      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Solicitação</button>
      </div>
    </form>
  `);

  atualizarPreviaManualCamiseta();
  document.getElementById("formManualCamiseta").addEventListener("submit", salvarPedidoManualCamiseta);
}

function gerarOpcoesTamanho(selecionado) {
  return CONFIG_SGM.CAMISETA_OFICIAL.tamanhos
    .map((t) => `<option value="${t}" ${(selecionado || "M") === t ? "selected" : ""}>Tamanho ${t}</option>`)
    .join("");
}

function atualizarPreviaManualCamiseta() {
  const qtd = Number(document.getElementById("manQtd").value) || 1;
  const forma = document.getElementById("manPagamento").value;
  document.getElementById("blocoManualPeca2").classList.toggle("oculto", qtd < 2);
  const calc = CONFIG_SGM.calcularValorPedidoCamisetas(qtd, forma);
  document.getElementById("resumoManualPreco").textContent =
    `Valor unitário: ${CONFIG_SGM.moeda(calc.unitario)} • Total do pedido: ${CONFIG_SGM.moeda(calc.total)}`;
}

async function salvarPedidoManualCamiseta(e) {
  e.preventDefault();
  const qtd = Number(document.getElementById("manQtd").value) || 1;
  const equipe = document.getElementById("manEquipe").value;
  const nome = document.getElementById("manNome").value.trim();
  const telefone = document.getElementById("manTelefone").value.trim();
  const formaPagamento = document.getElementById("manPagamento").value;
  const calc = CONFIG_SGM.calcularValorPedidoCamisetas(qtd, formaPagamento);
  const grupoId = "ped-" + Date.now();

  const pecasEscolhidas = [
    { cor: document.getElementById("manCor1").value, tamanho: document.getElementById("manTam1").value }
  ];
  if (qtd >= 2) {
    pecasEscolhidas.push({ cor: document.getElementById("manCor2").value, tamanho: document.getElementById("manTam2").value });
  }

  const novosItens = pecasEscolhidas.map((p, idx) => {
    return normalizarItemCamiseta({
      id: `${grupoId}-${idx + 1}`,
      pedidoGrupoId: grupoId,
      dataHora: new Date().toLocaleString("pt-BR"),
      equipe,
      nome,
      telefone,
      cor: p.cor,
      tamanho: p.tamanho,
      formaPagamento,
      valorUnitario: calc.unitario,
      pedidoMalharia: false,
      pago: false,
      entregue: false
    });
  });

  ESTADO_PORTAL.pedidosCamisetas.unshift(...novosItens);
  fecharModalED();
  atualizarContadoresMenu();
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "atualizar_pedido_camiseta",
        operacao: "adicionar_manual",
        itens: novosItens
      });
    } else {
      salvarDadosLocais();
    }
    mostrarToast("👕 Pedido manual registrado com sucesso!");
  } catch (erro) {
    mostrarToast("Erro ao salvar na planilha: " + erro.message);
  }
}

function abrirModalEditarCamiseta(id) {
  const item = ESTADO_PORTAL.pedidosCamisetas.find((p) => p.id === id);
  if (!item) return;
  const esc = CONFIG_SGM.escaparHtml;

  // Verifica quantas peças existem no mesmo pedido original (visão de PO para promoção de 2+ peças)
  const qtdNoGrupo = item.pedidoGrupoId
    ? ESTADO_PORTAL.pedidosCamisetas.filter((p) => p.pedidoGrupoId === item.pedidoGrupoId).length
    : 1;

  abrirModalED("✏️ Editar Solicitação de Camiseta", `
    <form id="formEditarCamiseta" class="form-grade">
      <div class="campo-ed total">
        <label>Equipe de Trabalho</label>
        <select id="edCamEquipe">
          ${CONFIG_SGM.EQUIPES_TRABALHO.map((eq) => `<option value="${esc(eq)}" ${item.equipe === eq ? "selected" : ""}>${esc(eq)}</option>`).join("")}
        </select>
      </div>
      <div class="campo-ed">
        <label>Nome</label>
        <input type="text" id="edCamNome" value="${esc(item.nome)}" required />
      </div>
      <div class="campo-ed">
        <label>Telefone</label>
        <input type="tel" id="edCamTel" value="${esc(item.telefone)}" />
      </div>
      <div class="campo-ed">
        <label>Cor</label>
        <select id="edCamCor">
          <option value="Branca" ${item.cor === "Branca" ? "selected" : ""}>Branca</option>
          <option value="Azul-Marinho" ${item.cor === "Azul-Marinho" ? "selected" : ""}>Azul-Marinho</option>
        </select>
      </div>
      <div class="campo-ed">
        <label>Tamanho (PP ao EXG)</label>
        <select id="edCamTam">
          ${gerarOpcoesTamanho(item.tamanho)}
        </select>
      </div>
      <div class="campo-ed">
        <label>Forma de Pagamento</label>
        <select id="edCamPag" onchange="recalcularSugestaoEdicaoCamiseta(${qtdNoGrupo})">
          <option value="PIX" ${item.formaPagamento === "PIX" ? "selected" : ""}>PIX</option>
          <option value="Dinheiro" ${item.formaPagamento === "Dinheiro" ? "selected" : ""}>Dinheiro</option>
          <option value="Cartão de Crédito" ${item.formaPagamento.includes("Crédito") ? "selected" : ""}>Cartão de Crédito</option>
        </select>
      </div>
      <div class="campo-ed">
        <label>Valor Unitário desta Peça (R$)</label>
        <input type="number" step="0.01" id="edCamValor" value="${item.valorUnitario}" required />
      </div>
      <div class="campo-ed total" style="font-size:0.79rem;color:var(--texto-suave);">
        💡 Este pedido possui <strong>${qtdNoGrupo} peça(s)</strong> vinculadas. Ao trocar a forma de pagamento acima, o valor sugerido é ajustado automaticamente pela regra oficial.
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Alterações</button>
      </div>
    </form>
  `);

  document.getElementById("formEditarCamiseta").addEventListener("submit", async (e) => {
    e.preventDefault();
    item.equipe = document.getElementById("edCamEquipe").value;
    item.nome = document.getElementById("edCamNome").value.trim();
    item.telefone = document.getElementById("edCamTel").value.trim();
    item.cor = document.getElementById("edCamCor").value;
    item.tamanho = document.getElementById("edCamTam").value;
    item.formaPagamento = document.getElementById("edCamPag").value;
    item.valorUnitario = Number(document.getElementById("edCamValor").value) || 35;

    fecharModalED();
    renderizarSubmoduloAtual();

    try {
      if (ESTADO_PORTAL.modoNuvem) {
        await chamarApiPlanilha({
          acao: "atualizar_pedido_camiseta",
          operacao: "editar",
          item
        });
      } else {
        salvarDadosLocais();
      }
      mostrarToast("✏️ Solicitação atualizada!");
    } catch (erro) {
      mostrarToast("Erro ao salvar edição: " + erro.message);
    }
  });
}

function recalcularSugestaoEdicaoCamiseta(qtdNoGrupo) {
  const forma = document.getElementById("edCamPag").value;
  const calc = CONFIG_SGM.calcularValorPedidoCamisetas(qtdNoGrupo || 1, forma);
  document.getElementById("edCamValor").value = calc.unitario;
}

async function excluirItemCamiseta(id) {
  const item = ESTADO_PORTAL.pedidosCamisetas.find((p) => p.id === id);
  if (!item) return;
  if (!window.confirm(`Deseja excluir a camiseta de "${item.nome}" (${item.cor} ${item.tamanho})?`)) return;

  ESTADO_PORTAL.pedidosCamisetas = ESTADO_PORTAL.pedidosCamisetas.filter((p) => p.id !== id);
  atualizarContadoresMenu();
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "atualizar_pedido_camiseta",
        operacao: "excluir",
        id
      });
    } else {
      salvarDadosLocais();
    }
    mostrarToast("Solicitação removida.");
  } catch (erro) {
    mostrarToast("Erro ao excluir na planilha: " + erro.message);
  }
}

/* ============================================================================
   5. DEMAIS SUBMÓDULOS DA PASTA DE FINANÇAS (EVENTOS, CAIXA & ESCOLA)
   ============================================================================ */

function htmlFinancasEventos() {
  const esc = CONFIG_SGM.escaparHtml;
  const eventos = ESTADO_PORTAL.dadosED.eventosLucro;
  const lucroTotal = eventos.reduce((acc, ev) => {
    const rec = (Number(ev.qtdEstimada) || 0) * (Number(ev.precoUnitario) || 0);
    return acc + (rec - (Number(ev.custoEstimado) || 0));
  }, 0);

  return `
    <div class="grade-metricas">
      <div class="cartao-metrica destaque">
        <span class="rotulo">Lucro Líquido Projetado (Eventos)</span>
        <strong class="valor">${CONFIG_SGM.moeda(lucroTotal)}</strong>
        <small>Soma das ações planejadas pela Pasta de Finanças</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Ações Cadastradas</span>
        <strong class="valor">${eventos.length} evento(s)</strong>
        <small>Saldo inicial de partida: R$ 0,00</small>
      </div>
    </div>

    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>📈 Simulador de Eventos para Lucrar</h3>
          <p>Planeje barracas pós-missa, rifas e almoços para formar o caixa do XXI Encontro.</p>
        </div>
        <button type="button" class="botao botao-primario" onclick="abrirModalNovoEventoLucro()">+ Nova Ação de Renda</button>
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Evento / Ação</th>
              <th>Mês Desejado</th>
              <th>Meta Vendas × Preço</th>
              <th>Custo Estimado</th>
              <th>Lucro Líquido</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${eventos.map((ev) => {
              const rec = (Number(ev.qtdEstimada) || 0) * (Number(ev.precoUnitario) || 0);
              const luc = rec - (Number(ev.custoEstimado) || 0);
              return `
                <tr>
                  <td>
                    <strong>${esc(ev.nome)}</strong>
                    <div style="font-size:0.77rem;color:var(--texto-suave);">${esc(ev.observacoes || "")}</div>
                  </td>
                  <td>${esc(ev.mesDesejado || "A definir")}</td>
                  <td>${ev.qtdEstimada} × ${CONFIG_SGM.moeda(ev.precoUnitario)} = <strong>${CONFIG_SGM.moeda(rec)}</strong></td>
                  <td>${CONFIG_SGM.moeda(ev.custoEstimado)}</td>
                  <td><strong style="color:var(--sucesso);">${CONFIG_SGM.moeda(luc)}</strong></td>
                  <td>
                    <button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirEventoLucro('${esc(ev.id)}')">Excluir</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function abrirModalNovoEventoLucro() {
  abrirModalED("📈 Nova Ação / Evento para Lucrar", `
    <form id="formNovoEvLucro" class="form-grade">
      <div class="campo-ed total">
        <label>Nome do Evento ou Ação *</label>
        <input type="text" id="evNome" required placeholder="Ex: Festival de Caldos Pós-Missa" />
      </div>
      <div class="campo-ed">
        <label>Mês Desejado (2027)</label>
        <input type="month" id="evMes" value="2027-05" />
      </div>
      <div class="campo-ed">
        <label>Quantidade Estimada de Vendas</label>
        <input type="number" id="evQtd" value="200" required />
      </div>
      <div class="campo-ed">
        <label>Preço Unitário de Venda (R$)</label>
        <input type="number" step="0.01" id="evPreco" value="20" required />
      </div>
      <div class="campo-ed">
        <label>Custo Total Estimado (R$)</label>
        <input type="number" step="0.01" id="evCusto" value="1200" required />
      </div>
      <div class="campo-ed total">
        <label>Observações / Apoio Necessário</label>
        <input type="text" id="evObs" placeholder="Ex: Buscar doação dos ingredientes com tios" />
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Ação de Renda</button>
      </div>
    </form>
  `);

  document.getElementById("formNovoEvLucro").addEventListener("submit", async (e) => {
    e.preventDefault();
    ESTADO_PORTAL.dadosED.eventosLucro.push({
      id: "ev-" + Date.now(),
      nome: document.getElementById("evNome").value.trim(),
      mesDesejado: document.getElementById("evMes").value,
      qtdEstimada: Number(document.getElementById("evQtd").value) || 0,
      precoUnitario: Number(document.getElementById("evPreco").value) || 0,
      custoEstimado: Number(document.getElementById("evCusto").value) || 0,
      observacoes: document.getElementById("evObs").value.trim()
    });
    fecharModalED();
    renderizarSubmoduloAtual();
    await persistirEstadoGeralED("📈 Evento adicionado ao planejamento!");
  });
}

async function excluirEventoLucro(id) {
  if (!window.confirm("Remover este evento da simulação?")) return;
  ESTADO_PORTAL.dadosED.eventosLucro = ESTADO_PORTAL.dadosED.eventosLucro.filter((e) => e.id !== id);
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("Evento removido.");
}

function htmlFinancasCaixa() {
  const esc = CONFIG_SGM.escaparHtml;
  const movs = ESTADO_PORTAL.dadosED.movimentacoesCaixa;
  const entradas = movs.filter((m) => m.tipo === "entrada").reduce((a, m) => a + (Number(m.valor) || 0), 0);
  const saidas = movs.filter((m) => m.tipo === "saida").reduce((a, m) => a + (Number(m.valor) || 0), 0);
  const saldoCaixa = entradas - saidas;
  const totalOrcado = ESTADO_PORTAL.dadosED.orcamentoCategorias.reduce((a, c) => a + (Number(c.valorOrcado) || 0), 0);
  const recebidoCamisetas = ESTADO_PORTAL.pedidosCamisetas.filter((p) => p.pago).reduce((a, p) => a + (Number(p.valorUnitario) || 0), 0);

  return `
    <div class="grade-metricas">
      <div class="cartao-metrica destaque">
        <span class="rotulo">Saldo no Livro Caixa</span>
        <strong class="valor">${CONFIG_SGM.moeda(saldoCaixa)}</strong>
        <small>Entradas: ${CONFIG_SGM.moeda(entradas)} • Saídas: ${CONFIG_SGM.moeda(saidas)}</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Camisetas Já Pagas (Referência)</span>
        <strong class="valor">${CONFIG_SGM.moeda(recebidoCamisetas)}</strong>
        <small>Controladas no submódulo de Camisetas</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">Meta de Orçamento do Encontro</span>
        <strong class="valor">${CONFIG_SGM.moeda(totalOrcado)}</strong>
        <small>Custo estimado total dos 3 dias</small>
      </div>
    </div>

    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>🏦 Livro Caixa da Pasta de Finanças</h3>
          <p>Registre entradas de eventos/doações e pagamentos de despesas.</p>
        </div>
        <button type="button" class="botao botao-primario" onclick="abrirModalLancamentoCaixa()">+ Novo Lançamento</button>
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Data</th>
              <th>Tipo</th>
              <th>Descrição</th>
              <th>Valor</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${movs.length === 0
              ? `<tr><td colspan="5" style="text-align:center;padding:22px;color:var(--texto-suave);">Saldo inicial R$ 0,00 — Nenhum lançamento registrado ainda.</td></tr>`
              : movs.map((m) => `
                <tr>
                  <td>${formatarDataBR(m.data)}</td>
                  <td><span class="etiqueta ${m.tipo === "entrada" ? "etiqueta-sucesso" : "etiqueta-perigo"}">${m.tipo === "entrada" ? "Entrada (+)" : "Saída (-)"}</span></td>
                  <td><strong>${esc(m.descricao)}</strong></td>
                  <td style="font-weight:800;color:${m.tipo === "entrada" ? "var(--sucesso)" : "var(--perigo)"};">${CONFIG_SGM.moeda(m.valor)}</td>
                  <td><button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirMovCaixa('${esc(m.id)}')">Excluir</button></td>
                </tr>
              `).join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function abrirModalLancamentoCaixa() {
  const hoje = new Date().toISOString().slice(0, 10);
  abrirModalED("🏦 Novo Lançamento no Caixa", `
    <form id="formNovoCaixa" class="form-grade">
      <div class="campo-ed">
        <label>Tipo</label>
        <select id="cxTipo">
          <option value="entrada">Entrada (+)</option>
          <option value="saida">Saída (-)</option>
        </select>
      </div>
      <div class="campo-ed">
        <label>Data</label>
        <input type="date" id="cxData" value="${hoje}" required />
      </div>
      <div class="campo-ed total">
        <label>Descrição *</label>
        <input type="text" id="cxDesc" required placeholder="Ex: Lucro Noite do Pastel ou Sinal Malharia" />
      </div>
      <div class="campo-ed total">
        <label>Valor (R$) *</label>
        <input type="number" step="0.01" min="0.01" id="cxValor" required />
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Registrar no Caixa</button>
      </div>
    </form>
  `);

  document.getElementById("formNovoCaixa").addEventListener("submit", async (e) => {
    e.preventDefault();
    ESTADO_PORTAL.dadosED.movimentacoesCaixa.unshift({
      id: "cx-" + Date.now(),
      tipo: document.getElementById("cxTipo").value,
      data: document.getElementById("cxData").value,
      descricao: document.getElementById("cxDesc").value.trim(),
      valor: Number(document.getElementById("cxValor").value) || 0
    });
    fecharModalED();
    renderizarSubmoduloAtual();
    await persistirEstadoGeralED("🏦 Lançamento registrado no caixa!");
  });
}

async function excluirMovCaixa(id) {
  if (!window.confirm("Excluir este lançamento do caixa?")) return;
  ESTADO_PORTAL.dadosED.movimentacoesCaixa = ESTADO_PORTAL.dadosED.movimentacoesCaixa.filter((m) => m.id !== id);
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("Lançamento removido.");
}

function htmlFinancasEscola() {
  const esc = CONFIG_SGM.escaparHtml;
  const escolas = ESTADO_PORTAL.dadosED.escolas;

  return `
    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>🏫 Mapeamento da Escola do XXI Encontro</h3>
          <p>Compare opções de colégios na região, quantidade de salas para círculos e custos de limpeza/vigia/adaptações.</p>
        </div>
        <button type="button" class="botao botao-primario" onclick="abrirModalNovaEscola()">+ Cadastrar Escola</button>
      </div>

      <div class="grade-2">
        ${escolas.map((e) => `
          <div style="border:1px solid var(--borda);border-radius:14px;padding:16px;background:var(--sgm-fundo);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong>${esc(e.nome)}</strong>
              <span class="etiqueta etiqueta-bege">${esc(e.status)}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--texto-suave);margin:6px 0;">📍 ${esc(e.endereco)} • Contato: ${esc(e.contato)}</div>
            <div style="font-size:0.86rem;margin:8px 0;">
              Salas p/ Círculos: <strong>${e.qtdSalas}</strong> • Custo Estimado: <strong>${CONFIG_SGM.moeda(e.custoTotalEstimado)}</strong>
            </div>
            <p style="font-size:0.81rem;color:var(--texto-suave);margin-bottom:10px;">${esc(e.observacoes)}</p>
            <button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirEscola('${esc(e.id)}')">Remover</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function abrirModalNovaEscola() {
  abrirModalED("🏫 Cadastrar Opção de Escola", `
    <form id="formNovaEscola" class="form-grade">
      <div class="campo-ed total">
        <label>Nome da Escola / Colégio *</label>
        <input type="text" id="escNome" required />
      </div>
      <div class="campo-ed">
        <label>Endereço / Quadra</label>
        <input type="text" id="escEnd" />
      </div>
      <div class="campo-ed">
        <label>Contato / Direção</label>
        <input type="text" id="escContato" />
      </div>
      <div class="campo-ed">
        <label>Qtd. Salas p/ Círculos</label>
        <input type="number" id="escSalas" value="8" />
      </div>
      <div class="campo-ed">
        <label>Custo Total Estimado (Limpeza/Vigia/Adaptações R$)</label>
        <input type="number" step="0.01" id="escCusto" value="2000" />
      </div>
      <div class="campo-ed total">
        <label>Situação</label>
        <select id="escStatus">
          <option value="Em mapeamento">Em mapeamento</option>
          <option value="Visitada / Cotada">Visitada / Cotada</option>
          <option value="Escolhida pela ED">✅ Escolhida pela ED</option>
        </select>
      </div>
      <div class="campo-ed total">
        <label>Observações (Quadra, Cozinha, Banheiros)</label>
        <input type="text" id="escObs" />
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Escola</button>
      </div>
    </form>
  `);

  document.getElementById("formNovaEscola").addEventListener("submit", async (e) => {
    e.preventDefault();
    ESTADO_PORTAL.dadosED.escolas.push({
      id: "esc-" + Date.now(),
      nome: document.getElementById("escNome").value.trim(),
      endereco: document.getElementById("escEnd").value.trim(),
      contato: document.getElementById("escContato").value.trim(),
      qtdSalas: Number(document.getElementById("escSalas").value) || 0,
      custoTotalEstimado: Number(document.getElementById("escCusto").value) || 0,
      status: document.getElementById("escStatus").value,
      observacoes: document.getElementById("escObs").value.trim()
    });
    fecharModalED();
    renderizarSubmoduloAtual();
    await persistirEstadoGeralED("🏫 Escola salva!");
  });
}

async function excluirEscola(id) {
  if (!window.confirm("Remover esta escola da lista?")) return;
  ESTADO_PORTAL.dadosED.escolas = ESTADO_PORTAL.dadosED.escolas.filter((e) => e.id !== id);
  renderizarSubmoduloAtual();
  await persistirEstadoGeralED("Escola removida.");
}

/* ============================================================================
   6. PASTA DE FICHAS -> SUBMÓDULO PRÉ-INSCRIÇÕES RECEBIDAS
   ============================================================================ */

function htmlFichasPreInscricao() {
  const esc = CONFIG_SGM.escaparHtml;
  const todas = ESTADO_PORTAL.preInscricoes;
  const aguardando = todas.filter((p) => p.statusContato === "aguardando_contato").length;
  const emContato = todas.filter((p) => p.statusContato === "em_contato").length;
  const preenchidas = todas.filter((p) => p.statusContato === "ficha_preenchida").length;

  const f = ESTADO_PORTAL.filtrosFichas;
  const filtradas = todas.filter((p) => {
    if (f.status !== "TODOS" && p.statusContato !== f.status) return false;
    if (f.busca) {
      const t = f.busca.toLowerCase();
      if (
        !p.nome.toLowerCase().includes(t) &&
        !p.paroquia.toLowerCase().includes(t) &&
        !(p.endereco || "").toLowerCase().includes(t)
      ) return false;
    }
    return true;
  });

  return `
    <div class="barra-link-form">
      <div>
        <strong style="color:var(--sgm-marrom-escuro);">📝 Formulário Público de Pré-Inscrição — Pasta de Fichas</strong>
        <div style="font-size:0.81rem;color:var(--texto-suave);">
          Os jovens preenchem Nome, Nascimento/Idade, Telefone(s), Endereço e Paróquia para a equipe entrar em contato e preencher a Ficha Oficial.
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="botao botao-whatsapp" onclick="copiarLinkFichasWhatsApp()">
          📲 Copiar Link p/ Divulgação
        </button>
        <a href="./pre-inscricao.html" target="_blank" class="botao botao-contorno">Abrir Formulário ↗</a>
        <button type="button" class="botao botao-primario" onclick="abrirModalPreInscricaoManual()">
          + Cadastrar Manualmente
        </button>
      </div>
    </div>

    <div class="grade-metricas">
      <div class="cartao-metrica destaque">
        <span class="rotulo">Total de Pré-Inscrições</span>
        <strong class="valor">${todas.length}</strong>
        <small>Recebidas no sistema</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">⏳ Aguardando Contato</span>
        <strong class="valor">${aguardando}</strong>
        <small>Prioridade para a Equipe de Fichas chamar</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">📞 Em Contato / Agendado</span>
        <strong class="valor">${emContato}</strong>
        <small>Conversa iniciada para visita ou encontro</small>
      </div>
      <div class="cartao-metrica">
        <span class="rotulo">✅ Ficha Oficial Preenchida</span>
        <strong class="valor">${preenchidas}</strong>
        <small>Inscrição oficial concluída com a família/jovem</small>
      </div>
    </div>

    <div class="cartao">
      <div class="cabecalho-secao">
        <div>
          <h3>📋 Jovens Pré-Inscritos (${filtradas.length} exibidos)</h3>
          <p>Clique em <strong>"💬 Chamar no WhatsApp"</strong> para iniciar o atendimento e atualize o andamento da Ficha Oficial.</p>
        </div>
        ${filtradas.length > 0
          ? `<button type="button" class="botao botao-secundario botao-pequeno" onclick="copiarListaFichasWhatsApp()">
              📋 Copiar Lista p/ Equipe de Fichas
            </button>`
          : ""
        }
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <select onchange="atualizarFiltroFichas('status', this.value)" style="padding:8px 10px;border-radius:8px;border:1px solid var(--borda);">
          <option value="TODOS" ${f.status === "TODOS" ? "selected" : ""}>Todos os Status (${todas.length})</option>
          <option value="aguardando_contato" ${f.status === "aguardando_contato" ? "selected" : ""}>⏳ Aguardando Contato (${aguardando})</option>
          <option value="em_contato" ${f.status === "em_contato" ? "selected" : ""}>📞 Em Contato (${emContato})</option>
          <option value="ficha_preenchida" ${f.status === "ficha_preenchida" ? "selected" : ""}>✅ Ficha Oficial Preenchida (${preenchidas})</option>
          <option value="arquivado" ${f.status === "arquivado" ? "selected" : ""}>📁 Arquivado</option>
        </select>

        <input
          type="search"
          placeholder="Buscar por nome, endereço/quadra ou paróquia..."
          value="${esc(f.busca)}"
          oninput="atualizarFiltroFichas('busca', this.value)"
          style="padding:8px 12px;border-radius:8px;border:1px solid var(--borda);flex:1;min-width:200px;"
        />
      </div>

      <div class="tabela-wrap">
        <table class="tabela-ed">
          <thead>
            <tr>
              <th>Data</th>
              <th>Nome do(a) Jovem</th>
              <th>Idade / Nascimento</th>
              <th>Telefone(s) / WhatsApp</th>
              <th>Endereço</th>
              <th>Paróquia que Frequenta</th>
              <th>Status da Ficha Oficial</th>
              <th>Observações da Equipe</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${filtradas.length === 0
              ? `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--texto-suave);">Nenhuma pré-inscrição recebida neste filtro ainda.</td></tr>`
              : filtradas.map((p) => {
                  const msgZap = `Olá, ${p.nome}! Paz e Bem! Tudo bem? Somos da Equipe de Fichas do Movimento Segue-me da Paróquia São Judas Tadeu (Taguatinga). Recebemos sua pré-inscrição para o XXI Encontro e gostaríamos de combinar com você o preenchimento da sua Ficha Oficial!`;
                  const listaTelefones = [p.telefone, ...(p.telefone2 ? p.telefone2.split(" / ") : [])].map((t) => t.trim()).filter(Boolean);
                  return `
                    <tr>
                      <td style="font-size:0.78rem;color:var(--texto-suave);">${esc(p.dataHora)}</td>
                      <td><strong class="dado-sigiloso">${esc(p.nome)}</strong></td>
                      <td>
                        ${p.idade !== "" ? `<strong>${esc(p.idade)} anos</strong>` : "—"}
                        ${p.dataNascimento ? `<div style="font-size:0.76rem;color:var(--texto-suave);">${formatarDataBR(p.dataNascimento)}</div>` : ""}
                      </td>
                      <td class="dado-sigiloso">
                        ${listaTelefones.map((tel, idxTel) => {
                          const linkZap = gerarLinkWhatsApp(tel, msgZap);
                          return `
                            <div style="${idxTel > 0 ? "margin-top:6px;padding-top:6px;border-top:1px dashed var(--borda);" : ""}">
                              <div>${esc(tel)}</div>
                              ${linkZap
                                ? `<a href="${linkZap}" target="_blank" class="botao botao-whatsapp botao-pequeno" style="margin-top:3px;">💬 WhatsApp${listaTelefones.length > 1 ? " " + (idxTel + 1) : ""}</a>`
                                : ""
                              }
                            </div>
                          `;
                        }).join("")}
                      </td>
                      <td class="dado-sigiloso" style="font-size:0.83rem;">${esc(p.endereco || "—")}</td>
                      <td>${esc(p.paroquia)}</td>
                      <td>
                        <select onchange="alterarStatusPreInscricao('${esc(p.id)}', this.value)" style="padding:6px 8px;border-radius:8px;border:1px solid var(--borda);font-weight:700;font-size:0.8rem;">
                          <option value="aguardando_contato" ${p.statusContato === "aguardando_contato" ? "selected" : ""}>⏳ Aguardando Contato</option>
                          <option value="em_contato" ${p.statusContato === "em_contato" ? "selected" : ""}>📞 Em Contato</option>
                          <option value="ficha_preenchida" ${p.statusContato === "ficha_preenchida" ? "selected" : ""}>✅ Ficha Oficial Preenchida</option>
                          <option value="arquivado" ${p.statusContato === "arquivado" ? "selected" : ""}>📁 Arquivado</option>
                        </select>
                      </td>
                      <td style="font-size:0.8rem;">
                        <div>${esc(p.observacoes || "—")}</div>
                        <button type="button" class="botao botao-contorno botao-pequeno" style="margin-top:4px;" onclick="abrirModalObservacaoFicha('${esc(p.id)}')">📝 Anotar</button>
                      </td>
                      <td>
                        <button type="button" class="botao botao-perigo-leve botao-pequeno" onclick="excluirPreInscricao('${esc(p.id)}')">✕</button>
                      </td>
                    </tr>
                  `;
                }).join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function atualizarFiltroFichas(campo, valor) {
  ESTADO_PORTAL.filtrosFichas[campo] = valor;
  renderizarSubmoduloAtual();
}

async function alterarStatusPreInscricao(id, novoStatus) {
  const item = ESTADO_PORTAL.preInscricoes.find((p) => p.id === id);
  if (!item) return;
  item.statusContato = novoStatus;
  atualizarContadoresMenu();
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({
        acao: "atualizar_pre_inscricao",
        operacao: "editar",
        item
      });
    } else {
      salvarDadosLocais();
    }
    mostrarToast("📋 Status da pré-inscrição atualizado!");
  } catch (erro) {
    mostrarToast("Erro ao atualizar status: " + erro.message);
  }
}

function abrirModalObservacaoFicha(id) {
  const item = ESTADO_PORTAL.preInscricoes.find((p) => p.id === id);
  if (!item) return;
  abrirModalED(`📝 Anotações — ${item.nome}`, `
    <form id="formObsFicha" class="form-grade">
      <div class="campo-ed total">
        <label>Observação da Equipe de Fichas (ex: quem ficou responsável pelo contato, dia agendado)</label>
        <textarea id="textoObsFicha" rows="3">${CONFIG_SGM.escaparHtml(item.observacoes)}</textarea>
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Anotação</button>
      </div>
    </form>
  `);

  document.getElementById("formObsFicha").addEventListener("submit", async (e) => {
    e.preventDefault();
    item.observacoes = document.getElementById("textoObsFicha").value.trim();
    fecharModalED();
    renderizarSubmoduloAtual();
    try {
      if (ESTADO_PORTAL.modoNuvem) {
        await chamarApiPlanilha({ acao: "atualizar_pre_inscricao", operacao: "editar", item });
      } else {
        salvarDadosLocais();
      }
      mostrarToast("📝 Anotação salva!");
    } catch (erro) {
      mostrarToast("Erro ao salvar anotação: " + erro.message);
    }
  });
}

function abrirModalPreInscricaoManual() {
  abrirModalED("📝 Cadastrar Pré-Inscrição Manual", `
    <form id="formManualFicha" class="form-grade">
      <div class="campo-ed total">
        <label>Nome Completo do(a) Jovem *</label>
        <input type="text" id="manFicNome" required />
      </div>
      <div class="campo-ed" style="align-self:start;">
        <label>Data de Nascimento</label>
        <input type="date" id="manFicNasc" />
      </div>
      <div class="campo-ed" style="align-self:start;">
        <label>Telefone / WhatsApp (com DDD) *</label>
        <div style="display:flex;gap:6px;">
          <input type="tel" id="manFicTel" required placeholder="(61) 99999-9999" style="flex:1;min-width:0;" />
          <button type="button" class="botao botao-dourado botao-pequeno" title="Adicionar outro Telefone / WhatsApp" onclick="document.getElementById('blocoManFicTel2').classList.remove('oculto');document.getElementById('manFicTel2').focus();">+</button>
        </div>
        <div id="blocoManFicTel2" class="oculto" style="display:flex;gap:6px;margin-top:6px;">
          <input type="tel" id="manFicTel2" placeholder="(61) 98888-8888" style="flex:1;min-width:0;" />
          <button type="button" class="botao botao-perigo-leve botao-pequeno" title="Remover" onclick="document.getElementById('manFicTel2').value='';document.getElementById('blocoManFicTel2').classList.add('oculto');">✕</button>
        </div>
      </div>
      <div class="campo-ed total">
        <label>Endereço Completo *</label>
        <input type="text" id="manFicEndereco" required placeholder="Ex.: QNA 15 Casa 10 - Taguatinga Norte" />
      </div>
      <div class="campo-ed total">
        <label>Paróquia que Frequenta *</label>
        <input type="text" id="manFicParoquia" required value="Paróquia São Judas Tadeu - Taguatinga" />
      </div>
      <div class="campo-ed total">
        <label>Observação Inicial</label>
        <input type="text" id="manFicObs" placeholder="Ex: Indicação após a missa de domingo" />
      </div>
      <div class="campo-ed total">
        <button type="submit" class="botao botao-primario largura-total">Salvar Pré-Inscrição</button>
      </div>
    </form>
  `);

  document.getElementById("formManualFicha").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dataNascimento = document.getElementById("manFicNasc").value;
    const novo = normalizarPreInscricao({
      id: "pre-" + Date.now(),
      dataHora: new Date().toLocaleString("pt-BR"),
      nome: document.getElementById("manFicNome").value.trim(),
      dataNascimento,
      idade: CONFIG_SGM.calcularIdade(dataNascimento),
      telefone: document.getElementById("manFicTel").value.trim(),
      telefone2: document.getElementById("manFicTel2").value.trim(),
      endereco: document.getElementById("manFicEndereco").value.trim(),
      paroquia: document.getElementById("manFicParoquia").value.trim(),
      statusContato: "aguardando_contato",
      observacoes: document.getElementById("manFicObs").value.trim()
    });

    ESTADO_PORTAL.preInscricoes.unshift(novo);
    fecharModalED();
    atualizarContadoresMenu();
    renderizarSubmoduloAtual();

    try {
      if (ESTADO_PORTAL.modoNuvem) {
        await chamarApiPlanilha({ acao: "atualizar_pre_inscricao", operacao: "adicionar_manual", item: novo });
      } else {
        salvarDadosLocais();
      }
      mostrarToast("📝 Pré-inscrição cadastrada!");
    } catch (erro) {
      mostrarToast("Erro ao salvar na planilha: " + erro.message);
    }
  });
}

async function excluirPreInscricao(id) {
  const item = ESTADO_PORTAL.preInscricoes.find((p) => p.id === id);
  if (!item) return;
  if (!window.confirm(`Deseja excluir a pré-inscrição de "${item.nome}"?`)) return;

  ESTADO_PORTAL.preInscricoes = ESTADO_PORTAL.preInscricoes.filter((p) => p.id !== id);
  atualizarContadoresMenu();
  renderizarSubmoduloAtual();

  try {
    if (ESTADO_PORTAL.modoNuvem) {
      await chamarApiPlanilha({ acao: "atualizar_pre_inscricao", operacao: "excluir", id });
    } else {
      salvarDadosLocais();
    }
    mostrarToast("Pré-inscrição removida.");
  } catch (erro) {
    mostrarToast("Erro ao excluir: " + erro.message);
  }
}

function copiarListaFichasWhatsApp() {
  const lista = ESTADO_PORTAL.preInscricoes.filter((p) => p.statusContato !== "arquivado");
  if (lista.length === 0) return;
  let txt = `📋 *PRÉ-INSCRIÇÕES — PASTA DE FICHAS (XXI SGM)*\n\n`;
  lista.forEach((p, i) => {
    const st = p.statusContato === "ficha_preenchida" ? "✅ Ficha Oficial OK"
      : p.statusContato === "em_contato" ? "📞 Em Contato"
      : "⏳ Aguardando Contato";
    const tels = [p.telefone, p.telefone2].filter(Boolean).join(" / ");
    const endTxt = p.endereco ? ` • End: ${p.endereco}` : "";
    txt += `${i + 1}. *${p.nome}* ${p.idade !== "" ? `(${p.idade} anos)` : ""} — Tel: ${tels}${endTxt} • ${p.paroquia} [${st}]\n`;
  });
  copiarTextoAreaTransferencia(txt, "📋 Lista de pré-inscritos copiada!");
}

/* ============================================================================
   7. MÓDULOS ESTRUTURADOS DAS DEMAIS PASTAS DA ED (MONTAGEM, PALESTRAS, PÓS)
   ============================================================================ */

function htmlPastaFutura(nomePasta, icone, descricao) {
  const esc = CONFIG_SGM.escaparHtml;
  return `
    <div class="cartao" style="text-align:center;padding:44px 24px;">
      <div style="font-size:2.8rem;margin-bottom:10px;">${icone}</div>
      <span class="etiqueta etiqueta-bege">Módulo da Equipe Dirigente • XXI SGM 2027</span>
      <h2 style="color:var(--sgm-marrom-escuro);margin:10px 0 6px;">${esc(nomePasta)}</h2>
      <p style="max-width:560px;margin:0 auto 18px;color:var(--texto-suave);font-size:0.93rem;">
        ${esc(descricao)}
      </p>
      <div style="display:inline-block;background:var(--sgm-fundo);border:1px dashed var(--borda);padding:14px 20px;border-radius:12px;font-size:0.84rem;color:var(--texto-suave);">
        ✨ Espaço já reservado no menu lateral do Portal da ED. Assim que a <strong>${esc(nomePasta)}</strong> desejar incluir submódulos específicos, basta solicitar!
      </div>
    </div>
  `;
}

/* ============================================================================
   8. UTILITÁRIOS DE DATA, WHATSAPP, MODAL E AVISOS (TOAST)
   ============================================================================ */

function formatarDataBR(isoOuTexto) {
  if (!isoOuTexto) return "—";
  const partes = String(isoOuTexto).slice(0, 10).split("-");
  if (partes.length === 3 && partes[0].length === 4) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return String(isoOuTexto);
}

function gerarLinkWhatsApp(telefone, mensagem) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  if (digitos.length < 10) return "";
  const numeroComPais = digitos.startsWith("55") ? digitos : "55" + digitos;
  return `https://wa.me/${numeroComPais}?text=${encodeURIComponent(mensagem)}`;
}

function abrirModalED(titulo, htmlCorpo) {
  document.getElementById("modalTituloED").textContent = titulo;
  document.getElementById("modalCorpoED").innerHTML = htmlCorpo;
  document.getElementById("modalFundoED").classList.remove("oculto");
}

function fecharModalED() {
  document.getElementById("modalFundoED").classList.add("oculto");
  document.getElementById("modalCorpoED").innerHTML = "";
}

let timerToastED = null;
function mostrarToast(mensagem) {
  const el = document.getElementById("toastED");
  el.textContent = mensagem;
  el.classList.remove("oculto");
  clearTimeout(timerToastED);
  timerToastED = setTimeout(() => el.classList.add("oculto"), 3400);
}
