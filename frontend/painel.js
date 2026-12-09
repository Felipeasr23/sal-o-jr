// ========================================
// 1. CONFIGURAÇÕES INICIAIS
// ========================================

// FORMATAR SERVIÇOS
function formatarServico(servico) {
  const servicos = {
    corte: "Corte",
    barba: "Barba",
    "corte-barba": "Corte + Barba",
    pezinho: "Pezinho",
    luzes: "Luzes",
    relaxamento: "Relaxamento",
  };

  return servicos[servico] || servico;
}

// ENDEREÇO DA API
const API = "http://localhost:3000";

// TOKEN DE AUTENTICAÇÃO
const token = sessionStorage.getItem("token");

// ELEMENTOS DA PÁGINA
const botaoSair = document.getElementById("botao-sair");
const botaoMenu = document.querySelector(".botao-menu");

// REDIRECIONAR SE NÃO EXISTIR TOKEN
if (!token) {
  window.location.href = "admin.html";
}

// ========================================
// 2. MENU HAMBÚRGUER
// ========================================

if (botaoMenu) {
  botaoMenu.addEventListener("click", () => {
    document.body.classList.toggle("sidebar-recolhida");

    const menuRecolhido = document.body.classList.contains("sidebar-recolhida");

    botaoMenu.setAttribute("aria-expanded", !menuRecolhido);
  });
}

// ========================================
// 3. VERIFICAR AUTENTICAÇÃO
// ========================================

async function verificarAutenticacao() {
  try {
    const resposta = await fetch(`${API}/admin/verificar`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("administrador");

      window.location.href = "admin.html";
      return;
    }

    const nomeAdmin = document.getElementById("nome-admin");

    if (nomeAdmin) {
      nomeAdmin.textContent = `Olá, ${dados.administrador.usuario}!`;
    }

    await carregarAgendamentos();
  } catch (erro) {
    console.error("Erro ao verificar autenticação:", erro);
  }
}

// EXECUTAR VERIFICAÇÃO
if (token) {
  verificarAutenticacao();
}

// ========================================
// 4. ENCERRAR SESSÃO
// ========================================

if (botaoSair) {
  botaoSair.addEventListener("click", () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("administrador");

    window.location.href = "admin.html";
  });
}

// ========================================
// 5. ATUALIZAR STATUS DO AGENDAMENTO
// ========================================

async function atualizarStatus(id, status) {
  try {
    const resposta = await fetch(`${API}/agendamentos/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível atualizar o agendamento.",
      );
    }

    await carregarAgendamentos();
  } catch (erro) {
    console.error("Erro ao atualizar status:", erro);
    alert(erro.message);
  }
}

// ========================================
// 6. FUNÇÕES AUXILIARES DE DATA
// ========================================

function obterDataAtual() {
  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterDataISO(data) {
  if (typeof data === "string") {
    return data.slice(0, 10);
  }

  return obterDataAtual();
}

function formatarData(data) {
  const dataISO = obterDataISO(data);
  const [ano, mes, dia] = dataISO.split("-");

  return `${dia}/${mes}/${ano}`;
}

// ========================================
// 7. GRÁFICO DE AGENDAMENTOS DO MÊS
// ========================================

function atualizarGraficoMes(agendamentos) {
  const agora = new Date();

  const anoAtual = agora.getFullYear();
  const mesAtual = String(agora.getMonth() + 1).padStart(2, "0");

  // FILTRAR AGENDAMENTOS DO MÊS ATUAL
  const agendamentosMes = agendamentos.filter((agendamento) => {
    const data = obterDataISO(agendamento.data_agendamento);

    return data.startsWith(`${anoAtual}-${mesAtual}`);
  });

  // CALCULAR TOTAIS
  const total = agendamentosMes.length;

  const confirmados = agendamentosMes.filter(
    (agendamento) => agendamento.status === "confirmado",
  ).length;

  const cancelados = agendamentosMes.filter(
    (agendamento) => agendamento.status === "cancelado",
  ).length;

  // ELEMENTOS DO GRÁFICO
  const valorTotal = document.getElementById("valor-total-grafico");
  const valorConfirmados = document.getElementById("valor-confirmados-grafico");
  const valorCancelados = document.getElementById("valor-cancelados-grafico");

  const barraTotal = document.getElementById("barra-total");
  const barraConfirmados = document.getElementById("barra-confirmados");
  const barraCancelados = document.getElementById("barra-cancelados");

  const periodoGrafico = document.getElementById("periodo-grafico");

  // EVITAR ERROS SE OS ELEMENTOS NÃO EXISTIREM
  if (
    !valorTotal ||
    !valorConfirmados ||
    !valorCancelados ||
    !barraTotal ||
    !barraConfirmados ||
    !barraCancelados ||
    !periodoGrafico
  ) {
    console.warn("Elementos do gráfico não encontrados no HTML.");
    return;
  }

  // ATUALIZAR NÚMEROS
  valorTotal.textContent = total;
  valorConfirmados.textContent = confirmados;
  valorCancelados.textContent = cancelados;

  // ATUALIZAR PERÍODO
  const nomeMes = agora.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  periodoGrafico.textContent = `Agendamentos de ${nomeMes}`;

  // ENCONTRAR O MAIOR VALOR
  const maiorValor = Math.max(total, confirmados, cancelados, 1);

  // CALCULAR ALTURA PROPORCIONAL
  function calcularAltura(valor) {
    if (valor === 0) {
      return "4%";
    }

    return `${(valor / maiorValor) * 100}%`;
  }

  // ATUALIZAR ALTURA DAS BARRAS
  barraTotal.style.height = calcularAltura(total);

  barraConfirmados.style.height = calcularAltura(confirmados);

  barraCancelados.style.height = calcularAltura(cancelados);
}

// ========================================
// 8. CARREGAR AGENDAMENTOS
// ========================================

async function carregarAgendamentos() {
  try {
    const resposta = await fetch(`${API}/agendamentos`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      throw new Error("Não foi possível buscar os agendamentos.");
    }

    const agendamentos = await resposta.json();

    // ATUALIZAR INDICADORES
    const total = agendamentos.length;

    const pendentes = agendamentos.filter(
      (agendamento) => agendamento.status === "pendente",
    ).length;

    const confirmados = agendamentos.filter(
      (agendamento) => agendamento.status === "confirmado",
    ).length;

    document.getElementById("total-agendamentos").textContent = total;

    document.getElementById("total-pendentes").textContent = pendentes;

    document.getElementById("total-confirmados").textContent = confirmados;

    // ATUALIZAR GRÁFICO DO MÊS
    atualizarGraficoMes(agendamentos);

    // PREPARAR TABELA
    const listaAgendamentos = document.getElementById("lista-agendamentos");

    listaAgendamentos.innerHTML = "";

    const hoje = obterDataAtual();

    // FILTRAR E ORGANIZAR PRÓXIMOS AGENDAMENTOS
    const proximosAgendamentos = agendamentos
      .filter((agendamento) => {
        const data = obterDataISO(agendamento.data_agendamento);

        return data >= hoje && agendamento.status !== "cancelado";
      })
      .sort((a, b) => {
        const dataA = `${obterDataISO(a.data_agendamento)}T${a.horario}`;
        const dataB = `${obterDataISO(b.data_agendamento)}T${b.horario}`;

        return dataA.localeCompare(dataB);
      })
      .slice(0, 5);

    // SE NÃO EXISTIREM AGENDAMENTOS FUTUROS
    if (proximosAgendamentos.length === 0) {
      const linha = document.createElement("tr");
      const coluna = document.createElement("td");

      coluna.colSpan = 5;
      coluna.textContent = "Nenhum agendamento futuro encontrado.";
      coluna.style.textAlign = "center";

      linha.appendChild(coluna);
      listaAgendamentos.appendChild(linha);

      return;
    }

    // PREENCHER TABELA
    proximosAgendamentos.forEach((agendamento) => {
      const linha = document.createElement("tr");

      const data = formatarData(agendamento.data_agendamento);
      const horario = agendamento.horario.slice(0, 5);

      // DATA E HORÁRIO
      const colunaData = document.createElement("td");
      colunaData.textContent = `${data} às ${horario}`;

      // CLIENTE
      const colunaCliente = document.createElement("td");
      colunaCliente.textContent = agendamento.nome;

      // SERVIÇO
      const colunaServico = document.createElement("td");
      colunaServico.textContent = formatarServico(agendamento.servico);

      // STATUS
      const colunaStatus = document.createElement("td");
      const status = document.createElement("span");

      status.classList.add("status", agendamento.status);
      status.textContent = agendamento.status;

      colunaStatus.appendChild(status);

      // AÇÕES
      const colunaAcao = document.createElement("td");

      // BOTÃO CONFIRMAR
      if (agendamento.status === "pendente") {
        const botaoConfirmar = document.createElement("button");

        botaoConfirmar.textContent = "Confirmar";
        botaoConfirmar.classList.add("botao-acao", "confirmar");

        botaoConfirmar.addEventListener("click", () => {
          atualizarStatus(agendamento.id, "confirmado");
        });

        colunaAcao.appendChild(botaoConfirmar);
      }

      // BOTÃO CANCELAR
      if (agendamento.status !== "cancelado") {
        const botaoCancelar = document.createElement("button");

        botaoCancelar.textContent = "Cancelar";
        botaoCancelar.classList.add("botao-acao", "cancelar");

        botaoCancelar.addEventListener("click", () => {
          atualizarStatus(agendamento.id, "cancelado");
        });

        colunaAcao.appendChild(botaoCancelar);
      }

      // BOTÃO VISUALIZAR
      const botaoVisualizar = document.createElement("button");

      botaoVisualizar.classList.add("botao-acao", "visualizar");

      botaoVisualizar.setAttribute("aria-label", "Visualizar agendamento");

      const iconeVisualizar = document.createElement("i");

      iconeVisualizar.classList.add("ph", "ph-magnifying-glass");

      botaoVisualizar.appendChild(iconeVisualizar);

      botaoVisualizar.addEventListener("click", () => {
        abrirModalAgendamento(agendamento);
      });

      colunaAcao.appendChild(botaoVisualizar);

      linha.append(
        colunaData,
        colunaCliente,
        colunaServico,
        colunaStatus,
        colunaAcao,
      );

      listaAgendamentos.appendChild(linha);
    });
  } catch (erro) {
    console.error("Erro ao carregar agendamentos:", erro);
  }
}

// ========================================
// 9. MODAL DE DETALHES DO AGENDAMENTO
// ========================================

function abrirModalAgendamento(agendamento) {
  const modal = document.getElementById("modal-agendamento");

  const data = formatarData(agendamento.data_agendamento);
  const horario = agendamento.horario.slice(0, 5);

  document.getElementById("detalhe-nome").textContent = agendamento.nome;

  document.getElementById("detalhe-telefone").textContent =
    agendamento.telefone;

  document.getElementById("detalhe-servico").textContent = formatarServico(
    agendamento.servico,
  );

  document.getElementById("detalhe-data").textContent = `${data} às ${horario}`;

  document.getElementById("detalhe-status").textContent = agendamento.status;

  document.getElementById("detalhe-observacoes").textContent =
    agendamento.observacoes || "Nenhuma observação.";

  modal.classList.add("ativo");
}

// FECHAR MODAL DE DETALHES
const modalAgendamento = document.getElementById("modal-agendamento");
const botaoFecharModal = document.getElementById("fechar-modal");

if (botaoFecharModal && modalAgendamento) {
  botaoFecharModal.addEventListener("click", () => {
    modalAgendamento.classList.remove("ativo");
  });

  modalAgendamento.addEventListener("click", (evento) => {
    if (evento.target === modalAgendamento) {
      modalAgendamento.classList.remove("ativo");
    }
  });
}

// ========================================
// 10. NOVO AGENDAMENTO
// ========================================

// ELEMENTOS DO MODAL
const modalNovoAgendamento = document.getElementById("modal-novo-agendamento");

const botaoAbrirModalNovo = document.getElementById(
  "abrir-modal-novo-agendamento",
);

const botaoFecharModalNovo = document.getElementById("fechar-modal-novo");

const botaoCancelarNovo = document.getElementById("cancelar-novo-agendamento");

const formNovoAgendamento = document.getElementById("form-novo-agendamento");

const campoNome = document.getElementById("novo-nome");
const campoTelefone = document.getElementById("novo-telefone");
const campoServico = document.getElementById("novo-servico");
const campoData = document.getElementById("novo-data");
const campoHorario = document.getElementById("novo-horario");
const campoObservacoes = document.getElementById("novo-observacoes");

// ARMAZENAR SERVIÇOS CARREGADOS
let servicosDisponiveis = [];

// CONTROLAR CONSULTAS DE HORÁRIOS
let consultaHorarios = 0;

// ========================================
// CARREGAR SERVIÇOS DO BANCO
// ========================================

async function carregarServicos() {
  try {
    const resposta = await fetch(`${API}/servicos`);

    if (!resposta.ok) {
      throw new Error("Não foi possível carregar os serviços.");
    }

    servicosDisponiveis = await resposta.json();

    campoServico.innerHTML = "";

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";
    opcaoInicial.textContent = "Selecione um serviço";

    campoServico.appendChild(opcaoInicial);

    servicosDisponiveis.forEach((servico) => {
      const opcao = document.createElement("option");

      opcao.value = servico.codigo;
      opcao.textContent = servico.nome;

      campoServico.appendChild(opcao);
    });

    if (servicosDisponiveis.length === 0) {
      campoServico.innerHTML =
        '<option value="">Nenhum serviço disponível</option>';
    }
  } catch (erro) {
    console.error("Erro ao carregar serviços:", erro);

    campoServico.innerHTML =
      '<option value="">Erro ao carregar serviços</option>';

    alert(erro.message);
  }
}

// ========================================
// ABRIR MODAL DE NOVO AGENDAMENTO
// ========================================

if (botaoAbrirModalNovo) {
  botaoAbrirModalNovo.addEventListener("click", async (evento) => {
    evento.preventDefault();

    formNovoAgendamento.reset();

    campoData.min = obterDataAtual();

    campoHorario.innerHTML =
      '<option value="">Selecione uma data e um serviço</option>';

    campoHorario.disabled = true;

    modalNovoAgendamento.classList.add("ativo");

    if (servicosDisponiveis.length === 0) {
      await carregarServicos();
    }
  });
}

// ========================================
// FECHAR MODAL DE NOVO AGENDAMENTO
// ========================================

function fecharModalNovoAgendamento() {
  modalNovoAgendamento.classList.remove("ativo");

  formNovoAgendamento.reset();

  campoHorario.innerHTML =
    '<option value="">Selecione uma data e um serviço</option>';

  campoHorario.disabled = true;
}

if (modalNovoAgendamento && formNovoAgendamento && campoHorario) {
  if (botaoFecharModalNovo) {
    botaoFecharModalNovo.addEventListener("click", fecharModalNovoAgendamento);
  }

  if (botaoCancelarNovo) {
    botaoCancelarNovo.addEventListener("click", fecharModalNovoAgendamento);
  }

  modalNovoAgendamento.addEventListener("click", (evento) => {
    if (evento.target === modalNovoAgendamento) {
      fecharModalNovoAgendamento();
    }
  });
}

// ========================================
// CONSULTAR HORÁRIOS DISPONÍVEIS
// ========================================

async function carregarHorariosDisponiveis() {
  const data = campoData.value;
  const servico = campoServico.value;

  consultaHorarios++;

  const consultaAtual = consultaHorarios;

  campoHorario.innerHTML = "";

  if (!data || !servico) {
    campoHorario.innerHTML =
      '<option value="">Selecione uma data e um serviço</option>';

    campoHorario.disabled = true;
    return;
  }

  // IMPEDIR AGENDAMENTO AOS DOMINGOS
  const dataSelecionada = new Date(`${data}T12:00:00`);

  if (dataSelecionada.getDay() === 0) {
    campoHorario.innerHTML =
      '<option value="">Não há atendimento aos domingos</option>';

    campoHorario.disabled = true;
    return;
  }

  // IMPEDIR DATAS PASSADAS
  if (data < obterDataAtual()) {
    campoHorario.innerHTML =
      '<option value="">Selecione uma data válida</option>';

    campoHorario.disabled = true;
    return;
  }

  campoHorario.disabled = true;

  const opcaoCarregando = document.createElement("option");

  opcaoCarregando.value = "";
  opcaoCarregando.textContent = "Buscando horários disponíveis...";

  campoHorario.appendChild(opcaoCarregando);

  try {
    const resposta = await fetch(
      `${API}/horarios-ocupados?data=${encodeURIComponent(data)}&servico=${encodeURIComponent(servico)}`,
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem || "Não foi possível consultar os horários.",
      );
    }

    // IGNORAR CONSULTAS ANTIGAS
    if (consultaAtual !== consultaHorarios) {
      return;
    }

    campoHorario.innerHTML = "";

    const horarios = dados.horariosDisponiveis || [];

    if (horarios.length === 0) {
      const opcao = document.createElement("option");

      opcao.value = "";
      opcao.textContent = "Nenhum horário disponível";

      campoHorario.appendChild(opcao);
      campoHorario.disabled = true;

      return;
    }

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";
    opcaoInicial.textContent = "Selecione um horário";

    campoHorario.appendChild(opcaoInicial);

    horarios.forEach((horario) => {
      const opcao = document.createElement("option");

      opcao.value = horario;
      opcao.textContent = horario.slice(0, 5);

      campoHorario.appendChild(opcao);
    });

    campoHorario.disabled = false;
  } catch (erro) {
    console.error("Erro ao consultar horários:", erro);

    if (consultaAtual !== consultaHorarios) {
      return;
    }

    campoHorario.innerHTML =
      '<option value="">Erro ao consultar horários</option>';

    campoHorario.disabled = true;

    alert(erro.message);
  }
}

// ATUALIZAR HORÁRIOS QUANDO SERVIÇO OU DATA MUDAR
if (campoServico) {
  campoServico.addEventListener("change", carregarHorariosDisponiveis);
}

if (campoData) {
  campoData.addEventListener("change", carregarHorariosDisponiveis);
}

// ========================================
// 11. CADASTRAR NOVO AGENDAMENTO
// ========================================

if (formNovoAgendamento) {
  formNovoAgendamento.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const nome = campoNome.value.trim();
    const telefone = campoTelefone.value.trim();
    const servico = campoServico.value;
    const data = campoData.value;
    const horario = campoHorario.value;
    const observacoes = campoObservacoes.value.trim();

    if (!nome || !telefone || !servico || !data || !horario) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }

    const botaoSalvar = formNovoAgendamento.querySelector(
      'button[type="submit"]',
    );

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Cadastrando...";

    try {
      const resposta = await fetch(`${API}/agendamentos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome,
          telefone,
          servico,
          data,
          horario,
          observacoes,
        }),
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || "Não foi possível cadastrar o agendamento.",
        );
      }

      alert("Agendamento cadastrado com sucesso!");

      fecharModalNovoAgendamento();

      await carregarAgendamentos();
    } catch (erro) {
      console.error("Erro ao cadastrar agendamento:", erro);

      alert(erro.message);
    } finally {
      botaoSalvar.disabled = false;

      botaoSalvar.innerHTML =
        '<i class="ph ph-check"></i> Cadastrar Agendamento';
    }
  });
}
