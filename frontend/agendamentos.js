const API_URL = "http://localhost:3000";

// ELEMENTOS DA PÁGINA
const listaAgendamentos = document.getElementById("lista-agendamentos");
const campoBusca = document.getElementById("busca-agendamento");
const filtroStatus = document.getElementById("filtro-status");
const botaoMenu = document.querySelector(".botao-menu");

const botaoNovoAgendamento = document.getElementById(
  "abrir-modal-novo-agendamento",
);

const modalNovoAgendamento = document.getElementById("modal-novo-agendamento");

const fecharModalNovo = document.getElementById("fechar-modal-novo");
const cancelarNovoAgendamento = document.getElementById(
  "cancelar-novo-agendamento",
);

const formularioNovoAgendamento = document.getElementById(
  "form-novo-agendamento",
);

const campoNome = document.getElementById("novo-nome");
const campoTelefone = document.getElementById("novo-telefone");
const campoServico = document.getElementById("novo-servico");
const campoData = document.getElementById("novo-data");
const campoHorario = document.getElementById("novo-horario");
const campoObservacoes = document.getElementById("novo-observacoes");

const botaoSalvar = document.getElementById("botao-salvar-novo-agendamento");

const token = sessionStorage.getItem("token");

let agendamentos = [];

// VERIFICAR AUTENTICAÇÃO
async function verificarAutenticacao() {
  if (!token) {
    window.location.href = "admin.html";
    return;
  }

  try {
    const resposta = await fetch(`${API_URL}/admin/verificar`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      sessionStorage.removeItem("token");
      window.location.href = "admin.html";
      return;
    }

    const dados = await resposta.json();

    document.getElementById("nome-admin").textContent =
      `Olá, ${dados.administrador.usuario}!`;

    await carregarAgendamentos();
    await carregarServicos();

    if (window.location.hash === "#novo-agendamento") {
      abrirModalNovoAgendamento();
    }
  } catch (erro) {
    console.error("Erro ao verificar autenticação:", erro);
    alert("Não foi possível conectar ao servidor.");
  }
}

// MENU HAMBÚRGUER
botaoMenu.addEventListener("click", () => {
  document.body.classList.toggle("sidebar-recolhida");

  const menuRecolhido = document.body.classList.contains("sidebar-recolhida");

  botaoMenu.setAttribute("aria-expanded", String(!menuRecolhido));
});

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

// FORMATAR DATA
function formatarData(data) {
  const valor = String(data).slice(0, 10);
  const [ano, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${ano}`;
}

// DATA ATUAL NO FORMATO YYYY-MM-DD
function obterDataAtual() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

// CARREGAR AGENDAMENTOS
async function carregarAgendamentos() {
  try {
    const resposta = await fetch(`${API_URL}/agendamentos`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      throw new Error("Erro ao carregar agendamentos.");
    }

    agendamentos = await resposta.json();

    renderizarAgendamentos();
  } catch (erro) {
    console.error("Erro ao carregar agendamentos:", erro);

    listaAgendamentos.innerHTML = `
      <tr>
        <td colspan="6">Erro ao carregar os agendamentos.</td>
      </tr>
    `;
  }
}

// RENDERIZAR AGENDAMENTOS
function renderizarAgendamentos() {
  const busca = campoBusca.value.toLowerCase().trim();
  const statusSelecionado = filtroStatus.value;

  const filtrados = agendamentos.filter((agendamento) => {
    const nome = (agendamento.nome || "").toLowerCase();
    const telefone = String(agendamento.telefone || "");

    const correspondeBusca = nome.includes(busca) || telefone.includes(busca);

    const correspondeStatus =
      statusSelecionado === "todos" || agendamento.status === statusSelecionado;

    return correspondeBusca && correspondeStatus;
  });

  filtrados.sort((a, b) => {
    const dataA = `${String(a.data_agendamento).slice(0, 10)}T${a.horario}`;
    const dataB = `${String(b.data_agendamento).slice(0, 10)}T${b.horario}`;

    return dataA.localeCompare(dataB);
  });

  if (filtrados.length === 0) {
    listaAgendamentos.innerHTML = `
      <tr>
        <td colspan="6">Nenhum agendamento encontrado.</td>
      </tr>
    `;
    return;
  }

  listaAgendamentos.innerHTML = "";

  filtrados.forEach((agendamento) => {
    const linha = document.createElement("tr");

    const id = Number(agendamento.id);

    linha.innerHTML = `
      <td>
        ${formatarData(agendamento.data_agendamento)}
        <br>
        ${agendamento.horario}
      </td>

      <td>${agendamentosTexto(agendamento.nome)}</td>

      <td>${agendamentosTexto(agendamento.telefone)}</td>

      <td>${agendamentosTexto(formatarServico(agendamento.servico))}</td>

      <td>
        <span class="status ${agendamento.status}">
          ${agendamentosTexto(agendamento.status)}
        </span>
      </td>

      <td class="acoes-agendamento">
        <button
          class="botao-visualizar"
          onclick="abrirModalAgendamento(${id})"
          title="Visualizar">
          <i class="ph ph-magnifying-glass"></i>
        </button>

        ${
          agendamento.status === "pendente"
            ? `
              <button
                class="botao-confirmar"
                onclick="atualizarStatus(${id}, 'confirmado')"
                title="Confirmar">
                <i class="ph ph-check"></i>
              </button>
            `
            : ""
        }

        ${
          agendamento.status !== "cancelado"
            ? `
              <button
                class="botao-cancelar"
                onclick="atualizarStatus(${id}, 'cancelado')"
                title="Cancelar">
                <i class="ph ph-x"></i>
              </button>
            `
            : ""
        }
      </td>
    `;

    listaAgendamentos.appendChild(linha);
  });
}

// EVITAR INSERÇÃO DE TEXTO COMO HTML
function agendamentosTexto(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// BUSCA E FILTROS
campoBusca.addEventListener("input", renderizarAgendamentos);
filtroStatus.addEventListener("change", renderizarAgendamentos);

// ATUALIZAR STATUS
async function atualizarStatus(id, status) {
  const mensagem =
    status === "confirmado"
      ? "Deseja confirmar este agendamento?"
      : "Deseja cancelar este agendamento?";

  if (!confirm(mensagem)) return;

  try {
    const resposta = await fetch(`${API_URL}/agendamentos/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(resultado.mensagem || "Não foi possível atualizar.");
    }

    await carregarAgendamentos();
  } catch (erro) {
    alert(erro.message);
  }
}

// CARREGAR SERVIÇOS ATIVOS
async function carregarServicos() {
  try {
    const resposta = await fetch(`${API_URL}/servicos`);

    if (!resposta.ok) {
      throw new Error("Não foi possível carregar os serviços.");
    }

    const servicos = await resposta.json();

    campoServico.innerHTML = `
      <option value="">Selecione um serviço</option>
    `;

    servicos.forEach((servico) => {
      const opcao = document.createElement("option");

      opcao.value = servico.codigo;
      opcao.textContent = servico.nome;

      campoServico.appendChild(opcao);
    });
  } catch (erro) {
    console.error("Erro ao carregar serviços:", erro);

    campoServico.innerHTML = `
      <option value="">Erro ao carregar serviços</option>
    `;
  }
}

// ABRIR MODAL DE NOVO AGENDAMENTO
function abrirModalNovoAgendamento() {
  modalNovoAgendamento.classList.add("ativo");
}

// FECHAR MODAL DE NOVO AGENDAMENTO
function fecharModalNovoAgendamento() {
  modalNovoAgendamento.classList.remove("ativo");
}

// EVENTOS DO MODAL
botaoNovoAgendamento.addEventListener("click", abrirModalNovoAgendamento);
fecharModalNovo.addEventListener("click", fecharModalNovoAgendamento);
cancelarNovoAgendamento.addEventListener("click", fecharModalNovoAgendamento);

modalNovoAgendamento.addEventListener("click", (evento) => {
  if (evento.target === modalNovoAgendamento) {
    fecharModalNovoAgendamento();
  }
});

// DATA MÍNIMA
campoData.min = obterDataAtual();

// CARREGAR HORÁRIOS DISPONÍVEIS
async function carregarHorariosDisponiveis() {
  const data = campoData.value;
  const servico = campoServico.value;

  campoHorario.disabled = true;

  if (!data || !servico) {
    campoHorario.innerHTML = `
      <option value="">Selecione serviço e data primeiro</option>
    `;
    return;
  }

  campoHorario.innerHTML = `
    <option value="">Carregando horários...</option>
  `;

  try {
    const resposta = await fetch(
      `${API_URL}/horarios-ocupados?data=${encodeURIComponent(data)}&servico=${encodeURIComponent(servico)}`,
    );

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(resultado.mensagem || "Erro ao consultar horários.");
    }

    const horarios = resultado.horariosDisponiveis || [];

    campoHorario.innerHTML = `
      <option value="">Selecione um horário</option>
    `;

    if (horarios.length === 0) {
      campoHorario.innerHTML = `
        <option value="">Nenhum horário disponível</option>
      `;
      return;
    }

    horarios.forEach((horario) => {
      const opcao = document.createElement("option");

      opcao.value = horario;
      opcao.textContent = horario;

      campoHorario.appendChild(opcao);
    });

    campoHorario.disabled = false;
  } catch (erro) {
    console.error("Erro ao carregar horários:", erro);

    campoHorario.innerHTML = `
      <option value="">Erro ao carregar horários</option>
    `;
  }
}

// ATUALIZAR HORÁRIOS QUANDO DATA OU SERVIÇO MUDAR
campoServico.addEventListener("change", carregarHorariosDisponiveis);
campoData.addEventListener("change", carregarHorariosDisponiveis);

// CADASTRAR NOVO AGENDAMENTO
formularioNovoAgendamento.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (!formularioNovoAgendamento.reportValidity()) {
    return;
  }

  const dadosAgendamento = {
    nome: campoNome.value.trim(),
    telefone: campoTelefone.value.trim(),
    servico: campoServico.value,
    data: campoData.value,
    horario: campoHorario.value,
    observacoes: campoObservacoes.value.trim(),
  };

  if (!dadosAgendamento.horario) {
    alert("Selecione um horário disponível.");
    return;
  }

  botaoSalvar.disabled = true;
  botaoSalvar.innerHTML = "Cadastrando...";

  try {
    const resposta = await fetch(`${API_URL}/agendamentos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dadosAgendamento),
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível cadastrar o agendamento.",
      );
    }

    alert(resultado.mensagem || "Agendamento cadastrado com sucesso!");

    formularioNovoAgendamento.reset();

    campoData.min = obterDataAtual();

    campoHorario.innerHTML = `
      <option value="">Selecione serviço e data primeiro</option>
    `;
    campoHorario.disabled = true;

    fecharModalNovoAgendamento();

    await carregarAgendamentos();
  } catch (erro) {
    console.error("Erro ao cadastrar agendamento:", erro);
    alert(erro.message);
  } finally {
    botaoSalvar.disabled = false;
    botaoSalvar.innerHTML = `
      <i class="ph ph-check"></i>
      Cadastrar Agendamento
    `;
  }
});

// ABRIR MODAL DE DETALHES
function abrirModalAgendamento(id) {
  const agendamento = agendamentos.find(
    (item) => Number(item.id) === Number(id),
  );

  if (!agendamento) return;

  document.getElementById("detalhe-nome").textContent = agendamento.nome;

  document.getElementById("detalhe-telefone").textContent =
    agendamento.telefone;

  document.getElementById("detalhe-servico").textContent = formatarServico(
    agendamento.servico,
  );

  document.getElementById("detalhe-data").textContent =
    `${formatarData(agendamento.data_agendamento)} às ${agendamento.horario}`;

  document.getElementById("detalhe-status").textContent = agendamento.status;

  document.getElementById("detalhe-observacoes").textContent =
    agendamento.observacoes || "Nenhuma observação.";

  document.getElementById("modal-agendamento").classList.add("ativo");
}

// FECHAR MODAL DE DETALHES
const modalDetalhes = document.getElementById("modal-agendamento");

document.getElementById("fechar-modal").addEventListener("click", () => {
  modalDetalhes.classList.remove("ativo");
});

modalDetalhes.addEventListener("click", (evento) => {
  if (evento.target === modalDetalhes) {
    modalDetalhes.classList.remove("ativo");
  }
});

// SAIR DO PAINEL
document.getElementById("botao-sair").addEventListener("click", () => {
  sessionStorage.removeItem("token");
  window.location.href = "admin.html";
});

// INICIAR
verificarAutenticacao();
