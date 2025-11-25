require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const logarController = require('./controllers/logar');
const deslogarController = require('./controllers/deslogar');
const verificaAutenticacao = require('./controllers/verificarAutenticacao');
const mysql = require('mysql');
const util = require('util');

// Crie a conexão MySQL
const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME
});
connection.connect();
const query = util.promisify(connection.query).bind(connection);

const app = express();

const USERS = [
  { id: 1, username: 'admin', password: bcrypt.hashSync('segredo', 10), name: 'Administrador' },
  { id: 2, username: 'user', password: bcrypt.hashSync('1234', 10), name: 'Usuário Comum' }
];

app.use(express.static(path.join(__dirname, 'src'))); 
app.use(express.json());
app.use(cookieParser());

app.post('/api/criar-usuario', async (req, res) => {
  const { username, password, name } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Nome de usuário e senha são obrigatórios.' });
  }
  try {
    await query('INSERT INTO credenciais (usuario, senha, nome) VALUES (?, ?, ?)', [
      username,
      await bcrypt.hash(password, 10),
      name || username
    ]);
    res.status(201).json({ message: 'Usuário criado com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar usuário' });
  }
});

app.post('/api/login', (req, res) => logarController(req, res, USERS));
app.post('/api/logout', deslogarController);

app.get('/api/verifica', verificaAutenticacao, (req, res) => {
  res.json({ message: 'Acesso permitido à rota protegida', user: req.user });
});

app.listen(8080, () => {
  console.log(`Servidor rodando em http://localhost:8080`);
});