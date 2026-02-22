import fs from "node:fs";
import yaml from "js-yaml";
import { createServer } from "./server.js";

const cfgPath = process.env.CONFIG || "./config.yml";
const raw = yaml.load(fs.readFileSync(cfgPath, "utf8"));

const baseUrl = raw?.jira?.baseUrl;
const token = raw?.jira?.auth?.token;
if (!baseUrl) throw new Error("Missing jira.baseUrl");

const exporter = raw.exporter || {}, jira = raw.jira || {}, search = jira.search || {}, mock = jira.mock || {};
const method = String(search.method || jira.searchMethod || "AUTO").toUpperCase();
const getUrlMaxLength = search.getUrlMaxLength || jira.getUrlMaxLength || 1800;
const mockEnabled = process.env.JIRA_MOCK === "1" || !!mock.enabled;

const cfg = {
  jira: { baseUrl, token, searchMethod: method, getUrlMaxLength, mockEnabled },
  exporter: {
    cacheTtlSeconds: exporter.cacheTtlSeconds ?? 900,
    listenPort: exporter.listenPort ?? 9108,
    metricsPath: exporter.metricsPath || "/metrics",
  },
  queries: (raw.queries || []).map((q) => ({
    name: q.name,
    help: q.help || q.description || "Jira metric",
    rememberFields: !!q.rememberFields,
    jql: String(q.jql || "").trim(),
    fields: q.fields || [],
    fixturePath: q.fixturePath,
  })),
};

if (!cfg.queries.length) throw new Error("No queries configured");
if (cfg.queries.some((q) => !q.name || !q.jql)) throw new Error("Each query needs name and jql");
if (!cfg.jira.token && cfg.queries.some((q) => !q.fixturePath)) throw new Error("Token required for non-mocked queries");
if (!["GET", "POST", "AUTO"].includes(cfg.jira.searchMethod)) throw new Error("jira search method must be GET|POST|AUTO");

const port = Number(process.env.PORT || cfg.exporter.listenPort);
createServer(cfg).listen(port, () => console.log(`listening on ${port}`));

