/**
 * Back-end LOCAL do Museu Admin.
 *
 * - Sem dependências: só Node 18+.   Rodar:  node server.js   (ou: npm start)
 * - CRUD completo de usuários, roles, recursos e permissões; contatos: listar e excluir.
 * - Os dados ficam em data.json (ao lado deste arquivo) e sobrevivem a reinicializações.
 *   Para voltar aos dados iniciais, apague o data.json com o servidor parado.
 * - Autenticação por cookies HttpOnly (Authentication / Refresh), como o app espera.
 *
 * Logins de teste:
 *   admin@museu.com      / Admin@123   (Administrador: entra no app)
 *   visitante@museu.com  / Visita@123  (sem perfil administrativo: acesso bloqueado)
 *
 * Variáveis opcionais:  PORT (padrão 8000)  ·  DATA_FILE (caminho do arquivo de dados)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8000;
const PREFIX = '/api/v1';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const SYSTEM_ROLES = ['Super Administrador', 'Administrador'];

/* ------------------------------ Senhas (scrypt) ------------------------------ */

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(plain, salt, 32).toString('hex')}`;
}
function checkPassword(plain, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(String(plain), salt, 32);
  const real = Buffer.from(hash, 'hex');
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

/* ------------------------------ Banco em arquivo ------------------------------ */

function seed() {
  const db = {
    seq: { user: 1, role: 1, resource: 1, perm: 1, contact: 1 },
    roles: [],
    resources: [],
    users: [],
    permissions: [],
    contacts: [],
  };
  ['Super Administrador', 'Administrador', 'Curador', 'Usuário'].forEach((n) =>
    db.roles.push({ idRoles: db.seq.role++, nomeRoles: n }),
  );
  ['usuarios', 'obras do acervo', 'eventos', 'contatos', 'escolas'].forEach((n) =>
    db.resources.push({ idResources: db.seq.resource++, nomeResources: n }),
  );
  const roleId = (n) => db.roles.find((r) => r.nomeRoles === n).idRoles;
  const strip = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const addUser = (firstName, lastName, username, email, password, roleNames, active = true) =>
    db.users.push({
      idUsuario: db.seq.user++,
      firstName,
      lastName,
      username,
      email,
      active,
      passwordHash: hashPassword(password),
      roleIds: roleNames.map(roleId),
    });
  addUser('Admin', 'Museu', 'admin', 'admin@museu.com', 'Admin@123', ['Administrador']);
  addUser('Visitante', 'Teste', 'visitante', 'visitante@museu.com', 'Visita@123', ['Usuário']);
  ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Hugo', 'Isabela', 'João', 'Karina', 'Lucas'].forEach(
    (n, i) =>
      addUser(n, 'Silva', `${strip(n)}${i}`, `${strip(n)}${i}@exemplo.com`, 'Senha@123', [i % 3 === 0 ? 'Curador' : 'Usuário'], i % 5 !== 0),
  );

  const addPerm = (role, resource, action) =>
    db.permissions.push({
      idPermissions: db.seq.perm++,
      roleId: roleId(role),
      resourceId: db.resources.find((r) => r.nomeResources === resource).idResources,
      action,
    });
  ['create', 'read', 'update', 'delete'].forEach((a) => addPerm('Administrador', 'usuarios', a));
  ['create', 'read', 'update'].forEach((a) => addPerm('Curador', 'obras do acervo', a));
  addPerm('Usuário', 'eventos', 'read');

  [
    'Gostaria de agendar uma visita guiada com a turma do 9º ano. Quais os horários disponíveis?',
    'Tenho fotos antigas da cidade que gostaria de doar ao museu. Como proceder?',
    'O link do visualizador 3D não abre no meu celular.',
    'Parabéns pelo trabalho! Visitei o acervo virtual e achei incrível.',
    'Vocês aceitam estagiários para a área de catalogação?',
  ].forEach((message, i) =>
    db.contacts.push({
      idContact: db.seq.contact++,
      firstName: ['Marcos', 'Patrícia', 'Renato', 'Sofia', 'Tiago'][i],
      lastName: 'Oliveira',
      phone: `(18) 9${String(1000 + i * 111).padStart(4, '0')}-${String(2000 + i * 37).padStart(4, '0')}`,
      email: `contato${i}@exemplo.com`,
      message,
      agreedToPrivacy: true,
      createdAt: new Date(Date.now() - i * 2 * 86400000).toISOString(),
    }),
  );
  return db;
}

function load() {
  try {
    const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const k of ['seq', 'roles', 'resources', 'users', 'permissions', 'contacts']) {
      if (!(k in db)) throw new Error(`campo ausente: ${k}`);
    }
    return db;
  } catch (e) {
    if (e.code !== 'ENOENT') {
      console.warn(`Aviso: não foi possível ler ${DATA_FILE} (${e.message}). Recriando com os dados iniciais.`);
      try {
        fs.copyFileSync(DATA_FILE, `${DATA_FILE}.bak`);
      } catch {
        /* sem backup */
      }
    }
    const db = seed();
    save(db);
    return db;
  }
}

function save(data) {
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

const db = load();
const persist = () => save(db);

/* ------------------------------ Visões de saída ------------------------------ */

const roleById = (id) => db.roles.find((r) => r.idRoles === id);
const resourceById = (id) => db.resources.find((r) => r.idResources === id);
const userRoles = (u) => u.roleIds.map(roleById).filter(Boolean);

const userOut = (u) => ({
  idUsuario: u.idUsuario,
  firstName: u.firstName,
  lastName: u.lastName,
  username: u.username,
  email: u.email,
  active: u.active,
  roles: userRoles(u),
});
const permOut = (p) => ({
  idPermissions: p.idPermissions,
  role: roleById(p.roleId),
  resource: resourceById(p.resourceId),
  action: p.action,
  possession: 'any',
});
const isAdminUser = (u) => userRoles(u).some((r) => SYSTEM_ROLES.includes(r.nomeRoles));

/* -------------------------------- HTTP / sessão -------------------------------- */

const sessions = new Map(); // token -> idUsuario (em memória: reiniciar o servidor exige novo login)

function envelope(res, req, status, { mensagem, dados, erro } = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(
    JSON.stringify({
      status,
      timestamp: new Date().toISOString(),
      path: req.url,
      metodo: req.method,
      mensagem,
      erro: erro ?? null,
      dados: dados ?? null,
    }),
  );
}
const ok = (res, req, mensagem, dados, status = 200) => envelope(res, req, status, { mensagem, dados });
const fail = (res, req, status, mensagem) => envelope(res, req, status, { mensagem, erro: mensagem });

/** 422 com a lista [{ campo, mensagens }] que o app já sabe ler. */
const invalid = (res, req, problems) =>
  envelope(res, req, 422, {
    mensagem: Object.entries(problems).map(([campo, mensagens]) => ({ campo, mensagens })),
    erro: 'Unprocessable Entity',
  });

function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}

function currentUser(req) {
  const id = sessions.get(cookies(req).Authentication);
  return id ? db.users.find((u) => u.idUsuario === id && u.active) : null;
}
const sessionOut = (u) => ({
  idUsuario: u.idUsuario,
  email: u.email,
  username: u.username,
  roles: userRoles(u).map((r) => r.nomeRoles),
});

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
const searchOf = (url, ...fields) => {
  const s = norm(url.searchParams.get('search') || '').trim();
  return !s || fields.some((f) => norm(f).includes(s));
};

/* -------------------------------- Validações -------------------------------- */

const PASSWORD_RE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!]).*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const len = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const PASSWORD_MSG = 'Senha deve ter 6 a 20 caracteres, com maiúscula, minúscula, número e símbolo (@#$%^&+=!).';

function validateUser(b, { creating }) {
  const p = {};
  if (!len(b.firstName, 1, 100)) p['Primeiro Nome'] = ['Primeiro nome é obrigatório (até 100 caracteres).'];
  if (!len(b.lastName, 1, 100)) p['Último Nome'] = ['Último nome é obrigatório (até 100 caracteres).'];
  if (!len(b.username, 3, 100)) p['Nome'] = ['Nome de usuário deve ter de 3 a 100 caracteres.'];
  if (!len(b.email, 6, 100) || !EMAIL_RE.test(b.email)) p['E-mail'] = ['E-mail inválido.'];
  const hasPassword = typeof b.password === 'string' && b.password.length > 0;
  if (creating || hasPassword) {
    if (!len(b.password, 6, 20) || !PASSWORD_RE.test(b.password)) p['Senha'] = [PASSWORD_MSG];
    if (b.password !== b.confirmPassword) p['Confirme a Senha'] = ['A confirmação não confere com a senha.'];
  }
  if (!Array.isArray(b.roleIds) || b.roleIds.length === 0) p['roleIds'] = ['Informe ao menos um perfil.'];
  else if (!b.roleIds.every((id) => roleById(id))) p['roleIds'] = ['Perfil inexistente.'];
  if (b.active !== undefined && typeof b.active !== 'boolean') p['active'] = ['Valor inválido.'];
  return p;
}

const dupUser = (b, exceptId) => {
  if (db.users.some((u) => u.idUsuario !== exceptId && u.email.toLowerCase() === b.email.trim().toLowerCase()))
    return 'Já existe um usuário com este e-mail.';
  if (db.users.some((u) => u.idUsuario !== exceptId && u.username.toLowerCase() === b.username.trim().toLowerCase()))
    return 'Já existe um usuário com este nome de usuário.';
  return null;
};

/** Garante que sobre ao menos um administrador ativo depois de uma mudança. */
const wouldKeepAdmin = (changedId, nextUser /* null = removido */) =>
  db.users.some((u) => {
    const cand = u.idUsuario === changedId ? nextUser : u;
    return cand && cand.active && isAdminUser(cand);
  });

/* ---------------------------------- Rotas ---------------------------------- */

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/' || pathname === '/docs') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(`Museu Admin - back-end local (${PREFIX})\nLogin: admin@museu.com / Admin@123\n`);
  }
  if (!pathname.startsWith(PREFIX)) return fail(res, req, 404, 'Rota não encontrada.');
  pathname = pathname.slice(PREFIX.length);
  const method = req.method;

  /* ---- Sessão ---- */
  if (pathname === '/credentials/session') {
    if (method === 'POST') {
      const b = await readJson(req);
      if (!b) return fail(res, req, 400, 'JSON inválido.');
      const user = db.users.find((u) => u.email.toLowerCase() === String(b.email || '').trim().toLowerCase());
      if (!user || !checkPassword(b.password, user.passwordHash)) return fail(res, req, 401, 'E-mail ou senha incorretos.');
      if (!user.active) return fail(res, req, 403, 'Usuário inativo.');
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, user.idUsuario);
      res.setHeader('Set-Cookie', [
        `Authentication=${token}; HttpOnly; Path=/; Max-Age=3600; SameSite=Strict`,
        `Refresh=${token}; HttpOnly; Path=/; Max-Age=604800; SameSite=Strict`,
      ]);
      return ok(res, req, 'Login realizado com sucesso.', sessionOut(user));
    }
    if (method === 'PUT') {
      const u = currentUser(req);
      return u ? ok(res, req, 'Sessão renovada.', sessionOut(u)) : fail(res, req, 401, 'Sessão expirada.');
    }
    if (method === 'DELETE') {
      sessions.delete(cookies(req).Authentication);
      res.setHeader('Set-Cookie', ['Authentication=; HttpOnly; Path=/; Max-Age=0', 'Refresh=; HttpOnly; Path=/; Max-Age=0']);
      return ok(res, req, 'Sessão encerrada.');
    }
  }
  if (pathname === '/credentials/session/me' && method === 'GET') {
    const u = currentUser(req);
    return u ? ok(res, req, undefined, sessionOut(u)) : fail(res, req, 401, 'Não autenticado.');
  }

  /* ---- Tudo abaixo exige sessão de administrador ---- */
  const me = currentUser(req);
  if (!me) return fail(res, req, 401, 'Não autenticado.');
  if (!isAdminUser(me)) return fail(res, req, 403, 'Acesso restrito a administradores.');

  const m = pathname.match(/^\/(user|roles|resources|permissions|contacts)(?:\/(\d+))?$/);
  if (!m) return fail(res, req, 404, 'Rota não encontrada.');
  const [, entity, rawId] = m;
  const id = rawId ? Number(rawId) : null;

  const needBody = async () => {
    const b = await readJson(req);
    if (!b || typeof b !== 'object') {
      fail(res, req, 400, 'JSON inválido.');
      return null;
    }
    return b;
  };

  /* ========================= Usuários ========================= */
  if (entity === 'user') {
    if (!id && method === 'GET') {
      const list = db.users.filter((u) =>
        searchOf(url, u.username, u.email, u.firstName, u.lastName, ...userRoles(u).map((r) => r.nomeRoles)),
      );
      return ok(res, req, 'Usuários listados com sucesso.', paginate(list.map(userOut), url));
    }
    if (!id && method === 'POST') {
      const b = await needBody();
      if (!b) return;
      const p = validateUser(b, { creating: true });
      if (Object.keys(p).length) return invalid(res, req, p);
      const dup = dupUser(b, null);
      if (dup) return fail(res, req, 409, dup);
      const u = {
        idUsuario: db.seq.user++,
        firstName: b.firstName.trim(),
        lastName: b.lastName.trim(),
        username: b.username.trim(),
        email: b.email.trim(),
        active: b.active !== false,
        passwordHash: hashPassword(b.password),
        roleIds: [...new Set(b.roleIds)],
      };
      db.users.push(u);
      persist();
      return ok(res, req, 'Usuário cadastrado com sucesso.', userOut(u), 201);
    }
    const target = id && db.users.find((u) => u.idUsuario === id);
    if (id && !target) return fail(res, req, 404, 'Usuário não encontrado.');
    if (id && method === 'GET') return ok(res, req, undefined, userOut(target));
    if (id && method === 'PUT') {
      const b = await needBody();
      if (!b) return;
      const p = validateUser(b, { creating: false });
      if (Object.keys(p).length) return invalid(res, req, p);
      const dup = dupUser(b, id);
      if (dup) return fail(res, req, 409, dup);
      const next = {
        ...target,
        firstName: b.firstName.trim(),
        lastName: b.lastName.trim(),
        username: b.username.trim(),
        email: b.email.trim(),
        active: b.active === undefined ? target.active : b.active,
        roleIds: [...new Set(b.roleIds)],
      };
      if (id === me.idUsuario && (!next.active || !isAdminUser(next)))
        return fail(res, req, 409, 'Você não pode desativar nem remover o perfil administrativo da sua própria conta.');
      if (!wouldKeepAdmin(id, next)) return fail(res, req, 409, 'É preciso manter ao menos um administrador ativo.');
      Object.assign(target, next);
      if (typeof b.password === 'string' && b.password.length > 0) target.passwordHash = hashPassword(b.password);
      persist();
      return ok(res, req, 'Usuário atualizado com sucesso.', userOut(target));
    }
    if (id && method === 'DELETE') {
      if (id === me.idUsuario) return fail(res, req, 409, 'Você não pode excluir a sua própria conta.');
      if (!wouldKeepAdmin(id, null)) return fail(res, req, 409, 'É preciso manter ao menos um administrador ativo.');
      db.users = db.users.filter((u) => u.idUsuario !== id);
      for (const [t, uid] of sessions) if (uid === id) sessions.delete(t);
      persist();
      return ok(res, req, 'Usuário excluído com sucesso.');
    }
  }

  /* ============================ Roles ============================ */
  if (entity === 'roles') {
    if (!id && method === 'GET') {
      const list = db.roles.filter((r) => searchOf(url, r.nomeRoles));
      return ok(res, req, 'Roles listadas com sucesso.', paginate(list, url));
    }
    if (!id && method === 'POST') {
      const b = await needBody();
      if (!b) return;
      if (!len(b.nomeRoles, 3, 100)) return invalid(res, req, { Nome: ['O nome da role deve ter de 3 a 100 caracteres.'] });
      if (db.roles.some((r) => norm(r.nomeRoles) === norm(b.nomeRoles.trim()))) return fail(res, req, 409, 'Já existe uma role com este nome.');
      const r = { idRoles: db.seq.role++, nomeRoles: b.nomeRoles.trim() };
      db.roles.push(r);
      persist();
      return ok(res, req, 'Role cadastrada com sucesso.', r, 201);
    }
    const target = id && roleById(id);
    if (id && !target) return fail(res, req, 404, 'Role não encontrada.');
    if (id && method === 'GET') return ok(res, req, undefined, target);
    if (id && method === 'PUT') {
      const b = await needBody();
      if (!b) return;
      if (!len(b.nomeRoles, 3, 100)) return invalid(res, req, { Nome: ['O nome da role deve ter de 3 a 100 caracteres.'] });
      if (SYSTEM_ROLES.includes(target.nomeRoles) && b.nomeRoles.trim() !== target.nomeRoles)
        return fail(res, req, 409, 'Roles administrativas do sistema não podem ser renomeadas.');
      if (db.roles.some((r) => r.idRoles !== id && norm(r.nomeRoles) === norm(b.nomeRoles.trim())))
        return fail(res, req, 409, 'Já existe uma role com este nome.');
      target.nomeRoles = b.nomeRoles.trim();
      persist();
      return ok(res, req, 'Role atualizada com sucesso.', target);
    }
    if (id && method === 'DELETE') {
      if (SYSTEM_ROLES.includes(target.nomeRoles)) return fail(res, req, 409, 'Roles administrativas do sistema não podem ser excluídas.');
      const inUse = db.users.filter((u) => u.roleIds.includes(id)).length;
      if (inUse > 0) return fail(res, req, 409, `Esta role está atribuída a ${inUse} usuário(s). Remova-a deles antes de excluir.`);
      db.roles = db.roles.filter((r) => r.idRoles !== id);
      db.permissions = db.permissions.filter((x) => x.roleId !== id);
      persist();
      return ok(res, req, 'Role excluída com sucesso.');
    }
  }

  /* ========================== Recursos ========================== */
  if (entity === 'resources') {
    if (!id && method === 'GET') {
      const list = db.resources.filter((r) => searchOf(url, r.nomeResources));
      return ok(res, req, 'Recursos listados com sucesso.', paginate(list, url));
    }
    if (!id && method === 'POST') {
      const b = await needBody();
      if (!b) return;
      if (!len(b.nomeResources, 3, 100)) return invalid(res, req, { Nome: ['O nome do recurso deve ter de 3 a 100 caracteres.'] });
      if (db.resources.some((r) => norm(r.nomeResources) === norm(b.nomeResources.trim()))) return fail(res, req, 409, 'Já existe um recurso com este nome.');
      const r = { idResources: db.seq.resource++, nomeResources: b.nomeResources.trim() };
      db.resources.push(r);
      persist();
      return ok(res, req, 'Recurso cadastrado com sucesso.', r, 201);
    }
    const target = id && resourceById(id);
    if (id && !target) return fail(res, req, 404, 'Recurso não encontrado.');
    if (id && method === 'GET') return ok(res, req, undefined, target);
    if (id && method === 'PUT') {
      const b = await needBody();
      if (!b) return;
      if (!len(b.nomeResources, 3, 100)) return invalid(res, req, { Nome: ['O nome do recurso deve ter de 3 a 100 caracteres.'] });
      if (db.resources.some((r) => r.idResources !== id && norm(r.nomeResources) === norm(b.nomeResources.trim())))
        return fail(res, req, 409, 'Já existe um recurso com este nome.');
      target.nomeResources = b.nomeResources.trim();
      persist();
      return ok(res, req, 'Recurso atualizado com sucesso.', target);
    }
    if (id && method === 'DELETE') {
      const removed = db.permissions.filter((x) => x.resourceId === id).length;
      db.resources = db.resources.filter((r) => r.idResources !== id);
      db.permissions = db.permissions.filter((x) => x.resourceId !== id);
      persist();
      return ok(res, req, removed ? `Recurso excluído com sucesso (${removed} permissão(ões) removida(s)).` : 'Recurso excluído com sucesso.');
    }
  }

  /* ========================= Permissões ========================= */
  if (entity === 'permissions') {
    const validatePerm = (b) => {
      const p = {};
      if (!roleById(b.role?.idRoles)) p['role'] = ['Role inexistente.'];
      if (!resourceById(b.resource?.idResources)) p['resource'] = ['Recurso inexistente.'];
      if (!['create', 'read', 'update', 'delete'].includes(b.action)) p['Ação'] = ['Ação inválida.'];
      return p;
    };
    const dupPerm = (b, exceptId) =>
      db.permissions.some(
        (x) => x.idPermissions !== exceptId && x.roleId === b.role.idRoles && x.resourceId === b.resource.idResources && x.action === b.action,
      );

    if (!id && method === 'GET') {
      const list = db.permissions
        .map(permOut)
        .filter((p) => searchOf(url, p.role.nomeRoles, p.resource.nomeResources, p.action));
      return ok(res, req, 'Permissões listadas com sucesso.', paginate(list, url));
    }
    if (!id && method === 'POST') {
      const b = await needBody();
      if (!b) return;
      const p = validatePerm(b);
      if (Object.keys(p).length) return invalid(res, req, p);
      if (dupPerm(b, null)) return fail(res, req, 409, 'Esta permissão já existe.');
      const perm = { idPermissions: db.seq.perm++, roleId: b.role.idRoles, resourceId: b.resource.idResources, action: b.action };
      db.permissions.push(perm);
      persist();
      return ok(res, req, 'Permissão cadastrada com sucesso.', permOut(perm), 201);
    }
    const target = id && db.permissions.find((x) => x.idPermissions === id);
    if (id && !target) return fail(res, req, 404, 'Permissão não encontrada.');
    if (id && method === 'GET') return ok(res, req, undefined, permOut(target));
    if (id && method === 'PUT') {
      const b = await needBody();
      if (!b) return;
      const p = validatePerm(b);
      if (Object.keys(p).length) return invalid(res, req, p);
      if (dupPerm(b, id)) return fail(res, req, 409, 'Esta permissão já existe.');
      Object.assign(target, { roleId: b.role.idRoles, resourceId: b.resource.idResources, action: b.action });
      persist();
      return ok(res, req, 'Permissão atualizada com sucesso.', permOut(target));
    }
    if (id && method === 'DELETE') {
      db.permissions = db.permissions.filter((x) => x.idPermissions !== id);
      persist();
      return ok(res, req, 'Permissão excluída com sucesso.');
    }
  }

  /* ========================== Contatos ========================== */
  if (entity === 'contacts') {
    if (!id && method === 'GET') {
      const list = db.contacts.filter((c) => searchOf(url, c.firstName, c.lastName, c.email, c.message));
      return ok(res, req, 'Contatos listados com sucesso.', paginate(list, url));
    }
    if (id && method === 'DELETE') {
      if (!db.contacts.some((c) => c.idContact === id)) return fail(res, req, 404, 'Contato não encontrado.');
      db.contacts = db.contacts.filter((c) => c.idContact !== id);
      persist();
      return ok(res, req, 'Contato excluído com sucesso.');
    }
  }

  return fail(res, req, 405, 'Método não permitido para esta rota.');
}

http
  .createServer((req, res) => {
    res.on('finish', () => console.log(`${req.method} ${req.url} -> ${res.statusCode}`));
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) fail(res, req, 500, 'Erro interno do servidor local.');
    });
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`Back local rodando em http://0.0.0.0:${PORT}${PREFIX}`);
    console.log(`Dados em: ${DATA_FILE}`);
    console.log('Login: admin@museu.com / Admin@123');
  });
