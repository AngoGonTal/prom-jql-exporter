import client from "prom-client";

export const reg = new client.Registry();
// client.collectDefaultMetrics({ register: reg });

const gauges = new Map();
const seen = new Map();

function getGauge(q) {
  if (gauges.has(q.name)) return gauges.get(q.name);
  const g = new client.Gauge({ name: q.name, help: q.help || "Jira metric", labelNames: (q.fields || []).map(String) });
  reg.registerMetric(g);
  gauges.set(q.name, g);
  return g;
}

const keyFromLabels = (labels, names) => names.map((n) => labels[n] ?? "UNK").join("\u0000");

export function setMetric(q, series) {
  const g = getGauge(q), names = g.labelNames, next = new Set();
  for (const s of series) {
    const k = keyFromLabels(s.labels, names);
    next.add(k);
    g.set(s.labels, s.value);
  }
  const old = seen.get(q.name) || new Set();
  for (const k of old) if (!next.has(k)) {
    const p = k.split("\u0000"), l = {};
    names.forEach((n, i) => (l[n] = p[i]));
    q.rememberFields ? g.set(l, 0) : g.remove(l);
  }
  seen.set(q.name, next);
}

export const render = () => reg.metrics();

