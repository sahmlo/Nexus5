/* Nova Corrente — lógica do app
   Tudo roda no navegador: nenhum servidor ou API é necessário.
   Os dados ficam no localStorage e começam com um exemplo de demonstração. */

// ===== 1. Configuração e atalhos =====
const DEMO = { user: 'admin', pass: 'admin123' };
const $ = (sel) => document.querySelector(sel);
const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
const uid = () => Math.random().toString(36).slice(2, 9);
const daysAgo = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const br = (iso) => iso.split('-').reverse().join('/');

// ===== 2. Dados (salvos no navegador) =====
let db = JSON.parse(localStorage.getItem('nc_data') || 'null') || seed();
const save = () => localStorage.setItem('nc_data', JSON.stringify(db));

// Cria os dados de exemplo (consumo das últimas 12 semanas, com leve alta)
function seed() {
  const items = [
    ['Cabo CAT6', 'm', 7, 400, 520], ['Conector RJ45', 'un', 5, 300, 180],
    ['Fibra óptica', 'm', 14, 800, 2100], ['Disjuntor 20A', 'un', 10, 40, 35],
    ['Parafuso M8', 'un', 3, 500, 1800], ['Fita isolante', 'un', 4, 60, 25],
  ].map(([name, unit, leadTime, safetyStock, stock]) => ({ id: uid(), name, unit, leadTime, safetyStock, stock }));
  const services = ['Instalação', 'Manutenção', 'Expansão de rede'].map((name) => ({ id: uid(), name }));

  let r = 7; // gerador pseudoaleatório fixo, para o exemplo ser sempre igual
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const consumption = [];
  items.forEach((it) => services.forEach((s, j) => {
    for (let w = 11; w >= 0; w--) {
      const qty = (it.safetyStock / 6) * (0.6 + j * 0.3) * (1 + (11 - w) * 0.03) * (0.8 + rnd() * 0.4);
      consumption.push({ id: uid(), itemId: it.id, serviceId: s.id, date: daysAgo(w * 7 + j), qty: Math.round(qty) });
    }
  }));
  const losses = [
    { id: uid(), itemId: items[0].id, qty: 25, reason: 'Corte incorreto', date: daysAgo(5) },
    { id: uid(), itemId: items[3].id, qty: 3, reason: 'Avaria no transporte', date: daysAgo(12) },
  ];
  return { items, services, consumption, losses };
}

const itemName = (id) => db.items.find((i) => i.id === id)?.name || 'Item removido';
const serviceName = (id) => db.services.find((s) => s.id === id)?.name || 'Serviço removido';

// ===== 3. Previsão e recomendação (mesma ideia dos endpoints da API) =====
// Soma o consumo de um item por semana (12 semanas, a mais antiga primeiro)
function weekly(itemId) {
  const w = Array(12).fill(0);
  db.consumption.filter((c) => c.itemId === itemId).forEach((c) => {
    const k = 11 - Math.floor((Date.now() - new Date(c.date)) / 6048e5);
    if (k >= 0 && k < 12) w[k] += c.qty;
  });
  return w;
}

// Tendência por regressão linear simples + previsão das próximas 4 semanas
function forecast(itemId) {
  const y = weekly(itemId), n = y.length;
  const mx = (n - 1) / 2, my = y.reduce((a, b) => a + b) / n;
  let sxy = 0, sxx = 0;
  y.forEach((v, x) => { sxy += (x - mx) * (v - my); sxx += (x - mx) ** 2; });
  const slope = sxy / sxx, base = my - slope * mx;
  const next = [0, 1, 2, 3].map((i) => Math.max(0, base + slope * (n + i)));
  const daily = Math.max(y.slice(-4).reduce((a, b) => a + b) / 28, 0.01); // consumo diário recente
  return { y, next, slope, daily };
}

// Semáforo de estoque: VERDE, AMARELO ou VERMELHO + quanto comprar
function recommend(item, stock = item.stock) {
  const f = forecast(item.id);
  const needed = f.daily * item.leadTime + item.safetyStock; // consumo até a reposição + segurança
  const level = stock <= item.safetyStock ? 'VERMELHO' : stock < needed ? 'AMARELO' : 'VERDE';
  const buy = Math.max(0, Math.ceil(f.daily * (item.leadTime + 30) + item.safetyStock - stock));
  const cover = Math.floor(stock / f.daily);
  const text = {
    VERDE: 'Estoque saudável. Nenhuma compra necessária agora.',
    AMARELO: `Estoque abaixo do ponto de reposição. Compre cerca de ${fmt(buy)} ${item.unit}.`,
    VERMELHO: `Risco de ruptura! Compre ${fmt(buy)} ${item.unit} com urgência.`
  }[level];
  return { level, buy, cover, text, ...f };
}

// ===== 4. Pedaços de interface reutilizáveis =====
const badge = (level) => `<span class="badge ${level}">${level[0] + level.slice(1).toLowerCase()}</span>`;
const empty = (msg) => `<div class="empty">${msg}</div>`;
const table = (heads, rows) => rows.length
  ? `<div class="table-wrap"><table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
  : empty('Nada por aqui ainda.');
const options = (list, sel) => list.map((o) => `<option value="${o.id}" ${o.id === sel ? 'selected' : ''}>${o.name}</option>`).join('');
const rowBtns = (type, id) => `<button class="btn small" data-edit="${type}:${id}">Editar</button><button class="btn small danger" data-del="${type}:${id}">Excluir</button>`;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

// Barras horizontais: lista de [rótulo, valor]
function bars(list) {
  const max = Math.max(...list.map((l) => l[1]), 1);
  return `<div class="bars">${list.map(([n, v]) => `<div class="bar"><span>${n}<b>${fmt(v)}</b></span><i style="width:${(v / max) * 100}%"></i></div>`).join('')}</div>`;
}

// Gráfico de linha: histórico (sólido) + previsão (tracejado)
function lineChart(y, next) {
  const all = [...y, ...next], max = Math.max(...all, 1), W = 600, H = 200, step = W / (all.length - 1);
  const pt = (v, i) => `${(i * step).toFixed(1)},${(H - 20 - (v / max) * (H - 40)).toFixed(1)}`;
  const hist = y.map(pt).join(' ');
  const pred = [y[y.length - 1], ...next].map((v, i) => pt(v, y.length - 1 + i)).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Consumo semanal e previsão">
    <line class="axis" x1="0" y1="${H - 20}" x2="${W}" y2="${H - 20}"/>
    <polyline points="${hist}" fill="none" stroke="#3b82f6" stroke-width="3"/>
    <polyline points="${pred}" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 5"/>
    <text x="0" y="${H - 4}">12 semanas atrás</text><text x="${W - 90}" y="${H - 4}">próximas 4 semanas</text></svg>`;
}

// Janela de formulário genérica: fields = [{k, label, type, opts}]
function openForm(title, fields, values, onSave) {
  const f = $('#dlgForm');
  f.innerHTML = `<h3>${title}</h3>${fields.map((x) => `<label>${x.label}${x.type === 'select' ? `<select name="${x.k}" required>${x.opts}</select>`
    : `<input name="${x.k}" type="${x.type || 'text'}" value="${values[x.k] ?? ''}" ${x.type === 'number' ? 'min="0"' : ''} required>`}</label>`).join('')}
    <div class="actions"><button class="btn" value="cancel" formnovalidate>Cancelar</button><button class="btn primary" value="ok">Salvar</button></div>`;
  $('#dlg').showModal();
  f.onsubmit = (e) => {
    if (e.submitter?.value !== 'ok') return;
    const data = Object.fromEntries(new FormData(f));
    fields.forEach((x) => { if (x.type === 'number') data[x.k] = Number(data[x.k]); });
    onSave(data); save(); render();
  };
}

// ===== 5. Páginas =====
const pages = {
  // --- Visão geral ---
  dashboard() {
    const recs = db.items.map((i) => ({ i, r: recommend(i) }));
    const alerts = recs.filter((x) => x.r.level !== 'VERDE');
    const byService = db.services.map((s) => [s.name, db.consumption.filter((c) => c.serviceId === s.id).reduce((a, c) => a + c.qty, 0)]);
    return `
      <div class="grid">
        <div class="card kpi"><span class="muted">Itens cadastrados</span><b>${db.items.length}</b></div>
        <div class="card kpi"><span class="muted">Serviços</span><b>${db.services.length}</b></div>
        <div class="card kpi"><span class="muted">Unidades perdidas</span><b>${fmt(db.losses.reduce((a, l) => a + l.qty, 0))}</b></div>
        <div class="card kpi"><span class="muted">Itens em alerta</span><b style="color:var(--${alerts.length ? 'warn' : 'ok'})">${alerts.length}</b></div>
      </div>
      <div class="grid wide">
        <div class="card"><h3>Itens que precisam de atenção</h3>${alerts.length
        ? table(['Item', 'Situação', 'Cobertura', 'Recomendação'], alerts.map(({ i, r }) => [i.name, badge(r.level), `${r.cover} dias`, r.text]))
        : empty('Tudo certo com o estoque.')}</div>
        <div class="card"><h3>Consumo por serviço (12 semanas)</h3>${bars(byService)}</div>
      </div>
      <div class="card"><h3>Últimas perdas</h3>${table(['Data', 'Item', 'Qtd.', 'Motivo'],
          [...db.losses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((l) => [br(l.date), itemName(l.itemId), l.qty, l.reason]))}</div>`;
  },

  // --- Cadastro de itens ---
  items() {
    return `<div class="card"><div class="row"><h3>Itens em estoque</h3><button class="btn primary" data-new="item">Novo item</button></div>
      <label>Buscar <input id="search" placeholder="Digite o nome do item"></label><div id="itemsTable">${itemsTable('')}</div></div>`;
  },

  // --- Cadastro de serviços ---
  services() {
    return `<div class="card"><div class="row"><h3>Serviços</h3><button class="btn primary" data-new="service">Novo serviço</button></div>
      ${table(['Serviço', 'Consumos registrados', ''], db.services.map((s) => [s.name, db.consumption.filter((c) => c.serviceId === s.id).length, rowBtns('service', s.id)]))}</div>`;
  },

  // --- Perdas, com filtro por item ---
  losses(filter = '') {
    const list = db.losses.filter((l) => !filter || l.itemId === filter).sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="card"><div class="row"><label>Filtrar por item<select id="lossFilter"><option value="">Todos</option>${options(db.items, filter)}</select></label>
      <button class="btn primary" data-new="loss">Registrar perda</button></div>
      <p class="muted">Total no filtro: <b>${fmt(list.reduce((a, l) => a + l.qty, 0))}</b> unidades</p>
      ${table(['Data', 'Item', 'Qtd.', 'Motivo', ''], list.map((l) => [br(l.date), itemName(l.itemId), l.qty, l.reason, rowBtns('loss', l.id)]))}</div>`;
  },

  // --- Consumo por serviço (equivale ao gráfico da API) ---
  consumption(itemId = db.items[0]?.id) {
    const list = db.services.map((s) => [s.name, db.consumption.filter((c) => c.itemId === itemId && c.serviceId === s.id).reduce((a, c) => a + c.qty, 0)]);
    const recent = db.consumption.filter((c) => c.itemId === itemId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    return `<div class="card"><div class="row"><label>Item analisado<select id="consItem">${options(db.items, itemId)}</select></label>
      <button class="btn primary" data-new="consumption">Registrar consumo</button></div></div>
      <div class="grid wide"><div class="card"><h3>Consumo por serviço</h3>${bars(list)}</div>
      <div class="card"><h3>Registros recentes</h3>${table(['Data', 'Serviço', 'Qtd.'], recent.map((c) => [br(c.date), serviceName(c.serviceId), fmt(c.qty)]))}</div></div>`;
  },

  // --- Projeção de demanda e recomendação de compra ---
  projection(itemId = db.items[0]?.id, stockInput) {
    const item = db.items.find((i) => i.id === itemId);
    if (!item) return `<div class="card">${empty('Cadastre um item para ver a projeção.')}</div>`;
    const stock = stockInput ?? item.stock, r = recommend(item, stock);
    const next30 = r.next.reduce((a, b) => a + b);
    return `<div class="card row"><label>Item<select id="projItem">${options(db.items, itemId)}</select></label>
      <label>Estoque atual (simule outro valor)<input id="projStock" type="number" min="0" value="${stock}"></label></div>
      <div class="grid">
        <div class="card kpi"><span class="muted">Situação</span><b>${badge(r.level)}</b></div>
        <div class="card kpi"><span class="muted">Demanda prevista (4 semanas)</span><b>${fmt(next30)} ${item.unit}</b></div>
        <div class="card kpi"><span class="muted">Tendência</span><b>${r.slope > 1 ? 'Alta' : r.slope < -1 ? 'Queda' : 'Estável'}</b></div>
        <div class="card kpi"><span class="muted">Cobertura do estoque</span><b>${r.cover} dias</b></div>
      </div>
      <div class="card"><h3>Consumo semanal e previsão</h3>${lineChart(r.y, r.next)}<p><b>Recomendação:</b> ${r.text}</p></div>`;
  },

  // --- Assistente (respostas geradas localmente, sem IA externa) ---
  assistant() {
    const tips = ['Quais itens estão em alerta?', 'Resumo das perdas', 'Como usar o sistema?'];
    return `<div class="card"><h3>Assistente virtual</h3><div class="chips">${tips.map((t) => `<button class="btn small" data-ask="${t}">${t}</button>`).join('')}</div>
      <div id="chat" class="chat"><div class="msg">Olá! Pergunte sobre estoque, perdas ou previsão de um item.</div></div>
      <form id="chatForm" class="row"><label style="flex:1">Mensagem<input id="chatInput" autocomplete="off" required></label><button class="btn primary">Enviar</button></form></div>`;
  },

  // --- Configurações e dados ---
  settings() {
    return `<div class="card"><h3>Seus dados</h3><p class="muted">Tudo fica salvo apenas neste navegador.</p><br>
      <div class="actions" style="justify-content:flex-start;flex-wrap:wrap">
      <button class="btn" data-act="csv">Exportar itens (CSV)</button>
      <button class="btn" data-act="json">Exportar tudo (JSON)</button>
      <button class="btn" data-act="reset">Restaurar dados de exemplo</button>
      <button class="btn danger" data-act="clear">Apagar tudo</button></div></div>`;
  },
};

// Tabela de itens (usada também pela busca)
function itemsTable(q) {
  const list = db.items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));
  return table(['Item', 'Unid.', 'Estoque', 'Entrega (dias)', 'Segurança', 'Situação', ''],
    list.map((i) => [i.name, i.unit, fmt(i.stock), i.leadTime, fmt(i.safetyStock), badge(recommend(i).level), rowBtns('item', i.id)]));
}

const titles = {
  dashboard: 'Visão geral', items: 'Itens', services: 'Serviços', losses: 'Perdas',
  consumption: 'Consumo', projection: 'Projeção de demanda', assistant: 'Assistente', settings: 'Configurações'
};
let current = 'dashboard';

// ===== 6. Formulários de cada cadastro =====
const forms = {
  item: () => ['Item', [{ k: 'name', label: 'Nome' }, { k: 'unit', label: 'Unidade (un, m, kg…)' },
  { k: 'stock', label: 'Estoque atual', type: 'number' }, { k: 'leadTime', label: 'Prazo de entrega (dias)', type: 'number' },
  { k: 'safetyStock', label: 'Estoque de segurança', type: 'number' }], db.items],
  service: () => ['Serviço', [{ k: 'name', label: 'Nome do serviço' }], db.services],
  loss: () => ['Perda', [{ k: 'itemId', label: 'Item', type: 'select', opts: options(db.items) }, { k: 'qty', label: 'Quantidade', type: 'number' },
  { k: 'reason', label: 'Motivo' }, { k: 'date', label: 'Data', type: 'date' }], db.losses],
  consumption: () => ['Consumo', [{ k: 'itemId', label: 'Item', type: 'select', opts: options(db.items) },
  { k: 'serviceId', label: 'Serviço', type: 'select', opts: options(db.services) }, { k: 'qty', label: 'Quantidade', type: 'number' },
  { k: 'date', label: 'Data', type: 'date' }], db.consumption],
};
const listKey = { item: 'items', service: 'services', loss: 'losses', consumption: 'consumption' };

// Abre o formulário para criar (id vazio) ou editar um registro
function edit(type, id) {
  if (['loss', 'consumption'].includes(type) && (!db.items.length || (type === 'consumption' && !db.services.length))) return toast('Cadastre itens e serviços primeiro.');
  const [name, fields, list] = forms[type]();
  const rec = list.find((r) => r.id === id) || (type === 'loss' || type === 'consumption' ? { date: daysAgo(0) } : {});
  openForm(`${id ? 'Editar' : 'Novo(a)'} ${name.toLowerCase()}`, fields, rec, (data) => {
    if (id) Object.assign(rec, data); else list.push({ id: uid(), ...data });
    toast('Salvo com sucesso!');
  });
}

// ===== 7. Assistente: responde com base nos dados atuais =====
function answer(q) {
  const t = q.toLowerCase();
  const named = db.items.find((i) => t.includes(i.name.toLowerCase()));
  if (named) { const r = recommend(named); return `${named.name}: estoque ${fmt(named.stock)} ${named.unit}, situação ${r.level.toLowerCase()}, cobertura de ${r.cover} dias.\n${r.text}`; }
  if (/alerta|estoque|risco|comprar/.test(t)) {
    const a = db.items.map((i) => ({ i, r: recommend(i) })).filter((x) => x.r.level !== 'VERDE');
    return a.length ? `${a.length} item(ns) pedem atenção:\n` + a.map((x) => `• ${x.i.name}: ${x.r.level.toLowerCase()} — comprar ${fmt(x.r.buy)} ${x.i.unit}`).join('\n') : 'Nenhum item em alerta. Bom trabalho!';
  }
  if (/perda|desperd/.test(t)) {
    const total = db.losses.reduce((a, l) => a + l.qty, 0);
    return `Foram ${db.losses.length} registros de perda, somando ${fmt(total)} unidades. Veja detalhes em Perdas.`;
  }
  if (/como|ajuda|usar/.test(t)) return 'Cadastre itens e serviços, registre consumos e perdas e acompanhe tudo em Projeção. Você também pode citar o nome de um item aqui.';
  return 'Não entendi. Tente perguntar sobre alertas, perdas ou cite o nome de um item.';
}

function ask(q) {
  const chat = $('#chat');
  chat.insertAdjacentHTML('beforeend', `<div class="msg me"></div><div class="msg"></div>`);
  const [me, bot] = [...chat.querySelectorAll('.msg')].slice(-2);
  me.textContent = q; bot.textContent = answer(q); // textContent evita injetar HTML
  chat.scrollTop = chat.scrollHeight;
}

// ===== 8. Ações de dados =====
function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
}

const actions = {
  csv: () => download('itens.csv', 'Item;Unidade;Estoque;Prazo;Seguranca\n' + db.items.map((i) => [i.name, i.unit, i.stock, i.leadTime, i.safetyStock].join(';')).join('\n'), 'text/csv'),
  json: () => download('nova-corrente.json', JSON.stringify(db, null, 2), 'application/json'),
  reset: () => { if (confirm('Voltar para os dados de exemplo?')) { db = seed(); save(); render(); toast('Dados de exemplo restaurados.'); } },
  clear: () => { if (confirm('Apagar todos os dados? Isso não pode ser desfeito.')) { db = { items: [], services: [], consumption: [], losses: [] }; save(); render(); toast('Dados apagados.'); } },
};

// ===== 9. Navegação e eventos =====
function render(page = current, ...args) {
  current = page;
  $('#title').textContent = titles[page];
  $('#content').innerHTML = pages[page](...args);
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
  $('#sidebar').classList.remove('open');
}

$('#nav').innerHTML = Object.keys(titles).map((p) => `<button data-page="${p}">${titles[p]}</button>`).join('');

// Um único ouvinte de cliques cuida de todos os botões da página
document.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset;
  if (!d) return;
  if (d.page) render(d.page);
  if (d.new) edit(d.new);
  if (d.edit) edit(...d.edit.split(':'));
  if (d.del && confirm('Excluir este registro?')) {
    const [type, id] = d.del.split(':');
    db[listKey[type]] = db[listKey[type]].filter((r) => r.id !== id);
    save(); render(); toast('Registro excluído.');
  }
  if (d.ask) ask(d.ask);
  if (d.act) actions[d.act]();
});

// Campos que atualizam a página ao mudar
document.addEventListener('change', (e) => {
  if (e.target.id === 'lossFilter') render('losses', e.target.value);
  if (e.target.id === 'consItem') render('consumption', e.target.value);
  if (e.target.id === 'projItem') render('projection', e.target.value);
  if (e.target.id === 'projStock') render('projection', $('#projItem').value, Number(e.target.value));
});
document.addEventListener('input', (e) => { if (e.target.id === 'search') $('#itemsTable').innerHTML = itemsTable(e.target.value); });
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'chatForm') return;
  e.preventDefault(); ask($('#chatInput').value); e.target.reset();
});

// ===== 10. Login, tema e início =====
function enter() {
  sessionStorage.setItem('nc_logged', '1');
  $('#login').hidden = true; $('#app').hidden = false; render('dashboard');
}

$('#loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const ok = $('#user').value.trim() === DEMO.user && $('#pass').value === DEMO.pass;
  $('#loginError').hidden = ok;
  if (ok) enter(); else $('#pass').select();
});
$('#fillDemo').addEventListener('click', () => { $('#user').value = DEMO.user; $('#pass').value = DEMO.pass; enter(); });
$('#logoutBtn').addEventListener('click', () => { sessionStorage.removeItem('nc_logged'); location.reload(); });
$('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

$('#themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next; localStorage.setItem('nc_theme', next);
});
document.documentElement.dataset.theme = localStorage.getItem('nc_theme') || 'dark';

if (sessionStorage.getItem('nc_logged')) enter(); // mantém a sessão ao recarregar