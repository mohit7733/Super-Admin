
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PanelSkeleton from "./PanelSkeleton";
import {
  FaArrowLeft,
  FaComments,
  FaUsers,
  FaFileAlt,
  FaCalendarAlt,
  FaCheckDouble,
  FaTimesCircle,
  FaSyncAlt,
  FaSearch,
  FaUserMd,
  FaClipboardList,
  FaCheck,
  FaTimes,
  FaLeaf,
  FaClock,
  FaRegCalendarAlt,
} from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "../../../Base";
import "./PanelDisscussionDetail.css";

const PAGE_SIZE = 5;

const PanelDisscusionDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [discussion, setDiscussion] = useState(null);
  const [records, setRecords] = useState([]);
  const [interests, setInterests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);


  const [recordSearch, setRecordSearch] = useState("");
  const [recordedBySearch, setRecordedBySearch] = useState("");
  const [recordFromDate, setRecordFromDate] = useState("");
  const [recordToDate, setRecordToDate] = useState("");
  const [recordPage, setRecordPage] = useState(1);
const [showStatusModal, setShowStatusModal] = useState(false);
const [statusAction, setStatusAction] = useState("");
const [statusReason, setStatusReason] = useState("");
const [statusSubmitting, setStatusSubmitting] = useState(false);
const [statusError, setStatusError] = useState("");
  
  const [interestSearch, setInterestSearch] = useState("");
  const [interestFilter, setInterestFilter] = useState("interested");
  const [interestPage, setInterestPage] = useState(1);

  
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

  const unwrapDetail = (response) => {
    let result = response?.data ?? response;

    if (
      result &&
      !Array.isArray(result) &&
      result.data &&
      !Array.isArray(result.data)
    ) {
      result = result.data;
    }

    return result;
  };

  const normalizeArray = (response) => {
    if (Array.isArray(response?.data)) return response.data;

    if (Array.isArray(response?.data?.results)) {
      return response.data.results;
    }

    if (Array.isArray(response?.results)) {
      return response.results;
    }

    return [];
  };

  
  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateOnly = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDoctorName = (doctor) => {
    if (!doctor) return "Unknown Doctor";

    if (typeof doctor === "string") return doctor;

    return (
      doctor?.name ||
      doctor?.full_name ||
      doctor?.doctor_name ||
      "Unknown Doctor"
    );
  };

  const getInitials = (name) => {
    if (!name || name === "Unknown Doctor") return "DR";

    return name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // GET: Discussion detail, interest and records
  const fetchDiscussionDetails = useCallback(
    async (showLoader = true) => {
      const token = getToken();
      if (!token || !id) return;

      if (showLoader) setLoading(true);
      else setRefreshing(true);

      try {
        const headers = getHeaders(token);

        const urls = [
          `${BASE_URL}/doctors/admin/panel-discussions/${id}/`,
          `${BASE_URL}/doctors/admin/panel-discussions/${id}/interest/`,
          `${BASE_URL}/doctors/admin/panel-discussions/${id}/records/`,
        ];

        const responses = await Promise.all(
          urls.map((url) =>
            fetch(url, { method: "GET", headers })
          )
        );

        if (
          responses.some(
            (response) =>
              response.status === 401 || response.status === 403
          )
        ) {
          sessionStorage.removeItem("superadmin_token");
          toast.error("Session expired. Please login again");
          navigate("/login");
          return;
        }

        const results = await Promise.all(
          responses.map((response) => response.json())
        );

        responses.forEach((response, index) => {
          if (!response.ok) {
            throw new Error(
              getErrorMessage(
                results[index],
                "Failed to fetch panel discussion information"
              )
            );
          }
        });

        setDiscussion(unwrapDetail(results[0]));
        setInterests(normalizeArray(results[1]));
        setRecords(normalizeArray(results[2]));
      } catch (error) {
        console.error("Panel Discussion Detail Error:", error);
        toast.error(
          error.message || "Unable to load panel discussion"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, navigate]
  );

  useEffect(() => {
    fetchDiscussionDetails();
  }, [fetchDiscussionDetails]);


  const status = String(discussion?.status || "").toLowerCase();

  const getStatusClass = () => {
    if (status === "open") return "pdd-status-open";
    if (status === "completed") return "pdd-status-completed";
    if (status === "cancelled") return "pdd-status-cancelled";

    return "pdd-status-default";
  };

  
  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchText = recordSearch.trim().toLowerCase();

      const summary = String(record?.summary || "").toLowerCase();
      const outcome = String(record?.outcome || "").toLowerCase();

      const points = Array.isArray(record?.discussion_points)
        ? record.discussion_points
        : [];

      const matchesSearch =
        !searchText ||
        summary.includes(searchText) ||
        outcome.includes(searchText) ||
        points.some((point) =>
          String(point).toLowerCase().includes(searchText)
        );

      const doctorName = getDoctorName(record?.recorded_by);

      const matchesDoctor =
        !recordedBySearch ||
        doctorName
          .toLowerCase()
          .includes(recordedBySearch.toLowerCase());

      const date = record?.discussed_at
        ? new Date(record.discussed_at)
        : null;

      const recordDate =
        date && !Number.isNaN(date.getTime())
          ? [
              date.getFullYear(),
              String(date.getMonth() + 1).padStart(2, "0"),
              String(date.getDate()).padStart(2, "0"),
            ].join("-")
          : "";

      return (
        matchesSearch &&
        matchesDoctor &&
        (!recordFromDate || recordDate >= recordFromDate) &&
        (!recordToDate || recordDate <= recordToDate)
      );
    });
  }, [
    records,
    recordSearch,
    recordedBySearch,
    recordFromDate,
    recordToDate,
  ]);


  const filteredInterests = useMemo(() => {
    return interests.filter((item) => {
      const doctorName = getDoctorName(item?.doctor);

      const matchesSearch =
        !interestSearch ||
        doctorName
          .toLowerCase()
          .includes(interestSearch.toLowerCase());

      const matchesFilter =
        interestFilter === "all" ||
        (interestFilter === "interested" &&
          item?.is_interested === true) ||
        (interestFilter === "not_interested" &&
          item?.is_interested === false);

      return matchesSearch && matchesFilter;
    });
  }, [interests, interestSearch, interestFilter]);

  // Pagination
  const recordTotalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / PAGE_SIZE)
  );

  const interestTotalPages = Math.max(
    1,
    Math.ceil(filteredInterests.length / PAGE_SIZE)
  );

  const paginatedRecords = filteredRecords.slice(
    (recordPage - 1) * PAGE_SIZE,
    recordPage * PAGE_SIZE
  );

  const paginatedInterests = filteredInterests.slice(
    (interestPage - 1) * PAGE_SIZE,
    interestPage * PAGE_SIZE
  );

  useEffect(() => {
    setRecordPage(1);
  }, [
    recordSearch,
    recordedBySearch,
    recordFromDate,
    recordToDate,
  ]);

  useEffect(() => {
    setInterestPage(1);
  }, [interestSearch, interestFilter]);

  const openStatusModal = (action) => {
  setStatusAction(action);
  setStatusReason("");
  setStatusError("");
  setShowStatusModal(true);
};

const closeStatusModal = () => {
  if (statusSubmitting) return;

  setShowStatusModal(false);
  setStatusAction("");
  setStatusReason("");
  setStatusError("");
};

const handleComplete = () => {
  openStatusModal("completed");
};

const handleCancel = () => {
  openStatusModal("cancelled");
};

const handleStatusSubmit = async (e) => {
  e.preventDefault();

  const reason = statusReason.trim();

  if (!reason) {
    setStatusError(
      statusAction === "cancelled"
        ? "Please enter cancellation reason."
        : "Please enter the overall outcome."
    );
    return;
  }

  const token = getToken();

  if (!token) return;

  setStatusSubmitting(true);
  setStatusError("");

  try {
    const payload =
      statusAction === "cancelled"
        ? {
            status: "cancelled",
            cancellation_reason: reason,
          }
        : {
            status: "completed",
            outcome: reason,
          };

    const response = await fetch(
      `${BASE_URL}/doctors/admin/panel-discussions/${id}/`,
      {
        method: "PATCH",
        headers: getHeaders(token),
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("superadmin_token");
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    if (!response.ok) {
      throw new Error(
        getErrorMessage(data, "Unable to update discussion status.")
      );
    }

    toast.success(
      statusAction === "cancelled"
        ? "Panel discussion cancelled successfully."
        : "Panel discussion completed successfully."
    );

    setShowStatusModal(false);
    setStatusReason("");
    setStatusAction("");

    await fetchDiscussionDetails(false);

  } catch (error) {
    console.error("Panel Discussion Status Update Error:", error);

    toast.error(
      error.message || "Something went wrong. Please try again."
    );
  } finally {
    setStatusSubmitting(false);
  }
};

  const clearRecordFilters = () => {
    setRecordSearch("");
    setRecordedBySearch("");
    setRecordFromDate("");
    setRecordToDate("");
  };

  const initiatedBy = getDoctorName(discussion?.initiated_by);
if (loading) {
  return <PanelSkeleton />;
}

 
  if (!discussion) {
    return (
      <div className="pdd-page">
        <ToastContainer position="top-right" autoClose={2500} />
        <div className="pdd-empty">
          <FaLeaf size={38} />
          <h3>Discussion Details Not Found</h3>
          <p>Unable to load the requested panel discussion.</p>
          <button
            className="pdd-back-btn"
            onClick={() => navigate(-1)}
          >
            <FaArrowLeft /> Back to Discussions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pdd-page">
      <ToastContainer position="top-right" autoClose={2500} />

    
      <div className="pdd-header">
        <div className="pdd-header-left">
          <button
            className="pdd-back-icon"
            onClick={() => navigate(-1)}
            title="Back to Panel Discussions"
          >
            <FaArrowLeft />
          </button>

          <div className="pdd-heading-content">
            <span className="pdd-eyebrow">
              <FaLeaf /> PANEL DISCUSSION
            </span>

            <h2>Panel Discussion Details</h2>

            <p>
              {discussion?.title || "Untitled Discussion"}
              <span className="pdd-heading-separator">·</span>
              {initiatedBy}
            </p>
          </div>
        </div>

        <div className="pdd-header-actions">
          <span className={`pdd-status ${getStatusClass()}`}>
            {status || "Unknown"}
          </span>

          <button
            className="pdd-refresh-btn"
            onClick={() => fetchDiscussionDetails(false)}
            disabled={refreshing}
          >
            <FaSyncAlt className={refreshing ? "pdd-spinning" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

     
      <div className="pdd-layout">

        {/* LEFT COLUMN */}
        <div className="pdd-left-column">

          {/* DISCUSSION TOPIC */}
          <div className="pdd-card pdd-topic-card">
            <div className="pdd-topic-header">
              <div className="pdd-avatar">
                {getInitials(initiatedBy)}
              </div>

              <div className="pdd-topic-doctor">
                <h3>Discussion Topic</h3>
                <p>
                  Opened on {formatDate(discussion?.created_at)}
                </p>
              </div>

              <div className="pdd-topic-icon">
                <FaLeaf />
              </div>
            </div>

            <div className="pdd-topic-title">
              {discussion?.title || "Untitled Discussion"}
            </div>

            <div className="pdd-topic-description">
              {discussion?.description || "No description available."}
            </div>

            <div className="pdd-topic-footer">
              <FaUserMd />
              Initiated by: {initiatedBy}
            </div>
          </div>

          {/* OVERALL OUTCOME */}
          <div className="pdd-card pdd-outcome-card">
            <div className="pdd-card-heading">
              <div className="pdd-heading-icon">
                <FaCheckDouble />
              </div>

              <div>
                <h3>Overall Outcome</h3>
                <p>Final discussion outcome</p>
              </div>
            </div>

            <p className="pdd-outcome-text">
              {discussion?.outcome ||
                "No overall outcome has been recorded yet."}
            </p>

            {discussion?.cancellation_reason && (
              <div className="pdd-cancellation-reason">
                <strong>Cancellation Reason</strong>
                <p>{discussion.cancellation_reason}</p>
              </div>
            )}
          </div>

          {/* DISCUSSION RECORDS */}
          <div className="pdd-card pdd-records-card">
            <div className="pdd-section-header">
              <div>
                <h3>
                  <FaClipboardList />
                  Discussion Records
                </h3>
                <p>
                  Search, filter, and review recorded discussion notes.
                </p>
              </div>

              <span className="pdd-count-badge">
                {records.length} Records
              </span>
            </div>

            {/* FILTERS */}
            <div className="pdd-record-filters">
              <div className="pdd-search-box pdd-record-search">
                <FaSearch />
                <input
                  type="text"
                  placeholder="Search summary, points, or outcome"
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                />
              </div>

              <div className="pdd-search-box pdd-doctor-search">
                <FaUserMd />
                <input
                  type="text"
                  placeholder="Recorded by doctor"
                  value={recordedBySearch}
                  onChange={(e) => setRecordedBySearch(e.target.value)}
                />
              </div>

              <input
                type="date"
                className="pdd-date-input"
                value={recordFromDate}
                onChange={(e) => setRecordFromDate(e.target.value)}
                aria-label="From date"
              />

              <input
                type="date"
                className="pdd-date-input"
                min={recordFromDate || undefined}
                value={recordToDate}
                onChange={(e) => setRecordToDate(e.target.value)}
                aria-label="To date"
              />

              {(recordSearch ||
                recordedBySearch ||
                recordFromDate ||
                recordToDate) && (
                <button
                  className="pdd-clear-filter"
                  onClick={clearRecordFilters}
                  title="Clear filters"
                >
                  <FaTimes />
                </button>
              )}
            </div>

            {/* RECORD LIST */}
            <div className="pdd-record-list">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((record, index) => {
                  const doctorName = getDoctorName(
                    record?.recorded_by
                  );

                  return (
                    <div
                      className="pdd-record-item"
                      key={record?.id || index}
                    >
                      <div className="pdd-record-top">
                        <div className="pdd-record-doctor">
                          <div className="pdd-avatar pdd-avatar-small">
                            {getInitials(doctorName)}
                          </div>

                          <div>
                            <strong>{doctorName}</strong>
                            <span>
                              <FaClock />
                              {formatDate(record?.discussed_at)}
                            </span>
                          </div>
                        </div>

                        <span className="pdd-record-number">
                          Record {((recordPage - 1) * PAGE_SIZE) + index + 1}
                        </span>
                      </div>

                     <div className="pdd-record-summary">
  <h4>Summary</h4>
  <p>
    {record?.summary || "No summary available."}
  </p>
</div>

                      {Array.isArray(record?.discussion_points) &&
                        record.discussion_points.length > 0 && (
                          <div className="pdd-discussion-points">
                            <h4>Discussion Points</h4>

                            <ul>
                              {record.discussion_points.map(
                                (point, pointIndex) => (
                                  <li key={pointIndex}>
                                    <span>{pointIndex + 1}</span>
                                    {point}
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        )}

                   <div className="pdd-record-summary">

                        <strong>Outcome:</strong>
                        <span>
                          {record?.outcome || "Not recorded"}
                        </span>
                      </div>

                      <div className="pdd-record-date">
                        <FaCalendarAlt />
                        Recorded on: {formatDate(record?.created_at)}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="pdd-no-data">
                  <FaFileAlt size={30} />
                  <h4>No Discussion Records Found</h4>
                  <p>Try changing your search or date filters.</p>
                </div>
              )}
            </div>

            {/* RECORD PAGINATION */}
            <div className="pdd-pagination">
              <span>
                Page {recordPage} of {recordTotalPages} ·{" "}
                {filteredRecords.length} records
              </span>

              <div>
                <button
                  disabled={recordPage <= 1}
                  onClick={() =>
                    setRecordPage((prev) => prev - 1)
                  }
                >
                  ‹ Prev
                </button>

                <button
                  disabled={recordPage >= recordTotalPages}
                  onClick={() =>
                    setRecordPage((prev) => prev + 1)
                  }
                >
                  Next ›
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="pdd-right-column">

          {/* ACTION CARD */}
          <div className="pdd-card pdd-action-card">
            <div className="pdd-action-heading">
              <div className="pdd-heading-icon">
                <FaLeaf />
              </div>
              <h3>Your Action</h3>
            </div>

            {status === "open" ? (
              <>
                <p>
                  Manage the current panel discussion status.
                </p>

                <div className="pdd-action-buttons">
                  <button
                    className="pdd-complete-btn"
                    onClick={handleComplete}
                  >
                    <FaCheck />
                    Complete Discussion
                  </button>

                  <button
                    className="pdd-cancel-btn"
                    onClick={handleCancel}
                  >
                    <FaTimes />
                    Cancel Discussion
                  </button>
                </div>
              </>
            ) : (
              <div className="pdd-action-status">
                {status === "completed" ? (
                  <>
                    <FaCheckDouble />
                    <p>
                      This discussion has been completed.
                    </p>
                  </>
                ) : status === "cancelled" ? (
                  <>
                    <FaTimesCircle />
                    <p>
                      This discussion has been cancelled.
                    </p>
                  </>
                ) : (
                  <p>Discussion actions are currently unavailable.</p>
                )}
              </div>
            )}
          </div>

          {/* INTEREST RECORDS */}
          <div className="pdd-card pdd-interest-card">
            <div className="pdd-interest-header">
              <h3>
                <FaUsers />
                Interest Records
              </h3>

              <span>{interests.length} Records</span>
            </div>

            <div className="pdd-interest-filters">
              <div className="pdd-search-box">
                <FaSearch />
                <input
                  type="text"
                  placeholder="Search doctor ID or name"
                  value={interestSearch}
                  onChange={(e) => setInterestSearch(e.target.value)}
                />
              </div>

              <select
                value={interestFilter}
                onChange={(e) => setInterestFilter(e.target.value)}
              >
                <option value="interested">
                  Currently interested
                </option>
                <option value="not_interested">
                  Not interested
                </option>
                <option value="all">
                  All Interest Records
                </option>
              </select>
            </div>

            <div className="pdd-interest-list">
              {paginatedInterests.length > 0 ? (
                paginatedInterests.map((item, index) => {
                  const doctorName = getDoctorName(item?.doctor);

                  return (
                    <div
                      className="pdd-interest-item"
                      key={item?.doctor?.id || index}
                    >
                      <div className="pdd-avatar pdd-avatar-small">
                        {getInitials(doctorName)}
                      </div>

                      <div className="pdd-interest-info">
                        <strong>{doctorName}</strong>
                        <span>{formatDate(item?.created_at)}</span>
                      </div>

                      <span
                        className={
                          item?.is_interested
                            ? "pdd-interest-active"
                            : "pdd-interest-inactive"
                        }
                      >
                        {item?.is_interested
                          ? "Interested"
                          : "Not Interested"}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="pdd-no-data pdd-interest-empty">
                  <FaUserMd size={27} />
                  <h4>No Interest Records Found</h4>
                  <p>No matching doctors found.</p>
                </div>
              )}
            </div>

            <div className="pdd-pagination pdd-interest-pagination">
              <span>
                {filteredInterests.length} record(s)
              </span>

              <div>
                <button
                  disabled={interestPage <= 1}
                  onClick={() =>
                    setInterestPage((prev) => prev - 1)
                  }
                >
                  ‹
                </button>

                <button
                  disabled={interestPage >= interestTotalPages}
                  onClick={() =>
                    setInterestPage((prev) => prev + 1)
                  }
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          {/* ADDITIONAL INFORMATION */}
          <div className="pdd-card pdd-additional-card">
            <h3>
              <FaRegCalendarAlt />
              Additional Information
            </h3>

            <div className="pdd-info-row">
              <span>Discussion ID</span>
              <strong>{discussion?.id || "-"}</strong>
            </div>

            <div className="pdd-info-row">
              <span>Appointment ID</span>
              <strong>{discussion?.appointment_id || "-"}</strong>
            </div>

            <div className="pdd-info-row">
              <span>Initiated By</span>
              <strong>{initiatedBy}</strong>
            </div>

            <div className="pdd-info-row">
              <span>Created At</span>
              <strong>{formatDateOnly(discussion?.created_at)}</strong>
            </div>

            <div className="pdd-info-row">
              <span>Updated At</span>
              <strong>{formatDateOnly(discussion?.updated_at)}</strong>
            </div>

            <div className="pdd-info-row">
              <span>Interested Doctors</span>
              <strong>
                {discussion?.interested_count ?? interests.length}
              </strong>
            </div>
          </div>
        </div>
      </div>
    
{showStatusModal && (
  <div
    className="pdd-modal-overlay"
    onClick={closeStatusModal}
  >
    <div
      className="pdd-status-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="pdd-modal-header">
        <div
          className={`pdd-modal-icon ${
            statusAction === "cancelled"
              ? "pdd-modal-cancel-icon"
              : "pdd-modal-complete-icon"
          }`}
        >
          {statusAction === "cancelled" ? (
            <FaTimesCircle />
          ) : (
            <FaCheckDouble />
          )}
        </div>

        <button
          type="button"
          className="pdd-modal-close"
          onClick={closeStatusModal}
          disabled={statusSubmitting}
        >
          <FaTimes />
        </button>
      </div>

      <div className="pdd-modal-content">
        <h3>
          {statusAction === "cancelled"
            ? "Cancel Panel Discussion"
            : "Complete Panel Discussion"}
        </h3>

        <p>
          {statusAction === "cancelled"
            ? "Please provide a reason for cancelling this panel discussion."
            : "Please enter the final overall outcome of this panel discussion."}
        </p>

        <form onSubmit={handleStatusSubmit}>
          <label htmlFor="pdd-status-reason">
            {statusAction === "cancelled"
              ? "Cancellation Reason"
              : "Overall Outcome"}
            <span className="pdd-required">*</span>
          </label>

          <textarea
            id="pdd-status-reason"
            rows="5"
            placeholder={
              statusAction === "cancelled"
                ? "Enter cancellation reason..."
                : "Enter the final discussion outcome..."
            }
            value={statusReason}
            onChange={(e) => {
              setStatusReason(e.target.value);
              setStatusError("");
            }}
            disabled={statusSubmitting}
            maxLength={2000}
          />

          {statusError && (
            <span className="pdd-modal-error">
              {statusError}
            </span>
          )}

          <div className="pdd-modal-footer">
            <button
              type="button"
              className="pdd-modal-back-btn"
              onClick={closeStatusModal}
              disabled={statusSubmitting}
            >
              Back
            </button>

            <button
              type="submit"
              className={
                statusAction === "cancelled"
                  ? "pdd-modal-submit-cancel"
                  : "pdd-modal-submit-complete"
              }
              disabled={statusSubmitting}
            >
              {statusSubmitting ? (
                <>
                  <FaSyncAlt className="pdd-spinning" />
                  Updating...
                </>
              ) : (
                <>
                  {statusAction === "cancelled" ? (
                    <FaTimes />
                  ) : (
                    <FaCheck />
                  )}

                  {statusAction === "cancelled"
                    ? "Confirm Cancellation"
                    : "Complete Discussion"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
)}
    </div>
    
  );
};

export default PanelDisscusionDetail;
