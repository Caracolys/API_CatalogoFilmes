// ----------------------------
// APS2 - BackEnd
// Aluna: Carolina Quintana
// Tema: Otimização de Performance e Tokenização (Autenticação JWT)
// ----------------------------

const express = require('express');
const compression = require('compression'); // (1) IMPORTAÇÃO ADICIONADA: middleware de compressão gzip
const jwt = require('jsonwebtoken'); // (2) IMPORTAÇÃO ADICIONADA: para gerar e validar tokens JWT
const app = express();
const PORT = 3000;
const SECRET = 'segredo_super_secreto'; // chave usada para assinar os tokens JWT

app.use(express.json());
app.use(compression()); // (3) MIDDLEWARE ADICIONADO: ativa compressão Gzip em todas as respostas

// ----------------------------
// (4) IMPLEMENTAÇÃO DE CACHE SIMPLES EM MEMÓRIA
// ----------------------------
let cache = {};
function cacheMiddleware(req, res, next) {
  const key = req.originalUrl;
  if (cache[key]) {
    console.log('🟢 Resposta vinda do cache!');
    return res.json(cache[key]);
  }
  res.sendResponse = res.json;
  res.json = (body) => {
    cache[key] = body;
    res.sendResponse(body);
  };
  next();
}

// ----------------------------
// Banco de dados em memória
// ----------------------------
let produtos = [
  { id: 1, nome: 'Teclado Mecânico', preco: 450.00 },
  { id: 2, nome: 'Mouse Gamer', preco: 150.00 },
  { id: 3, nome: 'Monitor UltraWide', preco: 1200.00 }
];
let nextId = 4;

// ----------------------------
// (5) ROTA DE LOGIN: GERA TOKEN JWT
// ----------------------------
app.post('/login', (req, res) => {
  const { usuario, senha } = req.body;
  if (usuario === 'admin' && senha === '123') {
    const token = jwt.sign({ usuario }, SECRET, { expiresIn: '1h' });
    res.json({ message: 'Login bem-sucedido', token });
  } else {
    res.status(401).json({ message: 'Credenciais inválidas' });
  }
});

// ----------------------------
// (6) MIDDLEWARE DE AUTENTICAÇÃO
// ----------------------------
function autenticarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token não fornecido' });

  jwt.verify(token, SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token inválido ou expirado' });
    req.user = user;
    next();
  });
}

// ----------------------------
// Rotas básicas
// ----------------------------
app.get('/', (req, res) => {
  res.send('Bem-vinda à nossa API com Otimização e Tokenização!');
});

app.get('/sobre', (req, res) => {
  res.send('API desenvolvida para demonstrar compressão, cache e autenticação JWT.');
});

// ----------------------------
// Rotas de produtos
// ----------------------------
app.get('/api/produtos', cacheMiddleware, (req, res) => { // (7) CACHE aplicado nesta rota
  res.json(produtos);
});

app.get('/api/produtos/:id', autenticarToken, (req, res) => { // (8) ROTA PROTEGIDA por token
  const idProduto = parseInt(req.params.id);
  const produtoEncontrado = produtos.find(p => p.id === idProduto);

  if (produtoEncontrado) {
    res.json(produtoEncontrado);
  } else {
    res.status(404).send('Produto não encontrado.');
  }
});

app.post('/api/produtos', autenticarToken, (req, res) => { // (9) ROTA PROTEGIDA
  const { nome, preco } = req.body;

  if (!nome || preco === undefined) {
    return res.status(400).json({ message: 'Nome e preço são obrigatórios.' });
  }

  const novoProduto = {
    id: nextId++,
    nome,
    preco
  };

  produtos.push(novoProduto);
  res.status(201).json(novoProduto);
});

app.put('/api/produtos/:id', autenticarToken, (req, res) => {
  const id = parseInt(req.params.id);
  const produtoIndex = produtos.findIndex(p => p.id === id);

  if (produtoIndex !== -1) {
    const { nome, preco } = req.body;

    if (!nome && preco === undefined) {
      return res.status(400).json({ message: 'Pelo menos um campo deve ser fornecido.' });
    }

    produtos[produtoIndex] = {
      ...produtos[produtoIndex],
      nome: nome !== undefined ? nome : produtos[produtoIndex].nome,
      preco: preco !== undefined ? preco : produtos[produtoIndex].preco
    };

    res.json(produtos[produtoIndex]);
  } else {
    res.status(404).json({ message: 'Produto não encontrado.' });
  }
});

app.delete('/api/produtos/:id', autenticarToken, (req, res) => {
  const id = parseInt(req.params.id);
  const initialLength = produtos.length;
  produtos = produtos.filter(p => p.id !== id);

  if (produtos.length < initialLength) {
    res.status(204).send();
  } else {
    res.status(404).json({ message: 'Produto não encontrado.' });
  }
});

// ----------------------------
// Servidor ativo
// ----------------------------
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log('Otimização ativa: Compressão Gzip + Cache em memória');
});
