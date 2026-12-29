
import React, { useEffect, useMemo, useState } from "react";
import BASE_URL from "../../../Base";

import { useNavigate } from "react-router-dom";
import {
  FaComments,
  FaRegCommentDots,
  FaExclamationCircle,
  FaCheckDouble,
  FaTimesCircle,
  FaSearch,
  FaSyncAlt,
  FaEye,
  FaTimes,
  FaUsers,
  FaCalendarAlt,
  FaUserMd,
  FaFileAlt,
  FaFilter,
  FaHeart,
  FaClipboardList,
} from "react-icons/fa";
import { FiTrash2 } from "react-icons/fi";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./PanelDisscussion.css";


const PanelDiscussion = () => {
  const navigate = useNavigate();

  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
const [error, setError] = useState("");
  const [selectedDiscussion, setSelectedDiscussion] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [hasRecords, setHasRecords] = useState("All");
  const [initiatedBy, setInitiatedBy] = useState("");
  const [interestedDoctor, setInterestedDoctor] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    completed: 0,
    cancelled: 0,
  });

  const getToken = () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return null;
    }

    return token;
  };

  const getHeaders = (token) => ({
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    "ngrok-skip-browser-warning": "true",
  });

  const getErrorMessage = (data, fallback) =>
    data?.message || data?.detail || fallback;

  // Normalize API response
  const normalizeList = (response) => {
    const data = response?.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.data?.results)) return data.data.results;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(response?.results)) return response.results;

    return [];
  };

  // Calculate dashboard statistics
  const calculateStats = (list, response) => {
    const apiData = response?.data?.data || response?.data || {};

    const totalCounts =
      apiData?.total_counts ||
      apiData?.stats ||
      response?.total_counts ||
      {};

    const countStatus = (value) =>
      list.filter(
        (item) =>
          String(item?.status || "").toLowerCase() === value
      ).length;

    setStats({
      total:
        totalCounts?.total ??
        totalCounts?.all ??
        apiData?.count ??
        list.length,
      open: totalCounts?.open ?? countStatus("open"),
      completed:
        totalCounts?.completed ?? countStatus("completed"),
      cancelled:
        totalCounts?.cancelled ?? countStatus("cancelled"),
    });
  };

  // GET PANEL DISCUSSIONS
  const getPanelDiscussions = async () => {
    const token = getToken();
    if (!token) return;

    setLoading(true);

    try {
      const queryParams = new URLSearchParams();

      if (search.trim()) {
        queryParams.append("search", search.trim());
      }

      if (status !== "All") {
        queryParams.append("status", status.toLowerCase());
      }

      if (hasRecords !== "All") {
        queryParams.append("has_records", hasRecords.toLowerCase());
      }

      if (initiatedBy.trim()) {
        queryParams.append("initiated_by", initiatedBy.trim());
      }

      if (interestedDoctor.trim()) {
        queryParams.append(
          "interested_doctor",
          interestedDoctor.trim()
        );
      }

      if (fromDate) {
        queryParams.append("from_date", fromDate);
      }

      if (toDate) {
        queryParams.append("to_date", toDate);
      }

      const queryString = queryParams.toString();

      const url = `${BASE_URL}/doctors/admin/panel-discussions/${
        queryString ? `?${queryString}` : ""
      }`;

      const response = await fetch(url, {
        method: "GET",
        headers: getHeaders(token),
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Failed to fetch panel discussions")
        );
      }

      const list = normalizeList(data);

      setDiscussions(list);
      calculateStats(list, data);
    } catch (error) {
      console.error("Panel discussion error:", error);
      toast.error(
        error.message || "Failed to fetch panel discussions"
      );
      setDiscussions([]);
      setStats({
        total: 0,
        open: 0,
        completed: 0,
        cancelled: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  // GET INDIVIDUAL PANEL DISCUSSION
  const getDiscussionDetails = async (discussion) => {
    const token = getToken();
    if (!token) return;

    const discussionId =
      discussion?.id ||
      discussion?.panel_discussion_id ||
      discussion?.uuid;

    if (!discussionId) {
      toast.error("Discussion ID not found");
      return;
    }

    setSelectedDiscussion(null);
    setIsDetailOpen(true);
    setDetailLoading(true);

    try {
      const response = await fetch(
        `${BASE_URL}/doctors/admin/panel-discussions/${discussionId}/`,
        {
          method: "GET",
          headers: getHeaders(token),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Failed to fetch discussion details")
        );
      }

      setSelectedDiscussion(
        data?.data?.data ||
        data?.data ||
        data?.result ||
        data
      );
    } catch (error) {
      console.error("Discussion details error:", error);
      toast.error(error.message || "Unable to fetch discussion details");
      setIsDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    getPanelDiscussions();
    // Initial load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply filters
  const handleApplyFilters = () => {
    if (fromDate && toDate && fromDate > toDate) {
      toast.error("From date cannot be greater than To date");
      return;
    }

    getPanelDiscussions();
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch("");
    setStatus("All");
    setHasRecords("All");
    setInitiatedBy("");
    setInterestedDoctor("");
    setFromDate("");
    setToDate("");

    // Fetch without filters
    fetchAllDiscussions();
  };

  const fetchAllDiscussions = async () => {
    const token = getToken();
    if (!token) return;

    setLoading(true);

    try {
      const response = await fetch(
        `${BASE_URL}/doctors/admin/panel-discussions/`,
        {
          method: "GET",
          headers: getHeaders(token),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Failed to fetch discussions")
        );
      }

      const list = normalizeList(data);
      setDiscussions(list);
      calculateStats(list, data);
    } catch (error) {
      toast.error(error.message || "Failed to fetch discussions");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (value) => {
    switch (String(value || "").toLowerCase()) {
      case "open":
        return "pd-status-open";
      case "completed":
        return "pd-status-completed";
      case "cancelled":
        return "pd-status-cancelled";
      default:
        return "pd-status-default";
    }
  };

  const getDoctorName = (item) => {
    const doctor =
      item?.initiated_by ||
      item?.initiated_by_doctor ||
      item?.doctor ||
      item?.created_by;

    if (typeof doctor === "string") return doctor;

    return (
      doctor?.name ||
      doctor?.full_name ||
      doctor?.doctor_name ||
      item?.initiated_by_name ||
      item?.doctor_name ||
      "-"
    );
  };

  const getInterestedCount = (item) => {
    const value =
      item?.interested_count ??
    
      [];

    return Array.isArray(value)
      ? value.length
      : Number(value) || 0;
  };

  const getTitle = (item) =>
    item?.title ||
    item?.discussion_title ||
    item?.name ||
    "Untitled Discussion";

  const getDescription = (item) =>
    item?.description ||
    item?.discussion_description ||
    item?.details ||
    "";

  const getCreatedDate = (item) =>
    item?.created_at ||
    item?.created_on ||
    item?.created ||
    item?.date_created;

  const detail = selectedDiscussion || {};

  const renderDetailValue = (value) => {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    if (typeof value === "object") {
      if (Array.isArray(value)) {
        return value.length
          ? value.map((item, index) => (
              <div key={index} className="pd-detail-array-item">
                {typeof item === "object"
                  ? item?.name ||
                    item?.full_name ||
                    item?.doctor_name ||
                    item?.title ||
                    JSON.stringify(item)
                  : String(item)}
              </div>
            ))
          : "-";
      }

      return (
        value?.name ||
        value?.full_name ||
        value?.doctor_name ||
        value?.title ||
        JSON.stringify(value)
      );
    }

    return String(value);
  };

  const discussionRecords = useMemo(() => {
    const records =
      detail?.records ||
      detail?.discussion_records ||
      detail?.recordings ||
      [];

    return Array.isArray(records) ? records : [];
  }, [detail]);

  return (
    <div className="panel-discussion-page">
      <ToastContainer position="top-right" autoClose={2500} />

      {/* PAGE HEADER */}
      <div className="pd-page-header">
        <div>
          <h2>Panel Discussion</h2>
          <p>
            Manage panel discussions, review interested doctors,
            and monitor discussion outcomes.
          </p>
        </div>

     
      </div>

      {/* STATISTICS */}
     <div className="vendors-stats stats2-grid">
  <div className="stat2-card">
    <div
      className="stat2-icon"
      style={{ background: "#0D614E20", color: "#0D614E" }}
    >
      <FaRegCommentDots size={12} />
    </div>
    <div className="stat2-info">
      <h3>All Discussions</h3>
      <div className="stat2-value">
        {stats?.total || 0}
      </div>
    </div>
  </div>

  <div className="stat2-card">
    <div
      className="stat2-icon"
      style={{ background: "#0D614E20", color: "#0D614E" }}
    >
      <FaExclamationCircle size={12} />
    </div>
    <div className="stat2-info">
      <h3>Open Discussions</h3>
      <div className="stat2-value">
        {stats?.open || 0}
      </div>
    </div>
  </div>

  <div className="stat2-card">
    <div
      className="stat2-icon"
      style={{ background: "#0D614E20", color: "#0D614E" }}
    >
      <FaCheckDouble size={12} />
    </div>
    <div className="stat2-info">
      <h3>Completed Discussions</h3>
      <div className="stat2-value">
        {stats?.completed || 0}
      </div>
    </div>
  </div>

  <div className="stat2-card">
    <div
      className="stat2-icon"
      style={{ background: "#0D614E20", color: "#0D614E" }}
    >
      <FaTimesCircle size={12} />
    </div>
    <div className="stat2-info">
      <h3>Cancelled Discussions</h3>
      <div className="stat2-value">
        {stats?.cancelled || 0}
      </div>
    </div>
  </div>
</div>

      <div className="filter-category pd-filter-category">

  {/* LEFT SIDE FILTERS */}
  <div className="filter-controls">

    {/* Search */}
    <div className="search-wrapper">
      <FaSearch className="search-icon" />

      <input
        type="text"
        placeholder="Search title or description..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleApplyFilters();
        }}
        className="search-input"
      />

      {search && (
        <button
          type="button"
          className="clear-search"
          onClick={() => setSearch("")}
        >
          <FaTimes />
        </button>
      )}
    </div>

    {/* Status */}
    <select
      className="status-filter-select"
      value={status}
      onChange={(e) => setStatus(e.target.value)}
    >
      <option value="All">All Status</option>
      <option value="open">Open</option>
      <option value="completed">Completed</option>
      <option value="cancelled">Cancelled</option>
    </select>



  
    <input
      type="text"
      className="pd-doctor-filter"
      placeholder="Interested Doctor"
      value={interestedDoctor}
      onChange={(e) => setInterestedDoctor(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") handleApplyFilters();
      }}
    />

    {/* From Date */}
    <input
      type="date"
      className="pd-date-filter"
      value={fromDate}
      onChange={(e) => setFromDate(e.target.value)}
      aria-label="From date"
    />

    {/* To Date */}
    <input
      type="date"
      className="pd-date-filter"
      value={toDate}
      min={fromDate || undefined}
      onChange={(e) => setToDate(e.target.value)}
      aria-label="To date"
    />

    {/* Clear Filters */}
    {(search ||
      status !== "All" ||
      hasRecords !== "All" ||
      interestedDoctor ||
      fromDate ||
      toDate) && (
      <button
        type="button"
        className="clear-filters-btn"
        title="Clear Filters"
        onClick={handleClearFilters}
        disabled={loading}
      >
        <FiTrash2 />
      </button>
    )}
  </div>

  {/* RIGHT SIDE ACTION BUTTONS */}
  <div className="category-action-buttons">

    <button
      type="button"
      className="add-customer-btn"
      onClick={handleApplyFilters}
      disabled={loading}
    >
      <FaSearch />
      Apply Filters
    </button>

    {/* <button
      type="button"
      className="add-customer-btn"
      onClick={handleClearFilters}
      disabled={loading}
    >
      <FaTimes />
      Clear All
    </button> */}

  </div>
</div>

      {/* DISCUSSIONS TABLE */}
   <div className="table-wrapper panel-discussion-table">
  <table className="data-table">
    <thead>
      <tr>
        <th className="pd-col-number">#</th>
        <th className="pd-col-discussion">Discussion</th>
        <th className="pd-col-doctor">Initiated By</th>
        <th className="pd-col-status">Status</th>
        <th className="pd-col-interest">Interest</th>
        <th className="pd-col-date">Created At</th>
        <th className="pd-col-actions">Actions</th>
      </tr>
    </thead>

    <tbody>
      {loading ? (
        Array(3).fill(0).map((_, index) => (
          <tr key={index}>
            <td colSpan="7">
              <div className="skeleton-row"></div>
            </td>
          </tr>
        ))
      ) : error ? (
        <tr>
          <td colSpan="7" className="pd-error">
            {error}
          </td>
        </tr>
      ) : discussions.length > 0 ? (
        discussions.map((item, index) => (
          <tr key={item?.id || item?.panel_discussion_id || index}>

            {/* Serial Number */}
            <td className="pd-number">
              {index + 1}
            </td>

           
            <td className="pd-discussion">
              <div className="pd-discussion-content">
                <strong className="pd-discussion-title">
                  {getTitle(item)}
                </strong>

                <p className="pd-discussion-description">
                  {getDescription(item) || "No description available"}
                </p>

                {item?.last_record && (
                  <span className="pd-last-record">
                    Last Record:{" "}
                    {item.last_record?.title ||
                      item.last_record?.name ||
                      (typeof item.last_record === "string"
                        ? item.last_record
                        : "Available")}
                  </span>
                )}
              </div>
            </td>

          
            <td className="pd-doctor">
              <div className="pd-doctor-cell">
                <span className="pd-avatar">
                  {getDoctorName(item)
                    .split(" ")
                    .filter(Boolean)
                    .map((word) => word[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "NA"}
                </span>

                <strong className="pd-doctor-name">
                  {getDoctorName(item)}
                </strong>
              </div>
            </td>

           <td className="pd-status-column">
  <span
    className={`pd-status pd-status-${String(
      item?.status || "unknown"
    ).toLowerCase()}`}
  >
    {String(item?.status || "Unknown")
      .charAt(0)
      .toUpperCase() +
      String(item?.status || "Unknown").slice(1)}
  </span>
</td>

            {/* Interest */}
            <td className="pd-interest">
              <div className="pd-interest-cell">
                <FaUsers />
                <span>{getInterestedCount(item)}</span>
              </div>
            </td>

            {/* Created At */}
            <td className="pd-date">
              {formatDate(getCreatedDate(item))}
            </td>

            {/* Actions */}
            <td className="pd-actions">
              <div className="action-buttons">
                <button
                  type="button"
                  className="action-btn edit"
                  title="View Discussion Details"
                  onClick={() => getDiscussionDetails(item)}
                >
                  <FaEye />
                </button>
              </div>
            </td>

          </tr>
        ))
      ) : (
        <tr>
          <td colSpan="7">
            <div className="empty-filter-state">
              <div className="empty-filter-icon">
                <FaComments />
              </div>
              <h3>No Panel Discussions Available</h3>
              <p>
                No panel discussions found. Discussions will appear here
                once they are created.
              </p>
            </div>
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>

      {/* DISCUSSION DETAIL DRAWER */}
      {isDetailOpen && (
        <div
          className="pd-modal-overlay"
          onClick={() => {
            if (!detailLoading) {
              setIsDetailOpen(false);
              setSelectedDiscussion(null);
            }
          }}
        >
          <div
            className="pd-detail-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pd-drawer-header">
              <div>
                <h3>Discussion Details</h3>
                <p>Complete panel discussion information</p>
              </div>

              <button
                className="pd-close-btn"
                onClick={() => {
                  setIsDetailOpen(false);
                  setSelectedDiscussion(null);
                }}
              >
                <FaTimes />
              </button>
            </div>

            {detailLoading ? (
              <div className="pd-detail-loading">
                <div className="pd-loader" />
                Loading discussion details...
              </div>
            ) : (
              <div className="pd-drawer-body">
                <div className="pd-detail-main">
                  <div className="pd-detail-icon">
                    <FaComments />
                  </div>

                  <div>
                    <h2>
                      {getTitle(detail)}
                    </h2>
                    <span
                      className={`pd-status ${getStatusClass(detail?.status)}`}
                    >
                      {detail?.status || "Unknown"}
                    </span>
                  </div>
                </div>

                <div className="pd-detail-section">
                  <h4>
                    <FaFileAlt /> Discussion Information
                  </h4>

                  <div className="pd-detail-grid">
                    <div>
                      <label>Title</label>
                      <p>{renderDetailValue(getTitle(detail))}</p>
                    </div>

                    <div>
                      <label>Status</label>
                      <p>{renderDetailValue(detail?.status)}</p>
                    </div>

                    <div className="pd-detail-full">
                      <label>Description</label>
                      <p>{renderDetailValue(getDescription(detail))}</p>
                    </div>

                    <div>
                      <label>Discussion ID</label>
                      <p>
                        {renderDetailValue(
                          detail?.id ||
                          detail?.panel_discussion_id ||
                          detail?.uuid
                        )}
                      </p>
                    </div>

                    <div>
                      <label>Created At</label>
                      <p>{formatDate(getCreatedDate(detail))}</p>
                    </div>

                    <div>
                      <label>Initiated By</label>
                      <p>{getDoctorName(detail)}</p>
                    </div>

                    <div>
                      <label>Interested Doctors</label>
                      <p>{getInterestedCount(detail)}</p>
                    </div>
                  </div>
                </div>

                <div className="pd-detail-section">
                  <h4>
                    <FaUsers /> Interested Doctors
                  </h4>

                  {(() => {
                    const doctors =
                      detail?.interested_doctors ||
                      detail?.interested_by ||
                      detail?.interests ||
                      [];

                    return Array.isArray(doctors) && doctors.length ? (
                      <div className="pd-doctor-list">
                        {doctors.map((doctor, index) => (
                          <div
                            className="pd-doctor-list-item"
                            key={doctor?.id || index}
                          >
                            <span className="pd-avatar">
                              {(
                                doctor?.name ||
                                doctor?.full_name ||
                                doctor?.doctor_name ||
                                "DR"
                              )
                                .split(" ")
                                .map((word) => word[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </span>
                            <div>
                              <strong>
                                {doctor?.name ||
                                  doctor?.full_name ||
                                  doctor?.doctor_name ||
                                  (typeof doctor === "string"
                                    ? doctor
                                    : "Doctor")}
                              </strong>
                              {doctor?.email && (
                                <small>{doctor.email}</small>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="pd-no-data">
                        No interested doctors found.
                      </p>
                    );
                  })()}
                </div>

                <div className="pd-detail-section">
                  <h4>
                    <FaClipboardList /> Discussion Records
                  </h4>

                  {discussionRecords.length ? (
                    <div className="pd-record-list">
                      {discussionRecords.map((record, index) => (
                        <div className="pd-record-item" key={record?.id || index}>
                          <div className="pd-record-number">
                            {index + 1}
                          </div>
                          <div>
                            <strong>
                              {record?.title ||
                                record?.name ||
                                record?.record_title ||
                                `Record ${index + 1}`}
                            </strong>
                            <p>
                              {record?.description ||
                                record?.notes ||
                                record?.content ||
                                (typeof record === "string" ? record : "")}
                            </p>
                            {record?.created_at && (
                              <small>
                                {formatDate(record.created_at)}
                              </small>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="pd-no-data">
                      No discussion records available.
                    </p>
                  )}
                </div>

                <div className="pd-detail-section">
                  <h4>
                    <FaCalendarAlt /> Additional Information
                  </h4>

                  <div className="pd-detail-grid">
                    {[
                      ["Updated At", detail?.updated_at],
                      ["Completed At", detail?.completed_at],
                      ["Cancelled At", detail?.cancelled_at],
                      ["Notes", detail?.notes],
                      ["Outcome", detail?.outcome],
                    ]
                      .filter(([, value]) => value !== undefined && value !== null && value !== "")
                      .map(([label, value]) => (
                        <div key={label}>
                          <label>{label}</label>
                          <p>{renderDetailValue(value)}</p>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="pd-drawer-footer">
                  <button
                    className="pd-clear-btn"
                    onClick={() => {
                      setIsDetailOpen(false);
                      setSelectedDiscussion(null);
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PanelDiscussion;
