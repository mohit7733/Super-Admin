
import React, { useEffect, useState } from "react";
import {
  FaSearch,
  FaTimes,
  FaEye,
  FaEllipsisV,
  FaClock,
  FaMoneyBillWave,
  FaCheckCircle,
} from "react-icons/fa";
import { FiTrash2 } from "react-icons/fi";
import {
  FaCircleCheck,
  FaCircleXmark,
} from "react-icons/fa6";
import { ToastContainer, toast } from "react-toastify";
import { IoClose } from "react-icons/io5";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";

import BASE_URL from "../../../Base";
const OrderRefundRequest = () => {
  const navigate = useNavigate();

  const [refundRequests, setRefundRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
const [retryingId, setRetryingId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [openActionId, setOpenActionId] = useState(null);

  const [approveModal, setApproveModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [viewModal, setViewModal] = useState(null);

  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const [rejectReason, setRejectReason] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [totalCount, setTotalCount] = useState(0);
  const [refundStats, setRefundStats] = useState({ total: 0, approved: 0, rejected: 0, pending: 0 });
  const [nextPage, setNextPage] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);

  const [adminStatusFilter, setAdminStatusFilter] = useState("");
  const [gatewayStatusFilter, setGatewayStatusFilter] = useState("");

  const totalPages = Math.ceil(totalCount / pageSize);

 const [stats, setStats] = useState({
  total_requests: 0,
  approved: 0,
  rejected: 0,
  pending: 0,
});

  const getRefundRequests = async (
    page = 1,
    search = searchTerm,
    adminStatus = adminStatusFilter,
    gatewayStatus = gatewayStatusFilter
  ) => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append("source_type", "order");
      params.append("page", String(page));
      params.append("page_size", String(pageSize));
      if (search.trim()) params.append("search", search.trim());
      if (adminStatus) params.append("admin_status", adminStatus);
      if (gatewayStatus) params.append("gateway_status", gatewayStatus);

      const apiUrl = `${BASE_URL}/payments/admin/refund-requests/?${params.toString()}`;
      console.log("Order Refund Request API:", apiUrl);

      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();
      console.log("Order Refund API Response:", data);

      if (response.ok && data.success) {
  const refundData = Array.isArray(data?.data?.results)
    ? data.data.results
    : [];

  setRefundRequests(refundData);

  setTotalCount(data?.data?.count || 0);
  setNextPage(data?.data?.next || null);
  setPreviousPage(data?.data?.previous || null);

  // Dynamic statistics from backend
  setStats({
    total_requests: data?.data?.stats?.total_requests ?? data?.data?.count ?? 0,
    approved: data?.data?.stats?.approved ?? 0,
    rejected: data?.data?.stats?.rejected ?? 0,
    pending: data?.data?.stats?.pending ?? 0,
  });

  setCurrentPage(page);
} else {
        toast.error(data.message || "Failed to get order refund requests");
        setError(data.message || "Failed to fetch order refund requests");
        setRefundRequests([]);
        setTotalCount(0);
        setRefundStats({ total: 0, approved: 0, rejected: 0, pending: 0 });
        setNextPage(null);
        setPreviousPage(null);
      }
    } catch (error) {
      console.error("Order Refund Fetch Error:", error);
      setError("Something went wrong while fetching order refund requests.");
      toast.error("Failed to fetch order refund requests");
      setRefundRequests([]);
      setTotalCount(0);
      setRefundStats({ total: 0, approved: 0, rejected: 0, pending: 0 });
      setNextPage(null);
      setPreviousPage(null);
    } finally {
      setLoading(false);
    }
  };

   const getPaymentTypeClass = (type) => {
    switch (String(type || "").toLowerCase()) {
      case "cod":
        return "payment-type-cod";

      case "prepaid":
        return "payment-type-prepaid";

      default:
        return "refund-status-default";
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      getRefundRequests(1, searchTerm, adminStatusFilter, gatewayStatusFilter);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm, adminStatusFilter, gatewayStatusFilter]);  const handleView = (item) => {
    setOpenActionId(null);
    setViewModal(item);
  };

  
  const handleApprove = (item) => {
    setOpenActionId(null);
    setApproveModal(item);
  };

  const handleApproveRefund = async () => {
    if (!approveModal?.id) {
      toast.error("Refund request ID is missing");
      return;
    }

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setIsApproving(true);

    try {
      const response = await fetch(
        `${BASE_URL}/payments/admin/refund-requests/${approveModal.id}/approve/`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      console.log("Approve Order Refund Response:", data);

      if (response.ok && data.success) {
        toast.success(
          data.message || "Order refund request approved successfully"
        );

        setApproveModal(null);
        await getRefundRequests(currentPage);
      } else {
        toast.error(
          data.message || "Failed to approve order refund request"
        );
      }
    } catch (error) {
      console.error("Approve Order Refund Error:", error);

      toast.error(
        "Something went wrong while approving order refund request"
      );
    } finally {
      setIsApproving(false);
    }
  };

 
const handleRetryRefund = async (item) => {
  if (!item?.id) {
    toast.error("Refund request ID is missing");
    return;
  }

  const token = sessionStorage.getItem("superadmin_token");

  if (!token) {
    toast.error("Session expired. Please login again");
    navigate("/login");
    return;
  }

  setIsRetrying(true);
  setRetryingId(item.id);

  try {
    const response = await fetch(
      `${BASE_URL}/payments/admin/refund-requests/${item.id}/approve/`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      }
    );

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("superadmin_token");
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    const data = await response.json();

    console.log("Retry Refund Response:", data);

    if (response.ok && data.success) {
      toast.success(data.message || "Refund retry initiated successfully");

      await getRefundRequests(currentPage);
    } else {
      toast.error(data.message || "Failed to retry refund");
    }
  } catch (error) {
    console.error("Retry Refund Error:", error);
    toast.error("Something went wrong while retrying refund");
  } finally {
    setIsRetrying(false);
    setRetryingId(null);
  }
};
  const handleReject = (item) => {
    setOpenActionId(null);
    setRejectReason("");
    setRejectModal(item);
  };

  const handleRejectRefund = async () => {
    if (!rejectModal?.id) {
      toast.error("Refund request ID is missing");
      return;
    }

    if (!rejectReason.trim()) {
      toast.error("Please enter rejection reason");
      return;
    }

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setIsRejecting(true);

    try {
      const response = await fetch(
        `${BASE_URL}/payments/admin/refund-requests/${rejectModal.id}/reject/`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({
            note: rejectReason.trim(),
          }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      console.log("Reject Order Refund Response:", data);

      if (response.ok && data.success) {
        toast.success(
          data.message || "Order refund request rejected successfully"
        );

        setRejectModal(null);
        setRejectReason("");

        await getRefundRequests(currentPage);
      } else {
        toast.error(
          data.message || "Failed to reject order refund request"
        );
      }
    } catch (error) {
      console.error("Reject Order Refund Error:", error);

      toast.error(
        "Something went wrong while rejecting order refund request"
      );
    } finally {
      setIsRejecting(false);
    }
  };
  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return "refund-status-approved";

      case "rejected":
        return "refund-status-rejected";

      case "pending":
        return "refund-status-pending";

      default:
        return "refund-status-default";
    }
  };

  const getGatewayStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case "processed":
        return "refund-status-approved";

      case "failed":
        return "refund-status-rejected";

      case "pending":
      case "processing":
        return "refund-status-pending";

      case "not_applicable":
        return "refund-status-default";

      default:
        return "refund-status-default";
    }
  };

   const formatLabel = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "—";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  const formatDate = (date) => {
    if (!date) return null;

    const formatted = new Date(date);

    if (Number.isNaN(formatted.getTime())) {
      return null;
    }

    return {
      date: formatted.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),

      time: formatted.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  

  const formatReason = (reason) => {
    if (!reason) return "-";

    return String(reason)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const totalRefunds = refundStats.total;
  const approvedRefunds = refundStats.approved;
  const rejectedRefunds = refundStats.rejected;
  const pendingRefunds = refundStats.pending;

  const hasActiveFilters =
    searchTerm || adminStatusFilter || gatewayStatusFilter;

  const handleClearFilters = () => {
    setSearchTerm("");
    setAdminStatusFilter("");
    setGatewayStatusFilter("");
    setCurrentPage(1);
  };

  

  const handlePageChange = (page) => {
    if (
      page < 1 ||
      page > totalPages ||
      page === currentPage ||
      loading
    ) {
      return;
    }

    getRefundRequests(page);
  };


  return (
    <>
   

      <div className="page-header">
        <div>
          <h1>Order Refund Requests</h1>
          <p>Manage refund requests raised for orders</p>
        </div>
      </div>

      

      <div className="stats2-grid">
        <div
          className="stat2-card"
          style={{ borderTopColor: "#0D614E" }}
        >
          <div
            className="stat2-icon"
            style={{
              background: "#0D614E20",
              color: "#0D614E",
            }}
          >
            <FaMoneyBillWave size={16} />
          </div>

          <div className="stat2-info">
            <h3>Total Requests</h3>
         <div className="stat2-value">{stats.total_requests||"0"}</div>
          </div>
        </div>

        <div
          className="stat2-card"
          style={{ borderTopColor: "#0D614E" }}
        >
          <div
            className="stat2-icon"
            style={{
              background: "#0D614E20",
              color: "#0D614E",
            }}
          >
            <FaCircleCheck size={16} />
          </div>

          <div className="stat2-info">
            <h3>Approved</h3>
         <div className="stat2-value">{stats.approved||"0"}</div>
          </div>
        </div>

        <div
          className="stat2-card"
          style={{ borderTopColor: "#dc3545" }}
        >
          <div
            className="stat2-icon"
            style={{
              background: "#dc354520",
              color: "#dc3545",
            }}
          >
            <FaCircleXmark size={16} />
          </div>

          <div className="stat2-info">
            <h3>Rejected</h3>
       <div className="stat2-value">{stats.rejected ||"0"}</div>
          </div>
        </div>

        <div
          className="stat2-card"
          style={{ borderTopColor: "#d99b00" }}
        >
          <div
            className="stat2-icon"
            style={{
              background: "#d99b0020",
              color: "#d99b00",
            }}
          >
            <FaClock size={16} />
          </div>

          <div className="stat2-info">
            <h3>Pending</h3>
      <div className="stat2-value">{stats.pending|| "0"}</div>
          </div>
        </div>
      </div>

      

      <div className="refund-filter-bar">
        <div className="refund-search-wrapper">
          <FaSearch className="refund-search-icon" />

          <input
            type="text"
            placeholder="Search by order, customer, payment ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="refund-search-input"
          />

          {searchTerm && (
            <button
              type="button"
              className="refund-clear-search"
              onClick={() => setSearchTerm("")}
              title="Clear Search"
            >
              <FaTimes />
            </button>
          )}
        </div>

        <div className="refund-filter-right">
          <select
            className="refund-filter-select"
            value={adminStatusFilter}
            onChange={(e) => {
              setAdminStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Admin Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            className="refund-filter-select"
            value={gatewayStatusFilter}
            onChange={(e) => {
              setGatewayStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Gateway Status</option>
            <option value="not_applicable">Not Applicable</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="processed">Processed</option>
            <option value="failed">Failed</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="refund-clear-filter-btn"
              onClick={handleClearFilters}
              title="Clear Filters"
            >
              <FiTrash2 />
            </button>
          )}
        </div>
      </div>

      {/* TABLE */}

      <div className="refund-table-wrapper">
        <table className="refund-table">
          <thead className="refund-table-head">
            <tr>
              <th>Customer ID</th>
              <th>Order ID</th>
              <th>Amount</th>
              <th>Reason</th>
              <th>Refund Method</th>
              <th>Admin Status</th>
                 <th>Gateway Status</th>
              <th>Payment Type</th>
           
              <th>Requested At</th>
              <th>Processed At</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody className="refund-table-body">
            {loading && (
              <tr>
                <td colSpan="10" className="refund-loading">
                  Loading order refund requests...
                </td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan="10" className="refund-empty">
                  {error}
                </td>
              </tr>
            )}

            {!loading &&
              !error &&
              refundRequests.length === 0 && (
                <tr>
                  <td colSpan="10" className="refund-empty">
                    {searchTerm
                      ? `No refund request found for "${searchTerm}"`
                      : "No order refund requests found."}
                  </td>
                </tr>
              )}

            {!loading &&
              !error &&
              refundRequests.map((item, index) => (
                <tr key={item.id || index}>
                  {/* CUSTOMER */}

                  <td>
                    <div className="refund-customer">
                      <div className="refund-customer-name">
                        {item.customer?.name || "-"}
                      </div>

                      <div className="refund-customer-phone">
                        {item.customer?.phone || "-"}
                      </div>

                      <div className="refund-customer-appointment">
                        Customer ID:{" "}
                        <span title={item.customer_id}>
                          {item.customer_id
                            ? `${item.customer_id.substring(0, 8)}...`
                            : "-"}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* ORDER ID */}

                  <td>
                    <span
                      className="refund-id-text"
                      title={item.order_id || item.appointment_id}
                    >
                      {item.order_id || item.appointment_id || "-"}
                    </span>
                  </td>

                  {/* AMOUNT */}

                  <td>
                    <strong className="refund-amount">
                      ₹{Number(item.amount || 0).toFixed(2)}
                    </strong>
                  </td>

                  {/* REASON */}

                  <td>
                    <span
                      className="refund-reason"
                      title={item.reason}
                    >
                      {formatReason(item.reason)}
                    </span>
                  </td>

                  {/* REFUND METHOD */}

                  <td>{formatReason(item.refund_method)}</td>

                  {/* ADMIN STATUS */}

                  <td>
                    <span
                      className={`refund-status ${getStatusClass(
                        item.admin_status
                      )}`}
                    >
                      {formatReason(item.admin_status)}
                    </span>
                  </td>

                

                  <td>
                    <span
                      className={`refund-status ${getGatewayStatusClass(
                        item.gateway_status
                      )}`}
                    >
                      {formatReason(item.gateway_status)}
                    </span>
                  </td>
                    <td>
                      <span
                        className={`refund-status ${getPaymentTypeClass(
                          item?.payment_type
                        )}`}
                      >
                        {formatLabel(item?.payment_type || "—")}
                      </span>
                    </td>

                  {/* REQUESTED AT */}

                  <td>
                    {(() => {
                      const dateTime = formatDate(item.created_at);

                      return dateTime ? (
                        <div className="refund-date-time">
                          <span className="refund-date">
                            {dateTime.date}
                          </span>
                          <span className="refund-time">
                            {dateTime.time}
                          </span>
                        </div>
                      ) : (
                        "-"
                      );
                    })()}
                  </td>

                  {/* PROCESSED AT */}

                  <td>
                    {(() => {
                      const dateTime = formatDate(item.processed_at);

                      return dateTime ? (
                        <div className="refund-date-time">
                          <span className="refund-date">
                            {dateTime.date}
                          </span>
                          <span className="refund-time">
                            {dateTime.time}
                          </span>
                        </div>
                      ) : (
                        "-"
                      );
                    })()}
                  </td>

                  {/* ACTION */}

                  <td>
                    <div className="refund-actions">
                      <button
                        type="button"
                        className="refund-action-btn refund-menu-btn"
                        title="Actions"
                        onClick={() =>
                          setOpenActionId(
                            openActionId === item.id ? null : item.id
                          )
                        }
                      >
                        <FaEllipsisV size={14} />
                      </button>

                      {openActionId === item.id && (
                        <div className="refund-action-menu">
                          <button
                            type="button"
                            className="refund-menu-item"
                            onClick={() => handleView(item)}
                          >
                            <FaEye size={13} />
                            <span>View</span>
                          </button>

                          {item.admin_status === "pending" && (
                            <>
                              <button
                                type="button"
                                className="refund-menu-item refund-approve-item"
                                onClick={() => handleApprove(item)}
                              >
                                <FaCircleCheck size={13} />
                                <span>Approve</span>
                              </button>

                              <button
                                type="button"
                                className="refund-menu-item refund-reject-item"
                                onClick={() => handleReject(item)}
                              >
                                <FaCircleXmark size={13} />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                          {item.gateway_status?.toLowerCase() === "failed" && (
  <button
    type="button"
    className="refund-menu-item refund-approve-item"
    disabled={isRetrying}
    onClick={() => {
      setOpenActionId(null);
      handleRetryRefund(item);
    }}
  >
    <FaCheckCircle size={13} />

    <span>
      {retryingId === item.id ? "Retrying..." : "Retry Refund"}
    </span>
  </button>
)}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

      

        <div className="refund-pagination-container">
          <div className="refund-pagination-info">
            Showing{" "}
            <strong>
              {totalCount === 0
                ? 0
                : (currentPage - 1) * pageSize + 1}
            </strong>
            {" "}to{" "}
            <strong>
              {Math.min(currentPage * pageSize, totalCount)}
            </strong>
            {" "}of{" "}
            <strong>{totalCount}</strong>
            {" "}refund requests
          </div>

          <div className="refund-pagination-buttons">
            <button
              type="button"
              className="refund-pagination-btn refund-pagination-arrow"
              disabled={currentPage === 1 || loading}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              ‹
            </button>

            {totalPages > 0 && (
              <button
                type="button"
                className={`refund-pagination-btn ${
                  currentPage === 1
                    ? "refund-pagination-active"
                    : ""
                }`}
                disabled={loading}
                onClick={() => handlePageChange(1)}
              >
                1
              </button>
            )}

            {currentPage > 3 && (
              <span className="refund-pagination-dots">...</span>
            )}

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            )
              .filter(
                (page) =>
                  page !== 1 &&
                  page !== totalPages &&
                  page >= currentPage - 1 &&
                  page <= currentPage + 1
              )
              .map((page) => (
                <button
                  type="button"
                  key={page}
                  className={`refund-pagination-btn ${
                    currentPage === page
                      ? "refund-pagination-active"
                      : ""
                  }`}
                  disabled={loading}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}

            {currentPage < totalPages - 2 && (
              <span className="refund-pagination-dots">...</span>
            )}

            {totalPages > 1 && (
              <button
                type="button"
                className={`refund-pagination-btn ${
                  currentPage === totalPages
                    ? "refund-pagination-active"
                    : ""
                }`}
                disabled={loading}
                onClick={() => handlePageChange(totalPages)}
              >
                {totalPages}
              </button>
            )}

            <button
              type="button"
              className="refund-pagination-btn refund-pagination-arrow"
              disabled={
                currentPage === totalPages ||
                totalPages === 0 ||
                loading
              }
              onClick={() => handlePageChange(currentPage + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>

   

      {approveModal && (
        <div className="confirm-overlay">
          <div className="confirm-modal">
            <button
              type="button"
              className="closes-modal"
              disabled={isApproving}
              onClick={() => {
                if (!isApproving) setApproveModal(null);
              }}
            >
              <IoClose />
            </button>

            <div className="approval-icon-wrapper">
              <FaCheckCircle className="approval-icon" />
            </div>

            <h2 className="confirm-title">Approve Refund</h2>

            <p className="confirm-description">
              Are you sure you want to approve this order refund request?
            </p>

            <div className="vendor-info-card">
              <div className="vendor-row">
                <span className="label">Customer Name</span>
                <span className="value approve-text">
                  {approveModal?.customer?.name || "N/A"}
                </span>
              </div>

              <div className="vendor-row">
                <span className="label">Customer Phone</span>
                <span className="value">
                  {approveModal?.customer?.phone || "N/A"}
                </span>
              </div>

          

              <div className="vendor-row">
                <span className="label">Refund Amount</span>
                <span className="value approve-text">
                  ₹{Number(approveModal?.amount || 0).toFixed(2)}
                </span>
              </div>

              <div className="vendor-row">
                <span className="label">Refund Method</span>
                <span className="value">
                  {formatReason(approveModal?.refund_method)}
                </span>
              </div>

            
            </div>

            <div className="info-box">
              <span className="info-icon">ℹ</span>
              <span>
                This action will approve the refund request and initiate
                the refund to the customer's original payment method.
              </span>
            </div>

            <div className="confirm-buttons">
              <button
                type="button"
                className="cancels-btn"
                disabled={isApproving}
                onClick={() => setApproveModal(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className={`approve-btn ${
                  isApproving ? "approve-btn-disabled" : ""
                }`}
                disabled={isApproving}
                onClick={handleApproveRefund}
              >
                {isApproving ? "Approving..." : "Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

     
      {rejectModal && (
        <div
          className="confirm-overlay"
          onClick={() => {
            if (isRejecting) return;
            setRejectModal(null);
            setRejectReason("");
          }}
        >
          <div
            className="reason-modal modern-reason-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="closes-modal"
              disabled={isRejecting}
              onClick={() => {
                if (isRejecting) return;
                setRejectModal(null);
                setRejectReason("");
              }}
            >
              <IoClose />
            </button>

            <div className="reason-icon reject-bg">✕</div>

            <h2>Reject Refund</h2>

            <p className="reason-subtitle">
              Please provide a reason for rejecting this order refund request.
            </p>

            <div className="vendor-info-card reject-card">
              <div className="vendor-row">
                <span className="label">Customer Name</span>
                <span className="value reject-text">
                  {rejectModal?.customer?.name || "N/A"}
                </span>
              </div>

              <div className="vendor-row">
                <span className="label">Customer Phone</span>
                <span className="value">
                  {rejectModal?.customer?.phone || "N/A"}
                </span>
              </div>

              <div className="vendor-row">
                <span className="label">Order ID</span>
                <span className="value">
                  {rejectModal?.order_id ||
                    rejectModal?.appointment_id ||
                    "N/A"}
                </span>
              </div>

              <div className="vendor-row">
                <span className="label">Refund Amount</span>
                <span className="value">
                  ₹{Number(rejectModal?.amount || 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="reason-field">
              <label>
                Reason <span>*</span>
              </label>

              <textarea
                className="reason-box reject-reason-box"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter reason for rejection..."
                disabled={isRejecting}
              />
            </div>

            <div className="info-box reject-info-box">
              <span className="infos-icon reject-infos-icon">✕</span>
              <span>
                The customer will be notified that the refund request
                has been rejected.
              </span>
            </div>

            <div className="confirm-buttons">
              <button
                type="button"
                className="cancels-btn"
                disabled={isRejecting}
                onClick={() => {
                  setRejectModal(null);
                  setRejectReason("");
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className={`approve-btn rejects-btn ${
                  isRejecting ? "approve-btn-disabled" : ""
                }`}
                disabled={isRejecting}
                onClick={handleRejectRefund}
              >
                {isRejecting ? "Rejecting..." : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

    

      {viewModal && (
        <div
          className="refund-drawer-overlay"
          onClick={() => setViewModal(null)}
        >
          <div
            className="refund-right-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            {/* DRAWER HEADER */}

            <div className="refund-drawer-header">
              <div>
                <h2>Order Refund Details</h2>
                <p>Complete order refund request information</p>
              </div>

              <button
                type="button"
                className="refund-drawer-close"
                onClick={() => setViewModal(null)}
              >
                <IoClose />
              </button>
            </div>

            {/* DRAWER BODY */}

            <div className="refund-drawer-body">
              {/* AMOUNT CARD */}

              <div className="refund-drawer-amount-card">
                <div className="refund-amount-icon">
                  <FaMoneyBillWave />
                </div>

                <div>
                  <span>Refund Amount</span>
                  <h2>
                    ₹{Number(viewModal.amount || 0).toFixed(2)}
                  </h2>
                  <small>{viewModal.currency || "INR"}</small>
                </div>
              </div>

              {/* STATUS */}

              <div className="refund-drawer-status-section">
                <div className="refund-drawer-section-title">
                  Status Information
                </div>

                <div className="refund-drawer-status-row">
                  <div>
                    <span>Admin Status</span>
                    <strong
                      className={`refund-status ${getStatusClass(
                        viewModal.admin_status
                      )}`}
                    >
                      {formatReason(viewModal.admin_status)}
                    </strong>
                  </div>

                  <div>
                    <span>Gateway Status</span>
                    <strong
                      className={`refund-status ${getGatewayStatusClass(
                        viewModal.gateway_status
                      )}`}
                    >
                      {formatReason(viewModal.gateway_status)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* CUSTOMER INFORMATION */}

              <div className="refund-drawer-section">
                <h3>
                  <span className="refund-section-icon">
                    <FaEye />
                  </span>
                  Customer Information
                </h3>

                <div className="refund-detail-grid">
                  <div className="refund-detail-item">
                    <label>Customer Name</label>
                    <p>{viewModal.customer?.name || "-"}</p>
                  </div>

                  <div className="refund-detail-item">
                    <label>Phone Number</label>
                    <p>{viewModal.customer?.phone || "-"}</p>
                  </div>

                  <div className="refund-detail-item full-width">
                    <label>Customer ID</label>
                    <p className="refund-id-text">
                      {viewModal.customer?.id ||
                        viewModal.customer_id ||
                        "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* ORDER INFORMATION */}

              <div className="refund-drawer-section">
                <h3>
                  <span className="refund-section-icon">
                    <FaMoneyBillWave />
                  </span>
                  Order & Refund Information
                </h3>

                <div className="refund-detail-grid">
                  <div className="refund-detail-item">
                    <label>Source Type</label>
                    <p>{formatReason(viewModal.source_type)}</p>
                  </div>

                  <div className="refund-detail-item">
                    <label>Refund Method</label>
                    <p>{formatReason(viewModal.refund_method)}</p>
                  </div>

                  <div className="refund-detail-item">
                    <label>Requested By</label>
                    <p>{formatReason(viewModal.requested_by)}</p>
                  </div>

                  <div className="refund-detail-item">
                    <label>Reason</label>
                    <p>{formatReason(viewModal.reason)}</p>
                  </div>

                  <div className="refund-detail-item full-width">
                    <label>Order ID</label>
                    <p className="refund-id-text">
                      {viewModal.order_id ||
                        viewModal.appointment_id ||
                        "-"}
                    </p>
                  </div>

                  <div className="refund-detail-item full-width">
                    <label>Refund Request ID</label>
                    <p className="refund-id-text">
                      {viewModal.id || "-"}
                    </p>
                  </div>
                </div>
              </div>

         

              <div className="refund-drawer-section">
                <h3>
                  <span className="refund-section-icon">
                    <FaMoneyBillWave />
                  </span>
                  Payment & Gateway Details
                </h3>

                <div className="refund-detail-grid">
                  <div className="refund-detail-item full-width">
                    <label>Gateway Payment ID</label>
                    <p className="refund-id-text">
                      {viewModal.gateway_payment_id || "-"}
                    </p>
                  </div>

                  <div className="refund-detail-item full-width">
                    <label>Gateway Refund ID</label>
                    <p className="refund-id-text">
                      {viewModal.gateway_refund_id || "-"}
                    </p>
                  </div>
                </div>
              </div>

{/* PRODUCT DETAILS */}
<div className="refund-drawer-section refund-products-section">
  <h3>
    <span className="refund-section-icon">
      <FaMoneyBillWave />
    </span>
    Product Details
    <span className="refund-product-count">
      {viewModal.products?.length || 0}
    </span>
  </h3>

  {Array.isArray(viewModal.products) &&
  viewModal.products.length > 0 ? (
    <div className="refund-products-list">
      {viewModal.products.map((product, index) => (
        <div
          className="refund-product-card"
          key={product.order_item_id || product.product_id || index}
        >
          {/* PRODUCT HEADER */}
          <div className="refund-product-main">
            <div className="refund-product-image">
              {product.cover_image ? (
                <img
                  src={product.cover_image}
                  alt={product.product_name || "Product"}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <span>📦</span>
              )}
            </div>

            <div className="refund-product-info">
              <h4>{product.product_name || "N/A"}</h4>

              <p className="refund-product-brand">
                Brand: {product.brand_name || "N/A"}
              </p>

              <span className="refund-product-variant">
                {product.variant_name || "Default Variant"}
              </span>
            </div>
          </div>

          {/* PRODUCT DETAILS */}
          <div className="refund-product-details-grid">
            <div>
              <label>SKU Code</label>
              <p>{product.sku_code || "—"}</p>
            </div>

            {/* <div>
              <label>Product ID</label>
              <p>{product.product_id || "—"}</p>
            </div> */}

            <div>
              <label>Price</label>
              <p>
                ₹{Number(product.price || 0).toFixed(2)}
              </p>
            </div>

            {/* <div>
              <label>MRP</label>
              <p>
                ₹{Number(product.mrp || 0).toFixed(2)}
              </p>
            </div> */}

            <div>
              <label>Quantity</label>
              <p>{product.quantity ?? 0}</p>
            </div>

            <div>
              <label>Total Amount</label>
              <p className="refund-product-total">
                ₹{Number(product.total_amount || 0).toFixed(2)}
              </p>
            </div>
          </div>

          {/* PRODUCT IMAGES */}
          {/* {Array.isArray(product.variant_images) &&
            product.variant_images.length > 0 && (
              <div className="refund-product-gallery">
                <label>Product Images</label>

                <div className="refund-product-gallery-list">
                  {product.variant_images.map((image, imgIndex) => (
                    <img
                      key={imgIndex}
                      src={image}
                      alt={`${product.product_name} ${imgIndex + 1}`}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ))}
                </div>
              </div>
            )} */}
        </div>
      ))}

      {/* PRODUCT TOTAL */}
      <div className="refund-products-total">
        <span>Total Refund Amount</span>
        <strong>
          ₹{Number(viewModal.amount || 0).toFixed(2)}
        </strong>
      </div>
    </div>
  ) : (
    <div className="refund-no-bank">
      <span>No product details available</span>
    </div>
  )}
</div>



              <div className="refund-drawer-section">
                <h3>
                  <span className="refund-section-icon">
                    <FaMoneyBillWave />
                  </span>
                  Bank Information
                </h3>

                {viewModal.bank_detail &&
                Object.keys(viewModal.bank_detail).length > 0 ? (
                  <div className="refund-detail-grid">
                    {Object.entries(viewModal.bank_detail).map(
                      ([key, value]) => (
                        <div
                          className="refund-detail-item"
                          key={key}
                        >
                          <label>{formatReason(key)}</label>
                          <p>{String(value ?? "-")}</p>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="refund-no-bank">
                    <span>No bank details available</span>
                  </div>
                )}
              </div>

         
{/* ORDER HISTORY */}
<div className="refund-drawer-section refund-order-history-section">
  <h3>
    <span className="refund-section-icon">
      <FaClock />
    </span>
    Order History
    <span className="refund-product-count">
      {viewModal.order?.order_history?.length || 0}
    </span>
  </h3>

  {Array.isArray(viewModal.order?.order_history) &&
  viewModal.order.order_history.length > 0 ? (
    <div className="refund-order-history-list">
      {viewModal.order.order_history.map((history, index) => {
        const dateTime = formatDate(history.created_at);

        return (
          <div
            className="refund-order-history-item"
            key={history.id || index}
          >
            <div className="refund-history-indicator">
              <span
                className={`refund-history-dot status-${String(
                  history.status || ""
                ).toLowerCase()}`}
              ></span>

              {index !== viewModal.order.order_history.length - 1 && (
                <span className="refund-history-line"></span>
              )}
            </div>

            <div className="refund-history-content">
              <div className="refund-history-top">
                <strong>
                  {formatReason(history.status)}
                </strong>

                <span className="refund-history-source">
                  {formatReason(history.source)}
                </span>
              </div>

              {history.note && (
                <p className="refund-history-note">
                  {history.note}
                </p>
              )}

              {dateTime ? (
                <div className="refund-history-date">
                  <span>{dateTime.date}</span>
                  <span>{dateTime.time}</span>
                </div>
              ) : (
                <span className="refund-history-date">
                  Not Available
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  ) : (
    <div className="refund-no-bank">
      <span>No order history available</span>
    </div>
  )}
</div>


              {viewModal.failed_reason && (
                <div className="refund-failed-reason">
                  <strong>Failed Reason</strong>
                  <p>{viewModal.failed_reason}</p>
                </div>
              )}

          

              <div className="refund-drawer-section">
                <h3>
                  <span className="refund-section-icon">
                    <FaClock />
                  </span>
                  Timeline Information
                </h3>

                <div className="refund-timeline">
                  {[
                    ["Requested At", viewModal.created_at],
                    ["Reviewed At", viewModal.reviewed_at],
                    ["Processed At", viewModal.processed_at],
                    ["Last Updated", viewModal.updated_at],
                  ].map(([label, date]) => {
                    const dateTime = formatDate(date);

                    return (
                      <div
                        className="refund-timeline-item"
                        key={label}
                      >
                        <div className="refund-timeline-dot"></div>

                        <div className="refund-timeline-content">
                          <strong>{label}</strong>

                          {dateTime ? (
                            <p>
                              {dateTime.date} at {dateTime.time}
                            </p>
                          ) : (
                            <p className="refund-not-available">
                              Not Available
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* DRAWER FOOTER */}

            <div className="refund-drawer-footer">
              {viewModal.admin_status === "pending" && (
                <>
                  <button
                    type="button"
                    className="refund-drawer-reject-btn"
                    onClick={() => {
                      const item = viewModal;
                      setViewModal(null);
                      handleReject(item);
                    }}
                  >
                    <FaCircleXmark />
                    Reject
                  </button>

                  <button
                    type="button"
                    className="refund-drawer-approve-btn"
                    onClick={() => {
                      const item = viewModal;
                      setViewModal(null);
                      handleApprove(item);
                    }}
                  >
                    <FaCircleCheck />
                    Approve Refund
                  </button>
                </>
              )}

              <button
                type="button"
                className="refund-drawer-done-btn"
                onClick={() => setViewModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer
        position="top-center"
        autoClose={2000}
      />
    </>
  );
};

export default OrderRefundRequest;
