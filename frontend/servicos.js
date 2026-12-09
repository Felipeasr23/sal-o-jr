const API_URL = "http://localhost:3000";
const token = sessionStorage.getItem("token");

// ELEMENTOS DA PÁGINA
const listaServicos = document.getElementById("lista-servicos");
const botaoSair = document.getElementById("botao-sair");
const botaoNovoServico = document.getElementById("botao-novo-servico");
const botaoMenu = document.querySelector(".botao-menu");
const nomeAdmin = document.getElementById("nome-admin");

// ELEMENTOS DO MODAL
const modalServico = document.getElementById("modal-servico");
const formServico = document.getElementById("form-servico");

const tituloModalServico = document.getElementById("titulo-modal-servico");

const botaoFecharModal = document.getElementById("fechar-modal-servico");
const botaoCancelarModal = document.getElementById("cancelar-modal-servico");
const botaoSalvarServico = document.getElementById("botao-salvar-servico");

// CAMPOS DO FORMULÁRIO
const campoId = document.getElementById("id-servico");
const campoNome = document.getElementById("nome-servico");
const campoCodigo = document.getElementById("codigo-servico");
const campoPreco = document.getElementById("preco-servico");
const campoDuracao = document.getElementById("duracao-servico");

// DADOS DOS SERVIÇOS
let servicosAtuais = [];
let servicoEmEdicao = null;

// VERIFICAR AUTENTICAÇÃO
async function verificarAutenticacao() {
  if (!token) {
    window.location.href = "admin.html";
    return false;
  }

  try {
    const resposta = await fetch(`${API_URL}/admin/verificar`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("administrador");

      window.location.href = "admin.html";
      return false;
    }

    const dados = await resposta.json();

    nomeAdmin.textContent = `Olá, ${dados.administrador.usuario}!`;

    return true;
  } catch (erro) {
    console.error("Erro ao verificar autenticação:", erro);

    listaServicos.innerHTML = `
      <p class="mensagem-erro">
        Não foi possível conectar ao servidor.
      </p>
    `;

    return false;
  }
}

// FORMATAR PREÇO
function formatarPreco(preco) {
  if (preco === null || preco === undefined) {
    return "Não definido";
  }

  return Number(preco).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// FORMATAR DURAÇÃO
function formatarDuracao(minutos) {
  const horas = Math.floor(minutos / 60);
  const restante = minutos % 60;

  if (horas === 0) {
    return `${restante} min`;
  }

  if (restante === 0) {
    return `${horas}h`;
  }

  return `${horas}h ${restante}min`;
}

// BUSCAR SERVIÇOS
async function carregarServicos() {
  try {
    const resposta = await fetch(`${API_URL}/admin/servicos`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      throw new Error("Não foi possível buscar os serviços.");
    }

    const servicos = await resposta.json();

    exibirServicos(servicos);
  } catch (erro) {
    console.error("Erro ao carregar serviços:", erro);

    listaServicos.innerHTML = `
      <p class="mensagem-erro">
        Erro ao carregar os serviços. Tente novamente.
      </p>
    `;
  }
}

// EXIBIR SERVIÇOS
function exibirServicos(servicos) {
  servicosAtuais = servicos;

  listaServicos.innerHTML = "";

  if (servicos.length === 0) {
    listaServicos.innerHTML = `
      <p class="mensagem-vazia">
        Nenhum serviço cadastrado.
      </p>
    `;

    return;
  }

  servicos.forEach((servico) => {
    const card = document.createElement("article");
    card.classList.add("card-servico");

    // INFORMAÇÕES DO SERVIÇO
    const informacoes = document.createElement("div");
    informacoes.classList.add("info-servico");

    const nome = document.createElement("h3");
    nome.textContent = servico.nome;

    const preco = document.createElement("p");
    preco.textContent = `Preço: ${formatarPreco(servico.preco)}`;

    const duracao = document.createElement("p");
    duracao.textContent = `Duração: ${formatarDuracao(
      servico.duracao_minutos,
    )}`;

    const status = document.createElement("span");

    status.classList.add(
      "status-servico",
      servico.ativo ? "status-ativo" : "status-inativo",
    );

    status.textContent = servico.ativo ? "Ativo" : "Inativo";

    informacoes.append(nome, preco, duracao, status);

    // BOTÕES DE AÇÃO
    const acoes = document.createElement("div");
    acoes.classList.add("acoes-servico");

    const botaoEditar = document.createElement("button");
    botaoEditar.type = "button";
    botaoEditar.classList.add("botao-editar");
    botaoEditar.dataset.id = servico.id;
    botaoEditar.textContent = "Editar";

    const botaoStatus = document.createElement("button");
    botaoStatus.type = "button";
    botaoStatus.classList.add("botao-status");
    botaoStatus.dataset.id = servico.id;
    botaoStatus.textContent = servico.ativo ? "Desativar" : "Ativar";

    acoes.append(botaoEditar, botaoStatus);

    card.append(informacoes, acoes);

    listaServicos.appendChild(card);
  });
}

// MENU LATERAL
botaoMenu.addEventListener("click", () => {
  document.body.classList.toggle("sidebar-recolhida");

  const menuRecolhido = document.body.classList.contains("sidebar-recolhida");

  botaoMenu.setAttribute("aria-expanded", !menuRecolhido);
});

// LOGOUT
botaoSair.addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("administrador");

  window.location.href = "admin.html";
});

// ========================================
// MODAL DE CADASTRO E EDIÇÃO
// ========================================

// ABRIR MODAL PARA NOVO SERVIÇO
function abrirModalServico() {
  formServico.reset();

  campoId.value = "";
  servicoEmEdicao = null;

  campoCodigo.readOnly = false;

  tituloModalServico.textContent = "Novo Serviço";

  botaoSalvarServico.innerHTML = '<i class="ph ph-check"></i> Salvar Serviço';

  modalServico.classList.add("ativo");

  campoNome.focus();
}

botaoNovoServico.addEventListener("click", abrirModalServico);

// ABRIR MODAL PARA EDITAR SERVIÇO
function editarServico(id) {
  const servico = servicosAtuais.find((item) => item.id === Number(id));

  if (!servico) {
    alert("Serviço não encontrado.");
    return;
  }

  servicoEmEdicao = servico;

  campoId.value = servico.id;
  campoNome.value = servico.nome;
  campoCodigo.value = servico.codigo;
  campoPreco.value = servico.preco ?? "";
  campoDuracao.value = servico.duracao_minutos;

  // O código não pode ser alterado durante a edição.
  campoCodigo.readOnly = true;

  tituloModalServico.textContent = "Editar Serviço";

  botaoSalvarServico.innerHTML =
    '<i class="ph ph-check"></i> Salvar Alterações';

  modalServico.classList.add("ativo");

  campoNome.focus();
}

// FECHAR MODAL
function fecharModalServico() {
  modalServico.classList.remove("ativo");

  formServico.reset();

  campoId.value = "";
  campoCodigo.readOnly = false;

  servicoEmEdicao = null;
}

botaoFecharModal.addEventListener("click", fecharModalServico);

botaoCancelarModal.addEventListener("click", fecharModalServico);

// FECHAR AO CLICAR FORA DO MODAL
modalServico.addEventListener("click", (evento) => {
  if (evento.target === modalServico) {
    fecharModalServico();
  }
});

// ========================================
// SALVAR CADASTRO OU EDIÇÃO
// ========================================

formServico.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const nome = campoNome.value.trim();
  const codigo = campoCodigo.value.trim().toLowerCase();
  const preco = Number(campoPreco.value);
  const duracao_minutos = Number(campoDuracao.value);

  const estaEditando = Boolean(campoId.value);

  // VALIDAÇÃO DOS CAMPOS
  if (!nome || !campoPreco.value || !campoDuracao.value) {
    alert("Preencha todos os campos.");
    return;
  }

  if (!estaEditando && !codigo) {
    alert("Informe o código do serviço.");
    return;
  }

  if (!Number.isFinite(preco) || preco < 0) {
    alert("Informe um preço válido.");
    return;
  }

  if (!Number.isInteger(duracao_minutos) || duracao_minutos <= 0) {
    alert("Informe uma duração válida em minutos.");
    return;
  }

  if (!estaEditando && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(codigo)) {
    alert("O código deve conter apenas letras minúsculas, números e hífens.");
    return;
  }

  botaoSalvarServico.disabled = true;
  botaoSalvarServico.textContent = "Salvando...";

  try {
    let resposta;

    if (estaEditando) {
      // ATUALIZAR SERVIÇO
      resposta = await fetch(`${API_URL}/admin/servicos/${campoId.value}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome,
          preco,
          duracao_minutos,
          ativo: servicoEmEdicao.ativo,
        }),
      });
    } else {
      // CADASTRAR NOVO SERVIÇO
      resposta = await fetch(`${API_URL}/admin/servicos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome,
          codigo,
          preco,
          duracao_minutos,
        }),
      });
    }

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível salvar o serviço.",
      );
    }

    alert(
      estaEditando
        ? "Serviço atualizado com sucesso!"
        : "Serviço cadastrado com sucesso!",
    );

    fecharModalServico();

    await carregarServicos();
  } catch (erro) {
    console.error("Erro ao salvar serviço:", erro);

    alert(erro.message);
  } finally {
    botaoSalvarServico.disabled = false;

    botaoSalvarServico.innerHTML = '<i class="ph ph-check"></i> Salvar Serviço';
  }
});

// ========================================
// ATIVAR E DESATIVAR SERVIÇOS
// ========================================

async function alterarStatusServico(id) {
  const servico = servicosAtuais.find((item) => item.id === Number(id));

  if (!servico) {
    alert("Serviço não encontrado.");
    return;
  }

  const novoStatus = !servico.ativo;

  const acao = novoStatus ? "ativar" : "desativar";

  const confirmar = confirm(
    `Deseja realmente ${acao} o serviço "${servico.nome}"?`,
  );

  if (!confirmar) {
    return;
  }

  try {
    const resposta = await fetch(`${API_URL}/admin/servicos/${servico.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        nome: servico.nome,
        preco: servico.preco === null ? null : Number(servico.preco),
        duracao_minutos: Number(servico.duracao_minutos),
        ativo: novoStatus,
      }),
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível alterar o status.",
      );
    }

    alert(
      novoStatus
        ? "Serviço ativado com sucesso!"
        : "Serviço desativado com sucesso!",
    );

    await carregarServicos();
  } catch (erro) {
    console.error("Erro ao alterar status:", erro);

    alert(erro.message);
  }
}

// CLIQUES NOS BOTÕES DOS CARDS
listaServicos.addEventListener("click", (evento) => {
  const botaoEditar = evento.target.closest(".botao-editar");
  const botaoStatus = evento.target.closest(".botao-status");

  if (botaoEditar) {
    editarServico(botaoEditar.dataset.id);
  }

  if (botaoStatus) {
    alterarStatusServico(botaoStatus.dataset.id);
  }
});

// ========================================
// INICIALIZAÇÃO
// ========================================

async function iniciarPagina() {
  const autenticado = await verificarAutenticacao();

  if (autenticado) {
    await carregarServicos();
  }
}

iniciarPagina();
