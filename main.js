const photoshop = require('photoshop');
const { app, core, constants } = photoshop;

const VERSION = '0.5.2-cor-select-visivel';
const DOBRA_CM = 2.5;
const LAYER_NAME = {
  Nome: 'PROALBUNS_TEXTO_NOME_CAPA',
  Frase: 'PROALBUNS_TEXTO_FRASE_CAPA',
  Lombada: 'PROALBUNS_TEXTO_LOMBADA_90G'
};

const DEFAULTS = {
  Nome: { size: 120, x: 0, y: 0, hex: '#FFFFFF' },
  Frase: { size: 42, x: 0, y: 0, hex: '#FFFFFF' },
  Lombada: { size: 34, x: 0, y: 0, hex: '#FFFFFF' }
};

const FORMATOS = [
  { id: '15x15', label: '15x15', capaW: 15.5, capaH: 15.5, bitolaH: 20.3 },
  { id: '15x21v', label: '15x21 vertical', capaW: 15.5, capaH: 21.5, bitolaH: 25.4 },
  { id: '15x21h', label: '15x21 horizontal', capaW: 20.5, capaH: 15.5, bitolaH: 20.3 },
  { id: '20x20', label: '20x20', capaW: 20.5, capaH: 20.5, bitolaH: 25.4 },
  { id: '20x25v', label: '20x25 vertical', capaW: 20.5, capaH: 25.5, bitolaH: 30.5 },
  { id: '20x25h', label: '20x25 horizontal', capaW: 25.5, capaH: 20.5, bitolaH: 25.4 },
  { id: '20x30v', label: '20x30 vertical', capaW: 20.5, capaH: 30.5, bitolaH: 35.0 },
  { id: '20x30h', label: '20x30 horizontal', capaW: 30.5, capaH: 20.5, bitolaH: 25.4 },
  { id: '25x25', label: '25x25', capaW: 25.5, capaH: 25.5, bitolaH: 30.5 },
  { id: '25x30v', label: '25x30 vertical', capaW: 25.5, capaH: 30.5, bitolaH: 35.0 },
  { id: '25x30h', label: '25x30 horizontal', capaW: 30.5, capaH: 25.5, bitolaH: 30.5 },
  { id: '30x30', label: '30x30', capaW: 30.5, capaH: 30.5, bitolaH: 35.0 },
  { id: '30x35h', label: '30x35 horizontal', capaW: 35.5, capaH: 30.5, bitolaH: 35.0 },
  { id: '30x40h', label: '30x40 horizontal', capaW: 40.5, capaH: 30.5, bitolaH: 35.0 }
];

function $(id) { return document.getElementById(id); }
function num(v, fallback = 0) { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : fallback; }
function fmt(v, casas = 2) { return Number(v).toFixed(casas).replace('.', ','); }
function cmToPx(cm, ppi) { return Math.round((cm / 2.54) * ppi); }
function pxToCm(px, ppi) { return (px / ppi) * 2.54; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function wait(ms = 40) { return new Promise(resolve => setTimeout(resolve, ms)); }
function setBoot(msg) { if ($('bootStatus')) $('bootStatus').textContent = msg; }
function setResultado(msg) { if ($('resultado')) $('resultado').textContent = msg; }
function setDiagnostico(msg) { if ($('diagnostico')) $('diagnostico').textContent = msg; }
function roles() { return ['Nome','Frase','Lombada']; }
function roleLabel(role) { return role === 'Nome' ? 'nome' : role === 'Frase' ? 'frase' : 'lombada'; }

function setupScrollFix() {
  const appEl = document.querySelector('.app');
  if (!appEl || appEl.dataset.scrollFix === '1') return;
  appEl.dataset.scrollFix = '1';

  const scrollByAmount = (amount) => {
    appEl.scrollTop += amount;
  };

  document.addEventListener('wheel', (ev) => {
    scrollByAmount(ev.deltaY || 0);
    ev.preventDefault();
  }, { passive: false });

  let touchY = null;
  document.addEventListener('touchstart', (ev) => {
    if (ev.touches && ev.touches[0]) touchY = ev.touches[0].clientY;
  }, { passive: false });
  document.addEventListener('touchmove', (ev) => {
    if (touchY === null || !(ev.touches && ev.touches[0])) return;
    const y = ev.touches[0].clientY;
    scrollByAmount(touchY - y);
    touchY = y;
    ev.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', () => { touchY = null; });

  const down = $('btnScrollDown');
  const top = $('btnScrollTop');
  if (down) down.onclick = () => scrollByAmount(360);
  if (top) top.onclick = () => {
    appEl.scrollTop = 0;
  };
}

function roundComprimento(cm) {
  const inteiro = Math.ceil(cm - 0.00001);
  const resto = inteiro % 10;
  if (resto === 0 || resto === 1 || resto === 5) return inteiro;
  if (resto >= 2 && resto <= 4) return inteiro + (5 - resto);
  return inteiro + (10 - resto);
}

function getFormato() {
  return FORMATOS.find(f => f.id === $('formato').value) || FORMATOS[0];
}

function getCalc() {
  const linha = $('linha').value;
  const laminas = Math.max(1, num($('laminas').value, 10));
  const formato = getFormato();
  const lombada = linha === 'slim' ? laminas * 0.08 : laminas * 0.10;
  const larguraBruta = DOBRA_CM + formato.capaW + lombada + formato.capaW + DOBRA_CM;
  const larguraFinal = roundComprimento(larguraBruta);
  const extraX = Math.max(0, larguraFinal - larguraBruta) / 2;
  const versoInicio = extraX + DOBRA_CM;
  const lombadaInicio = versoInicio + formato.capaW;
  const lombadaFim = lombadaInicio + lombada;
  const frenteInicio = lombadaFim;
  const frenteFim = frenteInicio + formato.capaW;
  const versoFim = lombadaInicio;
  const guiaSuperior = (formato.bitolaH - formato.capaH) / 2;
  const areaCentroY = guiaSuperior + formato.capaH / 2;
  const ladoFrente = $('ladoFrente').value;
  const frenteCentroX = ladoFrente === 'esquerda'
    ? (versoInicio + versoFim) / 2
    : (frenteInicio + frenteFim) / 2;
  let baseY = areaCentroY;
  if ($('posicaoBase').value === 'superior') baseY = guiaSuperior + formato.capaH * 0.32;
  if ($('posicaoBase').value === 'inferior') baseY = guiaSuperior + formato.capaH * 0.68;
  return { linha, laminas, formato, lombada, larguraBruta, larguraFinal, bitolaH: formato.bitolaH, guiaSuperior, areaCentroY, frenteCentroX, baseY, frenteInicio, frenteFim, versoInicio, versoFim, lombadaInicio, lombadaFim, ladoFrente };
}

function makeColorFromHex(hex) {
  const clean = String(hex || '#FFFFFF').trim().replace('#', '');
  const ok = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : 'FFFFFF';
  const color = new app.SolidColor();
  color.rgb.red = parseInt(ok.slice(0, 2), 16);
  color.rgb.green = parseInt(ok.slice(2, 4), 16);
  color.rgb.blue = parseInt(ok.slice(4, 6), 16);
  return color;
}

function normHex(hex, fallback = '#FFFFFF') {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return '#' + clean.toUpperCase();
}
function hexToRgb(hex) {
  const h = normHex(hex).slice(1);
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}
function rgbToHex(r,g,b) {
  const c = v => clamp(Math.round(v),0,255).toString(16).padStart(2,'0').toUpperCase();
  return `#${c(r)}${c(g)}${c(b)}`;
}

function rgbToHsv(r, g, b) {
  r = clamp(r,0,255) / 255; g = clamp(g,0,255) / 255; b = clamp(b,0,255) / 255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}
function hsvToRgb(h, s, v) {
  h = ((Number(h) % 360) + 360) % 360;
  s = clamp(Number(s),0,1); v = clamp(Number(v),0,1);
  const c = v * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = v - c;
  let r=0,g=0,b=0;
  if (h < 60) { r=c; g=x; b=0; }
  else if (h < 120) { r=x; g=c; b=0; }
  else if (h < 180) { r=0; g=c; b=x; }
  else if (h < 240) { r=0; g=x; b=c; }
  else if (h < 300) { r=x; g=0; b=c; }
  else { r=c; g=0; b=x; }
  return { r: Math.round((r+m)*255), g: Math.round((g+m)*255), b: Math.round((b+m)*255) };
}
const hsvState = { Nome: { h: 0, s: 0, v: 1 }, Frase: { h: 0, s: 0, v: 1 }, Lombada: { h: 0, s: 0, v: 1 } };

function boundsToPx(bounds) {
  if (!bounds) return null;
  const v = x => typeof x === 'number' ? x : (x && typeof x._value === 'number' ? x._value : (x && typeof x.value === 'number' ? x.value : 0));
  return { left: v(bounds.left), top: v(bounds.top), right: v(bounds.right), bottom: v(bounds.bottom) };
}

async function centerLayerAtPx(layer, targetX, targetY) {
  // Chama mais de uma vez porque bounds de texto no Photoshop podem atualizar após a alteração de tamanho/fonte.
  for (let i = 0; i < 3; i++) {
    await wait(35);
    const b = boundsToPx(layer.boundsNoEffects || layer.bounds);
    if (!b) return false;
    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    const dx = targetX - cx;
    const dy = targetY - cy;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return true;
    await layer.translate(dx, dy);
  }
  return true;
}

async function collectLayers(container, out = []) {
  if (!container || !container.layers) return out;
  for (const layer of container.layers) {
    out.push(layer);
    try { if (layer.layers) await collectLayers(layer, out); } catch(e) {}
  }
  return out;
}

async function deleteTextLayersByName(doc, names) {
  const all = await collectLayers(doc, []);
  let count = 0;
  for (const layer of all) {
    try {
      if (names.includes(String(layer.name || ''))) {
        await layer.delete();
        count++;
      }
    } catch(e) {}
  }
  return count;
}

function roleConfig(role) {
  if (role === 'Nome') {
    return {
      enabled: $('usarNome').checked,
      layerName: LAYER_NAME.Nome,
      text: $('nomeTexto').value.trim(),
      font: $('nomeFonte').value.trim() || 'MyriadPro-Regular',
      size: num($('nomeSize').value, 120),
      hex: normHex($('nomeHex').value, '#FFFFFF'),
      x: num($('nomeX').value, 0),
      y: num($('nomeY').value, 0),
      baseYOffset: -0.45,
      rotate90: false
    };
  }
  if (role === 'Frase') {
    return {
      enabled: $('usarFrase').checked,
      layerName: LAYER_NAME.Frase,
      text: $('fraseTexto').value.trim(),
      font: $('fraseFonte').value.trim() || 'MyriadPro-Regular',
      size: num($('fraseSize').value, 42),
      hex: normHex($('fraseHex').value, '#FFFFFF'),
      x: num($('fraseX').value, 0),
      y: num($('fraseY').value, 0),
      baseYOffset: 1.05,
      rotate90: false
    };
  }
  return {
    enabled: $('usarLombada').checked,
    layerName: LAYER_NAME.Lombada,
    text: $('lombadaTexto').value.trim(),
    font: $('lombadaFonte').value.trim() || 'MyriadPro-Regular',
    size: num($('lombadaSize').value, 34),
    hex: normHex($('lombadaHex').value, '#FFFFFF'),
    x: num($('lombadaX').value, 0),
    y: num($('lombadaY').value, 0),
    baseYOffset: 0,
    rotate90: true
  };
}

function targetForRole(role, calc) {
  const cfg = roleConfig(role);
  if (role === 'Lombada') {
    return {
      xCm: (calc.lombadaInicio + calc.lombadaFim) / 2 + cfg.x,
      yCm: calc.areaCentroY + cfg.y,
      cfg
    };
  }
  return {
    xCm: calc.frenteCentroX + cfg.x,
    yCm: calc.baseY + cfg.baseYOffset + cfg.y,
    cfg
  };
}

async function createOneText(doc, role, calc, ppi) {
  const { xCm, yCm, cfg } = targetForRole(role, calc);
  if (!cfg.enabled || !cfg.text) return null;
  const xPx = cmToPx(xCm, ppi);
  const yPx = cmToPx(yCm, ppi);
  let layer;
  try {
    layer = await doc.createTextLayer({
      contents: cfg.text,
      fontName: cfg.font,
      fontSize: cfg.size,
      textColor: makeColorFromHex(cfg.hex),
      position: { x: xPx, y: yPx }
    });
  } catch (e) {
    layer = await doc.createTextLayer({
      contents: cfg.text,
      fontName: 'MyriadPro-Regular',
      fontSize: cfg.size,
      textColor: makeColorFromHex(cfg.hex),
      position: { x: xPx, y: yPx }
    });
  }
  try { layer.name = cfg.layerName; } catch(e) {}
  try { layer.textItem.characterStyle.color = makeColorFromHex(cfg.hex); } catch(e) {}
  try { layer.textItem.characterStyle.size = cfg.size; } catch(e) {}
  try { layer.textItem.characterStyle.font = cfg.font; } catch(e) {}
  if (cfg.rotate90) {
    try { await layer.rotate(90, constants.AnchorPosition.MIDDLECENTER); } catch(e) { try { await layer.rotate(90); } catch(e2) {} }
  }
  await centerLayerAtPx(layer, xPx, yPx);
  try { layer.name = cfg.layerName; } catch(e) {}
  return { layer, xCm, yCm, cfg };
}

async function ajustarCanvasSeNecessario(doc, calc, ppi) {
  if (!$('ajustarCanvas').checked) return null;
  const antes = `${fmt(pxToCm(doc.width, ppi))} × ${fmt(pxToCm(doc.height, ppi))} cm`;
  await doc.resizeCanvas(cmToPx(calc.larguraFinal, ppi), cmToPx(calc.bitolaH, ppi));
  const depois = `${fmt(calc.larguraFinal)} × ${fmt(calc.bitolaH)} cm`;
  return `Canvas ajustado: ${antes} → ${depois}`;
}

async function montarTextos(options = {}) {
  if (!app.activeDocument) throw new Error('Abra um PSD/JPG antes de montar os textos.');
  const calc = getCalc();
  const doc = app.activeDocument;
  const ppi = doc.resolution || 300;
  let canvasMsg = null;
  let removed = 0;
  const made = [];

  await core.executeAsModal(async () => {
    const activeDoc = app.activeDocument;
    canvasMsg = options.allowCanvas ? await ajustarCanvasSeNecessario(activeDoc, calc, ppi) : null;
    removed = await deleteTextLayersByName(activeDoc, [LAYER_NAME.Nome, LAYER_NAME.Frase, LAYER_NAME.Lombada]);
    for (const role of roles()) {
      const item = await createOneText(activeDoc, role, calc, ppi);
      if (item) made.push(`${role}: X ${fmt(item.xCm)} cm / Y ${fmt(item.yCm)} cm / tamanho ${item.cfg.size} / cor ${item.cfg.hex}`);
    }
  }, { commandName: 'Proalbuns V0.5.1 Atualizar Texto Tempo Real' });

  return [
    options.realtime ? 'Tempo real atualizado.' : 'V0.5.1 executada.',
    canvasMsg,
    `Camadas antigas removidas: ${removed}`,
    made.length ? made.join('\n') : 'Nenhum texto ativo para montar.',
    'Resultado esperado: no máximo 1 camada de nome, 1 camada de frase e 1 camada de lombada.'
  ].filter(Boolean).join('\n');
}

function preencherFormatos() {
  const select = $('formato');
  select.innerHTML = '';
  for (const f of FORMATOS) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.label} — capa ${String(f.capaW).replace('.', ',')} × ${String(f.capaH).replace('.', ',')} / bitola ${String(f.bitolaH).replace('.', ',')}`;
    select.appendChild(opt);
  }
  select.value = '25x25';
}

function updatePreviewRole(role) {
  const cfg = roleConfig(role);
  const el = role === 'Nome' ? $('previewNome') : role === 'Frase' ? $('previewFrase') : $('previewLombada');
  if (!el) return;
  const vazio = !cfg.text;
  el.textContent = cfg.text || (role === 'Nome' ? 'Escreva o nome' : role === 'Frase' ? 'Escreva a frase' : 'Escreva a lombada');
  el.classList.toggle('emptyPreview', vazio);
  el.style.color = vazio ? '#bdbdbd' : cfg.hex;
  const scale = role === 'Nome' ? 0.34 : role === 'Frase' ? 0.44 : 0.55;
  el.style.fontSize = `${Math.max(15, Math.min(52, cfg.size * scale))}px`;
  el.style.fontFamily = `${cfg.font}, Arial, sans-serif`;
}

function updateLabels(syncPicker = true) {
  roles().forEach(role => {
    const prefix = rolePrefix(role);
    const sizeEl = $(prefix + 'Size');
    const xEl = $(prefix + 'X');
    const yEl = $(prefix + 'Y');
    const hexEl = $(prefix + 'Hex');
    if ($(prefix + 'SizeLabel') && sizeEl) $(prefix + 'SizeLabel').textContent = sizeEl.value;
    if ($(prefix + 'XLabel') && xEl) $(prefix + 'XLabel').textContent = `${fmt(num(xEl.value, 0))} cm`;
    if ($(prefix + 'YLabel') && yEl) $(prefix + 'YLabel').textContent = `${fmt(num(yEl.value, 0))} cm`;
    if (hexEl) hexEl.value = normHex(hexEl.value, '#FFFFFF');
    if ($(prefix + 'HexLabel') && hexEl) $(prefix + 'HexLabel').textContent = hexEl.value;
    if ($(prefix + 'CorPreview') && hexEl) $(prefix + 'CorPreview').style.background = hexEl.value;
    if (hexEl) syncColorSelect(role, hexEl.value);
    updatePreviewRole(role);
  });
  if (syncPicker) roles().forEach(syncPickerFromHex);
  document.querySelectorAll('.swatches').forEach(group => {
    const role = group.dataset.role;
    if (!role) return;
    const current = getRoleHex(role);
    group.querySelectorAll('.sw').forEach(btn => btn.classList.toggle('active', String(btn.dataset.color).toUpperCase() === current.toUpperCase()));
  });
  document.querySelectorAll('[data-role-color]').forEach(btn => {
    const role = btn.dataset.roleColor;
    if (!role) return;
    const current = getRoleHex(role).toUpperCase();
    btn.classList.toggle('activeColor', String(btn.dataset.color || '').toUpperCase() === current);
  });
  atualizarDiagnostico();
}

function makeDiag() {
  const calc = getCalc();
  let docInfo = 'Documento: nenhum aberto';
  try {
    const doc = app.activeDocument;
    if (doc) {
      const ppi = doc.resolution || 300;
      docInfo = `Documento: ${fmt(pxToCm(doc.width, ppi))} × ${fmt(pxToCm(doc.height, ppi))} cm / ${doc.width} × ${doc.height}px / ${fmt(ppi,0)} ppi`;
    }
  } catch(e) {}
  const nT = targetForRole('Nome', calc);
  const fT = targetForRole('Frase', calc);
  const lT = targetForRole('Lombada', calc);
  return [
    `Versão: ${VERSION}`,
    docInfo,
    `Formato: ${calc.formato.label}`,
    `Linha: ${calc.linha} / lâminas: ${calc.laminas} / lombada: ${fmt(calc.lombada)} cm`,
    `Largura final calculada: ${fmt(calc.larguraFinal)} cm`,
    `Altura/bitola calculada: ${fmt(calc.bitolaH)} cm`,
    `Frente: ${calc.ladoFrente} / centro X: ${fmt(calc.frenteCentroX)} cm / base Y: ${fmt(calc.baseY)} cm`,
    `Nome alvo: X ${fmt(nT.xCm)} cm / Y ${fmt(nT.yCm)} cm`,
    `Frase alvo: X ${fmt(fT.xCm)} cm / Y ${fmt(fT.yCm)} cm`,
    `Lombada alvo: X ${fmt(lT.xCm)} cm / Y ${fmt(lT.yCm)} cm`
  ].join('\n');
}
function atualizarDiagnostico() { setDiagnostico(makeDiag()); }


function rolePrefix(role) { return role === 'Nome' ? 'nome' : role === 'Frase' ? 'frase' : 'lombada'; }
function getRoleHexInput(role) { return $(rolePrefix(role) + 'Hex'); }
function getRoleHex(role) { return normHex(getRoleHexInput(role).value, '#FFFFFF'); }
function setRoleHex(role, hex) {
  const input = getRoleHexInput(role);
  const prefix = rolePrefix(role);
  const finalHex = normHex(hex, '#FFFFFF');
  input.value = finalHex;
  syncColorSelect(role, finalHex);
  updateLabels(false);
}
function syncColorSelect(role, hex) {
  const prefix = rolePrefix(role);
  const sel = $(prefix + 'CorSelect');
  if (!sel) return;
  const up = normHex(hex, '#FFFFFF').toUpperCase();
  const found = Array.from(sel.options || []).some(o => String(o.value).toUpperCase() === up);
  sel.value = found ? up : 'custom';
}
function syncPickerFromHex(role) {
  const prefix = rolePrefix(role);
  const hex = normHex($(prefix + 'Hex').value, '#FFFFFF');
  const rgb = hexToRgb(hex);
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  // Se a cor for branco/preto/cinza, preserva o último matiz escolhido para o quadrado continuar útil.
  const oldH = hsvState[role] ? hsvState[role].h : 0;
  hsvState[role] = { h: hsv.s === 0 ? oldH : hsv.h, s: hsv.s, v: hsv.v };
  updatePickerUi(role);
}
function updatePickerUi(role) {
  const prefix = rolePrefix(role);
  const state = hsvState[role] || { h: 0, s: 0, v: 1 };
  const area = $(prefix + 'ColorArea');
  const svKnob = $(prefix + 'SvKnob');
  const hueKnob = $(prefix + 'HueKnob');
  const hex = normHex($(prefix + 'Hex').value, '#FFFFFF');
  if (area) area.style.setProperty('--picker-hue', String(Math.round(state.h)));
  if (svKnob) { svKnob.style.left = `${state.s * 100}%`; svKnob.style.top = `${(1 - state.v) * 100}%`; }
  if (hueKnob) hueKnob.style.top = `${(state.h / 360) * 100}%`;
  if ($(prefix + 'ColorPreview')) $(prefix + 'ColorPreview').style.background = hex;
}
function setHexFromHsv(role) {
  const prefix = rolePrefix(role);
  const s = hsvState[role] || { h: 0, s: 0, v: 1 };
  const rgb = hsvToRgb(s.h, s.s, s.v);
  $(prefix + 'Hex').value = rgbToHex(rgb.r, rgb.g, rgb.b);
  updatePickerUi(role);
  updateLabels(false);
}
function processColorPickerMove(role, type, ev) {
  const prefix = rolePrefix(role);
  const el = type === 'hue' ? $(prefix + 'HueBar') : $(prefix + 'ColorArea');
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const x = clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  const y = clamp((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
  const state = hsvState[role] || { h: 0, s: 0, v: 1 };
  if (type === 'hue') state.h = clamp(y * 360, 0, 360);
  else { state.s = x; state.v = 1 - y; }
  hsvState[role] = state;
  setHexFromHsv(role);
  scheduleRealtime(`cor ${role}`);
}
let pickerDrag = null;
function startColorPickerDrag(role, type, ev) {
  pickerDrag = { role, type };
  processColorPickerMove(role, type, ev);
  ev.preventDefault();
}
function bindColorPickerDrag() {
  document.querySelectorAll('[data-picker-role]').forEach(el => {
    const role = el.dataset.pickerRole || 'Nome';
    const start = ev => startColorPickerDrag(role, 'sv', ev);
    el.addEventListener('pointerdown', start);
    el.addEventListener('mousedown', start);
  });
  document.querySelectorAll('[data-hue-role]').forEach(el => {
    const role = el.dataset.hueRole || 'Nome';
    const start = ev => startColorPickerDrag(role, 'hue', ev);
    el.addEventListener('pointerdown', start);
    el.addEventListener('mousedown', start);
  });
  const move = ev => { if (pickerDrag) { processColorPickerMove(pickerDrag.role, pickerDrag.type, ev); ev.preventDefault(); } };
  const stop = () => { pickerDrag = null; };
  document.addEventListener('pointermove', move, { passive: false });
  document.addEventListener('mousemove', move, { passive: false });
  document.addEventListener('pointerup', stop);
  document.addEventListener('mouseup', stop);
}

let realtimeTimer = null;
let realtimeBusy = false;
let realtimeQueued = false;
let realtimeLastReason = '';
function isRealtimeOn() { return !$('tempoReal') || $('tempoReal').checked; }
function scheduleRealtime(reason = 'controle') {
  updateLabels();
  if (!isRealtimeOn()) return;
  realtimeLastReason = reason;
  clearTimeout(realtimeTimer);
  realtimeTimer = setTimeout(() => applyRealtime(reason), 110);
}
async function applyRealtime(reason = 'controle') {
  if (!app.activeDocument) return;
  if (realtimeBusy) {
    realtimeQueued = true;
    realtimeLastReason = reason;
    return;
  }
  realtimeBusy = true;
  try {
    setBoot(`Atualizando no PSD: ${reason}...`);
    const msg = await montarTextos({ realtime: true, allowCanvas: false });
    setResultado(msg);
    setBoot('V0.5.1 pronta — cor direta visível e tudo em tempo real.');
  } catch(e) {
    setBoot('Erro no tempo real. Use Montar / Atualizar textos.');
    setResultado(e && e.stack ? e.stack : String(e));
  } finally {
    realtimeBusy = false;
    if (realtimeQueued) {
      realtimeQueued = false;
      const nextReason = realtimeLastReason || 'fila';
      clearTimeout(realtimeTimer);
      realtimeTimer = setTimeout(() => applyRealtime(nextReason), 120);
    }
  }
}
async function applyNow(reason = 'aplicar agora') {
  clearTimeout(realtimeTimer);
  if (realtimeBusy) { realtimeQueued = true; return; }
  try {
    setResultado('Aplicando no PSD...');
    setResultado(await montarTextos({ realtime: false, allowCanvas: false }));
    updateLabels();
  } catch(e) {
    setResultado(e && e.stack ? e.stack : String(e));
  }
}


function resetAllPositionsToCenter() {
  // UXP pode reabrir o painel com o último valor usado nos sliders.
  // A regra da Proalbuns é começar sempre centralizado: X=0 e Y=0.
  ['nomeX','nomeY','fraseX','fraseY','lombadaX','lombadaY'].forEach(id => { const el = $(id); if (el) el.value = '0'; });
}

function resetTextFieldsToPrompt() {
  // Regra V0.4.6: nunca reabrir com o último nome/frase do cliente.
  // Os campos começam vazios, mostrando apenas o placeholder.
  const nome = $('nomeTexto');
  const frase = $('fraseTexto');
  const lombada = $('lombadaTexto');
  if (nome) { nome.value = ''; nome.setAttribute('placeholder', 'Escreva o nome'); }
  if (frase) { frase.value = ''; frase.setAttribute('placeholder', 'Escreva a frase'); }
  if (lombada) { lombada.value = ''; lombada.setAttribute('placeholder', 'Escreva a lombada'); }
}

function resetRoleToDefault(role, shouldSchedule = true) {
  const d = DEFAULTS[role];
  const prefix = rolePrefix(role);
  if (!d || !prefix) return;
  const sizeEl = $(prefix + 'Size');
  const xEl = $(prefix + 'X');
  const yEl = $(prefix + 'Y');
  const hexEl = $(prefix + 'Hex');
  if (sizeEl) sizeEl.value = String(d.size);
  if (xEl) xEl.value = String(d.x);
  if (yEl) yEl.value = String(d.y);
  if (hexEl) hexEl.value = d.hex;
  syncPickerFromHex(role);
  updateLabels();
  if (shouldSchedule) { setBoot(`Redefinindo ${roleLabel(role)} para o padrão...`); scheduleRealtime(`redefinir ${roleLabel(role)}`); }
}

function resetAllConfigToDefault(shouldSchedule = true) {
  resetRoleToDefault('Nome', false);
  resetRoleToDefault('Frase', false);
  resetRoleToDefault('Lombada', false);
  updateLabels();
  if (shouldSchedule) { setBoot('Redefinindo tudo para o padrão...'); scheduleRealtime('redefinir tudo'); }
}

async function autoCriarTextoInicialCentralizado() {
  // Cria automaticamente as camadas quando o painel abre, sem mexer no canvas.
  // Se não houver documento aberto, apenas espera o operador abrir e usar o botão de recriar.
  await wait(250);
  if (!app.activeDocument) return;
  if (realtimeBusy) { realtimeQueued = true; realtimeLastReason = 'início limpo centralizado'; return; }
  try {
    setBoot('Limpando textos antigos e iniciando campos vazios...');
    const msg = await montarTextos({ realtime: true, allowCanvas: false });
    setResultado(msg);
    setBoot('V0.4.9 pronta — escreva o nome ou frase.');
  } catch(e) {
    setBoot('Abra um PSD/JPG e use Recriar textos centralizados.');
    setResultado(e && e.stack ? e.stack : String(e));
  }
}

function resetRolePosition(role) {
  const prefix = rolePrefix(role);
  const xEl = $(prefix + 'X');
  const yEl = $(prefix + 'Y');
  if (xEl) xEl.value = '0';
  if (yEl) yEl.value = '0';
  scheduleRealtime(`centralizar ${roleLabel(role)}`);
}

function bind() {
  const realtimeIds = [
    'linha','laminas','formato','ladoFrente','posicaoBase',
    'usarNome','nomeTexto','nomeFonte','nomeSize','nomeX','nomeY',
    'usarFrase','fraseTexto','fraseFonte','fraseSize','fraseX','fraseY',
    'usarLombada','lombadaTexto','lombadaFonte','lombadaSize','lombadaX','lombadaY'
  ];
  realtimeIds.forEach(id => {
    const el = $(id);
    if (!el) return;
    const handler = () => {
      if (['linha','formato','ladoFrente','posicaoBase'].includes(id)) resetAllPositionsToCenter();
      scheduleRealtime(id);
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  });


  ['nomeHex','fraseHex','lombadaHex'].forEach(id => {
    const el = $(id);
    if (!el) return;
    const role = id.startsWith('nome') ? 'Nome' : id.startsWith('frase') ? 'Frase' : 'Lombada';
    const handler = () => {
      el.value = normHex(el.value, '#FFFFFF');
      updateLabels(false);
      scheduleRealtime(`cor ${roleLabel(role)}`);
    };
    el.addEventListener('input', () => { if (/^#?[0-9a-fA-F]{6}$/.test(el.value.trim())) handler(); });
    el.addEventListener('change', handler);
  });

  document.querySelectorAll('[data-role-color]').forEach(btn => btn.addEventListener('click', () => {
    const role = btn.dataset.roleColor;
    const color = btn.dataset.color;
    setRoleHex(role, color);
    setBoot(`Cor do ${roleLabel(role)}: ${color}. Atualizando no Photoshop...`);
    scheduleRealtime(`cor ${roleLabel(role)}`);
  }));

  document.querySelectorAll('[data-select-color-role]').forEach(sel => sel.addEventListener('change', () => {
    const role = sel.dataset.selectColorRole;
    const color = sel.value;
    if (color && color !== 'custom') {
      setRoleHex(role, color);
      setBoot(`Cor do ${roleLabel(role)}: ${color}. Atualizando no Photoshop...`);
      scheduleRealtime(`cor ${roleLabel(role)}`);
    }
  }));

  const tempo = $('tempoReal');
  if (tempo) tempo.addEventListener('change', updateLabels);
  const canvas = $('ajustarCanvas');
  if (canvas) canvas.addEventListener('change', updateLabels);


  $('nomeCentro').onclick = () => resetRolePosition('Nome');
  $('fraseCentro').onclick = () => resetRolePosition('Frase');
  if ($('lombadaCentro')) $('lombadaCentro').onclick = () => resetRolePosition('Lombada');
  if ($('nomePadrao')) $('nomePadrao').onclick = () => resetRoleToDefault('Nome', true);
  if ($('frasePadrao')) $('frasePadrao').onclick = () => resetRoleToDefault('Frase', true);
  if ($('lombadaPadrao')) $('lombadaPadrao').onclick = () => resetRoleToDefault('Lombada', true);
  if ($('btnVoltarPadraoTopo')) $('btnVoltarPadraoTopo').onclick = () => resetAllConfigToDefault(true);
  $('btnMontar').onclick = async () => {
    try {
      clearTimeout(realtimeTimer);
      resetAllConfigToDefault(false);
      updateLabels();
      setResultado('Recriando textos centralizados com configuração padrão...');
      setResultado(await montarTextos({ realtime: false, allowCanvas: true }));
      updateLabels();
    } catch(e) { setResultado(e && e.stack ? e.stack : String(e)); }
  };
  $('btnDiagnostico').onclick = atualizarDiagnostico;
}

function init() {
  preencherFormatos();
  resetTextFieldsToPrompt();
  resetAllConfigToDefault(false);
  bind();
  updateLabels();
  setupScrollFix();
  setBoot('V0.5.1 carregada — cor direta visível, campos limpos e tempo real.');
  autoCriarTextoInicialCentralizado();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
