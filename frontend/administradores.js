const API_URL = "http://localhost:3000";
const token = sessionStorage.getItem("token");

// ELEMENTOS DA PÁGINA
const listaAdministradores = document.getElementById("lista-administradores");

const botaoSair = document.getElementById("botao-sair");

const botaoNovoAdministrador = document.getElementById(
  "botao-novo-administrador",
);

const botaoMenu = document.querySelector(".botao-menu");
const nomeAdmin = document.getElementById("nome-admin");

// ELEMENTOS DO MODAL
const modalAdministrador = document.getElementById("modal-administrador");

const formAdministrador = document.getElementById("form-administrador");

const tituloModalAdministrador = document.getElementById(
  "titulo-modal-administrador",
);

const botaoFecharModal = document.getElementById("fechar-modal-administrador");

const botaoCancelarModal = document.getElementById(
  "cancelar-modal-administrador",
);

const botaoSalvarAdministrador = document.getElementById(
  "botao-salvar-administrador",
);

// CAMPOS DO FORMULÁRIO
const campoId = document.getElementById("id-administrador");

const campoUsuario = document.getElementById("usuario-administrador");

const campoSenha = document.getElementById("senha-administrador");

const ajudaSenha = document.getElementById("ajuda-senha-administrador");

// DADOS DOS ADMINISTRADORES
let administradoresAtuais = [];
let administradorLogado = null;
let administradorEmEdicao = null;

// ========================================
// VERIFICAR AUTENTICAÇÃO
// ========================================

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

    administradorLogado = dados.administrador;

    nomeAdmin.textContent = `Olá, ${administradorLogado.usuario}!`;

    return true;
  } catch (erro) {
    console.error("Erro ao verificar autenticação:", erro);

    listaAdministradores.innerHTML = `
      <p class="mensagem-erro">
        Não foi possível conectar ao servidor.
      </p>
    `;

    return false;
  }
}

// ========================================
// CARREGAR ADMINISTRADORES
// ========================================

async function carregarAdministradores() {
  listaAdministradores.innerHTML = `
    <p class="mensagem-carregamento">
      Carregando administradores...
    </p>
  `;

  try {
    const resposta = await fetch(`${API_URL}/admin/administradores`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível buscar os administradores.",
      );
    }

    exibirAdministradores(resultado);
  } catch (erro) {
    console.error("Erro ao carregar administradores:", erro);

    listaAdministradores.innerHTML = `
      <p class="mensagem-erro">
        Erro ao carregar os administradores. Tente novamente.
      </p>
    `;
  }
}

// ========================================
// EXIBIR ADMINISTRADORES
// ========================================

function exibirAdministradores(administradores) {
  administradoresAtuais = administradores;

  listaAdministradores.innerHTML = "";

  if (administradores.length === 0) {
    listaAdministradores.innerHTML = `
      <p class="mensagem-vazia">
        Nenhum administrador cadastrado.
      </p>
    `;

    return;
  }

  administradores.forEach((administrador) => {
    const card = document.createElement("article");
    card.classList.add("card-administrador");

    // VERIFICAR SE É A CONTA LOGADA
    const eAdministradorLogado =
      Number(administrador.id) === Number(administradorLogadoId());

    // IDENTIFICAÇÃO
    const identificacao = document.createElement("div");
    identificacao.classList.add("identificacao-administrador");

    const icone = document.createElement("div");
    icone.classList.add("icone-administrador");

    icone.innerHTML = '<i class="ph ph-user-circle"></i>';

    // INFORMAÇÕES
    const informacoes = document.createElement("div");
    informacoes.classList.add("info-administrador");

    const usuario = document.createElement("h3");
    usuario.textContent = administrador.usuario;

    // SELO DA CONTA LOGADA
    if (eAdministradorLogado) {
      const selo = document.createElement("span");

      selo.classList.add("selo-voce");
      selo.textContent = "Você";

      usuario.appendChild(selo);
    }

    const dataCadastro = document.createElement("p");

    const dataFormatada = new Date(administrador.criado_em).toLocaleDateString(
      "pt-BR",
    );

    dataCadastro.textContent = `Cadastrado em ${dataFormatada}`;

    informacoes.append(usuario, dataCadastro);

    identificacao.append(icone, informacoes);

    // AÇÕES
    const acoes = document.createElement("div");
    acoes.classList.add("acoes-administrador");

    const botaoEditar = document.createElement("button");

    botaoEditar.type = "button";
    botaoEditar.classList.add("botao-editar-administrador");
    botaoEditar.dataset.id = administrador.id;

    botaoEditar.innerHTML = `
      <i class="ph ph-pencil-simple"></i>
      Editar
    `;

    acoes.appendChild(botaoEditar);

    // NÃO EXIBIR EXCLUSÃO DA PRÓPRIA CONTA
    if (!eAdministradorLogado) {
      const botaoExcluir = document.createElement("button");

      botaoExcluir.type = "button";
      botaoExcluir.classList.add("botao-excluir-administrador");
      botaoExcluir.dataset.id = administrador.id;

      botaoExcluir.innerHTML = `
        <i class="ph ph-trash"></i>
        Excluir
      `;

      acoes.appendChild(botaoExcluir);
    }

    card.append(identificacao, acoes);

    listaAdministradores.appendChild(card);
  });
}

// RETORNAR ID DO ADMINISTRADOR LOGADO
function administradorLogadoId() {
  return administradorLogado?.id;
}

// ========================================
// MENU LATERAL
// ========================================

botaoMenu.addEventListener("click", () => {
  document.body.classList.toggle("sidebar-recolhida");

  const menuRecolhido = document.body.classList.contains("sidebar-recolhida");

  botaoMenu.setAttribute("aria-expanded", !menuRecolhido);
});

// ========================================
// LOGOUT
// ========================================

botaoSair.addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("administrador");

  window.location.href = "admin.html";
});

// ========================================
// MODAL DE CADASTRO E EDIÇÃO
// ========================================

// ABRIR MODAL PARA NOVO ADMINISTRADOR
function abrirModalAdministrador() {
  formAdministrador.reset();

  campoId.value = "";
  administradorEmEdicao = null;

  campoSenha.required = true;

  tituloModalAdministrador.textContent = "Novo Administrador";

  ajudaSenha.textContent = "A senha deve conter pelo menos 8 caracteres.";

  botaoSalvarAdministrador.innerHTML = `
    <i class="ph ph-check"></i>
    Cadastrar Administrador
  `;

  modalAdministrador.classList.add("ativo");

  campoUsuario.focus();
}

botaoNovoAdministrador.addEventListener("click", abrirModalAdministrador);

// ========================================
// EDITAR ADMINISTRADOR
// ========================================

function editarAdministrador(id) {
  const administrador = administradoresAtuais.find(
    (item) => Number(item.id) === Number(id),
  );

  if (!administrador) {
    alert("Administrador não encontrado.");
    return;
  }

  administradorEmEdicao = administrador;

  campoId.value = administrador.id;
  campoUsuario.value = administrador.usuario;

  // A SENHA FICA VAZIA DURANTE A EDIÇÃO
  campoSenha.value = "";
  campoSenha.required = false;

  tituloModalAdministrador.textContent = "Editar Administrador";

  ajudaSenha.textContent =
    "Deixe em branco para manter a senha atual. Para alterá-la, informe uma nova senha com pelo menos 8 caracteres.";

  botaoSalvarAdministrador.innerHTML = `
    <i class="ph ph-check"></i>
    Salvar Alterações
  `;

  modalAdministrador.classList.add("ativo");

  campoUsuario.focus();
}

// ========================================
// FECHAR MODAL
// ========================================

function fecharModalAdministrador() {
  modalAdministrador.classList.remove("ativo");

  formAdministrador.reset();

  campoId.value = "";
  campoSenha.required = true;

  administradorEmEdicao = null;
}

botaoFecharModal.addEventListener("click", fecharModalAdministrador);

botaoCancelarModal.addEventListener("click", fecharModalAdministrador);

// FECHAR AO CLICAR FORA DO MODAL
modalAdministrador.addEventListener("click", (evento) => {
  if (evento.target === modalAdministrador) {
    fecharModalAdministrador();
  }
});

// ========================================
// SALVAR CADASTRO OU EDIÇÃO
// ========================================

formAdministrador.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const usuario = campoUsuario.value.trim();
  const senha = campoSenha.value;

  const estaEditando = Boolean(campoId.value);

  // TEXTO DO BOTÃO
  const textoBotao = estaEditando
    ? "Salvar Alterações"
    : "Cadastrar Administrador";

  // GUARDAR O ID ANTES DE FECHAR O MODAL
  const idAdministradorEditado = Number(campoId.value);

  // VALIDAÇÃO
  if (usuario.length < 3 || usuario.length > 50) {
    alert("O usuário deve ter entre 3 e 50 caracteres.");
    return;
  }

  if (!estaEditando && senha.length < 8) {
    alert("A senha deve conter pelo menos 8 caracteres.");
    return;
  }

  if (estaEditando && senha && senha.length < 8) {
    alert("A nova senha deve conter pelo menos 8 caracteres.");
    return;
  }

  botaoSalvarAdministrador.disabled = true;
  botaoSalvarAdministrador.textContent = "Salvando...";

  try {
    let resposta;

    if (estaEditando) {
      // ATUALIZAR ADMINISTRADOR
      resposta = await fetch(
        `${API_URL}/admin/administradores/${idAdministradorEditado}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            usuario,
            senha,
          }),
        },
      );
    } else {
      // CADASTRAR ADMINISTRADOR
      resposta = await fetch(`${API_URL}/admin/administradores`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          usuario,
          senha,
        }),
      });
    }

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível salvar o administrador.",
      );
    }

    alert(
      estaEditando
        ? "Administrador atualizado com sucesso!"
        : "Administrador cadastrado com sucesso!",
    );

    // ATUALIZAR SAUDAÇÃO SE A CONTA LOGADA FOI EDITADA
    if (
      estaEditando &&
      idAdministradorEditado === Number(administradorLogado.id)
    ) {
      administradorLogado.usuario = usuario;
      nomeAdmin.textContent = `Olá, ${usuario}!`;
    }

    fecharModalAdministrador();

    await carregarAdministradores();
  } catch (erro) {
    console.error("Erro ao salvar administrador:", erro);

    alert(erro.message);
  } finally {
    botaoSalvarAdministrador.disabled = false;

    botaoSalvarAdministrador.innerHTML = `
      <i class="ph ph-check"></i>
      ${textoBotao}
    `;
  }
});

// ========================================
// EXCLUIR ADMINISTRADOR
// ========================================

async function excluirAdministrador(id) {
  const administrador = administradoresAtuais.find(
    (item) => Number(item.id) === Number(id),
  );

  if (!administrador) {
    alert("Administrador não encontrado.");
    return;
  }

  // PROTEÇÃO CONTRA EXCLUSÃO DA PRÓPRIA CONTA
  if (Number(administrador.id) === Number(administradorLogado.id)) {
    alert("Você não pode excluir sua própria conta.");
    return;
  }

  const confirmar = confirm(
    `Deseja realmente excluir o administrador "${administrador.usuario}"?`,
  );

  if (!confirmar) {
    return;
  }

  try {
    const resposta = await fetch(
      `${API_URL}/admin/administradores/${administrador.id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.mensagem || "Não foi possível excluir o administrador.",
      );
    }

    alert("Administrador excluído com sucesso!");

    await carregarAdministradores();
  } catch (erro) {
    console.error("Erro ao excluir administrador:", erro);

    alert(erro.message);
  }
}

// ========================================
// CLIQUES NOS BOTÕES DOS CARDS
// ========================================

listaAdministradores.addEventListener("click", (evento) => {
  const botaoEditar = evento.target.closest(".botao-editar-administrador");

  const botaoExcluir = evento.target.closest(".botao-excluir-administrador");

  if (botaoEditar) {
    editarAdministrador(botaoEditar.dataset.id);
  }

  if (botaoExcluir) {
    excluirAdministrador(botaoExcluir.dataset.id);
  }
});

// ========================================
// ABRIR MODAL PELO PAINEL
// ========================================

function verificarNovoAdministrador() {
  if (window.location.hash === "#novo-administrador") {
    abrirModalAdministrador();

    // LIMPAR HASH PARA NÃO REABRIR AO ATUALIZAR
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  }
}

// ========================================
// INICIALIZAÇÃO
// ========================================

async function iniciarPagina() {
  const autenticado = await verificarAutenticacao();

  if (autenticado) {
    await carregarAdministradores();

    verificarNovoAdministrador();
  }
}

iniciarPagina();
