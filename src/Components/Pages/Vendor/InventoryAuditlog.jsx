
import React, { useEffect, useState, useCallback } from "react";
import {
  FaSearch,
  FaTimes,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaCalendarAlt,
  FaUser,
  FaFileAlt,
  FaFilter,
  FaBox,
  FaStore,
} from "react-icons/fa";
import { toast } from "react-toastify";
import "../Doctor/DoctorAuditLog.css";

const InventoryAuditLog = ({ vendorId, BASE_URL }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    action: "",
    actor_role: "",
    sync_status: "",
    created_from: "",
    created_to: "",
  });

  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const actions = ["set", "add"];
  const actorRoles = ["system", "vendor"];
  const syncStatuses = ["success"];

  // FETCH INVENTORY AUDIT LOGS
  const fetchAuditLogs = useCallback(async () => {
    if (!vendorId || !BASE_URL) {
      setLogs([]);
      setTotalCount(0);
      return;
    }

    try {
      setLoading(true);

      const token = sessionStorage.getItem("superadmin_token");

      if (!token) {
        toast.error("Session expired. Please login again");
        window.location.href = "/login";
        return;
      }

      const params = new URLSearchParams();

      params.append("vendor_id", vendorId);
      params.append("page", page);
      params.append("page_size", pageSize);

      if (search.trim()) {
        params.append("search", search.trim());
      }

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await fetch(
        `${BASE_URL}/logs/admin/inventory/?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        window.location.href = "/login";
        return;
      }

      const result = await response.json();

      if (response.ok && result.success) {
        const data = result.data || {};
        const records = data.results || [];

        setLogs(records);
        setTotalCount(data.count || 0);
        setTotalPages(
          Math.max(1, Math.ceil((data.count || 0) / pageSize))
        );
      } else {
        setLogs([]);
        setTotalCount(0);
        setTotalPages(1);
        toast.error(result.message || "Failed to fetch inventory audit logs");
      }
    } catch (error) {
      console.error("Inventory audit log error:", error);
      toast.error("Something went wrong while fetching inventory audit logs");
      setLogs([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [vendorId, BASE_URL, page, search, filters]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // FILTER CHANGE
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPage(1);
  };

  // RESET FILTERS
  const clearFilters = () => {
    setSearch("");
    setFilters({
      action: "",
      actor_role: "",
      sync_status: "",
      created_from: "",
      created_to: "",
    });
    setPage(1);
  };

  // DATE FORMAT
  const formatDate = (date) => {
    if (!date) return "-";

    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "-";

    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // TIME FORMAT
  const formatTime = (date) => {
    if (!date) return "-";

    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "-";

    return value.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // LABEL FORMAT
  const formatLabel = (value) => {
    if (!value) return "-";

    return String(value)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // ACTION BADGE
  const getActionClass = (value) => {
    switch (value) {
      case "created":
      case "approved":
      case "success":
        return "audit-success";

      case "updated":
      case "set":
        return "audit-info";

      case "deleted":
      case "rejected":
        return "audit-danger";

      default:
        return "audit-warning";
    }
  };

  // ACTOR BADGE
  const getActorClass = (role) => {
    switch (role) {
      case "admin":
        return "actor-admin";
      case "vendor":
        return "actor-vendor";
      case "system":
        return "actor-system";
      default:
        return "actor-patient";
    }
  };

  // FORMAT VALUE
  const formatValue = (value) => {
    if (value === null || value === undefined || value === "") {
      return "N/A";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value);
  };

  // RENDER PREVIOUS -> UPDATED CHANGE
  const renderQuantityChange = (title, previous, updated) => (
    <div className="audit-change-item" key={title}>
      <div className="audit-change-label">{title}</div>

      <div className="audit-from-to">
        <div className="audit-old-value">
          <span>Previous</span>
          <strong>{formatValue(previous)}</strong>
        </div>

        <FaChevronRight className="audit-change-arrow" />

        <div className="audit-new-value">
          <span>Updated</span>
          <strong>{formatValue(updated)}</strong>
        </div>
      </div>
    </div>
  );

  const closeModal = () => {
    setSelectedLog(null);
  };

  return (
    <div className="consultation-main-card">

      {/* HEADER */}
      <div className="doctor-audit-header">
        <div>
          <h2>Inventory Audit Logs</h2>
          <p>
            Track all inventory activities, stock updates and actions
          </p>
        </div>

        <div className="audit-entity-badge">
          Total Logs: {totalCount}
        </div>
      </div>

      {/* FILTER CARD */}
      <div className="audit-filter-card">

        <div className="audit-search-box">
          <FaSearch />

          <input
            type="text"
            placeholder="Search inventory audit logs..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          {search && (
            <FaTimes
              className="audit-clear-search"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            />
          )}
        </div>

        <div className="audit-filter-grid">

          <div className="audit-filter-field">
            <label>
              <FaFilter /> Action
            </label>

            <select
              value={filters.action}
              onChange={(e) =>
                handleFilterChange("action", e.target.value)
              }
            >
              <option value="">All Actions</option>
              {actions.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-filter-field">
            <label>
              <FaUser /> Actor Role
            </label>

            <select
              value={filters.actor_role}
              onChange={(e) =>
                handleFilterChange("actor_role", e.target.value)
              }
            >
              <option value="">All Roles</option>
              {actorRoles.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-filter-field">
            <label>Sync Status</label>

            <select
              value={filters.sync_status}
              onChange={(e) =>
                handleFilterChange("sync_status", e.target.value)
              }
            >
              <option value="">All Status</option>
              {syncStatuses.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-filter-field">
            <label>
              <FaCalendarAlt /> Created From
            </label>

            <input
              type="date"
              value={filters.created_from}
              onChange={(e) =>
                handleFilterChange("created_from", e.target.value)
              }
            />
          </div>

          <div className="audit-filter-field">
            <label>
              <FaCalendarAlt /> Created To
            </label>

            <input
              type="date"
              min={filters.created_from || undefined}
              value={filters.created_to}
              onChange={(e) =>
                handleFilterChange("created_to", e.target.value)
              }
            />
          </div>

        </div>

        <div className="audit-reset-wrap">
          <button
            type="button"
            className="audit-reset-btn"
            onClick={clearFilters}
          >
            <FaFilter />
            Reset Filters
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="audit-table-card">

        <div className="audit-table-heading">
          <div>
            <h3>Activity History</h3>
            <p>
              Showing {logs.length} of {totalCount} records
            </p>
          </div>
        </div>

        <div className="audit-table-responsive">
          <table className="audit-table">
            <thead>
              <tr>
                <th>S.No.</th>
                <th>Date & Time</th>
                <th>Entity Type</th>
                <th>Activity</th>
                <th>Actor Role</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="audit-table-message">
                    Loading inventory audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="audit-table-message">
                    No inventory audit logs found
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr key={log.id || index}>
                    <td>{(page - 1) * pageSize + index + 1}</td>

                    <td>
                      <div className="audit-date-cell">
                        <strong>{formatDate(log.created_at)}</strong>
                        <span>{formatTime(log.created_at)}</span>
                      </div>
                    </td>

                    <td>
                      <span className="audit-entity-badge">
                        Inventory
                      </span>
                    </td>

                    <td>
                      <span
                        className={`audit-action-badge ${getActionClass(
                          log.action
                        )}`}
                      >
                        {formatLabel(log.action)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`audit-actor-badge ${getActorClass(
                          log.actor_role
                        )}`}
                      >
                        {formatLabel(log.actor_role)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="audit-view-btn"
                        title="View Details"
                        onClick={() => setSelectedLog(log)}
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
            Showing{" "}
            {totalCount === 0 ? 0 : (page - 1) * pageSize + 1}
            {" - "}
            {Math.min(page * pageSize, totalCount)}
            {" of "}
            {totalCount}
          </span>

          <div className="audit-pagination-controls">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              <FaChevronLeft />
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
            >
              <FaChevronRight />
            </button>
          </div>
        </div>
      </div>

      {/* DETAILS MODAL / RIGHT DRAWER */}
      {selectedLog && (
        <div
          className="audit-drawer-overlay"
          onClick={closeModal}
        >
          <div
            className="audit-right-drawer"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}
            <div className="audit-drawer-header">
              <div>
                <h2>Inventory Audit Log Details</h2>
                <p>Complete activity information</p>
              </div>

              <button
                type="button"
                className="audit-drawer-close"
                onClick={closeModal}
              >
                <FaTimes />
              </button>
            </div>

            <div className="audit-drawer-body">

              {/* INVENTORY INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaBox />
                  Inventory Information
                </h3>

                <div className="audit-detail-grid">
                  <div className="audit-detail-item">
                    <label>Inventory ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.inventory?.id || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Current Inventory Quantity</label>
                    <strong>
                      {formatValue(selectedLog.inventory?.quantity)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* VENDOR INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaStore />
                  Vendor Information
                </h3>

                <div className="audit-detail-grid">
                  <div className="audit-detail-item">
                    <label>Vendor Name</label>
                    <strong>
                      {selectedLog.vendor?.business_name || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Vendor Code</label>
                    <strong>
                      {selectedLog.vendor?.code || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Vendor ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.vendor?.id || "N/A"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* VARIANT INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaBox />
                  Variant Information
                </h3>

                <div className="audit-detail-grid">
                  <div className="audit-detail-item">
                    <label>Variant ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.variant?.id || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>SKU Code</label>
                    <strong>
                      {selectedLog.variant?.sku_code || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Vendor SKU Code</label>
                    <strong>
                      {selectedLog.variant?.vendor_sku_code || "N/A"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* CHANGES / ACTIVITY DATA */}
              <div className="audit-detail-section">
                <h3>
                  <FaFileAlt />
                  Changes / Activity Data
                </h3>

                <div className="audit-change-list">
                  {renderQuantityChange(
                    "Inventory Quantity",
                    selectedLog.previous_quantity,
                    selectedLog.new_quantity
                  )}

                  {renderQuantityChange(
                    "Added Quantity",
                    selectedLog.previous_quantity,
                    selectedLog.added_quantity
                  )}
                </div>
              </div>

              {/* ACTIVITY INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaFileAlt />
                  Activity Information
                </h3>

                <div className="audit-detail-grid">
                  <div className="audit-detail-item">
                    <label>Entity Type</label>
                    <strong>Inventory</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Action</label>
                    <strong>{formatLabel(selectedLog.action)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Sync Status</label>
                    <strong>{formatLabel(selectedLog.sync_status)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Actor Role</label>
                    <strong>{formatLabel(selectedLog.actor_role)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Date</label>
                    <strong>{formatDate(selectedLog.created_at)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Time</label>
                    <strong>{formatTime(selectedLog.created_at)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Audit Log ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.id || "N/A"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* ACTOR INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaUser />
                  Actor Information
                </h3>

                <div className="audit-detail-grid">
                  <div className="audit-detail-item">
                    <label>Actor Role</label>
                    <strong>{formatLabel(selectedLog.actor_role)}</strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Actor ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.actor?.id || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Phone Number</label>
                    <strong>
                      {selectedLog.actor?.phone_number || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Email</label>
                    <strong>
                      {selectedLog.actor?.email || "N/A"}
                    </strong>
                  </div>
                </div>

                {!selectedLog.actor && (
                  <p className="audit-system-note">
                    This activity was performed automatically by the system.
                  </p>
                )}
              </div>

              {/* DOCUMENTS */}
              <div className="audit-detail-section">
                <h3>
                  <FaFileAlt />
                  Documents
                </h3>

                {selectedLog.documents &&
                Object.keys(selectedLog.documents).length > 0 ? (
                  <pre className="audit-note-box">
                    {JSON.stringify(selectedLog.documents, null, 2)}
                  </pre>
                ) : (
                  <p className="audit-no-data">
                    No documents available
                  </p>
                )}
              </div>

              {/* NOTE */}
              <div className="audit-detail-section">
                <h3>Activity Note</h3>

                <div className="audit-note-box">
                  {selectedLog.note || "No note available"}
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="audit-drawer-footer">
              <button type="button" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryAuditLog;
