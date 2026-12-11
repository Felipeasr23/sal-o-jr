# Salão JR ✂️

Sistema web desenvolvido para a barbearia Salão JR, com o objetivo de facilitar os agendamentos dos clientes e o gerenciamento do estabelecimento.

O projeto conta com um site público, onde os clientes podem conhecer os serviços e realizar agendamentos, e um painel administrativo para gerenciar os horários, serviços e administradores.

## 📸 Demonstração

_Em breve: imagens do site, da página de agendamento e do painel administrativo._

## 🚀 Funcionalidades

**Área do cliente**

- Apresentação da barbearia e dos serviços.
- Galeria de cortes.
- Agendamento sem necessidade de cadastro.
- Consulta de horários disponíveis.
- Verificação de conflitos entre agendamentos.

**Painel administrativo**

- Login com autenticação JWT.
- Dashboard com resumo dos agendamentos.
- Gerenciamento de agendamentos.
- Cadastro, edição e desativação de serviços.
- Gerenciamento de administradores.

## 🛠️ Tecnologias

- HTML5, CSS3 e JavaScript
- Node.js e Express
- PostgreSQL
- JWT e bcryptjs
- dotenv e CORS

## ⚙️ Como executar

**1. Clone o repositório**

```bash
git clone https://github.com/Felipeasr23/salao-jr.git
cd salao-jr
```

**2. Configure o banco de dados**

Execute o arquivo backend/schema.sql no Query Tool do pgAdmin para criar as tabelas e o índice necessários.

**3. Configure as variáveis de ambiente**

Crie um arquivo `.env` dentro da pasta `backend`, utilizando o `.env.example` como referência:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=sua_senha
DB_NAME=salao_jr
JWT_SECRET=sua_chave_secreta
```

**4. Instale as dependências**

```bash
cd backend
npm install
```

**5. Crie o primeiro administrador**

```bash
node criar-admin.js
```

**6. Inicie o servidor**

```bash
node index.js
```

O backend será iniciado na porta `3000`.

Para executar o frontend, abra a pasta `frontend` com o Live Server do VS Code.

## 👨‍💻 Autor

**Felipe Augusto**

[GitHub](https://github.com/Felipeasr23)
