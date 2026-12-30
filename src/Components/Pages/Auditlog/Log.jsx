
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaSearch,
  FaTimes,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaUser,
  FaFileAlt,
  FaFilter,
  FaShieldAlt,
  FaHistory,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";

import {
  fetchAuditFilters,
  fetchAuditLogs,
  fetchAuditLogById,
  fetchAuditEntityActions,
} from "./AuditlogApi";

import "./Log.css";


const formatDate = (d) =>
  !d
    ? "-"
    : new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

const formatTime = (d) =>
  !d
    ? "-"
    : new Date(d).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

const formatLabel = (v) =>
  !v
    ? "-"
    : String(v)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

const SUCCESS = [
  "created", "approved", "completed", "confirmed",
  "refunded", "captured", "activated", "published",
  "redeemed", "success", "sent", "payment_captured",
  "refund_approved", "return_approved",
];

const INFO = [
  "updated", "rescheduled", "suggested", "add",
  "set", "sequenced", "call_started", "call_ended",
];

const DANGER = [
  "rejected", "deleted", "cancelled", "refund_failed",
  "missed", "failed", "skipped", "suspended",
  "deactivated", "refund_rejected", "return_rejected",
];

const getActionClass = (v) =>
  SUCCESS.includes(v)
    ? "audit-success"
    : INFO.includes(v)
    ? "audit-info"
    : DANGER.includes(v)
    ? "audit-danger"
    : "audit-warning";

const getActorClass = (r) =>
  ({
    admin: "actor-admin",
    doctor: "actor-doctor",
    patient: "actor-patient",
    customer: "actor-patient",
    system: "actor-system",
  }[r] || "actor-vendor");

const relatedOf = (r) =>
  r.doctor ||
  r.vendor ||
  r.customer ||
  r.inventory ||
  r.inventory_item ||
  r.product ||
  r.item ||
  null;

const relatedName = (entity) => {
  if (!entity) return "";

  if (typeof entity === "string") return entity;

  return (
    [entity.first_name, entity.last_name].filter(Boolean).join(" ") ||
    entity.name ||
    entity.vendor_name ||
    entity.customer_name ||
    entity.doctor_name ||
    entity.inventory_name ||
    entity.product_name ||
    entity.item_name ||
    entity.title ||
    entity.business_name ||
    ""
  );
};

const getLogRelatedName = (log) => {
  const entity = relatedOf(log);

  return (
    relatedName(entity) ||
    log.doctor_name ||
    log.vendor_name ||
    log.customer_name ||
    log.inventory_name ||
    log.product_name ||
    log.item_name ||
    ""
  );
};

const getRelatedLabel = (log) => {
  if (log.doctor) return "Doctor";
  if (log.vendor) return "Vendor";
  if (log.customer) return "Customer";
  if (log.inventory || log.inventory_item) return "Inventory";
  if (log.product) return "Product";
  if (log.item) return "Item";
  return "Related Entity";
};

const getNameColumnTitle = (activeKey) => {
  const key = String(activeKey || "").toLowerCase();

  if (key.includes("doctor")) return "Doctor Name";
  if (key.includes("vendor")) return "Vendor Name";
  if (key.includes("customer")) return "Customer Name";
  if (key.includes("inventory")) return "Inventory Name";
  if (key.includes("product")) return "Product Name";

  return "Name";
};

const ORDERING = [
  { value: "-created_at", label: "Newest first" },
  { value: "created_at", label: "Oldest first" },
];

const PAGE_SIZES = [10, 20, 50, 100];



const ActionBadge = ({ v }) =>
  v ? (
    <span className={`audit-action-badge ${getActionClass(v)}`}>
      {formatLabel(v)}
    </span>
  ) : (
    "-"
  );

const ActorBadge = ({ v }) =>
  v ? (
    <span className={`audit-actor-badge ${getActorClass(v)}`}>
      {formatLabel(v)}
    </span>
  ) : (
    "-"
  );

const dateCell = (l) => (
  <div className="audit-date-cell">
    <strong>{formatDate(l.created_at)}</strong>
    <span>{formatTime(l.created_at)}</span>
  </div>
);


const COLUMNS = {
  default: [
    ["Date & Time", dateCell],
    [
      "Entity Type",
      (l) => (
        <span className="audit-entity-badge">
          {formatLabel(l.entity_type)}
        </span>
      ),
    ],
    ["Activity", (l) => <ActionBadge v={l.action} />],
    ["Actor Role", (l) => <ActorBadge v={l.actor_role} />],
    [
      "Name",
      (l) => (
        <div className="audit-doctor-name">
          {getLogRelatedName(l) || "-"}
        </div>
      ),
    ],
  ],

  inventory: [
    ["Date & Time", dateCell],
    ["Activity", (l) => <ActionBadge v={l.action} />],
    ["Sync Status", (l) => <ActionBadge v={l.sync_status} />],
    ["Actor Role", (l) => <ActorBadge v={l.actor_role} />],
    [
      "Vendor Name",
      (l) => (
        <div className="audit-doctor-name">
          {l.vendor?.business_name || relatedName(l.vendor) || "-"}
        </div>
      ),
    ],
    [
      "Inventory Reference",
      (l) => (
        <div className="audit-note-cell audit-break-text">
          {l.inventory?.id || l.inventory_id || "-"}
        </div>
      ),
    ],
    [
      "Quantity",
      (l) => (
        <strong>
          {l.new_quantity ?? l.inventory?.quantity ?? "-"}
        </strong>
      ),
    ],
  ],

  notifications: [
    ["Date & Time", dateCell],
    [
      "Event",
      (l) => (
        <span className="audit-entity-badge">
          {formatLabel(l.event)}
        </span>
      ),
    ],
    [
      "Channel",
      (l) => (
        <span className="audit-entity-badge">
          {formatLabel(l.channel)}
        </span>
      ),
    ],
    ["Status", (l) => <ActionBadge v={l.status} />],
    [
      "Recipient",
      (l) => (
        <div className="audit-note-cell audit-break-text">
          {l.recipient_user_id || "-"}
        </div>
      ),
    ],
  ],
};



const show = (v) =>
  v === null || v === undefined
    ? "N/A"
    : typeof v === "object"
    ? JSON.stringify(v)
    : String(v);

const renderObject = (obj) => {
  if (obj === null || obj === undefined) {
    return <span className="audit-muted">N/A</span>;
  }

  if (typeof obj !== "object") {
    return String(obj);
  }

  if (Array.isArray(obj)) {
    if (!obj.length) return "No data";

    return (
      <div className="audit-nested-list">
        {obj.map((it, i) => (
          <div key={i} className="audit-nested-item">
            {typeof it === "object" ? renderObject(it) : String(it)}
          </div>
        ))}
      </div>
    );
  }

  const entries = Object.entries(obj);

  if (!entries.length) return "No data";

  return (
    <div className="audit-change-list">
      {entries.map(([key, value]) => {
        const fromTo =
          value &&
          typeof value === "object" &&
          !Array.isArray(value) &&
          ("from" in value || "to" in value);

        return (
          <div className="audit-change-item" key={key}>
            <div className="audit-change-label">
              {formatLabel(key)}
            </div>

            {fromTo ? (
              <div className="audit-from-to">
                <div className="audit-old-value">
                  <span>Previous</span>
                  <strong>{show(value.from)}</strong>
                </div>

                <FaChevronRight className="audit-change-arrow" />

                <div className="audit-new-value">
                  <span>Updated</span>
                  <strong>{show(value.to)}</strong>
                </div>
              </div>
            ) : (
              <div className="audit-change-value">
                {typeof value === "object" && value
                  ? renderObject(value)
                  : String(value ?? "N/A")}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};



const Item = ({ label, value, brk }) => (
  <div className="audit-detail-item">
    <label>{label}</label>
    <strong className={brk ? "audit-break-text" : ""}>
      {value || value === 0 ? value : "N/A"}
    </strong>
  </div>
);

const Section = ({ icon, title, children }) => (
  <div className="audit-detail-section">
    <h3>
      {icon}
      {title}
    </h3>
    {children}
  </div>
);



function AuditDrawer({ log, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rel = relatedOf(log);
  const relLabel = getRelatedLabel(log);

  const isInventoryLog = Boolean(
    log.inventory ||
    log.previous_quantity !== undefined ||
    log.new_quantity !== undefined
  );

  const inventoryActivity = {
    previous_quantity: log.previous_quantity,
    added_quantity: log.added_quantity,
    new_quantity: log.new_quantity,
    current_quantity: log.inventory?.quantity,
    variant_sku: log.variant?.sku_code,
    vendor_sku: log.variant?.vendor_sku_code,
    sync_status: log.sync_status,
  };

  const hasInventoryActivity =
    isInventoryLog &&
    Object.values(inventoryActivity).some(
      (value) => value !== undefined && value !== null
    );

  const description =
    log.note ||
    log.description ||
    log.metadata?.description ||
    "No description available";

  const hasChanges =
    log.changes && Object.keys(log.changes).length > 0;

  const hasMeta =
    log.metadata && Object.keys(log.metadata).length > 0;

  const scalars = Object.entries(log).filter(
    ([, v]) => v === null || typeof v !== "object"
  );

  return (
    <div className="audit-drawer-overlay" onClick={onClose}>
      <div
        className="audit-right-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="audit-drawer-header">
          <div>
            <h2>Audit Log Details</h2>
            <p>Complete activity information</p>
          </div>

          <button
            type="button"
            className="audit-drawer-close"
            onClick={onClose}
          >
            <FaTimes />
          </button>
        </div>

        <div className="audit-drawer-body">
          <Section icon={<FaFileAlt />} title="Activity Information">
            <div className="audit-detail-grid">
              {log.entity_type ? (
                <>
                  <Item label="Entity Type" value={formatLabel(log.entity_type)} />
                  <Item label="Action" value={formatLabel(log.action)} />
                  <Item label="Actor Role" value={formatLabel(log.actor_role)} />
                  <Item label="Date" value={formatDate(log.created_at)} />
                  <Item label="Time" value={formatTime(log.created_at)} />
                  <Item label="Entity ID" value={log.entity_id} brk />
                </>
              ) : (
                scalars.map(([k, v]) => (
                  <Item
                    key={k}
                    label={formatLabel(k)}
                    value={
                      k === "created_at"
                        ? `${formatDate(v)} ${formatTime(v)}`
                        : String(v ?? "")
                    }
                    brk
                  />
                ))
              )}
            </div>
          </Section>

          {log.actor_role && (
            <Section icon={<FaUser />} title="Actor Information">
              <div className="audit-detail-grid">
                <Item label="Role" value={formatLabel(log.actor_role)} />
                <Item label="Actor ID" value={log.actor?.id} brk />
                <Item label="Phone Number" value={log.actor?.phone_number} />
                <Item label="Email" value={log.actor?.email} />
              </div>

              {log.actor === null && (
                <p className="audit-system-note">
                  This activity was performed automatically by the system.
                </p>
              )}
            </Section>
          )}

          {log.vendor && (
            <Section icon={<FaUser />} title="Vendor Information">
              <div className="audit-detail-grid">
                <Item
                  label="Vendor Name"
                  value={log.vendor.business_name || relatedName(log.vendor)}
                />
                <Item label="Vendor Code" value={log.vendor.code} />
                <Item label="Vendor ID" value={log.vendor.id} brk />
              </div>
            </Section>
          )}

          {log.inventory && (
            <Section icon={<FaFileAlt />} title="Inventory Information">
              <div className="audit-detail-grid">
                <Item label="Inventory ID" value={log.inventory.id} brk />
                <Item label="Current Quantity" value={log.inventory.quantity} />
                <Item label="Variant SKU" value={log.variant?.sku_code} />
                <Item label="Vendor SKU" value={log.variant?.vendor_sku_code} />
              </div>
            </Section>
          )}

          {!isInventoryLog && (rel || getLogRelatedName(log)) && (
            <Section icon={<FaUser />} title={`${relLabel} Information`}>
              <div className="audit-detail-grid">
                <Item label={`${relLabel} Name`} value={getLogRelatedName(log)} />
                <Item
                  label={`${relLabel} ID`}
                  value={rel?.id || rel?.inventory_id || rel?.product_id}
                  brk
                />
              </div>
            </Section>
          )}

          <Section icon={<FaFileAlt />} title="Changes / Activity Data">
            {hasChanges ? (
              renderObject(log.changes)
            ) : hasInventoryActivity ? (
              renderObject(inventoryActivity)
            ) : (
              <p className="audit-no-data">No changes available</p>
            )}
          </Section>

          <Section title="Additional Metadata">
            {hasMeta ? (
              renderObject(log.metadata)
            ) : (
              <p className="audit-no-data">
                No additional metadata available
              </p>
            )}
          </Section>

          <Section icon={<FaFileAlt />} title="Description">
            <div className="audit-note-box">{description}</div>
          </Section>
        </div>

        <div className="audit-drawer-footer">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ================= PAGINATION =================

const pageWindow = (page, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const out = [1];
  const s = Math.max(2, page - 1);
  const e = Math.min(total - 1, page + 1);

  if (s > 2) out.push("…");

  for (let i = s; i <= e; i++) {
    out.push(i);
  }

  if (e < total - 1) out.push("…");

  out.push(total);

  return out;
};

// ================= MAIN COMPONENT =================

export default function Log({
  logKey,
  fixedParams,
  embedded = false,
}) {
  const navigate = useNavigate();

  const fixedKey = JSON.stringify(fixedParams || {});

  const fixed = useMemo(
    () => JSON.parse(fixedKey),
    [fixedKey]
  );

  const [config, setConfig] = useState(null);
  
  const [active, setActive] = useState(null);
  const [params, setParams] = useState({});
  const [searchText, setSearchText] = useState("");
  const [actionOptions, setActionOptions] = useState([]);
const [actionLoading, setActionLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [data, setData] = useState({
    count: 0,
    results: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // ================= ERROR HANDLING =================

  const handleErr = useCallback(
    (e) => {
      if (e.name === "AbortError") return;

      if (e.status === 401 || e.status === 403) {
        sessionStorage.removeItem("superadmin_token");

        toast.error("Session expired. Please login again.");

        navigate("/login");
        return;
      }

      setError(e.message || "Failed to fetch audit logs");

      toast.error(e.message || "Failed to fetch audit logs");
    },
    [navigate]
  );

 

  useEffect(() => {
    const ctrl = new AbortController();

    fetchAuditFilters(ctrl.signal)
      .then((d) => {
        const filteredLogs = (d.logs || []).filter(
          (item) => item.key !== "notifications"
        );

        setConfig({
          ...d,
          logs: filteredLogs,
        });

        setActive(logKey || filteredLogs[0]?.key || null);
      })
      .catch(handleErr);

    return () => ctrl.abort();
  }, [handleErr, logKey]);

  const log = useMemo(
    () => config?.logs.find((l) => l.key === active),
    [config, active]
  );

  useEffect(() => {
  if (!log) return;

  if (!log.choices?.entity_type) {
    setActionOptions(log.choices?.action || []);
    return;
  }

  const entityType = params.entity_type;

  if (!entityType) {
    setActionOptions(log.choices?.action || []);
    return;
  }

  const ctrl = new AbortController();

  const loadActions = async () => {
    try {
      setActionLoading(true);
      setActionOptions([]);

      const actions = await fetchAuditEntityActions(
        active,
        entityType,
        ctrl.signal
      );

      setActionOptions(actions);
    } catch (error) {
      if (error.name !== "AbortError") {
        setActionOptions(log.choices?.action || []);
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setActionLoading(false);
      }
    }
  };

  loadActions();

  return () => ctrl.abort();
}, [active, params.entity_type, log]);
  // ================= FILTER FUNCTIONS =================

  const setFilter = (k, v) => {
    setParams((p) => ({
      ...p,
      [k]: v,
    }));

    setPage(1);
  };

  // Search API only when user clicks Search or presses Enter
  const handleSearch = () => {
    const value = searchText.trim();

    setParams((prev) => ({
      ...prev,
      search: value,
    }));

    setPage(1);
  };

  const resetFilters = () => {
    setParams({});
    setSearchText("");
    setPage(1);
  };

  const switchTab = (key) => {
    setActive(key);
    resetFilters();

    setData({
      count: 0,
      results: [],
    });
  };

  // ================= OPEN LOG DETAILS =================

  const openLog = (row) => {
    setSelected(row);

    fetchAuditLogById(log.path, row.id)
      .then((rec) => {
        if (rec) {
          setSelected((cur) =>
            cur?.id === rec.id
              ? {
                  ...cur,
                  ...rec,
                }
              : cur
          );
        }
      })
      .catch(() => {});
  };// ================= FETCH AUDIT LOGS =================

useEffect(() => {
  if (!log?.path) {
    setLoading(false);
    return;
  }

  const controller = new AbortController();

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const queryParams = {
        ...fixed,
        ...params,
        page,
        page_size: pageSize,
      };

      const response = await fetchAuditLogs(
        log.path,
        queryParams,
        controller.signal
      );

      if (controller.signal.aborted) return;

      setData({
        count: response?.count || 0,
        results: response?.results || [],
      });
    } catch (err) {
      if (err.name === "AbortError") return;

      setError(err.message || "Failed to fetch audit logs");

      setData({
        count: 0,
        results: [],
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  loadLogs();

  return () => controller.abort();
}, [log, params, page, pageSize, fixed, reloadKey]);


  // ================= PAGINATION VALUES =================

  const has = (k) => log?.filters?.includes(k);

  const cols = COLUMNS[active] || COLUMNS.default;

  const totalPages = Math.max(
    1,
    Math.ceil(data.count / pageSize)
  );

  const from = data.count
    ? (page - 1) * pageSize + 1
    : 0;

  const to = Math.min(page * pageSize, data.count);

  // ================= UI =================

  return (
    <div>
      {/* HEADER */}

      <div className="audit-page-header">
        <div className="audit-page-heading">
          <div className="audit-page-icon">
            <FaShieldAlt />
          </div>

          <div>
            <h1>Audit Log Management</h1>
            <p>
              Track, review and monitor activities across the platform.
            </p>
          </div>
        </div>

        <div className="audit-header-tag">
          <span className="audit-live-dot" />
          Activity Monitoring
        </div>
      </div>

      <div className="consultation-main-card">

        {/* TABS */}

        {!logKey && config && (
          <div className="audit-tabs">
            {config.logs.map((l) => (
              <button
                key={l.key}
                type="button"
                className={`audit-tab ${
                  l.key === active ? "active" : ""
                }`}
                onClick={() => switchTab(l.key)}
              >
                {formatLabel(l.key)}
              </button>
            ))}
          </div>
        )}

        {log && (
          <>


            <div className="audit-filter-card">
              <div className="audit-filter-heading">
                <div className="audit-filter-heading-icon">
                  <FaFilter />
                </div>

                <div>
                  <h3>Filter Activity</h3>
                  <p>
                    Find specific records using the filters below.
                  </p>
                </div>
              </div>


              {has("search") && (
                <div className="audit-search-box">
                  {/* <FaSearch /> */}

                  <input
                    type="text"
                    placeholder="Search audit logs..."
                    value={searchText}
                    onChange={(e) =>
                      setSearchText(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSearch();
                      }
                    }}
                  />

                  {searchText && (
                    <FaTimes
                      className="audit-clear-search"
                      title="Clear search"
                      onClick={() => setSearchText("")}
                    />
                  )}

                  <button
                    type="button"
                    className="audit-search-btn"
                    onClick={handleSearch}
                  >
                    <FaSearch />
                    Search
                  </button>
                </div>
              )}

              <div className="audit-filter-grid">

              {Object.keys(log.choices || {}).map((k) => {
  const options =
    k === "action"
      ? actionOptions
      : log.choices[k] || [];

  return (
    <div className="audit-filter-field" key={k}>
      <label>{formatLabel(k)}</label>

      <select
        value={params[k] || ""}
        disabled={k === "action" && actionLoading}
        onChange={(e) => {
          const value = e.target.value;

          if (k === "entity_type") {
            setParams((prev) => ({
              ...prev,
              entity_type: value,
              action: "",
            }));

            setPage(1);
          } else {
            setFilter(k, value);
          }
        }}
      >
        <option value="">
          {k === "action" && actionLoading
            ? "Loading actions..."
            : "All"}
        </option>

        {options.map((o) => (
          <option key={o} value={o}>
            {formatLabel(o)}
          </option>
        ))}
      </select>
    </div>
  );
})}

                {has("created_from") && (
                  <div className="audit-filter-field">
                    <label>From Date</label>

                    <input
                      type="date"
                      value={params.created_from || ""}
                      onChange={(e) =>
                        setFilter("created_from", e.target.value)
                      }
                    />
                  </div>
                )}

                {has("created_to") && (
                  <div className="audit-filter-field">
                    <label>To Date</label>

                    <input
                      type="date"
                      value={params.created_to || ""}
                      onChange={(e) =>
                        setFilter("created_to", e.target.value)
                      }
                    />
                  </div>
                )}

                {has("amount_min") && (
                  <div className="audit-filter-field">
                    <label>Min Amount</label>

                    <input
                      type="number"
                      min="0"
                      value={params.amount_min || ""}
                      onChange={(e) =>
                        setFilter("amount_min", e.target.value)
                      }
                    />
                  </div>
                )}

                {has("amount_max") && (
                  <div className="audit-filter-field">
                    <label>Max Amount</label>

                    <input
                      type="number"
                      min="0"
                      value={params.amount_max || ""}
                      onChange={(e) =>
                        setFilter("amount_max", e.target.value)
                      }
                    />
                  </div>
                )}

                {has("ordering") && (
                  <div className="audit-filter-field">
                    <label>Sort By</label>

                    <select
                      value={params.ordering || "-created_at"}
                      onChange={(e) =>
                        setFilter("ordering", e.target.value)
                      }
                    >
                      {ORDERING.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="audit-reset-wrap">
                  <button
                    type="button"
                    className="audit-reset-btn"
                    onClick={resetFilters}
                  >
                    <FaFilter />
                    Reset Filters
                  </button>
                </div>

              </div>
            </div>

            {/* TABLE */}

            <div className="audit-table-card">

              <div className="audit-table-heading">
                <div className="audit-history-title">
                  <div className="audit-history-icon">
                    <FaHistory />
                  </div>

                  <div>
                    <h3>Activity History</h3>
                    <p>
                      Review the latest actions and changes recorded in the system.
                    </p>
                  </div>
                </div>

                <div className="audit-record-count">
                  <strong>{data.count}</strong>
                  <span>Total Records</span>
                </div>
              </div>

              <div className="audit-table-responsive">
                <table className="audit-table">

                  <thead>
                    <tr>
                      <th>Id</th>

                      {cols.map(([h]) => (
                        <th key={h}>
                          {h === "Name"
                            ? getNameColumnTitle(active)
                            : h}
                        </th>
                      ))}

                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={cols.length + 2}
                          className="audit-table-message"
                        >
                          Loading audit logs...
                        </td>
                      </tr>
                    ) : error ? (
                      <tr>
                        <td
                          colSpan={cols.length + 2}
                          className="audit-table-message"
                        >
                          {error}

                          <button
                            type="button"
                            className="audit-retry"
                            onClick={() =>
                              setReloadKey((k) => k + 1)
                            }
                          >
                            Try again
                          </button>
                        </td>
                      </tr>
                    ) : data.results.length === 0 ? (
                      <tr>
                        <td
                          colSpan={cols.length + 2}
                          className="audit-table-message"
                        >
                          No audit logs found
                        </td>
                      </tr>
                    ) : (
                      data.results.map((l, i) => (
                        <tr key={l.id}>
                          <td>
                            {(page - 1) * pageSize + i + 1}
                          </td>

                          {cols.map(([h, render]) => (
                            <td key={h}>{render(l)}</td>
                          ))}

                          <td>
                            <button
                              type="button"
                              className="audit-view-btn"
                              title="View Details"
                              onClick={() => openLog(l)}
                            >
                              <FaEye />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>

                </table>
              </div>

              {/* PAGINATION */}

              <div className="audit-pagination">

                <span>
                  Showing {from} - {to} of {data.count}
                </span>

                <div className="audit-pagination-controls">

                  <button
                    disabled={page === 1 || loading}
                    onClick={() =>
                      setPage((p) => Math.max(1, p - 1))
                    }
                  >
                    <FaChevronLeft />
                  </button>

                  {pageWindow(page, totalPages).map((p, i) =>
                    p === "…" ? (
                      <span
                        key={`d${i}`}
                        className="audit-dots"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        className={`audit-page-btn ${
                          p === page ? "active" : ""
                        }`}
                        disabled={loading}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <FaChevronRight />
                  </button>

                  <select
                    className="audit-page-size"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n} / page
                      </option>
                    ))}
                  </select>

                </div>
              </div>

            </div>
          </>
        )}

        {/* DRAWER */}

        {selected && (
          <AuditDrawer
            log={selected}
            onClose={() => setSelected(null)}
          />
        )}

        {!embedded && (
          <ToastContainer
            position="top-center"
            autoClose={2000}
          />
        )}

      </div>
    </div>
  );
}
