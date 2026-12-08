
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
} from "react-icons/fa";
import { toast } from "react-toastify";

// Reuse Doctor Audit Log CSS
import "../Doctor/DoctorAuditLog.css";

const VendorAuditLogs = ({ vendorId, BASE_URL }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    entity_type: "",
    action: "",
    actor_role: "",
    created_from: "",
    created_to: "",
    ordering: "-created_at",
  });

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // ENTITY TYPE OPTIONS
  const entityTypes = [
    "bank_detail",
    "product",
    "product_media",
    "variant",
    "vendor_document",
    "vendor_profile",
  ];

  // ACTION OPTIONS
  const actions = [
    "approved",
    "created",
    "deleted",
    "rejected",
    "suspended",
    "updated",
  ];

  // ACTOR ROLE OPTIONS
  const actorRoles = [
    "admin",
    "doctor",
    "patient",
    "system",
    "vendor",
  ];

  // FETCH VENDOR AUDIT LOGS
  const fetchAuditLogs = useCallback(async () => {
    if (!vendorId || !BASE_URL) return;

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
        if (value) {
          params.append(key, value);
        }
      });

      const response = await fetch(
        `${BASE_URL}/logs/admin/vendors/?${params.toString()}`,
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
        const data = result.data;

        const records = Array.isArray(data)
          ? data
          : data?.results || data?.logs || [];

        setLogs(records);

        const count =
          data?.count ?? data?.total_count ?? records.length;

        setTotalCount(count);

        setTotalPages(
          data?.total_pages ||
            Math.max(1, Math.ceil(count / pageSize))
        );
      } else {
        setLogs([]);
        setTotalCount(0);
        setTotalPages(1);

        toast.error(
          result.message || "Failed to fetch vendor audit logs"
        );
      }
    } catch (error) {
      console.error("Vendor audit log error:", error);

      toast.error("Something went wrong while fetching audit logs");

      setLogs([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [
    vendorId,
    BASE_URL,
    page,
    pageSize,
    search,
    filters,
  ]);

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
      entity_type: "",
      action: "",
      actor_role: "",
      created_from: "",
      created_to: "",
      ordering: "-created_at",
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

  // ACTION BADGE CLASS
  const getActionClass = (value) => {
    switch (value) {
      case "created":
      case "approved":
      case "completed":
      case "confirmed":
      case "refunded":
        return "audit-success";

      case "updated":
      case "rescheduled":
      case "suggested":
        return "audit-info";

      case "rejected":
      case "deleted":
      case "cancelled":
      case "refund_failed":
      case "missed":
      case "suspended":
        return "audit-danger";

      default:
        return "audit-warning";
    }
  };

  // ACTOR BADGE CLASS
  const getActorClass = (role) => {
    switch (role) {
      case "admin":
        return "actor-admin";

      case "doctor":
        return "actor-doctor";

      case "patient":
        return "actor-patient";

      case "system":
        return "actor-system";

      default:
        return "actor-vendor";
    }
  };

  // FORMAT OBJECT VALUES
  const formatValue = (value) => {
    if (value === null || value === undefined || value === "") {
      return "N/A";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value);
  };

  // RENDER DYNAMIC OBJECT VALUES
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
                : formatValue(item)}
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
                      {formatValue(value.from)}
                    </strong>
                  </div>

                  <FaChevronRight className="audit-change-arrow" />

                  <div className="audit-new-value">
                    <span>Updated</span>
                    <strong>
                      {formatValue(value.to)}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="audit-change-value">
                  {typeof value === "object"
                    ? renderObject(value)
                    : formatValue(value)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // CLOSE DRAWER
  const closeDrawer = () => {
    setSelectedLog(null);
  };

  return (
    <div className="consultation-main-card">

      {/* HEADER */}
      <div className="doctor-audit-header">
        <div>
          <h2>Vendor Audit Logs</h2>
          <p>
            Track all vendor activities, changes and actions
            performed on this account
          </p>
        </div>

        <div className="audit-entity-badge">
          Total Logs: {totalCount}
        </div>
      </div>

      {/* FILTER CARD */}
      <div className="audit-filter-card">

        {/* SEARCH */}
        <div className="audit-search-box">
          <FaSearch />

          <input
            type="text"
            placeholder="Search audit logs..."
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

        {/* FILTERS */}
        <div className="audit-filter-grid">

          <div className="audit-filter-field">
            <label>
              <FaFileAlt /> Entity Type
            </label>

            <select
              value={filters.entity_type}
              onChange={(e) =>
                handleFilterChange("entity_type", e.target.value)
              }
            >
              <option value="">All Entity Types</option>

              {entityTypes.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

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
              value={filters.created_to}
              onChange={(e) =>
                handleFilterChange("created_to", e.target.value)
              }
            />
          </div>

        </div>

        {/* RESET */}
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

      {/* TABLE CARD */}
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
                  <td colSpan="7" className="audit-table-message">
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="audit-table-message">
                    No audit logs found
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr key={log.id || index}>

                    <td>
                      {(page - 1) * pageSize + index + 1}
                    </td>

                    <td>
                      <div className="audit-date-cell">
                        <strong>
                          {formatDate(log.created_at)}
                        </strong>

                        <span>
                          {formatTime(log.created_at)}
                        </span>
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
              onClick={() =>
                setPage((prev) => Math.max(1, prev - 1))
              }
            >
              <FaChevronLeft />
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((prev) => prev + 1)
              }
            >
              <FaChevronRight />
            </button>

          </div>

        </div>

      </div>

      {/* VIEW DETAILS DRAWER */}
      {selectedLog && (
        <div
          className="audit-drawer-overlay"
          onClick={closeDrawer}
        >

          <div
            className="audit-right-drawer"
            onClick={(e) => e.stopPropagation()}
          >

            {/* DRAWER HEADER */}
            <div className="audit-drawer-header">

              <div>
                <h2>Vendor Audit Log Details</h2>
                <p>Complete activity information</p>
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
                      {formatLabel(selectedLog.entity_type)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Action</label>
                    <strong>
                      {formatLabel(selectedLog.action)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Date</label>
                    <strong>
                      {formatDate(selectedLog.created_at)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Time</label>
                    <strong>
                      {formatTime(selectedLog.created_at)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Entity ID</label>
                    <strong className="audit-break-text">
                      {selectedLog.entity_id || "N/A"}
                    </strong>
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
                    <label>Role</label>
                    <strong>
                      {formatLabel(selectedLog.actor_role)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Actor Name</label>
                    <strong>
                      {selectedLog.actor?.name ||
                        selectedLog.actor_name ||
                        "N/A"}
                    </strong>
                  </div>

                 

                  <div className="audit-detail-item">
                    <label>Email</label>
                    <strong>
                      {selectedLog.actor?.email ||
                        selectedLog.actor_email ||
                        "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Phone Number</label>
                    <strong>
                      {selectedLog.actor?.phone_number ||
                        selectedLog.actor_phone ||
                        "N/A"}
                    </strong>
                  </div>

                </div>

                {!selectedLog.actor && (
                  <p className="audit-system-note">
                    Actor details are not available for this activity.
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
                    <label>Vendor Name</label>
                    <strong>
                      {selectedLog.vendor?.business_name ||
                        selectedLog.vendor_name ||
                        "N/A"}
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
                      {selectedLog.vendor?.id ||
                        selectedLog.vendor_id ||
                        vendorId ||
                        "N/A"}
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

                {selectedLog.changes &&
                Object.keys(selectedLog.changes).length > 0 ? (
                  renderObject(selectedLog.changes)
                ) : (
                  <p className="audit-no-data">
                    No changes available
                  </p>
                )}

              </div>

              {/* METADATA */}
              <div className="audit-detail-section">

                <h3>Additional Metadata</h3>

                {selectedLog.metadata &&
                Object.keys(selectedLog.metadata).length > 0 ? (
                  renderObject(selectedLog.metadata)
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
                  {selectedLog.note || "No note available"}
                </div>

              </div>

            </div>

            {/* DRAWER FOOTER */}
            <div className="audit-drawer-footer">

              <button
                type="button"
                onClick={closeDrawer}
              >
                Close
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default VendorAuditLogs;
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        