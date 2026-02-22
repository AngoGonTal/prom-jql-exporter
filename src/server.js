import express from "express";
import { search, aggregate } from "./jira.js";
import { reg, setMetric, render } from "./metrics.js";

export function createServer(cfg) {
  const app = express();
  const cache = new Map();
  const ttlMs = (cfg.exporter.cacheTtlSeconds || 900) * 1000;
  const path = cfg.exporter.metricsPath || "/metrics";

  app.get(path, async (_req, res) => {
    try {
      const now = Date.now();
      for (const q of cfg.queries) {
        const c = cache.get(q.name);
        if (!c || now - c.ts > ttlMs) {
          const issues = await search(cfg.jira, q);
          cache.set(q.name, { ts: now, series: aggregate(issues, q.fields || []) });
        }
        setMetric(q, cache.get(q.name).series);
      }
      res.set("Content-Type", reg.contentType).send(await render());
    } catch (e) {
      res.status(500).send(String(e?.stack || e));
    }
  });

  return app;
}

