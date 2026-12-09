const express = require("express");

const cors = require("cors");

const app = express();

const bcrypt = require("bcryptjs");

const jwt = require("jsonwebtoken");

const pool = require("./database");

app.use(cors());

app.use(express.json());

function autenticarAdmin(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      mensagem: "Acesso não autorizado.",
    });
  }

  const [tipo, token] = authorization.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({
      mensagem: "Token inválido.",
    });
  }

  try {
    const dadosAdmin = jwt.verify(token, process.env.JWT_SECRET);

    req.admin = dadosAdmin;

    next();
  } catch (erro) {
    return res.status(401).json({
      mensagem: "Token inválido ou expirado.",
    });
  }
}

// Rota inicial
app.get("/", (req, res) => {
  res.send("Bem-vindo ao servidor do Salão JR!");
});

// Rota sobre
app.get("/sobre", (req, res) => {
  res.send("Este é o Salão JR!");
});

// ROTA PÚBLICA: LISTAR SERVIÇOS ATIVOS
app.get("/servicos", async (req, res) => {
  try {
    const resultado = await pool.query(
      `SELECT id, codigo, nome, preco, duracao_minutos
       FROM servicos
       WHERE ativo = TRUE
       ORDER BY id ASC`,
    );

    res.json(resultado.rows);
  } catch (error) {
    console.error("Erro ao consultar serviços:", error);

    res.status(500).json({
      mensagem: "Erro ao consultar serviços.",
    });
  }
});

// ROTA ADMINISTRATIVA: LISTAR TODOS OS SERVIÇOS
app.get("/admin/servicos", autenticarAdmin, async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT * FROM servicos ORDER BY id ASC",
    );

    res.json(resultado.rows);
  } catch (error) {
    console.error("Erro ao consultar serviços:", error);

    res.status(500).json({
      mensagem: "Erro ao consultar serviços.",
    });
  }
});

// ROTA ADMINISTRATIVA: CADASTRAR SERVIÇO
app.post("/admin/servicos", autenticarAdmin, async (req, res) => {
  const { codigo, nome, preco, duracao_minutos } = req.body || {};

  const codigoValido =
    typeof codigo === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(codigo);

  const precoValido =
    preco === null ||
    (typeof preco === "number" && Number.isFinite(preco) && preco >= 0);

  if (
    !codigoValido ||
    typeof nome !== "string" ||
    !nome.trim() ||
    !precoValido ||
    !Number.isInteger(duracao_minutos) ||
    duracao_minutos <= 0
  ) {
    return res.status(400).json({
      mensagem: "Dados do serviço inválidos.",
    });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO servicos
       (codigo, nome, preco, duracao_minutos)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [codigo, nome.trim(), preco, duracao_minutos],
    );

    res.status(201).json({
      mensagem: "Serviço cadastrado com sucesso!",
      servico: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao cadastrar serviço:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensagem: "Já existe um serviço com esse código.",
      });
    }

    res.status(500).json({
      mensagem: "Erro ao cadastrar serviço.",
    });
  }
});

// ROTA ADMINISTRATIVA: EDITAR SERVIÇO
app.patch("/admin/servicos/:id", autenticarAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { nome, preco, duracao_minutos, ativo } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID do serviço inválido.",
    });
  }

  const precoValido =
    preco === null ||
    (typeof preco === "number" && Number.isFinite(preco) && preco >= 0);

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    !precoValido ||
    !Number.isInteger(duracao_minutos) ||
    duracao_minutos <= 0 ||
    typeof ativo !== "boolean"
  ) {
    return res.status(400).json({
      mensagem: "Dados do serviço inválidos.",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE servicos
       SET nome = $1,
           preco = $2,
           duracao_minutos = $3,
           ativo = $4
       WHERE id = $5
       RETURNING *`,
      [nome.trim(), preco, duracao_minutos, ativo, id],
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensagem: "Serviço não encontrado.",
      });
    }

    res.json({
      mensagem: "Serviço atualizado com sucesso!",
      servico: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao atualizar serviço:", error);

    res.status(500).json({
      mensagem: "Erro ao atualizar serviço.",
    });
  }
});

// CONSULTAR HORÁRIOS DISPONÍVEIS PARA UMA DATA E SERVIÇO
app.get("/horarios-ocupados", async (req, res) => {
  const { data, servico } = req.query;

  const dataValida =
    typeof data === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    (() => {
      const [ano, mes, dia] = data.split("-").map(Number);
      const dataUTC = new Date(Date.UTC(ano, mes - 1, dia));

      return (
        dataUTC.getUTCFullYear() === ano &&
        dataUTC.getUTCMonth() === mes - 1 &&
        dataUTC.getUTCDate() === dia
      );
    })();

  if (!dataValida || typeof servico !== "string") {
    return res.status(400).json({
      mensagem: "Informe uma data e um serviço válidos.",
    });
  }

  try {
    // Buscar duração do serviço selecionado
    const resultadoServico = await pool.query(
      `SELECT duracao_minutos
       FROM servicos
       WHERE codigo = $1 AND ativo = TRUE`,
      [servico],
    );

    if (resultadoServico.rowCount === 0) {
      return res.status(404).json({
        mensagem: "Serviço não encontrado ou indisponível.",
      });
    }

    const duracao = resultadoServico.rows[0].duracao_minutos;

    // Buscar agendamentos existentes na data
    const resultadoAgendamentos = await pool.query(
      `SELECT a.horario, s.duracao_minutos
       FROM agendamentos a
       JOIN servicos s ON s.codigo = a.servico
       WHERE a.data_agendamento = $1
       AND a.status IN ('pendente', 'confirmado')`,
      [data],
    );

    const horariosPermitidos = [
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

    const converterMinutos = (horario) => {
      const [hora, minuto] = horario.slice(0, 5).split(":").map(Number);
      return hora * 60 + minuto;
    };

    const horariosDisponiveis = horariosPermitidos.filter((horario) => {
      const inicio = converterMinutos(horario);
      const fim = inicio + duracao;

      // O salão funciona até as 20h
      if (fim > 20 * 60) {
        return false;
      }

      // Não permitir serviços durante o intervalo de almoço
      const cruzaAlmoco = inicio < 13 * 60 && fim > 12 * 60;

      if (cruzaAlmoco) {
        return false;
      }

      // Não permitir horários no passado
      const hoje = new Date();
      const dataHoje = [
        hoje.getFullYear(),
        String(hoje.getMonth() + 1).padStart(2, "0"),
        String(hoje.getDate()).padStart(2, "0"),
      ].join("-");

      const horarioAtual = hoje.getHours() * 60 + hoje.getMinutes();

      if (data < dataHoje || (data === dataHoje && inicio <= horarioAtual)) {
        return false;
      }

      // Verificar conflitos com outros agendamentos
      const conflito = resultadoAgendamentos.rows.some((agendamento) => {
        const inicioExistente = converterMinutos(agendamento.horario);
        const fimExistente = inicioExistente + agendamento.duracao_minutos;

        return inicio < fimExistente && fim > inicioExistente;
      });

      return !conflito;
    });

    res.json({ horariosDisponiveis });
  } catch (error) {
    console.error("Erro ao consultar horários:", error);

    res.status(500).json({
      mensagem: "Erro ao consultar horários disponíveis.",
    });
  }
});

// CADASTRAR AGENDAMENTO
app.post("/agendamentos", async (req, res) => {
  const { nome, telefone, servico, data, horario, observacoes } =
    req.body || {};

  const telefoneLimpo =
    typeof telefone === "string" ? telefone.replace(/\D/g, "") : "";

  const dataValida =
    typeof data === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    (() => {
      const [ano, mes, dia] = data.split("-").map(Number);
      const dataUTC = new Date(Date.UTC(ano, mes - 1, dia));

      return (
        dataUTC.getUTCFullYear() === ano &&
        dataUTC.getUTCMonth() === mes - 1 &&
        dataUTC.getUTCDate() === dia
      );
    })();

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    telefoneLimpo.length < 11 ||
    typeof servico !== "string" ||
    !dataValida ||
    typeof horario !== "string" ||
    (observacoes !== undefined && typeof observacoes !== "string")
  ) {
    return res.status(400).json({
      mensagem: "Confira os dados informados.",
    });
  }

  const [ano, mes, dia] = data.split("-").map(Number);
  const domingo = new Date(ano, mes - 1, dia).getDay() === 0;

  const hoje = new Date();

  const dataHoje = [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, "0"),
    String(hoje.getDate()).padStart(2, "0"),
  ].join("-");

  if (domingo || data < dataHoje) {
    return res.status(400).json({
      mensagem: "Não é possível agendar nessa data.",
    });
  }

  const horariosPermitidos = [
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

  if (!horariosPermitidos.includes(horario)) {
    return res.status(400).json({
      mensagem: "Horário inválido.",
    });
  }

  const converterMinutos = (valor) => {
    const [hora, minuto] = valor.slice(0, 5).split(":").map(Number);
    return hora * 60 + minuto;
  };

  const inicio = converterMinutos(horario);

  const horarioAtual = hoje.getHours() * 60 + hoje.getMinutes();

  if (data === dataHoje && inicio <= horarioAtual) {
    return res.status(400).json({
      mensagem: "Esse horário já passou.",
    });
  }

  try {
    // Buscar serviço e duração no banco
    const resultadoServico = await pool.query(
      `SELECT codigo, duracao_minutos
       FROM servicos
       WHERE codigo = $1 AND ativo = TRUE`,
      [servico],
    );

    if (resultadoServico.rowCount === 0) {
      return res.status(400).json({
        mensagem: "Serviço não encontrado ou indisponível.",
      });
    }

    const duracao = resultadoServico.rows[0].duracao_minutos;
    const fim = inicio + duracao;

    // Verificar horário de funcionamento
    if (fim > 20 * 60) {
      return res.status(400).json({
        mensagem: "O serviço ultrapassa o horário de funcionamento.",
      });
    }

    // Verificar intervalo de almoço
    if (inicio < 13 * 60 && fim > 12 * 60) {
      return res.status(400).json({
        mensagem: "O serviço não pode ocupar o horário de almoço.",
      });
    }

    // Consultar agendamentos existentes
    const resultadoAgendamentos = await pool.query(
      `SELECT a.horario, s.duracao_minutos
       FROM agendamentos a
       JOIN servicos s ON s.codigo = a.servico
       WHERE a.data_agendamento = $1
       AND a.status IN ('pendente', 'confirmado')`,
      [data],
    );

    // Verificar conflito de horários
    const conflito = resultadoAgendamentos.rows.some((agendamento) => {
      const inicioExistente = converterMinutos(agendamento.horario);
      const fimExistente = inicioExistente + agendamento.duracao_minutos;

      return inicio < fimExistente && fim > inicioExistente;
    });

    if (conflito) {
      return res.status(409).json({
        mensagem: "Esse horário não está mais disponível. Escolha outro.",
      });
    }

    // Cadastrar agendamento
    const resultado = await pool.query(
      `INSERT INTO agendamentos
       (nome, telefone, servico, data_agendamento, horario, observacoes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        nome.trim(),
        telefoneLimpo,
        servico,
        data,
        horario,
        observacoes?.trim() || null,
      ],
    );

    res.status(201).json({
      mensagem: "Agendamento cadastrado com sucesso!",
      agendamento: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao cadastrar agendamento:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensagem: "Este horário já está ocupado. Escolha outro.",
      });
    }

    res.status(500).json({
      mensagem: "Erro ao cadastrar agendamento.",
    });
  }
});

// Rota para consultar agendamentos
app.get("/agendamentos", autenticarAdmin, async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT * FROM agendamentos ORDER BY id ASC",
    );

    res.json(resultado.rows);
  } catch (error) {
    console.error("Erro ao consultar agendamentos:", error);

    res.status(500).json({
      mensagem: "Erro ao consultar agendamentos.",
    });
  }
});

// LISTAR ADMINISTRADORES
app.get("/admin/administradores", autenticarAdmin, async (req, res) => {
  try {
    const resultado = await pool.query(
      `SELECT id, usuario, criado_em
       FROM administradores
       ORDER BY id ASC`,
    );

    res.json(resultado.rows);
  } catch (error) {
    console.error("Erro ao consultar administradores:", error);

    res.status(500).json({
      mensagem: "Erro ao consultar administradores.",
    });
  }
});

// CADASTRAR ADMINISTRADOR
app.post("/admin/administradores", autenticarAdmin, async (req, res) => {
  const { usuario, senha } = req.body || {};

  if (
    typeof usuario !== "string" ||
    typeof senha !== "string" ||
    usuario.trim().length < 3 ||
    usuario.trim().length > 50 ||
    senha.length < 8
  ) {
    return res.status(400).json({
      mensagem:
        "Informe um usuário entre 3 e 50 caracteres e uma senha com pelo menos 8 caracteres.",
    });
  }

  try {
    // Criptografar a senha
    const senhaHash = await bcrypt.hash(senha, 10);

    const resultado = await pool.query(
      `INSERT INTO administradores (usuario, senha_hash)
       VALUES ($1, $2)
       RETURNING id, usuario, criado_em`,
      [usuario.trim(), senhaHash],
    );

    res.status(201).json({
      mensagem: "Administrador cadastrado com sucesso!",
      administrador: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao cadastrar administrador:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensagem: "Já existe um administrador com esse usuário.",
      });
    }

    res.status(500).json({
      mensagem: "Erro ao cadastrar administrador.",
    });
  }
});

// EDITAR ADMINISTRADOR
app.patch("/admin/administradores/:id", autenticarAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { usuario, senha } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID do administrador inválido.",
    });
  }

  if (
    typeof usuario !== "string" ||
    usuario.trim().length < 3 ||
    usuario.trim().length > 50
  ) {
    return res.status(400).json({
      mensagem: "O usuário deve ter entre 3 e 50 caracteres.",
    });
  }

  if (
    senha !== undefined &&
    senha !== "" &&
    (typeof senha !== "string" || senha.length < 8)
  ) {
    return res.status(400).json({
      mensagem: "A senha deve ter pelo menos 8 caracteres.",
    });
  }

  try {
    // Se uma nova senha foi informada, gerar seu hash
    const senhaHash =
      senha && senha.length > 0 ? await bcrypt.hash(senha, 10) : null;

    const resultado = await pool.query(
      `UPDATE administradores
       SET usuario = $1,
           senha_hash = COALESCE($2, senha_hash)
       WHERE id = $3
       RETURNING id, usuario, criado_em`,
      [usuario.trim(), senhaHash, id],
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensagem: "Administrador não encontrado.",
      });
    }

    res.json({
      mensagem: "Administrador atualizado com sucesso!",
      administrador: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao atualizar administrador:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensagem: "Já existe um administrador com esse usuário.",
      });
    }

    res.status(500).json({
      mensagem: "Erro ao atualizar administrador.",
    });
  }
});

// EXCLUIR ADMINISTRADOR
app.delete("/admin/administradores/:id", autenticarAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID do administrador inválido.",
    });
  }

  // Impedir que o administrador exclua a própria conta
  if (id === Number(req.admin.id)) {
    return res.status(400).json({
      mensagem: "Você não pode excluir sua própria conta.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Impedir exclusões simultâneas que possam remover o último administrador
    await client.query("LOCK TABLE administradores IN EXCLUSIVE MODE");

    const resultadoContagem = await client.query(
      "SELECT COUNT(*)::int AS total FROM administradores",
    );

    if (resultadoContagem.rows[0].total <= 1) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        mensagem: "Não é possível excluir o último administrador.",
      });
    }

    const resultado = await client.query(
      `DELETE FROM administradores
         WHERE id = $1
         RETURNING id, usuario`,
      [id],
    );

    if (resultado.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        mensagem: "Administrador não encontrado.",
      });
    }

    await client.query("COMMIT");

    res.json({
      mensagem: "Administrador excluído com sucesso!",
      administrador: resultado.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Erro ao excluir administrador:", error);

    res.status(500).json({
      mensagem: "Erro ao excluir administrador.",
    });
  } finally {
    client.release();
  }
});

// VERIFICAR AUTENTICAÇÃO DO ADMINISTRADOR
app.get("/admin/verificar", autenticarAdmin, (req, res) => {
  res.json({
    mensagem: "Administrador autenticado.",
    administrador: {
      id: req.admin.id,
      usuario: req.admin.usuario,
    },
  });
});

// Rota para confirmar ou cancelar um agendamento
app.patch("/agendamentos/:id/status", autenticarAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  // Valida o ID
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID do agendamento inválido.",
    });
  }

  // Aceita somente estes dois status
  if (!["confirmado", "cancelado"].includes(status)) {
    return res.status(400).json({
      mensagem: "Status inválido.",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE agendamentos
       SET status = $1
       WHERE id = $2
       AND status IN ('pendente', 'confirmado')
       RETURNING *`,
      [status, id],
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensagem: "Agendamento não encontrado ou já cancelado.",
      });
    }

    res.json({
      mensagem:
        status === "confirmado"
          ? "Agendamento confirmado com sucesso!"
          : "Agendamento cancelado com sucesso!",
      agendamento: resultado.rows[0],
    });
  } catch (error) {
    console.error("Erro ao atualizar agendamento:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensagem: "Este horário já está ocupado.",
      });
    }

    res.status(500).json({
      mensagem: "Erro ao atualizar agendamento.",
    });
  }
});

// Rota de login do administrador
app.post("/admin/login", async (req, res) => {
  const { usuario, senha } = req.body || {};

  if (
    typeof usuario !== "string" ||
    typeof senha !== "string" ||
    !usuario.trim() ||
    !senha
  ) {
    return res.status(400).json({
      mensagem: "Informe usuario e senha.",
    });
  }

  try {
    // Procura o administrador no banco
    const resultado = await pool.query(
      `SELECT * FROM administradores WHERE usuario = $1`,
      [usuario.trim()],
    );

    if (resultado.rowCount === 0) {
      return res.status(401).json({
        mensagem: "Usuario ou senha incorretos.",
      });
    }

    const admin = resultado.rows[0];

    // Compara a senha digitada com o hash armazenado
    const senhaCorreta = await bcrypt.compare(senha, admin.senha_hash);

    if (!senhaCorreta) {
      return res.status(401).json({
        mensagem: "Usuario ou senha incorretos.",
      });
    }

    // Gera o token de acesso
    const token = jwt.sign(
      {
        id: admin.id,
        usuario: admin.usuario,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h",
      },
    );

    res.json({
      mensagem: "Login realizado com sucesso!",
      token,
      administrador: {
        id: admin.id,
        usuario: admin.usuario,
      },
    });
  } catch (erro) {
    console.error("Erro no login:", erro);

    res.status(500).json({
      mensagem: "Erro ao realizar login.",
    });
  }
});

// Inicialização do servidor
app.listen(3000, () => {
  console.log("Servidor do Salão JR iniciado na porta 3000!");
});
