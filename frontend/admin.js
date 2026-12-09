// ========================================
// 1. ELEMENTOS DO HTML
// ========================================

const formLogin = document.getElementById("form-login");
const usuarioInput = document.getElementById("usuario");
const senhaInput = document.getElementById("senha");
const botaoLogin = document.getElementById("botao-login");
const mensagemLogin = document.getElementById("mensagem-login");

const botaoVisualizarSenha = document.getElementById("visualizar-senha");

// ========================================
// 2. MOSTRAR OU OCULTAR SENHA
// ========================================

botaoVisualizarSenha.addEventListener("click", () => {
  const senhaVisivel = senhaInput.type === "text";

  senhaInput.type = senhaVisivel ? "password" : "text";

  botaoVisualizarSenha.innerHTML = senhaVisivel
    ? '<i class="ph ph-eye-slash"></i>'
    : '<i class="ph ph-eye"></i>';

  botaoVisualizarSenha.setAttribute(
    "aria-label",
    senhaVisivel ? "Mostrar senha" : "Ocultar senha",
  );

  botaoVisualizarSenha.setAttribute("aria-pressed", String(!senhaVisivel));
});

// ========================================
// 3. EXIBIR MENSAGENS
// ========================================

function mostrarMensagem(mensagem, tipo) {
  mensagemLogin.textContent = mensagem;
  mensagemLogin.className = `mensagem-login ${tipo}`;
}

// ========================================
// 4. REALIZAR LOGIN
// ========================================

formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const usuario = usuarioInput.value.trim();
  const senha = senhaInput.value;

  // Evita envios duplicados
  botaoLogin.disabled = true;
  botaoLogin.innerHTML = '<i class="ph ph-spinner"></i> Entrando...';

  mensagemLogin.className = "mensagem-login";

  try {
    const resposta = await fetch("http://localhost:3000/admin/login", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        usuario: usuario,
        senha: senha,
      }),
    });

    const dados = await resposta.json();

    // Verifica se o login foi aceito
    if (!resposta.ok) {
      mostrarMensagem(dados.mensagem || "Usuário ou senha incorretos.", "erro");

      return;
    }

    // Guarda o token e os dados do administrador
    sessionStorage.setItem("token", dados.token);

    sessionStorage.setItem(
      "administrador",
      JSON.stringify(dados.administrador),
    );

    mostrarMensagem("Login realizado com sucesso!", "sucesso");

    // Encaminha para o painel
    window.location.href = "painel.html";
  } catch (erro) {
    console.error("Erro ao realizar login:", erro);

    mostrarMensagem(
      "Não foi possível conectar ao servidor. Tente novamente.",
      "erro",
    );
  } finally {
    botaoLogin.disabled = false;

    botaoLogin.innerHTML = '<i class="ph ph-sign-in"></i> Entrar';
  }
});
