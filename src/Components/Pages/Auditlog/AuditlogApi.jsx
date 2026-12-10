import BASE_URL from "../../../Base"; // same import as Disease.jsx - adjust the ../ depth to where this file lives
import { STATIC_AUDIT_CONFIG } from "./auditConfig";

// GET {{base_url}}/logs/admin/options/  (confirmed in the API docs).
// If it ever fails, the page falls back to the built-in config from auditConfig.js.
const FILTERS_PATH = "/logs/admin/options/";

const getHeaders = () => ({
  Accept: "application/json",
  "Content-Type": "application/json",
  Authorization: `Bearer ${sessionStorage.getItem("superadmin_token")}`,
  "ngrok-skip-browser-warning": "true",
});

const toQuery = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) q.append(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

async function request(path, params, signal) {
  if (!sessionStorage.getItem("superadmin_token")) {
    const err = new Error("Session expired. Please login again");
    err.status = 401;
    throw err;
  }
  const res = await fetch(`${BASE_URL}${path}${toQuery(params)}`, {
    method: "GET",
    headers: getHeaders(),
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    const err = new Error("Session expired. Please login again");
    err.status = res.status;
    throw err;
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json;
}


export const fetchAuditFilters = async (signal) => {
  try {
    const d = await request(FILTERS_PATH, {}, signal).then((r) => r.data);
    if (d?.logs?.length) return d;
    return STATIC_AUDIT_CONFIG;
  } catch (e) {
    if (e.name === "AbortError" || e.status === 401 || e.status === 403) throw e;
    return STATIC_AUDIT_CONFIG; // wrong path / server error -> fall back to built-in config
  }
};


export const fetchAuditLogById = async (path, id, signal) => {
  const d = await request(path, { id }, signal).then((r) => r.data);
  const rec = d?.results ? d.results[0] : d;
  return rec && rec.id ? rec : null;
};


export const fetchAuditLogs = (path, params, signal) =>
  request(path, params, signal).then((r) => r.data);
