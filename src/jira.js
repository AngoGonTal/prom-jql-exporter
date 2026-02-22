import fs from "node:fs";

const fixtureCache = new Map(); // path -> issues[]

const buildGetUrl = (baseUrl, jql) =>
  `${baseUrl}/rest/api/2/search?jql=${encodeURIComponent(jql)}&fields=project,status,priority&maxResults=1000`;

async function requestJson(url, init) {
  const r = await fetch(url, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errorMessages?.join(";") || j.message || r.statusText);
  return j;
}

function loadFixture(path) {
  if (fixtureCache.has(path)) return fixtureCache.get(path);
  const j = JSON.parse(fs.readFileSync(path, "utf8"));
  const issues = j.issues || [];
  fixtureCache.set(path, issues);
  return issues;
}

export async function search(jira, query) {
  if (jira.mockEnabled && query.fixturePath) return loadFixture(query.fixturePath);

  const jql = query.jql;
  const getUrl = buildGetUrl(jira.baseUrl, jql);
  const usePost = jira.searchMethod === "POST" || (jira.searchMethod === "AUTO" && getUrl.length > jira.getUrlMaxLength);

  if (!usePost) {
    const j = await requestJson(getUrl, { headers: { Authorization: `Bearer ${jira.token}`, Accept: "application/json" } });
    return j.issues || [];
  }

  const body = JSON.stringify({ jql, fields: ["project", "status", "priority"], maxResults: 1000 });
  const j = await requestJson(`${jira.baseUrl}/rest/api/2/search`, {
    method: "POST",
    headers: { Authorization: `Bearer ${jira.token}`, Accept: "application/json", "Content-Type": "application/json" },
    body,
  });
  return j.issues || [];
}

function val(issue, field) {
  const f = issue.fields || {};
  if (field === "project") return f.project?.key || "UNK";
  if (field === "status") return f.status?.name || "UNK";
  if (field === "priority") return f.priority?.name || "UNK";
  return "UNK";
}

export function aggregate(issues, fields) {
  const m = new Map();
  for (const it of issues) {
    const labels = {};
    for (const fld of fields) labels[fld] = val(it, fld);
    const k = fields.map((x) => labels[x]).join("\u0000");
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].map(([k, value]) => {
    const parts = k.split("\u0000"), labels = {};
    fields.forEach((n, i) => (labels[n] = parts[i]));
    return { labels, value };
  });
}

