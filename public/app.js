const $ = s => document.querySelector(s);
const n = x => Math.round(x).toLocaleString('zh-CN');
const yuan = x => `${x < 0 ? '−' : ''}¥${n(Math.abs(x))}`;
let id, state, config, busy = false, timer, revision = 0;
const form = $('#decisions');
async function api(path, data) {
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(path, { signal: controller.signal, ...(data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}) });
    const result = await res.json(); if (!res.ok) throw new Error(result.error || '请求失败'); return result;
  } finally { clearTimeout(timeout); }
}
function notice(text = '') { $('#notice').textContent = text; $('#notice').hidden = !text; }
function decision() {
  const d = Object.fromEntries(new FormData(form));
  for (const key of ['orderQty', 'capacity', 'forecast', 'safetyWeeks', 'price', 'service']) d[key] = Number(d[key]);
  d.overtime = $('#overtime').checked; d.promotion = $('#promotion').checked; return d;
}
function setDecision(d) {
  for (const [key, v] of Object.entries(d)) { const el = form.elements.namedItem(key); if (el) { if (el.type === 'checkbox') el.checked = v; else el.value = v; } }
}
function renderCoach(insights) {
  const container = $('#insights'); container.replaceChildren();
  for (const item of insights) {
    const div = document.createElement('article'); div.className = 'insight';
    for (const [tag, text] of [['span', item.department + '视角'], ['h3', item.title], ['p', item.text]]) { const el = document.createElement(tag); el.textContent = text; div.append(el); }
    container.append(div);
  }
}
function render() {
  const last = state.history.at(-1), complete = state.complete;
  $('#phase-label').textContent = complete ? '训练完成' : '决策阶段';
  $('#round-number').innerHTML = `${String(Math.min(state.round + 1, 6)).padStart(2, '0')} <small>/ 06</small>`;
  $('#rounds').replaceChildren();
  for (let i = 0; i < 6; i++) { const el = document.createElement('li'); el.className = i < state.round ? 'done' : i === state.round ? 'current' : ''; el.setAttribute('aria-label', `第 ${i + 1} 轮${i < state.round ? '已完成' : i === state.round ? '进行中' : '未开始'}`); $('#rounds').append(el); }
  $('#roi').innerHTML = `${(state.cumulativeProfit / state.initialCapital * 100).toFixed(1)}<small>%</small>`;
  $('#roi').classList.toggle('negative', state.cumulativeProfit < 0);
  $('#cash').textContent = yuan(state.cash);
  $('#service').textContent = last ? (last.service * 100).toFixed(1) + '%' : '—';
  $('#service-note').textContent = last ? `交付 ${n(last.sold)} / 需求 ${n(last.demand)} 升` : '提交首轮后查看';
  $('#inventory').textContent = yuan(state.inventoryValue);
  $('#inventory-note').textContent = state.pipeline.length ? '含已付款的采购在途' : '原料与成品按成本计价';
  $('#event-label').textContent = complete ? '季度经营总结' : '本轮市场情报';
  $('#event-title').textContent = state.event?.title || `六轮经营完成 · 累计利润 ${yuan(state.cumulativeProfit)}`;
  $('#event-text').textContent = state.event?.text || '请结合交付率、报废和现金复盘，再导出训练记录。相同种子可重新练习并比较策略。';
  $('#raw-stock').textContent = n(state.rawStock) + ' 升';
  $('#finished-stock').textContent = n(state.finishedStock) + ' 升';
  $('#pipeline-stock').textContent = n(state.pipeline.reduce((s, b) => s + b.qty, 0)) + ' 升';
  $('#pipeline-detail').textContent = state.pipeline.map(b => `${config.suppliers[b.supplier].name} ${n(b.qty)} 升 → 第 ${b.due} 轮`).join('；');
  renderCoach(state.coach);
  $('#export').disabled = state.round === 0;
  for (const el of form.querySelectorAll('input,select,button')) el.disabled = complete || busy;
  $('#submit-round').textContent = complete ? '训练已完成' : busy ? '正在结算…' : '提交决策并结算 →';
  if (last) renderHistory();
  else $('#history').innerHTML = '<div class="empty-state"><span aria-hidden="true">↗</span><h3>第一份经营报告，从一次决策开始。</h3><p>结算后查看利润趋势和每轮经营明细。</p></div>';
}
function renderHistory() {
  const last = state.history.at(-1), rows = state.history;
  const all = [0, ...rows.map(r => r.profit)], min = Math.min(...all), max = Math.max(...all, 1), y = v => 103 - (v - min) / (max - min) * 82;
  const points = rows.map((r, i) => `${35 + i * 94},${y(r.profit)}`).join(' ');
  const labels = rows.map((r, i) => `<text x="${35 + i * 94}" y="127" text-anchor="middle" class="chart-label">第${r.round}轮</text>`).join('');
  const dots = rows.map((r, i) => `<circle cx="${35 + i * 94}" cy="${y(r.profit)}" r="5" class="chart-point"><title>第${r.round}轮利润 ${yuan(r.profit)}</title></circle>`).join('');
  const chart = `<svg class="chart" viewBox="0 0 540 135" role="img" aria-label="每轮利润趋势，数值见下方表格"><line x1="15" x2="525" y1="${y(0)}" y2="${y(0)}" class="chart-zero"/><polyline points="${points}" class="chart-line"/>${dots}${labels}</svg>`;
  const table = `<div class="table-scroll"><table><caption class="sr-only">经营明细</caption><thead><tr><th>轮次</th><th>收入</th><th>利润</th><th>交付率</th><th>报废</th><th>现金</th></tr></thead><tbody>${rows.map(r => `<tr><td>第 ${r.round} 轮</td><td>${yuan(r.revenue)}</td><td class="${r.profit < 0 ? 'negative' : 'positive'}">${yuan(r.profit)}</td><td>${(r.service * 100).toFixed(1)}%</td><td>${n(r.wasteQty)} 升</td><td>${yuan(r.cash)}</td></tr>`).join('')}</tbody></table></div>`;
  const names = { costOfSales: '销售成本', overhead: '固定费用', overtime: '加班费用', marketing: '推广费用', penalty: '缺货罚款', holding: '库存持有费用', waste: '报废成本' };
  const ledger = `<div class="ledger">${Object.entries(last.costs).map(([k, v]) => `<div><span>${names[k]}</span><strong>${yuan(v)}</strong></div>`).join('')}<div><span>本轮采购现金支出</span><strong>${yuan(last.purchase)}</strong></div></div>`;
  $('#history').innerHTML = chart + table + ledger + `<p class="model-note">成本明细对应第 ${last.round} 轮。采购当轮付款，原料消耗与加工成本先进入存货，售出或报废时再进入损益。</p>`;
}
async function updatePreview() {
  if (!id || !state || state.complete || busy) return;
  const ticket = ++revision;
  $('#order-value').textContent = n($('#orderQty').value); $('#safety-value').textContent = Number($('#safetyWeeks').value).toFixed(1);
  const d = decision(), supplier = config.suppliers[d.supplier];
  $('#supplier-info').textContent = `${supplier.name}到货可靠性 ${Math.round(supplier.reliability * 100)}%；${supplier.lead ? supplier.lead + ' 轮后到货，延误订单下一轮到货。' : '当轮到货。'}`;
  if (!Number.isFinite(d.forecast) || !Number.isFinite(d.price)) return;
  try {
    const p = await api(`/api/games/${id}/preview`, { decision: d, expectedRound: state.round });
    if (ticket !== revision) return;
    $('#plan-purchase').textContent = yuan(p.purchaseCash); $('#plan-production').textContent = n(p.plannedProduction) + ' 升'; $('#plan-capacity').textContent = n(p.capacity) + ' 升'; $('#plan-note').textContent = p.note; renderCoach(p.coach);
  } catch (e) { if (ticket === revision) $('#plan-note').textContent = e.message; }
}
async function start() {
  const result = await api('/api/games', { seed: 42 }); id = result.id; state = result.state;
  try { sessionStorage.setItem('orange-game-id', id); } catch {}
  setDecision(config.defaults); notice(); $('#coach-answer').hidden = true; render(); await updatePreview();
}
for (const tab of document.querySelectorAll('[role=tab]')) {
  function selectTab(target) {
    for (const t of document.querySelectorAll('[role=tab]')) { const active = t === target; t.setAttribute('aria-selected', String(active)); t.tabIndex = active ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !active; }
  }
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; e.preventDefault(); const tabs = [...document.querySelectorAll('[role=tab]')]; const next = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4; selectTab(tabs[next]); tabs[next].focus(); });
}
form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(updatePreview, 120); });
form.addEventListener('submit', async e => {
  e.preventDefault(); if (busy || !id || state.complete) return;
  const d = decision(); busy = true; ++revision; clearTimeout(timer); notice(); render();
  try { state = await api(`/api/games/${id}/round`, { decision: d, expectedRound: state.round }); }
  catch (err) {
    notice(err.name === 'AbortError' ? '请求超时，正在核对服务端轮次。' : err.message);
    try { state = await api(`/api/games/${id}`); } catch {}
  } finally { busy = false; render(); await updatePreview(); }
});
$('#restart').addEventListener('click', () => { if (!busy) $('#reset-dialog').showModal(); });
$('#reset-dialog').addEventListener('close', async () => { if ($('#reset-dialog').returnValue === 'restart') { try { await start(); } catch (e) { notice(e.message); } } });
$('#export').addEventListener('click', async () => {
  try { const report = await api(`/api/games/${id}/export`); const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `橙汁沙盘-第${state.round}轮.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } catch (e) { notice(e.message); }
});
for (const btn of document.querySelectorAll('[data-question]')) btn.addEventListener('click', () => {
  const last = state?.history.at(-1);
  const answers = { cash: `现金按收付款变化，利润按销售与费用确认。${last ? '上一轮采购支出 ' + yuan(last.purchase) + '，只有售出部分的成本计入销售成本。' : '采购立即付款，未售库存仍作为资产。'}因此备货会占用现金，即使当轮盈利。`, stock: `原料可用 3 轮，成品可用 2 轮，均在到期轮末报废。${state ? '现在有原料 ' + n(state.rawStock) + ' 升、成品 ' + n(state.finishedStock) + ' 升。' : ''}先核对预测与在途，再调整安全库存，别只削减当轮订单。`, roi: `训练 ROI = 六轮累计利润 ÷ 期初投入 ¥153,100。期初投入包括现金 ¥120,000、原料 ¥25,200、成品 ¥7,900。当前累计利润 ${yuan(state?.cumulativeProfit || 0)}。这里使用整个训练期间回报率，不做年化。` };
  $('#coach-answer').textContent = answers[btn.dataset.question]; $('#coach-answer').hidden = false;
});
async function init() {
  try {
    config = await api('/api/config');
    try { id = sessionStorage.getItem('orange-game-id'); } catch {}
    if (id) { try { state = await api(`/api/games/${id}`); setDecision(state.history.at(-1)?.decision || config.defaults); render(); await updatePreview(); return; } catch { id = null; } }
    await start();
  } catch (e) { notice('训练台启动失败：' + e.message); $('#submit-round').disabled = true; }
}
init();
