
import React, { useEffect, useState, useCallback } from "react";
import {
  FaSearch,
  FaTimes,
  FaEye,
  FaChevronLeft,
  FaChevronRight,
  FaUser,
  FaFileAlt,
  FaFilter,
} from "react-icons/fa";
import { toast } from "react-toastify";
import "../Doctor/DoctorAuditLog.css";

const CustomerAuditLog = ({ customerId, BASE_URL }) => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);

  // FILTER STATES
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [entityType, setEntityType] = useState("");
  const [entityId, setEntityId] = useState("");
  const [actorId, setActorId] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");

  // DYNAMIC ACTION OPTIONS
  const [actionOptions, setActionOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  // PAGINATION
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalRecords, setTotalRecords] = useState(0);

  const totalPages = Math.ceil(totalRecords / pageSize);

  // ACTOR ROLE OPTIONS
  const actorRoleOptions = [
    "admin",
    "doctor",
    "patient",
    "system",
    "vendor",
  ];

  // ENTITY TYPE OPTIONS
  const entityTypeOptions = [
    "customer_profile",
    "delivery_address",
  ];

  // LABEL FORMAT
  const formatLabel = (value) => {
    if (!value) return "-";

    return String(value)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // FETCH ACTION OPTIONS BASED ON ENTITY TYPE
  const fetchActionOptions = useCallback(async (signal) => {
    if (!BASE_URL || !entityType) {
      setActionOptions([]);
      setOptionsLoading(false);
      return;
    }

    try {
      setOptionsLoading(true);

      const token = sessionStorage.getItem("superadmin_token");

      const params = new URLSearchParams({
        log_type: "customers",
        entity_type: entityType,
      });

      const response = await fetch(
        `${BASE_URL}/logs/admin/options/?${params.toString()}`,
        {
          method: "GET",
          signal,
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
        // Find customers log configuration
        const customerLog = result.data?.logs?.find(
          (item) => item.key === "customers"
        );

        // Get actions from API response
        const actions = customerLog?.choices?.action || [];

        if (!signal.aborted) {
          setActionOptions(
            Array.isArray(actions) ? actions : []
          );
        }
      } else {
        if (!signal.aborted) {
          setActionOptions([]);
          toast.error(
            result.message || "Failed to fetch action options"
          );
        }
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Customer Action Options Error:", error);
        setActionOptions([]);
        toast.error("Unable to fetch action options");
      }
    } finally {
      if (!signal.aborted) {
        setOptionsLoading(false);
      }
    }
  }, [BASE_URL, entityType]);

  // CALL ACTION OPTIONS API WHEN ENTITY TYPE CHANGES
  useEffect(() => {
    if (!entityType) {
      setActionOptions([]);
      setOptionsLoading(false);
      return;
    }

    const controller = new AbortController();

    fetchActionOptions(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchActionOptions, entityType]);

  // FETCH CUSTOMER AUDIT LOGS
  const fetchAuditLogs = useCallback(async () => {
    if (!customerId || !BASE_URL) return;

    try {
      setLoading(true);

      const token = sessionStorage.getItem("superadmin_token");

      const params = new URLSearchParams();

      params.append("customer_id", customerId);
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

      if (entityType) {
        params.append("entity_type", entityType);
      }

      if (entityId.trim()) {
        params.append("entity_id", entityId.trim());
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
        `${BASE_URL}/logs/admin/customers/?${params.toString()}`,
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
        toast.error(
          result.message || "Failed to fetch customer audit logs"
        );
      }
    } catch (error) {
      console.error("Customer Audit Log Error:", error);
      toast.error(
        "Something went wrong while fetching customer audit logs"
      );
    } finally {
      setLoading(false);
    }
  }, [
    customerId,
    BASE_URL,
    page,
    pageSize,
    search,
    action,
    actorRole,
    entityType,
    entityId,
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
    setEntityType("");
    setEntityId("");
    setActorId("");
    setCreatedFrom("");
    setCreatedTo("");
    setActionOptions([]);
    setPage(1);
  };

  // DATE FORMAT
  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // TIME FORMAT
  const formatTime = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // ACTION BADGE CLASS
  const getActionClass = (value) => {
    switch (value) {
      case "created":
        return "audit-success";

      case "updated":
        return "audit-info";

      case "deleted":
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

  // CHECK DATA
  const hasData = (data) => {
    if (data === null || data === undefined) return false;

    if (typeof data === "object") {
      return Object.keys(data).length > 0;
    }

    return String(data).trim() !== "";
  };

  // FORMAT OBJECT VALUES
  const formatObjectValue = (value) => {
    if (value === null || value === undefined) {
      return "N/A";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value);
  };

  // RENDER CHANGES / METADATA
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
              {typeof item === "object" && item !== null
                ? renderObject(item)
                : String(item ?? "N/A")}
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
            value !== null &&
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
                      {formatObjectValue(value.from)}
                    </strong>
                  </div>

                  <FaChevronRight className="audit-change-arrow" />

                  <div className="audit-new-value">
                    <span>Updated</span>
                    <strong>
                      {formatObjectValue(value.to)}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="audit-change-value">
                  {typeof value === "object" && value !== null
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

  // CUSTOMER DETAILS
  const getCustomerName = (log) => {
    const customer = log?.customer;

    if (!customer) return "N/A";

    return (
      customer.name ||
      [customer.first_name, customer.last_name]
        .filter(Boolean)
        .join(" ") ||
      "N/A"
    );
  };

  // CLOSE DRAWER
  const closeDrawer = () => {
    setSelectedAuditLog(null);
  };

  return (
    <div className="consultation-main-card">

      {/* HEADER */}
      <div className="doctor-audit-header">
        <div>
          <h2>Audit Logs</h2>
          <p>
            Track all customer activities, profile changes and
            actions performed on this customer account
          </p>
        </div>
      </div>

      {/* FILTER CARD */}
      <div className="audit-filter-card">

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

        <div className="audit-filter-grid">
           <div className="audit-filter-field">
            <label>Entity Type</label>

            <select
              value={entityType}
              onChange={(e) => {
                const selectedEntity = e.target.value;

                setEntityType(selectedEntity);
                setAction("");
                setActionOptions([]);
                setPage(1);
              }}
            >
              <option value="">All Entities</option>

              {entityTypeOptions.map((item) => (
                <option key={item} value={item}>
                  {formatLabel(item)}
                </option>
              ))}
            </select>
          </div>

          {/* ACTION */}
          <div className="audit-filter-field">
            <label>Action</label>

            <select
              value={action}
              disabled={!entityType || optionsLoading}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            >
              <option value="">
                {!entityType
                  ? "Select Entity Type First"
                  : optionsLoading
                  ? "Loading Actions..."
                  : "All Actions"}
              </option>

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

          {/* ENTITY TYPE */}
         

          {/* ENTITY ID */}
          <div className="audit-filter-field">
            <label>Entity ID</label>

            <input
              type="text"
              placeholder="Enter entity ID"
              value={entityId}
              onChange={(e) => {
                setEntityId(e.target.value);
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
              Reset Filters
            </button>
          </div>

        </div>
      </div>

      {/* TABLE CARD */}
      <div className="audit-table-card">

        <div className="audit-table-heading">
          <div>
            <h3>Activity History</h3>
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
                <th>Date &amp; Time</th>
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
                    Loading audit logs...
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="audit-table-message">
                    No customer audit logs found
                  </td>
                </tr>
              ) : (
                auditLogs.map((log, index) => (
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
              disabled={
                page >= totalPages ||
                loading ||
                totalPages === 0
              }
              onClick={() => setPage((prev) => prev + 1)}
            >
              <FaChevronRight />
            </button>

          </div>
        </div>

      </div>

      {/* RIGHT SIDE DETAILS DRAWER */}
      {selectedAuditLog && (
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
                <h2>Audit Log Details</h2>
                <p>Complete customer activity information</p>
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

                  <div className="audit-detail-item">
                    <label>Audit Log ID</label>
                    <strong className="audit-break-text">
                      {selectedAuditLog.id || "N/A"}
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

                {!selectedAuditLog.actor && (
                  <p className="audit-system-note">
                    This activity was performed automatically by the system.
                  </p>
                )}

              </div>

              {/* CUSTOMER INFORMATION */}
              <div className="audit-detail-section">

                <h3>
                  <FaUser />
                  Customer Information
                </h3>

                <div className="audit-detail-grid">

                  <div className="audit-detail-item">
                    <label>Customer Name</label>
                    <strong>
                      {getCustomerName(selectedAuditLog)}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Customer ID</label>
                    <strong className="audit-break-text">
                      {selectedAuditLog.customer?.id ||
                        customerId ||
                        "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Phone Number</label>
                    <strong>
                      {selectedAuditLog.customer?.phone_number ||
                        "N/A"}
                    </strong>
                  </div>

                  <div className="audit-detail-item">
                    <label>Email</label>
                    <strong>
                      {selectedAuditLog.customer?.email || "N/A"}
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

                {hasData(selectedAuditLog.changes) ? (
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

                {hasData(selectedAuditLog.metadata) ? (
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

export default CustomerAuditLog;
