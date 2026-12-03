/**
 * Back-end LOCAL de teste (mock) para o app museu-admin.
 * Sem dependências: só Node 18+.  Rodar:  node server.js
 * Dados ficam em memória (reiniciar o servidor zera tudo).
 *
 * Login padrão:  admin@museu.com  /  Admin@123   (role "Administrador")
 * Também existe: visitante@museu.com / Visita@123 (role sem acesso, para testar o bloqueio)
 */
const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8000;
const PREFIX = '/api/v1';

/* ------------------------------ Dados iniciais ------------------------------ */

let seq = { user: 1, role: 1, resource: 1, perm: 1, contact: 1 };

const roles = ['Super Administrador', 'Administrador', 'Curador', 'Usuário'].map((n) => ({
  idRoles: seq.role++,
  nomeRoles: n,
}));
const roleByName = (n) => roles.find((r) => r.nomeRoles === n);

const resources = ['usuarios', 'obras do acervo', 'eventos', 'contatos', 'escolas'].map((n) => ({
  idResources: seq.resource++,
  nomeResources: n,
}));

const users = [];
const passwords = new Map(); // email -> senha (apenas no mock)
function addUser({ firstName, lastName, username, email, password, roleNames, active = true }) {
  const u = {
    idUsuario: seq.user++,
    firstName,
    lastName,
    username,
    email,
    active,
    roles: roleNames.map(roleByName).filter(Boolean),
  };
  users.push(u);
  passwords.set(email.toLowerCase(), password);
  return u;
}
addUser({ firstName: 'Admin', lastName: 'Museu', username: 'admin', email: 'admin@museu.com', password: 'Admin@123', roleNames: ['Administrador'] });
addUser({ firstName: 'Visitante', lastName: 'Teste', username: 'visitante', email: 'visitante@museu.com', password: 'Visita@123', roleNames: ['Usuário'] });
const nomes = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Hugo', 'Isabela', 'João', 'Karina', 'Lucas'];
nomes.forEach((n, i) =>
  addUser({
    firstName: n,
    lastName: 'Silva',
    username: n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + i,
    email: `${n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}${i}@exemplo.com`,
    password: 'Senha@123',
    roleNames: [i % 3 === 0 ? 'Curador' : 'Usuário'],
    active: i % 5 !== 0,
  }),
);

const permissions = [];
function addPerm(roleName, resourceName, action) {
  permissions.push({
    idPermissions: seq.perm++,
    role: roleByName(roleName),
    resource: resources.find((r) => r.nomeResources === resourceName),
    action,
    possession: 'any',
  });
}
['create', 'read', 'update', 'delete'].forEach((a) => addPerm('Administrador', 'usuarios', a));
['create', 'read', 'update'].forEach((a) => addPerm('Curador', 'obras do acervo', a));
addPerm('Usuário', 'eventos', 'read');

const contacts = [];
const msgs = [
  'Gostaria de agendar uma visita guiada com a turma do 9º ano. Quais os horários disponíveis?',
  'Tenho fotos antigas da cidade que gostaria de doar ao museu. Como proceder?',
  'O link do visualizador 3D não abre no meu celular.',
  'Parabéns pelo trabalho! Visitei o acervo virtual e achei incrível.',
  'Vocês aceitam estagiários para a área de catalogação?',
];
msgs.forEach((m, i) =>
  contacts.push({
    idContact: seq.contact++,
    firstName: ['Marcos', 'Patrícia', 'Renato', 'Sofia', 'Tiago'][i],
    lastName: 'Oliveira',
    phone: `(18) 9${String(1000 + i * 111).padStart(4, '0')}-${String(2000 + i * 37).padStart(4, '0')}`,
    email: `contato${i}@exemplo.com`,
    message: m,
    agreedToPrivacy: true,
    createdAt: new Date(Date.now() - i * 86400000 * 2).toISOString(),
  }),
);

/* -------------------------------- Utilitários ------------------------------- */

const sessions = new Map(); // token -> idUsuario

function envelope(res, status, req, { mensagem, dados, erro } = {}) {
  const body = {
    status,
    timestamp: new Date().toISOString(),
    path: req.url,
    metodo: req.method,
    mensagem,
    erro: erro ?? null,
    dados: dados ?? null,
  };
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const fail = (res, req, status, mensagem, dados) =>
  envelope(res, status, req, { mensagem, dados, erro: mensagem });

function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}

function currentUser(req) {
  const token = parseCookies(req).Authentication;
  const id = token && sessions.get(token);
  return id ? users.find((u) => u.idUsuario === id) : null;
}

function sessionPayload(u) {
  return { idUsuario: u.idUsuario, email: u.email, username: u.username, roles: u.roles.map((r) => r.nomeRoles) };
}

function setSessionCookies(res, token) {
  res.setHeader('Set-Cookie', [
    `Authentication=${token}; HttpOnly; Path=/; Max-Age=3600; SameSite=Strict`,
    `Refresh=${token}; HttpOnly; Path=/; Max-Age=604800; SameSite=Strict`,
  ]);
}

function paginate(items, url) {
  const q = url.searchParams;
  const pageSize = Math.min(Math.max(parseInt(q.get('pageSize') || '10', 10) || 10, 1), 100);
  const totalElements = items.length;
  const totalPages = Math.max(Math.ceil(totalElements / pageSize), 1);
  const page = Math.min(Math.max(parseInt(q.get('page') || '1', 10) || 1, 1), totalPages);
  return {
    content: items.slice((page - 1) * pageSize, page * pageSize),
    totalPages,
    totalElements,
    pageSize,
    page,
    lastPage: totalPages,
    fields: q.get('field') || 'id',
    order: q.get('order') || 'ASC',
  };
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const matchesSearch = (url, ...fields) => {
  const s = norm(url.searchParams.get('search') || '').trim();
  return !s || fields.some((f) => norm(f).includes(s));
};

/** Formato 422 igual ao do exceptionFactory do back-end real: mensagem = [{ campo, mensagens }]. */
function validation(res, req, problems) {
  const mensagem = Object.entries(problems).map(([campo, mensagens]) => ({ campo, mensagens }));
  envelope(res, 422, req, { mensagem, erro: 'Unprocessable Entity' });
}

const PASSWORD_RE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!]).*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const len = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;

/* --------------------------------- Rotas ----------------------------------- */

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/docs') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(`Mock do Museu Virtual — API em ${PREFIX}\nLogin: admin@museu.com / Admin@123\n`);
  }
  if (!path.startsWith(PREFIX)) return fail(res, req, 404, 'Rota não encontrada.');
  path = path.slice(PREFIX.length);
  const method = req.method;

  /* ---- Sessão ---- */
  if (path === '/credentials/session') {
    if (method === 'POST') {
      const body = await readJson(req);
      if (!body) return fail(res, req, 400, 'JSON inválido.');
      const email = String(body.email || '').trim().toLowerCase();
      const user = users.find((u) => u.email.toLowerCase() === email);
      if (!user || passwords.get(email) !== body.password) return fail(res, req, 401, 'E-mail ou senha incorretos.');
      if (!user.active) return fail(res, req, 403, 'Usuário inativo.');
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, user.idUsuario);
      setSessionCookies(res, token);
      return envelope(res, 200, req, { mensagem: 'Login realizado com sucesso.', dados: sessionPayload(user) });
    }
    if (method === 'PUT') {
      const u = currentUser(req);
      if (!u) return fail(res, req, 401, 'Sessão expirada.');
      return envelope(res, 200, req, { mensagem: 'Sessão renovada.', dados: sessionPayload(u) });
    }
    if (method === 'DELETE') {
      const token = parseCookies(req).Authentication;
      if (token) sessions.delete(token);
      res.setHeader('Set-Cookie', ['Authentication=; HttpOnly; Path=/; Max-Age=0', 'Refresh=; HttpOnly; Path=/; Max-Age=0']);
      return envelope(res, 200, req, { mensagem: 'Sessão encerrada.' });
    }
  }
  if (path === '/credentials/session/me' && method === 'GET') {
    const u = currentUser(req);
    return u ? envelope(res, 200, req, { dados: sessionPayload(u) }) : fail(res, req, 401, 'Não autenticado.');
  }

  /* ---- Demais rotas exigem sessão ---- */
  const me = currentUser(req);
  if (!me) return fail(res, req, 401, 'Não autenticado.');

  /* ---- Usuários ---- */
  if (path === '/user') {
    if (method === 'GET') {
      const list = users.filter((u) => matchesSearch(url, u.username, u.email, u.firstName, u.lastName, ...u.roles.map((r) => r.nomeRoles)));
      const page = paginate(list, url);
      // Como na API real, firstName/lastName e e-mail não vão na listagem.
      page.content = page.content.map(({ idUsuario, username, active, roles: r }) => ({ idUsuario, username, active, roles: r }));
      return envelope(res, 200, req, { mensagem: 'Usuários listados com sucesso.', dados: page });
    }
    if (method === 'POST') {
      const b = await readJson(req);
      if (!b) return fail(res, req, 400, 'JSON inválido.');
      const p = {};
      if (!len(b.firstName, 1, 100)) p['Primeiro Nome'] = ['Primeiro nome é obrigatório (até 100 caracteres).'];
      if (!len(b.lastName, 1, 100)) p['Último Nome'] = ['Último nome é obrigatório (até 100 caracteres).'];
      if (!len(b.username, 3, 100)) p['Nome'] = ['Nome de usuário deve ter de 3 a 100 caracteres.'];
      if (!len(b.email, 6, 100) || !EMAIL_RE.test(b.email)) p['E-mail'] = ['E-mail inválido.'];
      if (!len(b.password, 6, 20) || !PASSWORD_RE.test(b.password))
        p['Senha'] = ['Senha deve ter 6 a 20 caracteres, com maiúscula, minúscula, número e símbolo (@#$%^&+=!).'];
      if (b.password !== b.confirmPassword) p['Confirme a Senha'] = ['A confirmação não confere com a senha.'];
      if (!Array.isArray(b.roleIds) || b.roleIds.length === 0) p['roleIds'] = ['Informe ao menos um perfil.'];
      else if (!b.roleIds.every((id) => roles.some((r) => r.idRoles === id))) p['roleIds'] = ['Perfil inexistente.'];
      if (Object.keys(p).length) return validation(res, req, p);
      if (users.some((u) => u.email.toLowerCase() === b.email.trim().toLowerCase())) return fail(res, req, 409, 'Já existe um usuário com este e-mail.');
      if (users.some((u) => u.username.toLowerCase() === b.username.trim().toLowerCase())) return fail(res, req, 409, 'Já existe um usuário com este nome de usuário.');
      const u = addUser({
        firstName: b.firstName.trim(),
        lastName: b.lastName.trim(),
        username: b.username.trim(),
        email: b.email.trim(),
        password: b.password,
        roleNames: roles.filter((r) => b.roleIds.includes(r.idRoles)).map((r) => r.nomeRoles),
      });
      const { idUsuario, username, active, roles: r } = u;
      return envelope(res, 201, req, { mensagem: 'Usuário cadastrado com sucesso.', dados: { idUsuario, username, active, roles: r } });
    }
  }

  /* ---- Roles ---- */
  if (path === '/roles') {
    if (method === 'GET') {
      const list = roles.filter((r) => matchesSearch(url, r.nomeRoles));
      return envelope(res, 200, req, { mensagem: 'Roles listadas com sucesso.', dados: paginate(list, url) });
    }
    if (method === 'POST') {
      const b = await readJson(req);
      if (!b) return fail(res, req, 400, 'JSON inválido.');
      if (!len(b.nomeRoles, 8, 100)) return validation(res, req, { Nome: ['O nome da role deve ter de 8 a 100 caracteres.'] });
      if (roles.some((r) => norm(r.nomeRoles) === norm(b.nomeRoles.trim()))) return fail(res, req, 409, 'Já existe uma role com este nome.');
      const r = { idRoles: seq.role++, nomeRoles: b.nomeRoles.trim() };
      roles.push(r);
      return envelope(res, 201, req, { mensagem: 'Role cadastrada com sucesso.', dados: r });
    }
  }

  /* ---- Recursos ---- */
  if (path === '/resources') {
    if (method === 'GET') {
      const list = resources.filter((r) => matchesSearch(url, r.nomeResources));
      return envelope(res, 200, req, { mensagem: 'Recursos listados com sucesso.', dados: paginate(list, url) });
    }
    if (method === 'POST') {
      const b = await readJson(req);
      if (!b) return fail(res, req, 400, 'JSON inválido.');
      if (!len(b.nomeResources, 8, 100)) return validation(res, req, { Nome: ['O nome do recurso deve ter de 8 a 100 caracteres.'] });
      if (resources.some((r) => norm(r.nomeResources) === norm(b.nomeResources.trim()))) return fail(res, req, 409, 'Já existe um recurso com este nome.');
      const r = { idResources: seq.resource++, nomeResources: b.nomeResources.trim() };
      resources.push(r);
      return envelope(res, 201, req, { mensagem: 'Recurso cadastrado com sucesso.', dados: r });
    }
  }

  /* ---- Permissões ---- */
  if (path === '/permissions') {
    if (method === 'GET') {
      const list = permissions.filter((p) => matchesSearch(url, p.role.nomeRoles, p.resource.nomeResources, p.action));
      return envelope(res, 200, req, { mensagem: 'Permissões listadas com sucesso.', dados: paginate(list, url) });
    }
    if (method === 'POST') {
      const b = await readJson(req);
      if (!b) return fail(res, req, 400, 'JSON inválido.');
      const role = roles.find((r) => r.idRoles === b.role?.idRoles);
      const resource = resources.find((r) => r.idResources === b.resource?.idResources);
      const p = {};
      if (!role) p['role'] = ['Role inexistente.'];
      if (!resource) p['resource'] = ['Recurso inexistente.'];
      if (!['create', 'read', 'update', 'delete'].includes(b.action)) p['Ação'] = ['Ação inválida.'];
      if (Object.keys(p).length) return validation(res, req, p);
      if (permissions.some((x) => x.role === role && x.resource === resource && x.action === b.action))
        return fail(res, req, 409, 'Esta permissão já existe.');
      const perm = { idPermissions: seq.perm++, role, resource, action: b.action, possession: 'any' };
      permissions.push(perm);
      return envelope(res, 201, req, { mensagem: 'Permissão cadastrada com sucesso.', dados: perm });
    }
  }

  /* ---- Contatos ---- */
  if (path === '/contacts' && method === 'GET') {
    const list = contacts.filter((c) => matchesSearch(url, c.firstName, c.lastName, c.email, c.message));
    return envelope(res, 200, req, { mensagem: 'Contatos listados com sucesso.', dados: paginate(list, url) });
  }

  return fail(res, req, 404, 'Rota não encontrada.');
}

http
  .createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) fail(res, req, 500, 'Erro interno do mock.');
    });
    res.on('finish', () => console.log(`${req.method} ${req.url} -> ${res.statusCode}`));
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`Mock do Museu rodando em http://0.0.0.0:${PORT}${PREFIX}`);
    console.log('Login: admin@museu.com / Admin@123');
  });
