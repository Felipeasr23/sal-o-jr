const formAgendamento = document.getElementById("form-agendamento");
const campoData = document.querySelector('[name="data"]');
const campoHorario = document.querySelector('[name="horario"]');
const campoServico = document.querySelector('[name="servico"]');

const horariosFuncionamento = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
];

async function carregarHorariosDisponiveis() {
  const data = campoData.value;
  const servico = campoServico.value;

  campoHorario.innerHTML = "";

  const opcaoInicial = document.createElement("option");
  opcaoInicial.value = "";
  opcaoInicial.textContent = "Selecione o horário";
  opcaoInicial.disabled = true;
  opcaoInicial.selected = true;

  campoHorario.appendChild(opcaoInicial);

  if (!data) {
    opcaoInicial.textContent = "Selecione uma data primeiro";
    return;
  }

  if (!servico) {
    opcaoInicial.textContent = "Selecione um serviço primeiro";
    return;
  }

  // Verificar se é domingo
  const diaDaSemana = new Date(`${data}T12:00:00`).getDay();

  if (diaDaSemana === 0) {
    opcaoInicial.textContent = "Fechado aos domingos";
    return;
  }

  try {
    campoHorario.disabled = true;

    const resposta = await fetch(
      `http://localhost:3000/horarios-ocupados?data=${encodeURIComponent(data)}&servico=${encodeURIComponent(servico)}`,
    );

    if (!resposta.ok) {
      throw new Error("Erro ao consultar horários.");
    }

    const resultado = await resposta.json();

    const horariosDisponiveis = resultado.horariosDisponiveis;

    horariosDisponiveis.forEach((horario) => {
      const opcao = document.createElement("option");

      opcao.value = horario;
      opcao.textContent = horario;

      campoHorario.appendChild(opcao);
    });

    if (horariosDisponiveis.length === 0) {
      opcaoInicial.textContent = "Não há horários disponíveis";
    }
  } catch (erro) {
    console.error("Erro ao carregar horários:", erro);
    opcaoInicial.textContent = "Erro ao consultar horários";
  } finally {
    campoHorario.disabled = false;
  }
}

campoServico.addEventListener("change", carregarHorariosDisponiveis);
campoData.addEventListener("change", carregarHorariosDisponiveis);

formAgendamento.addEventListener("reset", () => {
  campoHorario.innerHTML =
    '<option value="" disabled selected>Selecione uma data primeiro</option>';
  campoHorario.disabled = false;
});

async function agendar(event) {
  event.preventDefault();

  const nome = document.querySelector('[name="nome"]').value;
  const telefone = document.querySelector('[name="telefone"]').value;
  const servico = document.querySelector('[name="servico"]').value;
  const data = document.querySelector('[name="data"]').value;
  const horario = document.querySelector('[name="horario"]').value;
  const observacoes = document.querySelector('[name="observacoes"]').value;

  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  const dataMinima = `${ano}-${mes}-${dia}`;

  if (nome.trim() === "") {
    alert("Por favor insira um nome");
  } else if (telefone.replace(/\D/g, "").length < 11) {
    mostrarToast("Atenção!", "O número digitado é inválido.");
  } else if (data < dataMinima) {
    mostrarToast("Atenção!", "A data selecionada é inválida.");
  } else {
    const cliente = {
      nome,
      telefone,
      servico,
      data,
      horario,
      observacoes,
    };

    try {
      const resposta = await fetch("http://localhost:3000/agendamentos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cliente),
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        if (resposta.status === 409) {
          await carregarHorariosDisponiveis();

          mostrarToast(
            "Horário indisponível!",
            "Esse horário acabou de ser reservado. Escolha outro, por favor.",
          );

          return;
        }

        throw new Error(resultado.mensagem || "Erro ao realizar agendamento.");
      }

      mostrarToast(
        "Solicitação recebida!",
        "Entraremos em contato para confirmar seu agendamento.",
      );

      formAgendamento.reset();
    } catch (erro) {
      console.error("Erro ao enviar agendamento:", erro);

      mostrarToast(
        "Erro!",
        "Não foi possível enviar sua solicitação. Tente novamente.",
      );
    }
  }
}

const toast = document.getElementById("toast");
const toastTitulo = document.getElementById("toast-titulo");
const toastMensagem = document.getElementById("toast-mensagem");
const toastFechar = document.getElementById("toast-fechar");

let toastTimeout;

function mostrarToast(titulo, mensagem) {
  clearTimeout(toastTimeout);

  toastTitulo.textContent = titulo;
  toastMensagem.textContent = mensagem;

  toast.classList.remove("ativo");

  // Reinicia a animação da barra
  void toast.offsetWidth;

  toast.classList.add("ativo");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("ativo");
  }, 6500);
}

toastFechar.addEventListener("click", () => {
  clearTimeout(toastTimeout);
  toast.classList.remove("ativo");
});

formAgendamento.addEventListener("submit", agendar);
