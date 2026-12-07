export const SUPPLIERS = Object.freeze({
  economy: { name: '远洋采购', cost: 3.4, lead: 2, reliability: 0.90 },
  balanced: { name: '区域合作', cost: 4.2, lead: 1, reliability: 0.97 },
  agile: { name: '本地快供', cost: 5.3, lead: 0, reliability: 1 },
});
export const DEFAULT_DECISION = Object.freeze({
  supplier: 'balanced', orderQty: 10500, capacity: 12000, overtime: false,
  forecast: 10000, safetyWeeks: 1, price: 10, promotion: false, service: 0.95,
});
export const EVENTS = Object.freeze([
  { title: '开局：恢复橙汁业务', text: '基础市场需求约 10,000 升。先对齐销售预测、原料交期和生产计划。', demand: 1, capacity: 1 },
  { title: '产地天气预警', text: '远洋供应商本轮到货可能延后。请检查采购在途，避免只看采购单价。', demand: 1, capacity: 1, disruption: true },
  { title: '高温季需求上涨', text: '市场基准需求增长 22%。促销和低价会进一步放大需求。', demand: 1.22, capacity: 1 },
  { title: '产线计划检修', text: '本轮可用基础产能下降 25%，加班可补充部分产量。', demand: 1.06, capacity: 0.75 },
  { title: '市场需求降温', text: '基准需求回落至常态的 82%。留意成品周转和保质期。', demand: 0.82, capacity: 1 },
  { title: '季度收官', text: '需求恢复常态。期末库存按成本计入资产，不按收入计算；在途订单仍占用现金。', demand: 1, capacity: 1 },
]);
const money = n => Math.round(n * 100) / 100;
export const quantity = lots => lots.reduce((s, b) => s + b.qty, 0);
const value = lots => lots.reduce((s, b) => s + b.qty * b.unitCost, 0);
export const inventoryValue = s => money(value(s.raw) + value(s.finished) + value(s.pipeline));
const random = (seed, round, channel = 0) => {
  let x = (seed ^ Math.imul(round, 0x9e3779b1) ^ Math.imul(channel, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
};
export function createGame(seed = 42) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647) throw new Error('训练种子必须为 0 到 2147483647 的整数');
  return { version: 1, seed, round: 0, maxRounds: 6, cash: 120000, initialCapital: 153100,
    cumulativeProfit: 0, raw: [{ qty: 6000, unitCost: 4.2, expires: 2 }],
    finished: [{ qty: 1500, unitCost: 5.266666666666667, expires: 1 }], pipeline: [], history: [] };
}
export function validateDecision(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('请提供完整决策');
  const d = {};
  if (!Object.hasOwn(SUPPLIERS, input.supplier)) throw new Error('请选择有效供应商');
  d.supplier = input.supplier;
  for (const [key, min, max, integer] of [
    ['orderQty', 0, 30000, true], ['forecast', 1000, 25000, true],
    ['safetyWeeks', 0, 4, false], ['price', 7, 15, false],
  ]) {
    const n = input[key];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n)))
      throw new Error(`${key} 必须为 ${min} 到 ${max} 之间的${integer ? '整数' : '数值'}`);
    d[key] = n;
  }
  if (![8000, 12000, 16000].includes(input.capacity)) throw new Error('基础产能必须为 8000、12000 或 16000');
  if (![0.90, 0.95, 0.98].includes(input.service)) throw new Error('服务承诺必须为 90%、95% 或 98%');
  if (typeof input.overtime !== 'boolean' || typeof input.promotion !== 'boolean') throw new Error('加班与促销必须为布尔值');
  return { ...d, capacity: input.capacity, service: input.service, overtime: input.overtime, promotion: input.promotion };
}
function take(lots, requested) {
  let remaining = requested, cost = 0;
  lots.sort((a, b) => a.expires - b.expires);
  for (const batch of lots) { const used = Math.min(batch.qty, remaining); batch.qty -= used; remaining -= used; cost += used * batch.unitCost; }
  return { qty: requested - remaining, cost };
}
function expire(lots, round) {
  let qty = 0, cost = 0;
  for (const batch of lots) if (batch.expires <= round) { qty += batch.qty; cost += batch.qty * batch.unitCost; batch.qty = 0; }
  return { qty, cost };
}
export function preview(state, input) {
  const d = validateDecision(input), round = state.round + 1;
  const event = EVENTS[state.round];
  if (!event) throw new Error('训练已结束');
  const incoming = state.pipeline.filter(b => b.due <= round).reduce((s, b) => s + b.qty, 0);
  const available = quantity(state.raw) + incoming + (SUPPLIERS[d.supplier].lead === 0 ? d.orderQty : 0);
  const capacity = Math.floor(d.capacity * event.capacity + (d.overtime ? 3000 : 0));
  const target = Math.max(0, Math.ceil(d.forecast * (1 + d.safetyWeeks / 4)) - quantity(state.finished));
  return { capacity, available, target, plannedProduction: Math.min(target, capacity, available),
    purchaseCash: money(d.orderQty * SUPPLIERS[d.supplier].cost),
    note: '计划按预计到货估算；供应中断或随机延误可能降低实际可用原料。' };
}
export function advance(previous, input) {
  const d = validateDecision(input);
  if (previous.round >= previous.maxRounds) throw new Error('六轮训练已完成，请重新开局');
  const s = structuredClone(previous), round = s.round + 1, event = EVENTS[s.round];
  const supplier = SUPPLIERS[d.supplier], purchase = d.orderQty * supplier.cost;
  const overhead = 8500 + (d.capacity - 8000) * 0.55;
  const fixed = overhead + (d.overtime ? 2100 : 0) + (d.promotion ? 3000 : 0);
  // Full production reserve prevents acquiring stock on unapproved credit.
  const capacity = Math.floor(d.capacity * event.capacity + (d.overtime ? 3000 : 0));
  if (purchase + fixed + capacity * 1.35 > s.cash) throw new Error('现金不足以覆盖采购、固定费用及生产预留，请降低采购量或产能');
  if (d.orderQty) s.pipeline.push({ qty: d.orderQty, unitCost: supplier.cost, due: round + supplier.lead, supplier: d.supplier, delayed: false });
  let arrived = 0, delayed = 0;
  const waiting = [];
  for (const [i, batch] of s.pipeline.entries()) {
    if (batch.due > round) { waiting.push(batch); continue; }
    const late = !batch.delayed && ((event.disruption && batch.supplier === 'economy') || random(s.seed, round, i + 10) > SUPPLIERS[batch.supplier].reliability);
    if (late) { batch.due = round + 1; batch.delayed = true; delayed += batch.qty; waiting.push(batch); }
    else { arrived += batch.qty; s.raw.push({ qty: batch.qty, unitCost: batch.unitCost, expires: round + 2 }); }
  }
  s.pipeline = waiting;
  const planned = Math.max(0, Math.ceil(d.forecast * (1 + d.safetyWeeks / 4)) - quantity(s.finished));
  const produced = take(s.raw, Math.min(planned, capacity));
  const conversion = produced.qty * 1.35;
  if (produced.qty) s.finished.push({ qty: produced.qty, unitCost: (produced.cost + conversion) / produced.qty, expires: round + 1 });
  const demand = Math.max(1, Math.round(10000 * event.demand * (0.94 + random(s.seed, round, 1) * 0.12) *
    Math.max(0.45, 1 - (d.price - 10) * 0.085) * (d.promotion ? 1.22 : 1)));
  const sold = take(s.finished, demand), service = sold.qty / demand, shortage = demand - sold.qty;
  const penalty = Math.max(0, Math.ceil(demand * d.service) - sold.qty) * (d.service === 0.98 ? 5 : d.service === 0.95 ? 3 : 1.5);
  const rawWaste = expire(s.raw, round), finishedWaste = expire(s.finished, round);
  s.raw = s.raw.filter(b => b.qty); s.finished = s.finished.filter(b => b.qty);
  const holding = quantity(s.raw) * 0.12 + quantity(s.finished) * 0.25;
  const revenue = sold.qty * d.price;
  const costs = { costOfSales: money(sold.cost), overhead: money(overhead), overtime: d.overtime ? 2100 : 0,
    marketing: d.promotion ? 3000 : 0, penalty: money(penalty), holding: money(holding), waste: money(rawWaste.cost + finishedWaste.cost) };
  const profit = money(revenue - Object.values(costs).reduce((a, b) => a + b, 0));
  s.cash = money(s.cash + revenue - purchase - conversion - fixed - penalty - holding);
  s.cumulativeProfit = money(s.cumulativeProfit + profit); s.round = round;
  const row = { round, event: event.title, decision: d, demand, sold: sold.qty, shortage, service, produced: produced.qty,
    capacity, utilization: produced.qty / capacity, arrived, delayed, purchase: money(purchase), revenue: money(revenue), costs,
    profit, cumulativeProfit: s.cumulativeProfit, cash: s.cash, rawStock: quantity(s.raw), finishedStock: quantity(s.finished),
    wasteQty: rawWaste.qty + finishedWaste.qty, roi: s.cumulativeProfit / s.initialCapital, forecastError: (d.forecast - demand) / demand };
  s.history.push(row);
  return s;
}
export function coach(state, decision = DEFAULT_DECISION) {
  const last = state.history.at(-1), insights = [];
  if (!last) {
    insights.push({ title: '先看交期，再做采购', text: '区域合作供应商下一轮才到货。开局只有 6,000 升原料和 1,500 升成品，直接扩产无法补齐原料缺口。', department: '采购' });
    insights.push({ title: '先对齐销售与生产', text: '需求预测驱动生产目标，安全库存增加备货。促销前请核对可用原料和产能，避免销量目标变成缺货罚款。', department: '供应链' });
  } else {
    if (last.shortage > 0) insights.push({ title: `有 ${last.shortage.toLocaleString('zh-CN')} 升需求未交付`, text: last.produced >= last.capacity ? '产线已满负荷，优先比较扩产或加班的边际收益，再考虑促销。' : '本轮未用满产能，先排查原料到货与生产目标，不要直接扩产。', department: '生产' });
    if (last.wasteQty > 0) insights.push({ title: `${last.wasteQty.toLocaleString('zh-CN')} 升库存到期报废`, text: '复核需求预测和安全库存。降低下一轮采购前也要看在途，减少补单的重复放大。', department: '供应链' });
    if (Math.abs(last.forecastError) > 0.15) insights.push({ title: `预测${last.forecastError > 0 ? '偏高' : '偏低'} ${Math.round(Math.abs(last.forecastError) * 100)}%`, text: '把调价、促销和市场公告一起纳入预测。比较预测偏差，而不只看收入增长。', department: '销售' });
    if (last.delayed) insights.push({ title: '采购到货延后', text: '采购便宜原料时，把交期和缺货罚款计入总成本。本次延后订单会在下一轮到货。', department: '采购' });
    if (!insights.length) insights.push({ title: '本轮供需基本匹配', text: '试着在维持交付率的前提下减少安全库存，并观察现金和利润是否一起改善。', department: '经营' });
  }
  if (state.round < state.maxRounds) {
    const p = preview(state, decision);
    if (p.plannedProduction + quantity(state.finished) < decision.forecast) insights.push({ title: '当前方案供给低于预测', text: `预计可生产 ${p.plannedProduction.toLocaleString('zh-CN')} 升；检查原料、在途与产能限制后再提交。`, department: '计划' });
  }
  return insights;
}
