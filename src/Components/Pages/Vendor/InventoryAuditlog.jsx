
import React, { useEffect, useState, useCallback } from "react";
import {
  FaSearch,
  FaTimes,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaFileAlt,
  FaUser,
  FaFilter,
} from "react-icons/fa";
import { toast } from "react-toastify";
import "../Doctor/DoctorAuditLog.css";

const InventoryAuditLog = ({ vendorId, BASE_URL }) => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);

  // FILTER STATES
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [inventoryId, setInventoryId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [actorId, setActorId] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");

  // PAGINATION
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalRecords, setTotalRecords] = useState(0);

  const totalPages = Math.ceil(totalRecords / pageSize);

  const actionOptions = [
    "created",
    "updated",
    "deleted",
    "approved",
    "rejected",
    "synced",
    "sync_failed",
  ];

  const actorRoleOptions = [
    "admin",
    "vendor",
    "system",
  ];

  const syncStatusOptions = [
    "success",
    "pending",
    "failed",
  ];

  // FETCH INVENTORY AUDIT LOGS
  const fetchAuditLogs = useCallback(async () => {
    if (!vendorId) {
      setAuditLogs([]);
      setTotalRecords(0);
      return;
    }

    try {
      setLoading(true);

      const token = sessionStorage.getItem("superadmin_token");

      if (!token) {
        toast.error("Session expired. Please login again.");
        window.location.href = "/login";
        return;
      }

      const params = new URLSearchParams();

      // REQUIRED VENDOR ID
      params.append("vendor_id", vendorId);
      params.append("page", page);
      params.append("page_size", pageSize);

      if (search.trim()) {
        params.append("search", search.trim());
      }

      if (action) {
        params.append("action", action);
      }

      if (actorRole) {
        params.append("actor_role", actorRole);
      }

      if (syncStatus) {
        params.append("sync_status", syncStatus);
      }

      if (inventoryId.trim()) {
        params.append("inventory_id", inventoryId.trim());
      }

      if (variantId.trim()) {
        params.append("variant_id", variantId.trim());
      }

      if (actorId.trim()) {
        params.append("actor_id", actorId.trim());
      }

      if (createdFrom) {
        params.append("created_from", createdFrom);
      }

      if (createdTo) {
        params.append("created_to", createdTo);
      }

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
        toast.error("Session expired. Please login again.");
        window.location.href = "/login";
        return;
      }

      const result = await response.json();

      if (response.ok && result.success) {
        setAuditLogs(result.data?.results || []);
        setTotalRecords(result.data?.count || 0);
      } else {
        setAuditLogs([]);
        setTotalRecords(0);
        toast.error(result.message || "Failed to fetch inventory audit logs");
      }
    } catch (error) {
      console.error("Inventory Audit Log Error:", error);
      toast.error("Something went wrong while fetching inventory audit logs");
    } finally {
      setLoading(false);
    }
  }, [
    vendorId,
    BASE_URL,
    page,
    search,
    action,
    actorRole,
    syncStatus,
    inventoryId,
    variantId,
    actorId,
    createdFrom,
    createdTo,
  ]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // RESET FILTERS
  const resetFilters = () => {
    setSearch("");
    setAction("");
    setActorRole("");
    setSyncStatus("");
    setInventoryId("");
    setVariantId("");
    setActorId("");
    setCreatedFrom("");
    setCreatedTo("");
    setPage(1);
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // FORMAT TIME
  const formatTime = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // FORMAT LABEL
  const formatLabel = (value) => {
    if (!value) return "-";

    return String(value)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // ACTION CLASS
  const getActionClass = (value) => {
    switch (value) {
      case "created":
      case "approved":
      case "completed":
      case "synced":
        return "audit-success";

      case "updated":
        return "audit-info";

      case "deleted":
      case "rejected":
      case "sync_failed":
        return "audit-danger";

      default:
        return "audit-warning";
    }
  };

  // ACTOR CLASS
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

  // DYNAMIC OBJECT RENDER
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
          {obj.map((item, index) => (
            <div key={index} className="audit-nested-item">
              {typeof item === "object"
                ? renderObject(item)
                : String(item)}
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
          const isFromTo =
            value &&
            typeof value === "object" &&
            !Array.isArray(value) &&
            ("from" in value || "to" in value);

          return (
            <div className="audit-change-item" key={key}>
              <div className="audit-change-label">
                {formatLabel(key)}
              </div>

              {isFromTo ? (
                <div className="audit-from-to">
                  <div className="audit-old-value">
                    <span>Previous</span>
                    <strong>
                      {value.from == null
                        ? "N/A"
                        : typeof value.from === "object"
                        ? JSON.stringify(value.from)
                        : String(value.from)}
                    </strong>
                  </div>

                  <FaChevronRight className="audit-change-arrow" />

                  <div className="audit-new-value">
                    <span>Updated</span>
                    <strong>
                      {value.to == null
                        ? "N/A"
                        : typeof value.to === "object"
                        ? JSON.stringify(value.to)
                        : String(value.to)}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="audit-change-value">
                  {typeof value === "object"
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

  const closeDrawer = () => {
    setSelectedAuditLog(null);
  };

  return (
    <div className="inventory-audit-content">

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

          {/* ACTION */}
          <div className="audit-filter-field">
            <label>Action</label>
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Actions</option>
              {actionOptions.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          {/* ACTOR ROLE */}
          <div className="audit-filter-field">
            <label>Actor Role</label>
            <select
              value={actorRole}
              onChange={(e) => {
                setActorRole(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Roles</option>
              {actorRoleOptions.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          {/* SYNC STATUS */}
          <div className="audit-filter-field">
            <label>Sync Status</label>
            <select
              value={syncStatus}
              onChange={(e) => {
                setSyncStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Status</option>
              {syncStatusOptions.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          {/* INVENTORY ID */}
          <div className="audit-filter-field">
            <label>Inventory ID</label>
            <input
              type="text"
              placeholder="Enter inventory ID"
              value={inventoryId}
              onChange={(e) => {
                setInventoryId(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* VARIANT ID */}
          <div className="audit-filter-field">
            <label>Variant ID</label>
            <input
              type="text"
              placeholder="Enter variant ID"
              value={variantId}
              onChange={(e) => {
                setVariantId(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* ACTOR ID */}
          <div className="audit-filter-field">
            <label>Actor ID</label>
            <input
              type="text"
              placeholder="Enter actor ID"
              value={actorId}
              onChange={(e) => {
                setActorId(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* FROM DATE */}
          <div className="audit-filter-field">
            <label>From Date</label>
            <input
              type="date"
              value={createdFrom}
              onChange={(e) => {
                setCreatedFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* TO DATE */}
          <div className="audit-filter-field">
            <label>To Date</label>
            <input
              type="date"
              value={createdTo}
              min={createdFrom || undefined}
              onChange={(e) => {
                setCreatedTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* RESET */}
          <div className="audit-reset-wrap">
            <button
              type="button"
              className="audit-reset-btn"
              onClick={resetFilters}
            >
              <FaFilter />
              Clear Filters
            </button>
          </div>

        </div>
      </div>

      {/* TABLE CARD */}
      <div className="audit-table-card">

        <div className="audit-table-heading">
          <div>
            <h3>Inventory Activity History</h3>
            <p>
              Showing {auditLogs.length} of {totalRecords} records
            </p>
          </div>
        </div>

        <div className="audit-table-responsive">
          <table className="audit-table">

            <thead>
              <tr>
                <th>Id</th>
                <th>Date & Time</th>
                <th>Entity Type</th>
                <th>Activity</th>
                <th>Actor Role</th>
                <th>Description</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="audit-table-message">
                    Loading inventory audit logs...
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="audit-table-message">
                    No inventory audit logs found
                  </td>
                </tr>
              ) : (
                auditLogs.map((log, index) => (
                  <tr key={log.id}>

                    <td>
                      {(page - 1) * pageSize + index + 1}
                    </td>

                    <td>
                      <div className="audit-date-cell">
                        <strong>{formatDate(log.created_at)}</strong>
                        <span>{formatTime(log.created_at)}</span>
                      </div>
                    </td>

                    <td>
                      <span className="audit-entity-badge">
                        {formatLabel(log.entity_type)}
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
                      <div className="audit-note-cell">
                        {log.note || "-"}
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="audit-view-btn"
                        title="View Details"
                        onClick={() => setSelectedAuditLog(log)}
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
            {totalRecords === 0
              ? 0
              : (page - 1) * pageSize + 1}
            {" - "}
            {Math.min(page * pageSize, totalRecords)}
            {" of "}
            {totalRecords}
          </span>

          <div className="audit-pagination-controls">

            <button
              type="button"
              disabled={page === 1 || loading}
              onClick={() =>
                setPage((prev) => Math.max(1, prev - 1))
              }
            >
              <FaChevronLeft />
            </button>

            <span>
              Page {page} of {Math.max(totalPages, 1)}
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

      {/* ACTION DETAILS DRAWER */}
      {selectedAuditLog && (
        <div
          className="audit-drawer-overlay"
          onClick={closeDrawer}
        >
          <div
            className="audit-right-drawer"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="audit-drawer-header">
              <div>
                <h2>Inventory Audit Log Details</h2>
                <p>Complete inventory activity information</p>
              </div>

              <button
                type="button"
                className="audit-drawer-close"
                onClick={closeDrawer}
              >
                <FaTimes />
              </button>
            </div>

            <div className="audit-drawer-body">

              {/* ACTIVITY INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaFileAlt />
                  Activity Information
                </h3>

                <div className="audit-detail-grid">

                  <div className="audit-detail-item">
                    <label>Entity Type</label>
                    <strong>
                      {formatLabel(selectedAuditLog.entity_type)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Action</label>
                    <strong>
                      {formatLabel(selectedAuditLog.action)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Actor Role</label>
                    <strong>
                      {formatLabel(selectedAuditLog.actor_role)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Date</label>
                    <strong>
                      {formatDate(selectedAuditLog.created_at)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Time</label>
                    <strong>
                      {formatTime(selectedAuditLog.created_at)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Entity ID</label>
                    <strong className="audit-break-text">
                      {selectedAuditLog.entity_id || "N/A"}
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
                    <label>Role</label>
                    <strong>
                      {formatLabel(selectedAuditLog.actor_role)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Actor ID</label>
                    <strong className="audit-break-text">
                      {selectedAuditLog.actor?.id || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Phone Number</label>
                    <strong>
                      {selectedAuditLog.actor?.phone_number || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Email</label>
                    <strong>
                      {selectedAuditLog.actor?.email || "N/A"}
                    </strong>
                  </div>

                </div>

                {selectedAuditLog.actor === null && (
                  <p className="audit-system-note">
                    This activity was performed automatically by the system.
                  </p>
                )}
              </div>

              {/* VENDOR INFORMATION */}
              <div className="audit-detail-section">
                <h3>
                  <FaUser />
                  Vendor Information
                </h3>

                <div className="audit-detail-grid">

                  <div className="audit-detail-item">
                    <label>Vendor ID</label>
                    <strong className="audit-break-text">
                      {selectedAuditLog.vendor?.id || vendorId || "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Vendor Name</label>
                    <strong>
                      {selectedAuditLog.vendor?.name || "N/A"}
                    </strong>
                  </div>

                </div>
              </div>

              {/* CHANGES */}
              <div className="audit-detail-section">
                <h3>
                  <FaFileAlt />
                  Changes / Activity Data
                </h3>

                {selectedAuditLog.changes &&
                Object.keys(selectedAuditLog.changes).length > 0 ? (
                  renderObject(selectedAuditLog.changes)
                ) : (
                  <p className="audit-no-data">
                    No changes available
                  </p>
                )}
              </div>

              {/* METADATA */}
              <div className="audit-detail-section">
                <h3>Additional Metadata</h3>

                {selectedAuditLog.metadata &&
                Object.keys(selectedAuditLog.metadata).length > 0 ? (
                  renderObject(selectedAuditLog.metadata)
                ) : (
                  <p className="audit-no-data">
                    No additional metadata available
                  </p>
                )}
              </div>

              {/* NOTE */}
              <div className="audit-detail-section">
                <h3>Activity Note</h3>

                <div className="audit-note-box">
                  {selectedAuditLog.note || "No note available"}
                </div>
              </div>

            </div>

            <div className="audit-drawer-footer">
              <button type="button" onClick={closeDrawer}>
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
