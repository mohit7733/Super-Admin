
import React, { useEffect, useState } from "react";
import {
  FaSearch,
  FaUsers,
  FaCalendarCheck,
  FaTimesCircle,
  FaExclamationTriangle,
  FaEye,
  FaUserMd,
  FaFileAlt,
  FaCalendarAlt,
  FaRupeeSign,
  FaFolderOpen,
  FaSyncAlt,
  FaTimes,
  FaRedo,
  FaArrowRight,
} from "react-icons/fa";
import { toast } from "react-toastify";
import "./Refraal.css";
import BASE_URL from "../../../Base";
import PrescriptionDetail from "./PrescriptionDetail";

const REFERRAL_API = "/doctors/admin/referrals/";
const PAGE_SIZE = 10;

const TABS = [
  { key: "doctor", label: "Doctor" },
  { key: "diet", label: "Diet" },
  { key: "allopathy", label: "Allopathy" },
];

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const formatTime = (time) => {
  if (!time) return "-";

  const [h, m] = time.split(":");
  const date = new Date();

  date.setHours(Number(h), Number(m), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatStatus = (status) =>
  status
    ? status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "-";

const STATUS_CLASSES = {
  booked: "ref-status-booked",
  declined: "ref-status-declined",
  cancelled: "ref-status-cancelled",
  pending_patient_confirmation: "ref-status-pending",
  awaiting_payment: "ref-status-payment",
};

const APPOINTMENT_CLASSES = {
  completed: "ref-status-booked",
  confirmed: "ref-status-pending",
  missed: "ref-status-declined",
  cancelled: "ref-status-cancelled",
};

const getStatusClass = (s) =>
  STATUS_CLASSES[s] || "ref-status-default";

const getDoctorInitials = (doctor) => {
  const parts = doctor?.full_name?.trim().split(/\s+/).filter(Boolean);

  if (!parts?.length) return "D";

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getPatientInitial = (name) =>
  name?.trim()?.charAt(0)?.toUpperCase() || "P";

const DoctorPhoto = ({ doctor }) => {
  const [failed, setFailed] = useState(false);

  if (!doctor?.profile_image || failed) return null;

  return (
    <img
      src={doctor.profile_image}
      alt={doctor.full_name || "Doctor"}
      onError={() => setFailed(true)}
    />
  );
};

const DoctorProfile = ({ doctor }) => (
  <div className="ref-doctor">
    <div className="ref-doctor-profile">
      <span className="ref-doctor-initials">
        {getDoctorInitials(doctor)}
      </span>

      <DoctorPhoto
        key={doctor?.profile_image}
        doctor={doctor}
      />
    </div>

    <div className="ref-doctor-info">
      <strong>{doctor?.full_name || "-"}</strong>
      <small>{doctor?.qualification || "-"}</small>
      <small>{doctor?.city || "-"}</small>
    </div>
  </div>
);

const DrawerDoctor = ({ title, doctor }) => (
  <div className="ref-detail-doctor">
    <span>{title}</span>

    <div className="ref-doctor-avatar">
      <span>{getDoctorInitials(doctor)}</span>

      <DoctorPhoto
        key={doctor?.profile_image}
        doctor={doctor}
      />
    </div>

    <strong>{doctor?.full_name || "-"}</strong>
    <small>{doctor?.city || "-"}</small>
  </div>
);

const AppointmentDetails = ({
  appointment,
  date,
  start,
  end,
  status,
}) => {
  const day = appointment?.appointment_date || date;
  const from = appointment?.start_time || start;
  const to = appointment?.end_time || end;
  const state = appointment?.status || status;

  if (
    !day &&
    !from &&
    !appointment?.booking_code &&
    !state
  ) {
    return <span className="ref-na">-</span>;
  }

  const stateClass = appointment?.status
    ? APPOINTMENT_CLASSES[state] || "ref-status-default"
    : getStatusClass(state);

  return (
    <div className="ref-appointment">
      {day && <strong>{formatDate(day)}</strong>}

      {(from || to) && (
        <small>
          {formatTime(from)} - {formatTime(to)}
        </small>
      )}

      {appointment?.booking_code && (
        <small>
          Booking: {appointment.booking_code}
        </small>
      )}

      {state && (
        <span className={`ref-status ${stateClass}`}>
          {formatStatus(state)}
        </span>
      )}
    </div>
  );
};

const InfoSection = ({ icon, title, rows }) => (
  <div className="ref-detail-section">
    <h3>
      {icon} {title}
    </h3>

    <div className="ref-info-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  </div>
);

const yesNo = (value, yes = "Yes", no = "No") =>
  value == null ? "-" : value ? yes : no;

// ======================================================
// MAIN REFERRAL COMPONENT
// ======================================================

const Refraal = () => {
  const [activeTab, setActiveTab] = useState("doctor");
  const [referrals, setReferrals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentType, setPaymentType] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(null);

  const [referral, setReferral] = useState(null);

  // Prescription state
  const [selectedPrescription, setSelectedPrescription] =
    useState(null);

  // ======================================================
  // OPEN PRESCRIPTION
  // ======================================================

  const openPrescription = (appointment, type) => {
    if (!appointment?.id) {
      toast.error("Appointment ID not found.");
      return;
    }

    setSelectedPrescription({
      appointmentId: appointment.id,
      type,
    });
  };

  // ======================================================
  // CLOSE PRESCRIPTION
  // ======================================================

  const closePrescription = () => {
    setSelectedPrescription(null);
  };

  // ======================================================
  // SEARCH DEBOUNCE
  // ======================================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // ======================================================
  // FETCH REFERRALS API
  // ======================================================

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);

      try {
        const params = new URLSearchParams({
          referral_type: activeTab,
          page,
          page_size: PAGE_SIZE,
        });

        if (query) params.set("search", query);

        if (status !== "all") {
          params.set("status", status);
        }

        if (paymentType !== "all") {
          params.set("payment_type", paymentType);
        }

        if (fromDate) {
          params.set("from_date", fromDate);
        }

        if (toDate) {
          params.set("to_date", toDate);
        }

        const token = sessionStorage.getItem(
          "superadmin_token"
        );

        const response = await fetch(
          `${BASE_URL}${REFERRAL_API}?${params}`,
          {
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${token}`,
              "ngrok-skip-browser-warning": "true",
            },
          }
        );

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          sessionStorage.removeItem("superadmin_token");
          window.location.href = "/login";
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to fetch referrals"
          );
        }

        const data = result.data || {};
        const meta = data.pagination || data;
        const count = meta.count ?? meta.total_count;

        setReferrals(data.results || []);
        setSummary(data.summary || null);

        setTotalPages(
          meta.total_pages ??
            (count != null
              ? Math.ceil(count / PAGE_SIZE)
              : null)
        );

        setLastUpdated(new Date());
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Referral API Error:", error);

        toast.error(
          error.message || "Something went wrong"
        );

        setReferrals([]);
        setSummary(null);
        setTotalPages(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => controller.abort();
  }, [
    activeTab,
    page,
    query,
    status,
    paymentType,
    fromDate,
    toDate,
    reloadKey,
  ]);

  // ======================================================
  // FILTER HANDLER
  // ======================================================

  const changeFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  // ======================================================
  // TAB CHANGE
  // ======================================================

  const changeTab = (key) => {
    if (key === activeTab) return;

    setActiveTab(key);
    setPage(1);
    setReferrals([]);
    setSummary(null);
    setTotalPages(null);
    setLoading(true);
  };

  // ======================================================
  // RESET FILTERS
  // ======================================================

  const resetFilters = () => {
    setSearch("");
    setQuery("");
    setStatus("all");
    setPaymentType("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const hasNext =
    totalPages != null
      ? page < totalPages
      : referrals.length === PAGE_SIZE;

  const firstRow = (page - 1) * PAGE_SIZE;

  const counts = summary?.status_counts;

  const cards = [
    [
      "total",
      "Total Referrals",
      summary?.total,
      <FaUsers />,
    ],
    [
      "booked",
      "Booked",
      counts?.booked,
      <FaCalendarCheck />,
    ],
    [
      "declined",
      "Declined",
      counts?.declined,
      <FaTimesCircle />,
    ],
    [
      "cancelled",
      "Cancelled",
      counts?.cancelled,
      <FaTimesCircle />,
    ],
  ];

  // ======================================================
  // JSX
  // ======================================================

  return (
    <div className="referral-page">

      {/* HEADER */}

      <div className="referral-header">
        <div className="ref-header-left">
          <div className="ref-header-icon">
            <FaUsers />
          </div>

          <div>
            <h2>Doctor Referral Management</h2>
            <p>
              Monitor and manage doctor referrals across the
              platform
            </p>
          </div>
        </div>

        <div className="ref-header-right">
          <span className="ref-live-indicator">
            <span className="ref-live-dot"></span>

            Last updated:{" "}
            {lastUpdated
              ? lastUpdated.toLocaleTimeString("en-IN")
              : "-"}
          </span>

          <button
            className="ref-refresh-btn"
            onClick={() =>
              setReloadKey((k) => k + 1)
            }
            disabled={loading}
            title="Refresh data"
          >
            <FaSyncAlt
              className={loading ? "ref-spinning" : ""}
            />
          </button>
        </div>
      </div>

      {/* TABS */}

      <div className="ref-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`ref-tab ${
              activeTab === tab.key ? "active" : ""
            }`}
            onClick={() => changeTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUMMARY CARDS */}

      <div className="ref-summary-grid">
        {cards.map(([type, label, value, icon]) => (
          <div
            key={type}
            className={`ref-summary-card ${type}`}
          >
            <div className={`ref-summary-icon ${type}`}>
              {icon}
            </div>

            <div>
              <p>{label}</p>
              <h3>{value ?? 0}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* PAYMENT SUMMARY */}

      <div className="ref-extra-summary">
        <div className="ref-extra-item">
          <div className="ref-extra-icon">
            <FaRupeeSign />
          </div>

          <div>
            <span>Amount Collected</span>
            <strong>
              ₹{summary?.amount_collected ?? "0.00"}
            </strong>
          </div>
        </div>

        <div className="ref-extra-item waived">
          <div className="ref-extra-icon">
            <FaRupeeSign />
          </div>

          <div>
            <span>Amount Waived</span>
            <strong>
              ₹{summary?.amount_waived ?? "0.00"}
            </strong>
          </div>
        </div>
      </div>

      {/* FILTER SECTION */}

      <div className="ref-filter-section">

        <div className="ref-search-box">
          <FaSearch />

          <input
            type="text"
            placeholder="Search by patient, doctor, booking code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={status}
          onChange={changeFilter(setStatus)}
        >
          <option value="all">All Status</option>

          {Object.keys(STATUS_CLASSES).map((s) => (
            <option key={s} value={s}>
              {formatStatus(s)}
            </option>
          ))}
        </select>

        <select
          value={paymentType}
          onChange={changeFilter(setPaymentType)}
        >
          <option value="all">All Payment Type</option>

          {["paid", "waived", "unpaid", "undecided"].map(
            (p) => (
              <option key={p} value={p}>
                {formatStatus(p)}
              </option>
            )
          )}
        </select>

        <div className="ref-date-filter">
          <input
            type="date"
            title="From Date"
            value={fromDate}
            max={toDate || undefined}
            onChange={changeFilter(setFromDate)}
          />
        </div>

        <div className="ref-date-filter">
          <input
            type="date"
            title="To Date"
            value={toDate}
            min={fromDate || undefined}
            onChange={changeFilter(setToDate)}
          />
        </div>

        <button
          className="ref-reset-btn"
          onClick={resetFilters}
        >
          <FaRedo /> Reset
        </button>
      </div>

      {/* REFERRAL TABLE */}

      <div className="ref-table-card">

        <div className="ref-table-heading">
          <h3>Referral Records</h3>
          <span>{referrals.length} on this page</span>
        </div>

        <div className="ref-table-responsive">
          <table className="referral-table">

            <thead>
              <tr>
                {[
                  "#",
                  "Patient",
                  "Referring Doctor",
                  "Referred Doctor",
                  "Referral Reason",
                  "Source Appointment",
                  "Booked Appointment",
                  "Status",
                  "Payment",
                  "Action",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className="ref-empty">
                    <FaSyncAlt className="ref-spinning" />
                    {" "}Loading referrals...
                  </td>
                </tr>
              ) : referrals.length === 0 ? (
                <tr>
                  <td colSpan="10" className="ref-empty">
                    No referrals found
                  </td>
                </tr>
              ) : (
                referrals.map((item, index) => (
                  <tr key={item.id}>

                    <td>{firstRow + index + 1}</td>

                    {/* PATIENT */}

                    <td>
                      <div className="ref-patient-cell">
                        <div className="ref-avatar">
                          {getPatientInitial(item.patient_name)}
                        </div>

                        <div className="ref-patient">
                          <strong>
                            {item.patient_name || "-"}
                          </strong>

                          <small>
                            {item.patient?.relation || "-"}
                          </small>
                        </div>
                      </div>
                    </td>

                    {/* REFERRING DOCTOR */}

                    <td>
                      <DoctorProfile
                        doctor={item.referring_doctor}
                      />
                    </td>

                    {/* REFERRED DOCTOR */}

                    <td>
                      <DoctorProfile
                        doctor={item.referred_doctor}
                      />
                    </td>

                    {/* REASON */}

                    <td>
                      <div
                        className="ref-reason-cell"
                        title={item.reason || ""}
                      >
                        {item.reason?.length > 10
                          ? `${item.reason.slice(0, 10)}...`
                          : item.reason || "-"}
                      </div>
                    </td>

                    {/* SOURCE APPOINTMENT */}

                    <td>
                      <AppointmentDetails
                        appointment={item.source_appointment}
                      />
                    </td>

                    {/* BOOKED APPOINTMENT */}

                    <td>
                      <AppointmentDetails
                        appointment={item.booked_appointment}
                        date={item.proposed_date}
                        start={item.proposed_start_time}
                        end={item.proposed_end_time}
                        status={item.status}
                      />
                    </td>

                    {/* STATUS */}

                    <td>
                      <span
                        className={`ref-status ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {formatStatus(item.status)}
                      </span>
                    </td>

                    {/* PAYMENT */}

                    <td>
                      <span
                        className={`ref-payment-badge ${
                          item.payment_type || ""
                        }`}
                      >
                        {formatStatus(item.payment_type)}
                      </span>
                    </td>

                    {/* ACTIONS */}

                    <td>
                      <div className="ref-action-group">

                        {/* VIEW REFERRAL */}

                        <button
                          className="ref-view-btn"
                          title="View Referral Details"
                          onClick={() => setReferral(item)}
                        >
                          <FaEye />
                          <span>View</span>
                        </button>

                        {/* SOURCE PRESCRIPTION */}

                        {item.source_appointment?.status?.toLowerCase() ===
                          "completed" && (
                          <button
                            className="ref-prescription-btn source"
                            title="View Source Prescription"
                            onClick={() =>
                              openPrescription(
                                item.source_appointment,
                                "Source Appointment Prescription"
                              )
                            }
                          >
                            <FaFileAlt />
                            <span>Source Rx</span>
                          </button>
                        )}

                        {/* REFERRAL PRESCRIPTION */}

                        {item.booked_appointment?.status?.toLowerCase() ===
                          "completed" && (
                          <button
                            className="ref-prescription-btn referral"
                            title="View Referral Prescription"
                            onClick={() =>
                              openPrescription(
                                item.booked_appointment,
                                "Referral Appointment Prescription"
                              )
                            }
                          >
                            <FaFileAlt />
                            <span>Referral Rx</span>
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        {/* PAGINATION */}

        <div className="ref-table-footer ref-pagination">
          <span>
            Page {page}
            {totalPages ? ` of ${totalPages}` : ""}
          </span>

          <div>
            <button
              disabled={loading || page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <button
              disabled={loading || !hasNext}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>

      </div>

      {/* ==================================================
          REFERRAL DETAILS DRAWER
      ================================================== */}

      {referral && (
        <div
          className="ref-drawer-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget &&
            setReferral(null)
          }
        >
          <div className="ref-drawer">

            <div className="ref-drawer-header">
              <h2>Referral Details</h2>

              <button
                onClick={() => setReferral(null)}
                title="Close"
              >
                <FaTimes />
              </button>
            </div>

            <div className="ref-drawer-body">

              {/* STATUS */}

              <div className="ref-drawer-status">
                <span
                  className={`ref-status ${getStatusClass(
                    referral.status
                  )}`}
                >
                  {formatStatus(referral.status)}
                </span>

                {referral.needs_attention && (
                  <span className="ref-attention-badge">
                    <FaExclamationTriangle />
                    Needs Attention
                  </span>
                )}
              </div>

              {/* REFERRAL ID */}

              <div className="ref-drawer-id">
                <span>Referral ID:</span>
                <strong>{referral.id || "-"}</strong>
              </div>

              {/* PATIENT INFORMATION */}

              <div className="ref-detail-section">
                <h3>
                  <FaUsers /> Patient Information
                </h3>

                <div className="ref-patient-detail">
                  <div className="ref-detail-avatar">
                    {getPatientInitial(referral.patient_name)}
                  </div>

                  <div>
                    <strong>
                      {referral.patient_name || "-"}
                    </strong>

                    <p>
                      {referral.patient?.relation || "-"}
                    </p>

                    {referral.patient?.phone && (
                      <p>{referral.patient.phone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* DOCTORS */}

              <div className="ref-detail-section">
                <h3>
                  <FaUserMd /> Doctors Involved
                </h3>

                <div className="ref-doctors-flow">

                  <DrawerDoctor
                    title="Referring Doctor"
                    doctor={referral.referring_doctor}
                  />

                  <div className="ref-doctor-arrow">
                    <FaArrowRight />
                  </div>

                  <DrawerDoctor
                    title="Referred Doctor"
                    doctor={referral.referred_doctor}
                  />

                </div>
              </div>

              {/* REFERRAL INFORMATION */}

              <InfoSection
                icon={<FaFileAlt />}
                title="Referral Information"
                rows={[
                  ["Reason", referral.reason || "-"],
                  [
                    "Referral Type",
                    formatStatus(referral.referral_type),
                  ],
                  [
                    "Referral Date",
                    formatDate(referral.created_at),
                  ],
                  [
                    "Referral Window Ends",
                    formatDate(
                      referral.referral_window_ends_on
                    ),
                  ],
                  [
                    "Within Window",
                    yesNo(referral.is_within_referral_window),
                  ],
                ]}
              />

              {/* APPOINTMENT INFORMATION */}

              <InfoSection
                icon={<FaCalendarAlt />}
                title="Appointment Details"
                rows={[
                  [
                    "Original Appointment",
                    referral.source_appointment?.booking_code || "-",
                  ],
                  [
                    "Referred Appointment",
                    referral.booked_appointment?.booking_code ||
                      referral.booking_code ||
                      "-",
                  ],
                  [
                    "Appointment Date",
                    formatDate(
                      referral.booked_appointment?.appointment_date ||
                        referral.proposed_date
                    ),
                  ],
                  [
                    "Appointment Time",
                    `${formatTime(
                      referral.booked_appointment?.start_time ||
                        referral.proposed_start_time
                    )} - ${formatTime(
                      referral.booked_appointment?.end_time ||
                        referral.proposed_end_time
                    )}`,
                  ],
                  [
                    "Status",
                    formatStatus(
                      referral.booked_appointment?.status ||
                        referral.appointment_status
                    ),
                  ],
                ]}
              />

              {/* PAYMENT DETAILS */}

              <InfoSection
                icon={<FaRupeeSign />}
                title="Payment Details"
                rows={[
                  [
                    "Payment Type",
                    formatStatus(referral.payment_type),
                  ],
                  [
                    "Consultation Fee",
                    `₹${referral.payment?.consultation_fee ?? "0.00"}`,
                  ],
                  [
                    "Waived Amount",
                    `₹${referral.payment?.waived_amount ?? "0.00"}`,
                  ],
                  [
                    "Paid Amount",
                    `₹${referral.payment?.paid_amount ?? "0.00"}`,
                  ],
                ]}
              />

              {/* MEDICAL RECORDS */}

              <InfoSection
                icon={<FaFolderOpen />}
                title="Medical Records"
                rows={[
                  [
                    "Shared Records",
                    referral.shared_records_count ?? 0,
                  ],
                  [
                    "Doctor Access",
                    yesNo(
                      referral.referred_doctor_has_access,
                      "Granted",
                      "Not Granted"
                    ),
                  ],
                ]}
              />

              {/* ATTENTION */}

              {referral.needs_attention && (
                <div className="ref-attention-box">
                  <strong>
                    <FaExclamationTriangle />
                    Attention Required
                  </strong>

                  {referral.attention_reasons?.map(
                    (reason) => (
                      <p key={reason}>
                        {formatStatus(reason)}
                      </p>
                    )
                  )}
                </div>
              )}

            </div>

            <div className="ref-drawer-footer">
              <button onClick={() => setReferral(null)}>
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================================================
          PRESCRIPTION DETAILS
      ================================================== */}

      {selectedPrescription && (
        <PrescriptionDetail
          appointmentId={selectedPrescription.appointmentId}
          prescriptionType={selectedPrescription.type}
          onClose={closePrescription}
        />
      )}

    </div>
  );
};

export default Refraal;
