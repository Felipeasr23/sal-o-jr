const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

const bcrypt = require("bcryptjs");
const pool = require("./database");

const rl = readline.createInterface({ input: stdin, output: stdout });

async function criarAdmin() {
  try {
    const usuario = (
      await rl.question("Digite o usuario do administrador: ")
    ).trim();

    const senha = await rl.question("Digite a senha: ");
    const confirmarSenha = await rl.question("Confirme a senha: ");

    if (!usuario || usuario.length > 50) {
      console.log("Usuario invalido. Use ate 50 caracteres.");
      return;
    }

    if (senha.length < 12) {
      console.log("A senha precisa ter pelo menos 12 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      console.log("As senhas nao coincidem.");
      return;
    }

    // Transforma a senha em hash
    const senhaHash = await bcrypt.hash(senha, 12);

    // Salva o administrador no PostgreSQL
    const resultado = await pool.query(
      `INSERT INTO administradores (usuario, senha_hash)
       VALUES ($1, $2)
       RETURNING id, usuario`,
      [usuario, senhaHash],
    );

    console.log("Administrador criado com sucesso!");
    console.log(resultado.rows[0]);
  } catch (erro) {
    if (erro.code === "23505") {
      console.log("Esse usuario ja esta cadastrado.");
    } else {
      console.error("Erro ao criar administrador:", erro);
    }
  } finally {
    rl.close();
    await pool.end();
  }
}

criarAdmin();
