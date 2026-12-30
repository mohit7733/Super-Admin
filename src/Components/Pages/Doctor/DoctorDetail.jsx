import React, { useEffect, useLayoutEffect, useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { createPortal } from "react-dom";
import { ToastContainer, toast } from "react-toastify";
import PanelDisscussion from "./PanelDisscussion";
import "react-toastify/dist/ReactToastify.css";
import "./Transaction.css";
import "./DoctorDetail.css";

import {
  FaEye,
  FaEdit,
  FaArrowLeft,
  FaFileAlt,
  FaFilter,
  FaChevronLeft,
  FaChevronRight,
  FaWallet,
  FaRupeeSign,
  FaClock,
  FaReceipt,
  FaSearch,
  FaTimes,
  FaCheckCircle,
  FaTimesCircle,
  FaUndoAlt,
  FaVideo,
  FaQrcode,
  FaRegCreditCard,
  FaBuilding,
  FaCalendarCheck,
  FaSyncAlt,
  FaExclamationTriangle,
} from "react-icons/fa";
import {
  FiPlus,
  FiMoreVertical,
  FiEdit2,
  FiTrash2,
  FiPower,
  FiMail,
  FiPhone,
  FiMapPin,
  FiUser,
  FiUsers,
  FiBookOpen,
  FiInstagram,
  FiFacebook,
  FiLinkedin,
  FiCheckCircle,
  FiPauseCircle,
  FiXCircle,
  FiInfo,
  FiClock,
} from "react-icons/fi";
import {
  BiMedal,
  BiRupee,
  BiCalendar,
  BiFirstAid,
  BiLeaf,
  BiUser,
  BiCalendarPlus,
  BiGlobe,
} from "react-icons/bi";
import { IoClose, IoLanguageOutline } from "react-icons/io5";
import { MdVerified, MdOutlineMedicalServices } from "react-icons/md";

import BASE_URL from "../../../Base";
import Calendar from "./Calendar";
import Documents from "../Vendor/Documents";
import DoctorAuditLog from "./DoctorAuditLog";
import PanelDiscussion from "./PanelDisscussion";

/* =====================================================
   HELPERS (component ke bahar - ek hi baar define hote hain)
===================================================== */

const fmtLabel = (v) =>
  v
    ? String(v).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "-";

// "16:00:00" -> "4:00 PM"
const fmtTime = (t) => {
  if (!t) return "-";
  const [h, m] = String(t).split(":");
  const hour = Number(h);
  if (Number.isNaN(hour)) return "-";
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
};

// "2027-01-04" -> "04 Jan 2027"
const fmtDate = (v) => {
  if (!v) return "-";
  const d = new Date(String(v).length === 10 ? `${v}T00:00:00` : v);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const fmtDateTime = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const fmtDateTimeSec = (v) => {
  if (!v) return "Not available";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "Not available";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
};

const formatCallDuration = (seconds) => {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return "Not available";
  }
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return hours > 0
    ? `${hours}h ${minutes}m ${secs}s`
    : `${minutes}m ${secs}s`;
};

// Slot nikalne ka ek common function (table + drawer dono use karte hain)
const getSlot = (c) =>
  c?.slot?.[0] ||
  c?.status_history?.find((i) => i.slot)?.slot ||
  c?.status_history?.find((i) => i.new_slot)?.new_slot ||
  {};

// Joining events se actual connected duration
const calculateParticipantDuration = (participant, callEndedAt) => {
  const events = [...(participant?.events || [])].sort(
    (a, b) => new Date(a.at) - new Date(b.at)
  );

  let joinedAt = null;
  let totalSeconds = 0;

  events.forEach((event) => {
    if (event.event_type === "joined" && !joinedAt) {
      joinedAt = new Date(event.at);
    }
    if (event.event_type === "left" && joinedAt) {
      const leftAt = new Date(event.at);
      if (!Number.isNaN(leftAt.getTime()) && leftAt >= joinedAt) {
        totalSeconds += (leftAt - joinedAt) / 1000;
      }
      joinedAt = null;
    }
  });

  if (joinedAt && callEndedAt) {
    const endAt = new Date(callEndedAt);
    if (!Number.isNaN(endAt.getTime()) && endAt >= joinedAt) {
      totalSeconds += (endAt - joinedAt) / 1000;
    }
  }

  return events.some((e) => e.event_type === "joined") ? totalSeconds : null;
};

const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case "pending":
      return { background: "#FFF4D6", color: "#A16207" };
    case "confirmed":
      return { background: "#DBEAFE", color: "#1D4ED8" };
    case "completed":
      return { background: "#DCFCE7", color: "#15803D" };
    case "cancelled":
      return { background: "#FEE2E2", color: "#DC2626" };
    case "reschedule":
      return { background: "#F3E8FF", color: "#7E22CE" };
    case "rescheduled":
      return { background: "#EDE9FE", color: "#6D28D9" };
    case "cancellation_requested":
      return { background: "#FFE4E6", color: "#BE123C" };
    case "missed":
      return { background: "#E5E7EB", color: "#374151" };
    default:
      return { background: "#F3F4F6", color: "#4B5563" };
  }
};

const getApprovalBadge = (status) => {
  switch (status) {
    case "approved":
      return { className: "badge-success", icon: <FiCheckCircle />, text: "Approved" };
    case "rejected":
      return { className: "badge-danger", icon: <FiXCircle />, text: "Rejected" };
    case "suspended":
      return { className: "badge-warning", icon: <FiPauseCircle />, text: "Suspended" };
    default:
      return { className: "badge-neutral", icon: <FiClock />, text: "Pending" };
  }
};

/* =====================================================
   SMALL COMPONENTS
===================================================== */

const Field = ({ label, children }) => (
  <div className="cd-field">
    <label>{label}</label>
    <strong>
      {children === null || children === undefined || children === ""
        ? "-"
        : children}
    </strong>
  </div>
);

const JoiningHover = ({ participant, callEndedAt, role }) => {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const [anchor, setAnchor] = useState(null); // badge ka rect
  const [style, setStyle] = useState(null); // card ki final position

  const joined = participant?.joined;
  const duration = calculateParticipantDuration(participant, callEndedAt);

  const cls =
    joined === true
      ? "joining-success"
      : joined === false
      ? "joining-danger"
      : "joining-neutral";
  const text =
    joined === true ? "Joined" : joined === false ? "Not Joined" : "N/A";

  const show = () => {
    if (!wrapRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    setAnchor({ top: r.top, bottom: r.bottom, cx: r.left + r.width / 2 });
  };

  const hide = () => {
    setAnchor(null);
    setStyle(null);
  };

  // Card render hone ke baad uski asli height naap kar position set karte hain.
  // Neeche jagah kam ho to upar khulta hai, aur screen ke bahar kabhi nahi jata.
  useLayoutEffect(() => {
    if (!anchor || !cardRef.current) return;

    const w = cardRef.current.offsetWidth;
    const h = cardRef.current.offsetHeight;
    const gap = 8;
    const margin = 8;

    let left = anchor.cx - w / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - w - margin));

    const fitsBelow = anchor.bottom + gap + h <= window.innerHeight - margin;
    let top = fitsBelow ? anchor.bottom + gap : anchor.top - gap - h;
    top = Math.max(margin, Math.min(top, window.innerHeight - h - margin));

    setStyle({ left, top });
  }, [anchor]);

  useEffect(() => {
    if (!anchor) return;
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [anchor]);

  const details = [
    { label: "First Joined", value: fmtDateTimeSec(participant?.first_joined_at) },
    { label: "Last Joined", value: fmtDateTimeSec(participant?.last_joined_at) },
    { label: "Last Left", value: fmtDateTimeSec(participant?.last_left_at) },
    {
      label: "Total Duration",
      value: duration === null ? "Not available" : formatCallDuration(duration),
    },
    { label: "Join Count", value: participant?.join_count ?? 0 },
    { label: "Leave Count", value: participant?.leave_count ?? 0 },
  ];

  return (
    <div
      className="consult-hover-wrapper"
      ref={wrapRef}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      <span tabIndex={0} className={`consultation-joining-badge ${cls}`}>
        <span className="joining-status-dot"></span>
        {text}
        <span className="joining-info-icon">i</span>
      </span>

      {anchor &&
        createPortal(
          <div
            ref={cardRef}
            className="consult-hover-card consult-hover-fixed"
            style={
              style
                ? { left: style.left, top: style.top }
                : { left: 0, top: 0, visibility: "hidden" } // naapne ke liye pehla render
            }
          >
            <div className="consult-hover-header">
              <div>
                <span className="consult-hover-eyebrow">PARTICIPANT DETAILS</span>
                <h4>{role} Joining Details</h4>
              </div>
              <span className={`consult-hover-status ${cls}`}>{text}</span>
            </div>

            <div className="consult-hover-body">
              {joined === true ? (
                details.map((item) => (
                  <div className="consult-hover-row" key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))
              ) : (
                <div className="consult-not-joined">
                  <span className="consult-not-joined-icon">!</span>
                  <strong>
                    {joined === false
                      ? `${role} did not join the call`
                      : "Joining information unavailable"}
                  </strong>
                  <p>No confirmed joining activity is available.</p>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/* ---------- RIGHT SIDE CONSULTATION DRAWER ---------- */

const ConsultationDrawer = ({ consultation: c, onClose }) => {
  if (!c) return null;

  const slot = getSlot(c);
  const cj = c.call_joining || {};

  const renderParticipant = (title, p) => {
    const joined = p?.joined;
    const dur = calculateParticipantDuration(p, cj.call_ended_at);
    return (
      <div className="cd-participant">
        <div className="cd-participant-head">
          <h4>{title}</h4>
          <span
            className={`cd-pill ${
              joined === true ? "ok" : joined === false ? "bad" : "na"
            }`}
          >
            {joined === true ? "Joined" : joined === false ? "Not Joined" : "N/A"}
          </span>
        </div>
        <div className="cd-grid">
          <Field label="Name">{p?.name}</Field>
          <Field label="Join / Leave Count">
            {p?.join_count ?? 0} / {p?.leave_count ?? 0}
          </Field>
          <Field label="First Joined">{fmtDateTime(p?.first_joined_at)}</Field>
          <Field label="Last Joined">{fmtDateTime(p?.last_joined_at)}</Field>
          <Field label="Last Left">{fmtDateTime(p?.last_left_at)}</Field>
          <Field label="Time Connected">
            {dur === null ? "-" : formatCallDuration(dur)}
          </Field>
        </div>
      </div>
    );
  };

  return createPortal(
    <div className="cd-overlay" onClick={onClose}>
      <aside className="cd-drawer" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="cd-header">
          <div>
            <span className="cd-eyebrow">CONSULTATION DETAILS</span>
            <h2>{c.patient_name || "Patient"}</h2>
            <p>ID: {c.id}</p>
          </div>
          <div className="cd-header-right">
            <span className="status-badge" style={getStatusStyle(c.status)}>
              {fmtLabel(c.status)}
            </span>
            <button type="button" className="cd-close" onClick={onClose}>
              <IoClose size={22} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="cd-body">
          <section className="cd-section">
            <h3>Appointment Information</h3>
            <div className="cd-grid">
              <Field label="Booking Type">{fmtLabel(c.booking_type)}</Field>
              <Field label="Consultation Type">{fmtLabel(c.consultation_type)}</Field>
              <Field label="Amount">
                ₹{Number(c.amount || 0).toLocaleString("en-IN")}
              </Field>
              <Field label="Payment Status">{fmtLabel(c.payment_status)}</Field>
              <Field label="Slot Date">{fmtDate(slot.date)}</Field>
              <Field label="Slot Time">
                {fmtTime(slot.start_time)} - {fmtTime(slot.end_time)}
              </Field>
              <Field label="Created At">{fmtDateTime(c.created_at)}</Field>
              <Field label="Updated At">{fmtDateTime(c.updated_at)}</Field>
            </div>
            {c.notes && <p className="cd-note">{c.notes}</p>}
          </section>

          <section className="cd-section">
            <h3>Patient & Doctor</h3>
            <div className="cd-grid">
              <Field label="Patient Name">{c.patient_name}</Field>
              <Field label="Patient Number">{c.patient_number}</Field>
              <Field label="Relation">{fmtLabel(c.patient_relation)}</Field>
              <Field label="Doctor Name">{c.doctor_name}</Field>
              <Field label="Specializations">
                {c.doctor_specializations?.length
                  ? c.doctor_specializations.join(", ")
                  : "-"}
              </Field>
            </div>
          </section>

          <section className="cd-section">
            <h3>Call Information</h3>
            <div className="cd-grid">
              <Field label="Call Status">
                {fmtLabel(cj.call_status || c.call_status)}
              </Field>
              <Field label="Both Joined">
                {cj.both_joined === true ? "Yes" : cj.both_joined === false ? "No" : "-"}
              </Field>
              <Field label="Started At">{fmtDateTime(cj.call_started_at)}</Field>
              <Field label="Started By">{fmtLabel(cj.call_started_by)}</Field>
              <Field label="Ended At">{fmtDateTime(cj.call_ended_at)}</Field>
              <Field label="Duration">
                {cj.duration_minutes != null ? `${cj.duration_minutes} min` : "-"}
              </Field>
            </div>
          </section>

          <section className="cd-section">
            <h3>Participant Joining</h3>
            {renderParticipant("Doctor", cj.doctor)}
            {renderParticipant("Patient", cj.patient)}
          </section>

          {(c.cancelled_by ||
            c.rescheduled_by ||
            c.missed_by ||
            c.cancellation_request) && (
            <section className="cd-section">
              <h3>Cancellation / Reschedule / Missed</h3>
              <div className="cd-grid">
                {c.cancelled_by && (
                  <Field label="Cancelled By">{fmtLabel(c.cancelled_by)}</Field>
                )}
                {c.rescheduled_by && (
                  <Field label="Rescheduled By">{fmtLabel(c.rescheduled_by)}</Field>
                )}
                {c.missed_by && (
                  <Field label="Missed By">{fmtLabel(c.missed_by)}</Field>
                )}
                {c.missed_at && (
                  <Field label="Missed At">{fmtDateTime(c.missed_at)}</Field>
                )}
                {c.missed_reason && (
                  <Field label="Missed Reason">{c.missed_reason}</Field>
                )}
                {c.cancellation_request && (
                  <Field label="Cancellation Request">
                    {typeof c.cancellation_request === "object"
                      ? c.cancellation_request.reason || "Requested"
                      : String(c.cancellation_request)}
                  </Field>
                )}
              </div>
            </section>
          )}

          <section className="cd-section">
            <h3>Status History</h3>
            {c.status_history?.length > 0 ? (
              <div className="cd-timeline">
                {c.status_history.map((h, i) => (
                  <div className="cd-timeline-item" key={i}>
                    <span className="cd-dot" />
                    <div>
                      <strong>{h.event || fmtLabel(h.to_status)}</strong>
                      <p className="cd-tl-status">
                        {h.from_status ? `${fmtLabel(h.from_status)} → ` : ""}
                        {fmtLabel(h.to_status)}
                        {h.done_by ? ` • by ${h.done_by}` : ""}
                      </p>
                      <span className="cd-tl-time">{fmtDateTime(h.at)}</span>
                      {h.reason && <p className="cd-tl-reason">{h.reason}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="cd-empty">No status history available.</p>
            )}
          </section>
        </div>

        <div className="cd-footer">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};

/* ---------- VIEW OPTION MODAL (Prescription / Consultation) ---------- */

const ConsultationOptionModal = ({
  consultation,
  onClose,
  onPrescription,
  onConsultation,
}) => {
  if (!consultation) return null;

  return createPortal(
    <div className="consultation-option-overlay" onClick={onClose}>
      <div
        className="consultation-option-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="consultation-option-header">
          <div>
            <h3>View Details</h3>
            <p>Select the information you want to view.</p>
          </div>
          <button type="button" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

   <div className="consultation-option-body">

  {consultation?.status?.toLowerCase() === "completed" && (
    <button
      type="button"
      className="consultation-option-card prescription-option"
      onClick={onPrescription}
    >
      <div className="consultation-option-icon">
        <FaFileAlt />
      </div>

      <div className="consultation-option-content">
        <h4>Prescription Details</h4>
        <p>View prescribed medicines, diagnosis and treatment details.</p>
      </div>

      <FaChevronRight className="consultation-option-arrow" />
    </button>
  )}

  <button
    type="button"
    className="consultation-option-card consultation-option"
    onClick={onConsultation}
  >
    <div className="consultation-option-icon">
      <FaCalendarCheck />
    </div>

    <div className="consultation-option-content">
      <h4>Consultation Details</h4>
      <p>View appointment, payment, call and participant joining details.</p>
    </div>

    <FaChevronRight className="consultation-option-arrow" />
  </button>

</div>
        <div className="consultation-option-footer">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

const emptyBankForm = {
  account_holder_name: "",
  account_number: "",
  ifsc_code: "",
  bank_name: "",
  branch_name: "",
  upi_id: "",
  payment_terms: "weekly",
  is_verified: false,
  is_selected: false,
};

const emptyStats = {
  total: 0,
  pending: 0,
  confirmed: 0,
  completed: 0,
  cancelled: 0,
  rescheduled: 0,
  cancellation_requested: 0,
  missed: 0,
};

/* =====================================================
   MAIN COMPONENT
===================================================== */

const DoctorDetail = () => {
  const { DoctorId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const hasFetched = useRef(false);

  const [activeTab, setActiveTab] = useState(
    location.state?.activeTab || "personal"
  );

  /* ---- doctor ---- */
  const [doctorData, setDoctorData] = useState(null);
  const [pageError, setPageError] = useState(null); // (pehle "Error" tha - built-in Error ko shadow karta tha)
  const [Loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [reason, setReason] = useState("");
  const [approveModal, setApproveModal] = useState(false);

  /* ---- consultation ---- */
  const [Data, setData] = useState([]);
  const [ConsultationLoading, setConsultationLoading] = useState(false);
  const [ConsultationError, setConsultationError] = useState(null);
  const [AppointmentStats, setAppointmentStats] = useState(emptyStats);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [isConsultationDrawerOpen, setIsConsultationDrawerOpen] =
    useState(false);
  const [consultationActionModal, setConsultationActionModal] = useState(null);
const [consultationSearch, setConsultationSearch] = useState("");
const [consultationStatus, setConsultationStatus] = useState("all");
const [consultationDate, setConsultationDate] = useState("");
const [consultationTime, setConsultationTime] = useState("");
  /* ---- transactions ---- */
  const [TransactionData, setTransactionData] = useState([]);
  const [TransactionLoading, setTransactionLoading] = useState(false);
  const [TransactionError, setTransactionError] = useState(null);
  const [doctorTransactionSearch, setDoctorTransactionSearch] = useState("");
  const [doctorTransactionStatus, setDoctorTransactionStatus] = useState("all");
  const [doctorTransactionSort, setDoctorTransactionSort] = useState("newest");

  /* ---- bank ---- */
  const [bankModal, setBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [bankForm, setBankForm] = useState(emptyBankForm);
  const [bankErrors, setBankErrors] = useState({});
  const [bankSaving, setBankSaving] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [deleteBank, setDeleteBank] = useState(null);
  const [bankActionId, setBankActionId] = useState(null);

  /* ---- availability / slots ---- */
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityData, setAvailabilityData] = useState([]);
  const [slotSearch, setSlotSearch] = useState("");
  const [slotStatusFilter, setSlotStatusFilter] = useState("All");
  const [slotDateFilter, setSlotDateFilter] = useState("");
  const [slotPage, setSlotPage] = useState(1);
  const [slotPageSize, setSlotPageSize] = useState(10);

  /* =====================================================
     CONSULTATION DRAWER / MODAL HANDLERS
  ===================================================== */

  const openConsultationDrawer = (consultation) => {
    setSelectedConsultation(consultation);
    setIsConsultationDrawerOpen(true);
  };

  const closeConsultationDrawer = () => {
    setIsConsultationDrawerOpen(false);
    setSelectedConsultation(null);
  };

  const handlePrescriptionView = () => {
    if (!consultationActionModal) return;
    const id = consultationActionModal.id;
    setConsultationActionModal(null);
    navigate(`/PatientHistory/${id}`);
  };

  const handleConsultationView = () => {
    if (!consultationActionModal) return;
    const consultation = consultationActionModal;
    setConsultationActionModal(null);
    openConsultationDrawer(consultation);
  };

  /* =====================================================
     TRANSACTION DERIVED DATA
  ===================================================== */

  const doctortransactionList = Array.isArray(TransactionData)
    ? TransactionData
    : [];

  const doctortransactionTotalRevenue = doctortransactionList.reduce(
    (total, t) => total + Number(t.amount || 0),
    0
  );

  const filteredTransactions = (() => {
    let list = [...doctortransactionList];

    const search = doctorTransactionSearch.toLowerCase().trim();
    if (search) {
      list = list.filter(
        (t) =>
          t.transaction_id?.toLowerCase().includes(search) ||
          t.name?.toLowerCase().includes(search) ||
          t.payment_method?.toLowerCase().includes(search) ||
          t.type?.toLowerCase().includes(search)
      );
    }

    if (doctorTransactionStatus !== "all") {
      list = list.filter(
        (t) => t.status?.toLowerCase() === doctorTransactionStatus
      );
    }

    list.sort((a, b) => {
      if (doctorTransactionSort === "high")
        return Number(b.amount || 0) - Number(a.amount || 0);
      if (doctorTransactionSort === "low")
        return Number(a.amount || 0) - Number(b.amount || 0);
      if (doctorTransactionSort === "oldest")
        return new Date(a.date || 0) - new Date(b.date || 0);
      return new Date(b.date || 0) - new Date(a.date || 0);
    });

    return list;
  })();

  /* =====================================================
     SLOTS DERIVED DATA
  ===================================================== */

  const allSlots = (availabilityData || []).flatMap((day) =>
    (day.slots || []).map((slot) => ({ ...slot, date: slot.date || day.date }))
  );

  const filteredSlots = allSlots.filter((slot) => {
    const search = slotSearch.toLowerCase().trim();

    const matchesSearch =
      !search ||
      [
        slot.id,
        slot.booked_by?.patient_name,
        slot.start_time,
        slot.end_time,
        slot.consultation_type,
        slot.status,
        slot.amount,
      ].some((v) => String(v ?? "").toLowerCase().includes(search));

    const matchesDate = !slotDateFilter || slot.date === slotDateFilter;

    const matchesStatus =
      slotStatusFilter === "All" ||
      String(slot.status || "").toLowerCase() ===
        slotStatusFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalSlotPages = Math.ceil(filteredSlots.length / slotPageSize);
  const paginatedSlots = filteredSlots.slice(
    (slotPage - 1) * slotPageSize,
    slotPage * slotPageSize
  );
  const slotStartIndex =
    filteredSlots.length === 0 ? 0 : (slotPage - 1) * slotPageSize + 1;
  const slotEndIndex = Math.min(slotPage * slotPageSize, filteredSlots.length);

  const approvalBadge = getApprovalBadge(doctorData?.approval_status);

  /* =====================================================
     BANK
  ===================================================== */

  const bankApiUrl = (bankId) =>
    `${BASE_URL}/doctors/admin/doctor/bank-details/?id=${DoctorId}` +
    (bankId ? `&bank_detail_id=${bankId}` : "");

  const bankHeaders = () => ({
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${sessionStorage.getItem("superadmin_token")}`,
    "ngrok-skip-browser-warning": "true",
  });

  const openAddBank = () => {
    setEditingBank(null);
    setBankForm(emptyBankForm);
    setBankErrors({});
    setBankModal(true);
  };

  const openEditBank = (bank) => {
    setEditingBank(bank);
    setBankForm({
      account_holder_name: bank.account_holder_name || "",
      account_number: bank.account_number || "",
      ifsc_code: bank.ifsc_code || "",
      bank_name: bank.bank_name || "",
      branch_name: bank.branch_name || "",
      upi_id: bank.upi_id || "",
      payment_terms: bank.payment_terms || "weekly",
      is_verified: !!bank.is_verified,
      is_selected: !!bank.is_selected,
    });
    setBankErrors({});
    setOpenMenuId(null);
    setBankModal(true);
  };

  const closeBankModal = () => {
    if (bankSaving) return;
    setBankModal(false);
    setEditingBank(null);
    setBankErrors({});
  };

  const handleBankChange = (e) => {
    const { name, value, type, checked } = e.target;
    let val = type === "checkbox" ? checked : value;
    if (name === "ifsc_code") val = value.toUpperCase();
    if (name === "account_number") val = value.replace(/\D/g, "");
    setBankForm((p) => ({ ...p, [name]: val }));
    setBankErrors((p) => ({ ...p, [name]: "" }));
  };

  const validateBank = () => {
    const e = {};
    if (!bankForm.account_holder_name.trim()) e.account_holder_name = "Required";
    if (!bankForm.bank_name.trim()) e.bank_name = "Required";
    if (!/^\d{9,18}$/.test(bankForm.account_number))
      e.account_number = "Enter 9–18 digit account number";
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankForm.ifsc_code))
      e.ifsc_code = "Invalid IFSC (e.g. HDFC0001234)";
    if (!bankForm.branch_name.trim()) e.branch_name = "Required";
    if (bankForm.upi_id && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(bankForm.upi_id))
      e.upi_id = "Invalid UPI ID";
    setBankErrors(e);
    return Object.keys(e).length === 0;
  };
  const toggleGeneralConsultation = async () => {
  try {
    const token = sessionStorage.getItem("superadmin_token");

    const response = await fetch(
      `${BASE_URL}/doctors/admin/doctor/?id=${DoctorId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({
          is_general_consultation: !doctorData?.is_general_consultation,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message || "Failed to update General Consultant");
    }

    toast.success(
      doctorData?.is_general_consultation
        ? "General Consultant removed successfully"
        : "General Consultant added successfully"
    );

    getDoctorDetail();
  } catch (error) {
    toast.error(error.message || "Something went wrong");
  }
};

  const handleSaveBank = async () => {
    if (!validateBank()) return;
    try {
      setBankSaving(true);
      const isEdit = !!editingBank;
      const res = await fetch(bankApiUrl(isEdit ? editingBank.id : null), {
        method: isEdit ? "PATCH" : "POST",
        headers: bankHeaders(),
        body: JSON.stringify(bankForm),
      });
      const data = await res.json();
      if (res.ok && data.success !== false) {
        toast.success(isEdit ? "Bank updated" : "Bank account added");
        setBankModal(false);
        setEditingBank(null);
        await getDoctorDetail(true);
      } else {
        toast.error(data.message || "Failed to save bank details");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setBankSaving(false);
    }
  };

  const handleToggleBankActive = async (bank) => {
    const next = bank.is_active === false;
    setOpenMenuId(null);
    try {
      setBankActionId(bank.id);
      const res = await fetch(bankApiUrl(bank.id), {
        method: "PATCH",
        headers: bankHeaders(),
        body: JSON.stringify({ is_active: next }),
      });
      const data = await res.json();
      if (res.ok && data.success !== false) {
        toast.success(next ? "Bank activated" : "Bank deactivated");
        await getDoctorDetail(true);
      } else {
        toast.error(data.message || "Failed to update status");
      }
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setBankActionId(null);
    }
  };

  const handleDeleteBank = async () => {
    if (!deleteBank) return;
    try {
      setBankActionId(deleteBank.id);
      const res = await fetch(bankApiUrl(deleteBank.id), {
        method: "DELETE",
        headers: bankHeaders(),
      });
      let data = {};
      try {
        data = await res.json();
      } catch (_) {}
      if (res.ok && data.success !== false) {
        toast.success("Bank account deleted");
        setDeleteBank(null);
        await getDoctorDetail(true);
      } else {
        toast.error(data.message || "Failed to delete");
      }
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setBankActionId(null);
    }
  };
  const resetConsultationFilters = () => {
  setConsultationSearch("");
  setConsultationStatus("all");
  setConsultationDate("");
  setConsultationTime("");

  getConsultationhistory(1, "", "all", "", "");
};

  /* =====================================================
     APPROVE / REJECT / SUSPEND
  ===================================================== */

  const handleAction = async (status, reasonText = "") => {
    setLoadingAction(true);
    try {
      const token = sessionStorage.getItem("superadmin_token");
      const payload = { doctor_id: DoctorId, status };

      if ((status === "rejected" || status === "suspended") && reasonText) {
        payload.reason = reasonText;
      }

      const res = await fetch(`${BASE_URL}/doctors/admin/doctor/status/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        toast.success(`Doctor ${status} successfully`);
        setDoctorData((prev) => ({ ...prev, approval_status: status }));
        setActionType(null);
        setReason("");
        setApproveModal(false);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSubmitReason = async () => {
    if (!reason.trim()) {
      toast.error("Reason required");
      return;
    }
    await handleAction(actionType, reason);
  };

  const openReasonModal = (type) => {
    setActionType(type);
    setReason("");
  };

  const closeReasonModal = () => {
    setActionType(null);
    setReason("");
  };

  const handleDieticianToggle = async () => {
    if (!doctorData) return;

    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    const newStatus = !doctorData.is_dietitian;

    try {
      setLoadingAction(true);
      const response = await fetch(
        `${BASE_URL}/doctors/admin/doctor/?id=${DoctorId}`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({ is_dietitian: newStatus }),
        }
      );
      const data = await response.json();

      if (response.ok && data.success) {
        setDoctorData((prev) => ({ ...prev, is_dietitian: newStatus }));
        toast.success(
          newStatus
            ? "Doctor is now a Dietician"
            : "Doctor removed from Dietician"
        );
      } else {
        toast.error(data.message || "Failed to update Dietician status");
      }
    } catch (error) {
      console.error("Dietician update error:", error);
      toast.error("Something went wrong");
    } finally {
      setLoadingAction(false);
    }
  };

  /* =====================================================
     API CALLS
  ===================================================== */

  
const getConsultationhistory = async (
  page = 1,
  searchValue = consultationSearch,
  statusValue = consultationStatus,
  dateValue = consultationDate,
  timeValue = consultationTime
) => {
  try {
    setConsultationLoading(true);
    setConsultationError("");

    const params = new URLSearchParams({
      doctor_id: DoctorId,
      page: String(page),
      page_size: String(pageSize),
      search: searchValue.trim(),
    });

    if (statusValue !== "all") {
      params.append("status", statusValue);
    }

    if (dateValue) {
      params.append("date", dateValue);
    }

    if (timeValue) {
      params.append("start_time", timeValue);
    }

    const response = await fetch(
      `${BASE_URL}/doctors/admin/consultation-history/?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("superadmin_token")}`,
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Failed to fetch consultation history");
    }

    setData(result.data.results || []);
    setTotalCount(result.data.count || 0);
    setTotalPages(Math.ceil((result.data.count || 0) / pageSize));
    setCurrentPage(page);

    if (result.data.total_counts) {
      setAppointmentStats(result.data.total_counts);
    }
  } catch (error) {
    console.error("Consultation history error:", error);
    setConsultationError(error.message);
  } finally {
    setConsultationLoading(false);
  }
};


  const getTransactionlist = async () => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session Expired , Login Again");
      navigate("/login");
      return;
    }

    try {
      setTransactionLoading(true);
      setTransactionError(null);

      const response = await fetch(
        `${BASE_URL}/doctors/admin/doctor/financial-metrics/?doctor_id=${DoctorId}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      setTransactionData(data?.data?.details || []);
    } catch (error) {
      console.error(error.message);
      setTransactionError("Something went wrong while fetching transactions");
      toast.error("Failed to fetch transaction data");
    } finally {
      setTransactionLoading(false);
    }
  };

  const getAvailability = async () => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    setAvailabilityLoading(true);
    setAvailabilityError("");

    try {
      const response = await fetch(
        `${BASE_URL}/doctors/admin/availability/?doctor_id=${DoctorId}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );
      const result = await response.json();

      if (response.ok && result.success) {
        setAvailabilityData(result.data.availability);
      } else {
        setAvailabilityError(result.message || "Failed to fetch availability");
        toast.error(result.message || "Failed to fetch availability");
      }
    } catch (error) {
      console.error(error);
      setAvailabilityError("Something went wrong");
      toast.error("Something went wrong");
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const getDoctorDetail = async () => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired");
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setPageError(null);

      const response = await fetch(
        `${BASE_URL}/doctors/admin/doctor?id=${DoctorId}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );
      const data = await response.json();

      if (data.success) {
        const d = data.data;
        const arr = (v) => (Array.isArray(v) ? v : []);

        setDoctorData({
          ...d,
          documents: d.documents,
          languages_spoken: arr(d.languages_spoken),
          consultation_modes: arr(d.consultation_modes),
          specialized_therapies: arr(d.specialized_therapies),
          specializations: arr(d.specializations),
        });
      }
    } catch (err) {
      console.error(err);
      setPageError("Failed to fetch doctor");
      toast.error("Failed to fetch doctor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    Promise.all([
      getConsultationhistory(),
      getTransactionlist(),
      getDoctorDetail(),
      getAvailability(),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  if (Loading && !doctorData) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading doctor details...</p>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="error-container">
        <p>{pageError}</p>
        <button onClick={getDoctorDetail}>Retry</button>
      </div>
    );
  }

  if (!doctorData) {
    return <div>No doctor found</div>;
  }

  const statCards = [
    { label: "Appointment", key: "total", Icon: FaCalendarCheck },
    { label: "Confirmed", key: "confirmed", Icon: FaCheckCircle },
    { label: "Rescheduled", key: "rescheduled", Icon: FaSyncAlt },
    { label: "Completed", key: "completed", Icon: FaCheckCircle },
    { label: "Missed", key: "missed", Icon: FaExclamationTriangle },
    { label: "Cancelled", key: "cancelled", Icon: FaTimesCircle },
  ];

  const socials = [
    { name: "LinkedIn", key: "linkedin_url", cls: "linkedin-icon", Icon: FiLinkedin },
    { name: "Facebook", key: "facebook_url", cls: "facebook-icon", Icon: FiFacebook },
    { name: "Instagram", key: "instagram_url", cls: "instagram-icon", Icon: FiInstagram },
  ];

  const tabs = [
    ["personal", "Overview"],
    ["documents", "Documents"],
    ["Consultation", "Consultation History"],
    ["Transaction", "Transaction"],
    ["bank", "Bank Detail"],
    ["Availability", "Availability"],
    ["Audit Log", "Audit Logs"],
      ["PanelDiscussion", "Panel Discussions"],
  ];

  const canApprove =
    doctorData?.approval_status !== "approved" &&
    doctorData?.policies_accepted === true;

  const handleApproveClick = () => {
    if (doctorData?.approval_status === "approved") return;
    if (doctorData?.policies_accepted !== true) {
      toast.error("Doctor has not accepted the policies yet.");
      return;
    }
    setApproveModal(true);
  };

  const goEdit = () =>
    navigate(`/Doctor/edit/${DoctorId}`, { state: { doctor: doctorData } });

  return (
    <>
      <div className="doctor-page">
        <button className="customer-back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft />
        </button>


        <div className="card profile-top-card">
          <div className="profile-main">
            <div className="avatar-section">
              <div className="avatar-wrapper">
                {doctorData?.profile_image ? (
                  <img
                    src={doctorData.profile_image}
                    alt="doctor"
                    className="avatar-img"
                  />
                ) : (
                  <div className="avatar-placeholder">
                    {doctorData?.first_name?.charAt(0)?.toUpperCase()}
                    {doctorData?.last_name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
              </div>
              <div className="status-badges">
                <span className={`badge ${approvalBadge.className}`}>
                  {approvalBadge.icon} {approvalBadge.text}
                </span>
              </div>
            </div>

            <div className="profile-info-section">
              <div className="profile-header">
                <h1>
                  {doctorData?.title} {doctorData?.first_name}{" "}
                  {doctorData?.last_name}
                  <MdVerified className="verified-tick" />
                </h1>
                <p className="subtitle">Ayurvedic Doctor</p>
              </div>

              <div className="stats-row">
                <div className="stat-item">
                  <span className="stat-icon"><BiMedal size={20} /></span>
                  <div>
                    <strong>{doctorData?.experience_years || 0}+</strong>
                    <p>Years Experience</p>
                  </div>
                </div>
                <div className="stat-item">
                  <span className="stat-icon"><BiRupee size={20} /></span>
                  <div>
                    <strong>₹{doctorData?.consultation_fee || 0}</strong>
                    <p>Consultation Fee</p>
                  </div>
                </div>
                <div className="stat-item">
                  <span className="stat-icon"><BiCalendar size={20} /></span>
                  <div>
                    <strong>{doctorData?.years_of_practice || 0}+</strong>
                    <p>Practice Years</p>
                  </div>
                </div>
              </div>

              <div className="tags-row">
                <span className="tag">
                  <BiFirstAid size={14} /> {doctorData?.qualification}
                </span>
    {doctorData?.health_diseases?.map((item) => (
  <span className="tag" key={item.id}>
    <BiLeaf size={14} /> {item.name}
  </span>
))}
                {/* {doctorData?.primary_dosha_expertise && (
                  <span className="tag">
                    <BiUser size={14} /> {doctorData.primary_dosha_expertise} Expert
                  </span>
                )} */}
              </div>
            </div>
          </div>

          <div className="profile-side-info">
            <div className="side-details">
              <div className="detail-item">
                <BiCalendarPlus className="detail-icon" size={20} />
                <div>
                  <p className="detail-label">Date of Birth</p>
                  <p className="detail-value">{doctorData?.dob || "-"}</p>
                </div>
              </div>
              <div className="detail-item">
                <IoLanguageOutline className="detail-icon" size={20} />
                <div>
                  <p className="detail-label">Languages</p>
                  {doctorData?.languages_spoken?.join(", ") || "-"}
                </div>
              </div>
              <div className="detail-item">
                <BiGlobe className="detail-icon" size={20} />
                <div>
                  <p className="detail-label">Nationality</p>
                  <p className="detail-value">{doctorData?.nationality || "-"}</p>
                </div>
              </div>
            </div>

            <div className="action-buttons-column">
              <button className="btn btn-approve" title="Edit Profile" onClick={goEdit}>
                <FaEdit /> Edit
              </button>
              <button
                type="button"
                className={`btn btn-approve ${
                  canApprove ? "" : "btn-approve-disabled"
                }`}
                onClick={handleApproveClick}
              >
                <FiCheckCircle size={16} /> Approve
              </button>
              <button className="btn btn-suspend" onClick={() => openReasonModal("suspended")}>
                <FiPauseCircle size={16} /> Suspend
              </button>
              <button className="btn btn-reject" onClick={() => openReasonModal("rejected")}>
                <FiXCircle size={16} /> Reject
              </button>
            </div>
          </div>

    <div className="dietician-status-card">
  <div className="dietician-status-left">
    <div className="dietician-icon">
      <BiLeaf size={20} />
    </div>

    <div className="dietician-status-content">

      {/* Dietician Status */}
      <div className="dietician-status-line">
        <span className="dietician-title">Dietician Status</span>

        <span
          className={`dietician-status ${
            doctorData?.is_dietitian
              ? "dietician-active"
              : "dietician-inactive"
          }`}
        >
          <span className="dietician-dot"></span>
          {doctorData?.is_dietitian
            ? "Dietician"
            : "Not a Dietician"}
        </span>
      </div>

      {/* General Consultant Status */}
      <div className="dietician-status-line">
        <span className="dietician-title">Consultant Status</span>

        <span
          className={`dietician-status ${
            doctorData?.is_general_consultation
              ? "dietician-active"
              : "dietician-inactive"
          }`}
        >
          <span className="dietician-dot"></span>
          {doctorData?.is_general_consultation
            ? "General Consultant"
            : "Not a Consultant"}
        </span>
      </div>

    </div>
  </div>

  {/* Right Side Buttons */}
  <div className="dietician-action-group">
    <button
      type="button"
      className={`dietician-action-btn ${
        doctorData?.is_dietitian
          ? "remove-dietician-btn"
          : "make-dietician-btn"
      }`}
      onClick={handleDieticianToggle}
      disabled={loadingAction}
    >
      <BiLeaf size={17} />
      {loadingAction
        ? "Updating..."
        : doctorData?.is_dietitian
        ? "Remove As a Dietician"
        : "Make Dietician"}
    </button>

    <button
      type="button"
      className={`dietician-action-btn ${
        doctorData?.is_general_consultation
          ? "remove-dietician-btn"
          : "make-dietician-btn"
      }`}
      onClick={toggleGeneralConsultation}
      disabled={loadingAction}
    >
      <BiLeaf size={17} />
      {loadingAction
        ? "Updating..."
        : doctorData?.is_general_consultation
        ? "Remove General Consultant"
        : "Make General Consultant"}
    </button>
  </div>
</div>
        </div>

        {/* ================= TABS ================= */}
        <div className="tabs">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              className={activeTab === key ? "active-tab" : ""}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ================= OVERVIEW ================= */}
        {activeTab === "personal" && (
          <>
            <div className="info-flex">
              <div className="info-card">
                <h3 className="card-title">
                  <FiUser className="title-icon" /> Personal Information
                </h3>
                <div className="info-row"><span>Date of Birth</span><p>{doctorData?.dob}</p></div>
                <div className="info-row"><span>Gender</span><p>{doctorData?.gender}</p></div>
                <div className="info-row"><span>Nationality</span><p>{doctorData?.nationality}</p></div>
                <div className="info-row">
                  <span>Languages Spoken</span>
                  <p>{doctorData?.languages_spoken?.join(", ")}</p>
                </div>
                <div className="info-row">
                  <span>Bio</span>
                  <p className="detail-value">
                    {doctorData?.bio
                      ? doctorData.bio.split(" ").slice(0, 10).join(" ") +
                        (doctorData.bio.split(" ").length > 10 ? "..." : "")
                      : "No bio available"}
                  </p>
                </div>
              </div>

              <div className="info-card">
                <h3 className="card-title">
                  <FiPhone className="title-icon" /> Contact Information
                </h3>
                <div className="info-row">
                  <span><FiMail className="row-icon" /> Email</span>
                  <p>{doctorData?.email || "N/A"}</p>
                </div>
                <div className="info-row">
                  <span><FiPhone className="row-icon" /> Phone</span>
                  <p>{doctorData?.verified_phone_number || "N/A"}</p>
                </div>
                <div className="info-row">
                  <span><FiPhone className="row-icon" /> Secondary Number</span>
                  <p>{doctorData?.secondary_number || "N/A"}</p>
                </div>
                <div className="info-row address-row">
                  <span><FiMapPin className="row-icon" /> Address</span>
                  <p>
                    {[
                      doctorData?.address_line,
                      doctorData?.city,
                      doctorData?.state,
                      doctorData?.pincode,
                      doctorData?.country,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </p>
                </div>
              </div>

              <div className="info-card">
                <h3 className="card-title">
                  <MdOutlineMedicalServices className="title-icon" /> Professional Information
                </h3>
                <div className="info-row"><span>Experience</span><p>{doctorData?.experience_years || "N/A"} Years</p></div>
                <div className="info-row"><span>Registration Number</span><p>{doctorData?.registration_number || "N/A"}</p></div>
                <div className="info-row"><span>Registration Council</span><p>{doctorData?.registration_council || "N/A"}</p></div>
                <div className="info-row"><span>Registration Year</span><p>{doctorData?.registration_year || "N/A"}</p></div>
                <div className="info-row"><span>Qualification</span><p>{doctorData?.qualification || "N/A"}</p></div>
              </div>
            </div>

            <div className="info-flex">
              <div className="info-card">
                <h3 className="card-title">
                  <FiBookOpen className="title-icon" /> Practice Details
                </h3>
                <div className="info-row">
                  <span>Years of Practice</span>
                  <p>
                    {doctorData?.years_of_practice
                      ? `${doctorData.years_of_practice} Years`
                      : "N/A"}
                  </p>
                </div>
                <div className="info-row"><span>Practicing Since</span><p>{doctorData?.practicing_since || "N/A"}</p></div>
                <div className="info-row"><span>Consultation Fee</span><p>₹{doctorData?.consultation_fee || "N/A"}</p></div>
                <div className="info-row"><span>Follow-up Fee</span><p>₹{doctorData?.followup_fee || "N/A"}</p></div>
                <div className="info-row">
                  <span>Consultation Modes</span>
                  <p>{doctorData?.consultation_modes?.join(", ") || "N/A"}</p>
                </div>
              </div>

              <div className="info-card">
                <h3 className="card-title">
                  <FiUser className="title-icon" /> Ayurvedic Details
                </h3>
                <div className="info-row"><span>Primary Dosha Expertise</span><p>{doctorData?.primary_dosha_expertise || "N/A"}</p></div>
                <div className="info-row"><span>Therapies</span><p>{doctorData?.specialized_therapies?.join(", ") || "N/A"}</p></div>
                <div className="info-row">
                  <span>Panchakarma Certified</span>
                  <p>{doctorData?.is_panchakarma_certified ? "Yes" : "No"}</p>
                </div>
                <div className="info-row"><span>Ayurvedic Council ID</span><p>{doctorData?.ayurvedic_council_id || "N/A"}</p></div>
              </div>

              <div className="info-card">
                <h3 className="card-title">
                  <FiUsers className="title-icon" /> Emergency Contact
                </h3>
                <div className="info-row"><span>Contact Name</span><p>{doctorData?.emergency_contact_name || "N/A"}</p></div>
                <div className="info-row"><span>Relation</span><p>{doctorData?.emergency_contact_relation || "N/A"}</p></div>
                <div className="info-row"><span>Phone</span><p>{doctorData?.emergency_contact_phone || "N/A"}</p></div>
              </div>

              <div className="social-main-wrapper">
                <div className="social-grid">
                  {socials.map(({ name, key, cls, Icon }) => (
                    <div className="social-card" key={key}>
                      <div className={`social-icon ${cls}`}>
                        <Icon />
                      </div>
                      <div className="social-content">
                        <h3>{name}</h3>
                        <p>{doctorData?.[key] || `${name} profile not added`}</p>
                        {doctorData?.[key] ? (
                          <a href={doctorData[key]} target="_blank" rel="noreferrer">
                            Visit Profile
                          </a>
                        ) : (
                          <span className="disabled-social-link">Profile Not Added</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card footer-action-bar">
                <div className="footer-info">
                  <span className="info-icon"><FiInfo size={22} /></span>
                  <div>
                    <h4>Review the doctor's profile and take appropriate action.</h4>
                    <p>Please verify all the details before approving.</p>
                  </div>
                </div>
                <div className="action-buttons-row">
                  <button className="btn btn-suspend" onClick={() => openReasonModal("suspended")}>
                    <FiPauseCircle size={16} /> Suspend
                  </button>
                  <button className="btn btn-reject" onClick={() => openReasonModal("rejected")}>
                    <FiXCircle size={16} /> Reject
                  </button>
                  <button
                    className={`btn btn-approve ${canApprove ? "" : "btn-approve-disabled"}`}
                    onClick={handleApproveClick}
                    disabled={loadingAction}
                  >
                    <FiCheckCircle size={16} /> Approve
                  </button>
                  <button className="btn btn-approve" title="Edit Profile" onClick={goEdit}>
                    <FaEdit /> Edit Profile
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

     
        {activeTab === "Consultation" && (
          <div className="consultation-main-card">
            <div className="consultation-header">
              <div className="consultation-title-wrap">
                <div className="consultation-line"></div>
                <div>
                  <h2>Consultation History</h2>
                  <p>Track consultation activities, call status and participant joining details.</p>
                </div>
              </div>
            </div>

            <div className="vendors-stats stats2-grid">
              {statCards.map(({ label, key, Icon }) => (
                <div className="stat2-card" key={key}>
                  <div className="stat2-icon" style={{ background: "#0D614E20", color: "#0D614E" }}>
                    <Icon size={12} />
                  </div>
                  <div className="stat2-info">
                    <h3>{label}</h3>
                    <div className="stat2-value">{AppointmentStats?.[key] || 0}</div>
                  </div>
                </div>
              ))}
            </div>

 
  <div className="consultation-filter-toolbar">

    {/* SEARCH */}
    <div className="consultation-filter-group consultation-search-group">
      <label>Search</label>

      <div className="consultation-filter-control consultation-search-control">
        <FaSearch className="consultation-input-icon" />

        <input
          type="text"
          placeholder="Patient name or consultation ID"
          value={consultationSearch}
          onChange={(e) => setConsultationSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              getConsultationhistory(
                1,
                consultationSearch,
                consultationStatus,
                consultationDate,
                consultationTime
              );
            }
          }}
        />

        {consultationSearch && (
          <button
            type="button"
            className="consultation-clear-btn"
            onClick={() => {
              setConsultationSearch("");
              getConsultationhistory(
                1,
                "",
                consultationStatus,
                consultationDate,
                consultationTime
              );
            }}
            title="Clear search"
          >
            <FaTimes />
          </button>
        )}
      </div>
    </div>

    {/* STATUS */}
    <div className="consultation-filter-group">
      <label>Status</label>

      <div className="consultation-filter-control">
        <FaFilter className="consultation-input-icon" />

        <select
          value={consultationStatus}
          onChange={(e) => {
            const value = e.target.value;
            setConsultationStatus(value);

            getConsultationhistory(
              1,
              consultationSearch,
              value,
              consultationDate,
              consultationTime
            );
          }}
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="cancellation_requested">Cancellation Requested</option>
          <option value="missed">Missed</option>
        </select>
      </div>
    </div>

    {/* DATE */}
    <div className="consultation-filter-group">
      <label>Appointment Date</label>

      <div className="consultation-filter-control">
        <input
          type="date"
          value={consultationDate}
          onChange={(e) => {
            const value = e.target.value;
            setConsultationDate(value);

            getConsultationhistory(
              1,
              consultationSearch,
              consultationStatus,
              value,
              consultationTime
            );
          }}
        />
      </div>
    </div>

    {/* TIME */}
    <div className="consultation-filter-group">
      <label>Start Time</label>

      <div className="consultation-filter-control">
        <input
          type="time"
          value={consultationTime}
          onChange={(e) => {
            const value = e.target.value;
            setConsultationTime(value);

            getConsultationhistory(
              1,
              consultationSearch,
              consultationStatus,
              consultationDate,
              value
            );
          }}
        />
      </div>
    </div>

    {/* SEARCH BUTTON */}
    <div className="consultation-filter-group consultation-action-group">
      <label>&nbsp;</label>

      <button
        type="button"
        className="consultation-apply-btn"
        disabled={ConsultationLoading}
        onClick={() =>
          getConsultationhistory(
            1,
            consultationSearch,
            consultationStatus,
            consultationDate,
            consultationTime
          )
        }
      >
        <FaSearch />
        Apply Filters
      </button>
    </div>

  </div>



            <div className="consultation-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>Patient Name</th>
                    <th>Doctor Name</th>
                    <th>Amount</th>
                    <th>Slot Date</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Status</th>
                    <th>Doctor Joining</th>
                    <th>Patient Joining</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {ConsultationLoading ? (
                    Array(3).fill(0).map((_, i) => (
                      <tr key={i}>
                        <td colSpan="11"><div className="skeleton-row"></div></td>
                      </tr>
                    ))
                  ) : ConsultationError ? (
                    <tr>
                      <td colSpan="11" style={{ color: "red", textAlign: "center" }}>
                        {ConsultationError}
                      </td>
                    </tr>
                  ) : Data && Data.length > 0 ? (
                    Data.map((consultation, index) => {
                      const slot = getSlot(consultation);
                      const cj = consultation.call_joining;

                      return (
                        <tr key={consultation.id}>
                          <td className="id1">
                            {(currentPage - 1) * pageSize + index + 1}
                          </td>
                          <td>{consultation.patient_name || "-"}</td>
                          <td>{consultation.doctor_name || "-"}</td>
                          <td>₹{Number(consultation.amount || 0).toLocaleString("en-IN")}</td>
                          <td>{fmtDate(slot.date)}</td>
                          <td>{fmtTime(slot.start_time)}</td>
                          <td>{fmtTime(slot.end_time)}</td>
                          <td>
                            <span className="status-badge" style={getStatusStyle(consultation.status)}>
                              {fmtLabel(consultation.status)}
                            </span>
                          </td>
                          <td>
                            <JoiningHover
                              participant={cj?.doctor}
                              callEndedAt={cj?.call_ended_at}
                              role="Doctor"
                            />
                          </td>
                          <td>
                            <JoiningHover
                              participant={cj?.patient}
                              callEndedAt={cj?.call_ended_at}
                              role="Patient"
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="faq-action-btn faq-edit-btn"
                              title="View Details"
                              onClick={() => setConsultationActionModal(consultation)}
                            >
                              <FaEye />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="11" style={{ textAlign: "center" }}>No Data Found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="order-pagination-container">
                <div className="order-pagination-info">
                  Showing{" "}
                  <strong>{totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> to{" "}
                  <strong>{Math.min(currentPage * pageSize, totalCount)}</strong> of{" "}
                  <strong>{totalCount}</strong> consultations
                </div>

                <div className="order-pagination-buttons">
                  <button
                    className="order-pagination-btn order-pagination-arrow"
                    disabled={currentPage === 1 || ConsultationLoading}
                    onClick={() => getConsultationhistory(currentPage - 1)}
                  >
                    ‹
                  </button>

                  <button
                    className={`order-pagination-btn ${currentPage === 1 ? "order-pagination-active" : ""}`}
                    disabled={ConsultationLoading}
                    onClick={() => getConsultationhistory(1)}
                  >
                    1
                  </button>

                  {currentPage > 3 && <span className="order-pagination-dots">...</span>}

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(
                      (p) =>
                        p !== 1 &&
                        p !== totalPages &&
                        p >= currentPage - 1 &&
                        p <= currentPage + 1
                    )
                    .map((p) => (
                      <button
                        key={p}
                        className={`order-pagination-btn ${currentPage === p ? "order-pagination-active" : ""}`}
                        disabled={ConsultationLoading}
                        onClick={() => getConsultationhistory(p)}
                      >
                        {p}
                      </button>
                    ))}

                  {currentPage < totalPages - 2 && (
                    <span className="order-pagination-dots">...</span>
                  )}

                  <button
                    className={`order-pagination-btn ${currentPage === totalPages ? "order-pagination-active" : ""}`}
                    disabled={ConsultationLoading}
                    onClick={() => getConsultationhistory(totalPages)}
                  >
                    {totalPages}
                  </button>

                  <button
                    className="order-pagination-btn order-pagination-arrow"
                    disabled={currentPage === totalPages || ConsultationLoading}
                    onClick={() => getConsultationhistory(currentPage + 1)}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TRANSACTION ================= */}
        {activeTab === "Transaction" && (
          <div className="consultation-main-card">
            <div className="doctortransaction-finance-card doctortransaction-revenue-card">
              <div>
                <p>Total Revenue</p>
                <h2>₹{doctortransactionTotalRevenue.toLocaleString("en-IN")}</h2>
                <span>Total transaction earnings</span>
              </div>
              <div className="doctortransaction-big-icon">
                <FaRupeeSign />
              </div>
            </div>

            <div className="doctortransaction-table-card">
              <div className="doctortransaction-table-header">
                <div>
                  <h2>Transactions</h2>
                  <p>View and manage all financial transactions</p>
                </div>

                <div className="doctortransaction-filters">
                  <div className="doctortransaction-search">
                    <FaSearch />
                    <input
                      type="text"
                      placeholder="Search transactions..."
                      value={doctorTransactionSearch}
                      onChange={(e) => setDoctorTransactionSearch(e.target.value)}
                    />
                    {doctorTransactionSearch && (
                      <button type="button" onClick={() => setDoctorTransactionSearch("")}>
                        <FaTimes />
                      </button>
                    )}
                  </div>

                  <select
                    value={doctorTransactionStatus}
                    onChange={(e) => setDoctorTransactionStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="success">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <select
                    value={doctorTransactionSort}
                    onChange={(e) => setDoctorTransactionSort(e.target.value)}
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="high">Amount High to Low</option>
                    <option value="low">Amount Low to High</option>
                  </select>
                </div>
              </div>

              <div className="doctortransaction-table-wrapper">
                <table className="doctortransaction-table">
                  <thead>
                    <tr>
                      <th>TRANSACTION ID</th>
                      <th>PATIENT</th>
                      <th>DATE</th>
                      <th>TYPE</th>
                      <th>AMOUNT</th>
                      <th>PAYMENT METHOD</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {TransactionLoading ? (
                      Array(5).fill(null).map((_, i) => (
                        <tr key={i}>
                          <td colSpan="7">
                            <div className="doctortransaction-skeleton">
                              <span></span><span></span><span></span><span></span>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : TransactionError ? (
                      <tr>
                        <td colSpan="7" className="doctortransaction-error">
                          {TransactionError}
                        </td>
                      </tr>
                    ) : filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="doctortransaction-empty">
                          <FaWallet size={30} />
                          <h3>No Transaction Found</h3>
                          <p>No transactions match your filters.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((transaction, index) => {
                        const status = transaction.status?.toLowerCase() || "";
                        const type = transaction.type?.toLowerCase() || "";

                        return (
                          <tr key={transaction.transaction_id || transaction.id || index}>
                            <td>
                              <div className="doctortransaction-id">
                                <strong>{transaction.transaction_id || "N/A"}</strong>
                              </div>
                            </td>

                            <td>
                              <div className="doctortransaction-patient">
                                <div className="doctortransaction-avatar">
                                  {transaction.name?.charAt(0)?.toUpperCase() || "P"}
                                </div>
                                <div>
                                  <strong>{transaction.name || "Unknown Patient"}</strong>
                                </div>
                              </div>
                            </td>

                            <td>
                              <div className="doctortransaction-date">
                                <strong>{transaction.date || "N/A"}</strong>
                              </div>
                            </td>

                            <td>
                              <span
                                className={`doctortransaction-type ${
                                  type === "order" ? "order" : "consultation"
                                }`}
                              >
                                {type === "order" ? <FaReceipt /> : <FaVideo />}
                                {type === "order" ? "Order" : "Video Consultation"}
                              </span>
                            </td>

                            <td>
                              <strong className="doctortransaction-amount">
                                ₹{Number(transaction.amount || 0).toLocaleString("en-IN")}
                              </strong>
                            </td>

                            <td>
                              <div className="doctortransaction-payment">
                                {transaction.payment_method?.toLowerCase().includes("upi") ? (
                                  <FaQrcode />
                                ) : (
                                  <FaRegCreditCard />
                                )}
                                <span>
                                  {transaction.payment_method
                                    ? transaction.payment_method.replace(/\b\w/g, (c) => c.toUpperCase())
                                    : "N/A"}
                                </span>
                              </div>
                            </td>

                            <td>
                              <span className={`doctortransaction-status ${status}`}>
                                {status === "success" && <FaCheckCircle />}
                                {status === "pending" && <FaClock />}
                                {status === "failed" && <FaTimesCircle />}
                                {status === "refunded" && <FaUndoAlt />}
                                {status === "cancelled" && <FaTimesCircle />}
                                {status === "success"
                                  ? "Completed"
                                  : status
                                  ? status.charAt(0).toUpperCase() + status.slice(1)
                                  : "N/A"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= BANK ================= */}
        {activeTab === "bank" && (
          <div className="bk-wrapper">
            <div className="bk-header">
              <div>
                <h2>Bank Accounts</h2>
                <p>{doctorData?.bank_details?.length || 0} account(s) linked to this doctor</p>
              </div>
              <button className="bk-add-btn" onClick={openAddBank}>
                <FiPlus size={16} /> Add Bank Account
              </button>
            </div>

            {doctorData?.bank_details?.length > 0 ? (
              <div className="bk-grid">
                {doctorData.bank_details.map((bank) => {
                  const inactive = bank.is_active === false;
                  return (
                    <div
                      key={bank.id}
                      className={`bk-card ${bank.is_selected ? "bk-card-primary" : ""} ${
                        inactive ? "bk-card-inactive" : ""
                      }`}
                    >
                      <div className="bk-card-top">
                        <div className="bk-bank-icon"><FaBuilding /></div>
                        <div className="bk-title">
                          <h3>{bank.bank_name}</h3>
                          <div className="bk-badges">
                            <span className={`bk-badge ${bank.is_selected ? "bk-primary" : "bk-secondary"}`}>
                              {bank.is_selected ? "Primary" : "Secondary"}
                            </span>
                            <span className={`bk-badge ${bank.is_verified ? "bk-verified" : "bk-unverified"}`}>
                              {bank.is_verified ? <FiCheckCircle size={11} /> : <FiClock size={11} />}
                              {bank.is_verified ? "Verified" : "Unverified"}
                            </span>
                            <span className={`bk-badge ${inactive ? "bk-off" : "bk-on"}`}>
                              <span className="bk-dot" />
                              {inactive ? "Inactive" : "Active"}
                            </span>
                          </div>
                        </div>

                        <div className="bk-menu-wrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            className="bk-menu-btn"
                            disabled={bankActionId === bank.id}
                            onClick={() => setOpenMenuId(openMenuId === bank.id ? null : bank.id)}
                          >
                            <FiMoreVertical size={18} />
                          </button>

                          {openMenuId === bank.id && (
                            <div className="bk-menu">
                              <button onClick={() => openEditBank(bank)}>
                                <FiEdit2 size={14} /> Edit
                              </button>
                              <button onClick={() => handleToggleBankActive(bank)}>
                                <FiPower size={14} />
                                {inactive ? "Activate" : "Deactivate"}
                              </button>
                              <button
                                className="bk-menu-danger"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteBank(bank);
                                }}
                              >
                                <FiTrash2 size={14} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="bk-account-no">{bank.account_number || "-"}</div>

                      <div className="bk-details">
                        <div><label>Account Holder</label><p>{bank.account_holder_name || "-"}</p></div>
                        <div><label>IFSC Code</label><p>{bank.ifsc_code || "-"}</p></div>
                        <div><label>Branch</label><p>{bank.branch_name || "-"}</p></div>
                        <div><label>UPI ID</label><p>{bank.upi_id || "-"}</p></div>
                        <div><label>Payment Terms</label><p className="bk-cap">{bank.payment_terms || "-"}</p></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-bank-state">
                <FaBuilding size={50} className="empty-icon" />
                <h3>No Bank Details Available</h3>
                <p>This doctor has not added any bank account information yet.</p>
              </div>
            )}

            {/* ADD / EDIT MODAL */}
            {bankModal && (
              <div className="confirm-overlay" onClick={closeBankModal}>
                <div className="bk-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="bk-modal-head">
                    <div>
                      <h3>{editingBank ? "Edit Bank Account" : "Add Bank Account"}</h3>
                      <p>Dr. {doctorData?.first_name} {doctorData?.last_name}</p>
                    </div>
                    <button className="bk-close" onClick={closeBankModal}>
                      <IoClose size={20} />
                    </button>
                  </div>

                  <div className="bk-form">
                    <div className="bk-field">
                      <label>Account Holder Name <b>*</b></label>
                      <input name="account_holder_name" value={bankForm.account_holder_name}
                        onChange={handleBankChange} placeholder="Krishna Sharma" />
                      {bankErrors.account_holder_name && <small>{bankErrors.account_holder_name}</small>}
                    </div>

                    <div className="bk-field">
                      <label>Bank Name <b>*</b></label>
                      <input name="bank_name" value={bankForm.bank_name}
                        onChange={handleBankChange} placeholder="HDFC Bank" />
                      {bankErrors.bank_name && <small>{bankErrors.bank_name}</small>}
                    </div>

                    <div className="bk-field">
                      <label>Account Number <b>*</b></label>
                      <input name="account_number" value={bankForm.account_number}
                        onChange={handleBankChange} placeholder="123456789012" maxLength={18} inputMode="numeric" />
                      {bankErrors.account_number && <small>{bankErrors.account_number}</small>}
                    </div>

                    <div className="bk-field">
                      <label>IFSC Code <b>*</b></label>
                      <input name="ifsc_code" value={bankForm.ifsc_code}
                        onChange={handleBankChange} placeholder="HDFC0001234" maxLength={11} />
                      {bankErrors.ifsc_code && <small>{bankErrors.ifsc_code}</small>}
                    </div>

                    <div className="bk-field">
                      <label>Branch Name <b>*</b></label>
                      <input name="branch_name" value={bankForm.branch_name}
                        onChange={handleBankChange} placeholder="Mumbai" />
                      {bankErrors.branch_name && <small>{bankErrors.branch_name}</small>}
                    </div>

                    <div className="bk-field">
                      <label>UPI ID</label>
                      <input name="upi_id" value={bankForm.upi_id}
                        onChange={handleBankChange} placeholder="krishna@upi" />
                      {bankErrors.upi_id && <small>{bankErrors.upi_id}</small>}
                    </div>

                    <div className="bk-field">
                      <label>Payment Terms</label>
                      <select name="payment_terms" value={bankForm.payment_terms} onChange={handleBankChange}>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>

                    <div className="bk-field bk-switch-field">
                      <label>Verified</label>
                      <label className="bk-switch">
                        <input type="checkbox" name="is_verified"
                          checked={!!bankForm.is_verified} onChange={handleBankChange} />
                        <span className="bk-slider" />
                      </label>
                    </div>

                    <div className="bk-field bk-switch-field">
                      <label>Selected (Primary)</label>
                      <label className="bk-switch">
                        <input type="checkbox" name="is_selected"
                          checked={!!bankForm.is_selected} onChange={handleBankChange} />
                        <span className="bk-slider" />
                      </label>
                    </div>
                  </div>

                  <div className="bk-modal-foot">
                    <button className="cancels-btn" onClick={closeBankModal} disabled={bankSaving}>
                      Cancel
                    </button>
                    <button className="bk-save-btn" onClick={handleSaveBank} disabled={bankSaving}>
                      {bankSaving ? "Saving..." : editingBank ? "Update Bank" : "Add Bank"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* DELETE CONFIRM */}
            {deleteBank && (
              <div className="confirm-overlay" onClick={() => setDeleteBank(null)}>
                <div className="bk-modal bk-modal-sm" onClick={(e) => e.stopPropagation()}>
                  <div className="bk-del-icon"><FiTrash2 size={22} /></div>
                  <h3>Delete Bank Account?</h3>
                  <p className="bk-del-text">
                    <strong>{deleteBank.bank_name}</strong> (•••• {deleteBank.account_number?.slice(-4)}) will be
                    permanently removed. This cannot be undone.
                  </p>
                  <div className="bk-modal-foot bk-center">
                    <button className="cancels-btn" onClick={() => setDeleteBank(null)}>Cancel</button>
                    <button
                      className="bk-delete-btn"
                      onClick={handleDeleteBank}
                      disabled={bankActionId === deleteBank.id}
                    >
                      {bankActionId === deleteBank.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= SLOT (hidden tab, unchanged) ================= */}
        {activeTab === "Slot" && (
          <div className="consultation-main-card">
            <div className="consultation-header">
              <div className="consultation-title-wrap">
                <div className="consultation-line"></div>
                <div>
                  <h2>Doctor Slots</h2>
                  <p>View all doctor slots, booking status, and consultation details.</p>
                </div>
              </div>
            </div>

            <div className="vendors-stats stats2-grid">
              {[
                ["Pending", "pending", FaClock],
                ["Booked", "booked", FaCheckCircle],
                ["Expired", "expired", FaTimesCircle],
                ["Rescheduled", "rescheduled", FaUndoAlt],
                ["Missed", "missed", FaClock],
              ].map(([label, key, Icon]) => (
                <div className="stat2-card" key={key}>
                  <div
                    className="stat2-icon"
                    style={
                      key === "missed"
                        ? { background: "#FEE2E2", color: "#DC2626" }
                        : { background: "#0D614E20", color: "#0D614E" }
                    }
                  >
                    <Icon size={12} />
                  </div>
                  <div className="stat2-info">
                    <h3>{label}</h3>
                    <div className="stat2-value">
                      {allSlots.filter((s) => s.status?.toLowerCase() === key).length}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="slot-table-section">
              <div className="slot-toolbar">
                <div className="slot-search-box">
                  <FaSearch />
                  <input
                    type="text"
                    placeholder="Search patient, slot ID..."
                    value={slotSearch}
                    onChange={(e) => {
                      setSlotSearch(e.target.value);
                      setSlotPage(1);
                    }}
                  />
                  {slotSearch && (
                    <button
                      type="button"
                      className="slot-search-clear"
                      title="Clear search"
                      onClick={() => {
                        setSlotSearch("");
                        setSlotPage(1);
                      }}
                    >
                      <FaTimes />
                    </button>
                  )}
                </div>

                <div className="slot-toolbar-right">
                  <div className="slot-filter-box">
                    <FaFilter />
                    <select
                      value={slotStatusFilter}
                      onChange={(e) => {
                        setSlotStatusFilter(e.target.value);
                        setSlotPage(1);
                      }}
                    >
                      <option value="All">All Status</option>
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="booked">Booked</option>
                      <option value="rescheduled">Rescheduled</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="expired">Expired</option>
                    </select>
                  </div>

                  <div className="slot-date-filter">
                    <input
                      type="date"
                      value={slotDateFilter}
                      onChange={(e) => {
                        setSlotDateFilter(e.target.value);
                        setSlotPage(1);
                      }}
                      title="Filter by date"
                    />
                  </div>

                  <button
                    type="button"
                    className="slot-clear-filter-btn"
                    disabled={!slotSearch && slotStatusFilter === "All" && !slotDateFilter}
                    onClick={() => {
                      setSlotSearch("");
                      setSlotStatusFilter("All");
                      setSlotDateFilter("");
                      setSlotPage(1);
                    }}
                  >
                    <FaTimes /> Clear Filters
                  </button>
                </div>
              </div>

              <div className="table-wrapper1">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Slot ID</th>
                      <th>Patient</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Consultation</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availabilityLoading ? (
                      Array(5).fill(0).map((_, i) => (
                        <tr key={i}>
                          <td colSpan="7"><div className="skeleton-row"></div></td>
                        </tr>
                      ))
                    ) : availabilityError ? (
                      <tr>
                        <td colSpan="7" style={{ color: "red", textAlign: "center", padding: "25px" }}>
                          {availabilityError}
                        </td>
                      </tr>
                    ) : paginatedSlots.length > 0 ? (
                      paginatedSlots.map((slot) => (
                        <tr key={slot.id}>
                          <td>{slot.id?.slice(0, 8) || "-"}</td>
                          <td>{slot.booked_by?.patient_name || "-"}</td>
                          <td>{slot.date || "-"}</td>
                          <td>{slot.start_time} - {slot.end_time}</td>
                          <td style={{ textTransform: "capitalize" }}>{slot.consultation_type || "-"}</td>
                          <td>₹{slot.amount ?? 0}</td>
                          <td>
                            <span className="status-badge" style={getStatusStyle(slot.status)}>
                              {slot.status || "-"}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="slot-empty">
                          <FaSearch />
                          <p>No Slots Found</p>
                          <span>Try changing your search or status filter.</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {!availabilityLoading && !availabilityError && (
                <div className="slot-pagination">
                  <div className="slot-pagination-left">
                    <span>Rows per page</span>
                    <select
                      value={slotPageSize}
                      onChange={(e) => {
                        setSlotPageSize(Number(e.target.value));
                        setSlotPage(1);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="slot-record-count">
                      Showing {slotStartIndex}-{slotEndIndex} of {filteredSlots.length}
                    </span>
                  </div>

                  <div className="slot-pagination-right">
                    <button disabled={slotPage === 1} onClick={() => setSlotPage((p) => p - 1)}>
                      <FaChevronLeft />
                    </button>
                    <span>
                      Page <strong>{slotPage}</strong> of <strong>{Math.max(totalSlotPages, 1)}</strong>
                    </span>
                    <button
                      disabled={slotPage >= totalSlotPages || totalSlotPages === 0}
                      onClick={() => setSlotPage((p) => p + 1)}
                    >
                      <FaChevronRight />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= AVAILABILITY / DOCUMENTS / AUDIT ================= */}
        {activeTab === "Availability" && <Calendar setActiveTab={setActiveTab} />}

        {activeTab === "documents" && (
          <div className="documents-tab">
            <Documents
              documentsData={doctorData?.documents}
              doctorId={DoctorId}
              onDocumentUpdated={(updatedDocuments) =>
                setDoctorData((prev) => ({ ...prev, documents: updatedDocuments }))
              }
            />
          </div>
        )}

        {activeTab === "Audit Log" && (
          <DoctorAuditLog doctorId={DoctorId} BASE_URL={BASE_URL} />
        )}
        {activeTab === "PanelDiscussion" && (
           <div className="consultation-main-card">
  <PanelDisscussion doctorId={DoctorId} />
  </div>
)}

        {/* ================= REJECT / SUSPEND MODAL ================= */}
        {(actionType === "rejected" || actionType === "suspended") && (
          <div className="confirm-overlay" onClick={closeReasonModal}>
            <div
              className="reason-modal modern-reason-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button className="closes-modal" onClick={closeReasonModal}>
                <IoClose />
              </button>

              <div
                className={`reason-icon ${
                  actionType === "rejected" ? "reject-bg" : "suspend-bg"
                }`}
              >
                {actionType === "rejected" ? "✕" : "❚❚"}
              </div>

              <h2>{actionType === "rejected" ? "Reject Doctor" : "Suspend Doctor"}</h2>

              <p className="reason-subtitle">
                {actionType === "rejected"
                  ? "Please provide a reason for rejection."
                  : "Please provide a reason for suspension."}
              </p>

              <div
                className={`vendor-info-card ${
                  actionType === "rejected" ? "reject-card" : "suspend-card"
                }`}
              >
                <div className="vendor-row">
                  <span className="label">Doctor Name</span>
                  <span
                    className={`value ${
                      actionType === "rejected" ? "reject-text" : "suspend-text"
                    }`}
                  >
                    {doctorData?.first_name} {doctorData?.last_name}
                  </span>
                </div>
              </div>

              <div className="reason-field">
                <label>
                  Reason <span>*</span>
                </label>
                <textarea
                  className={`reason-box ${
                    actionType === "rejected" ? "reject-reason-box" : "suspend-reason-box"
                  }`}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    actionType === "rejected"
                      ? "Enter reason for rejection..."
                      : "Enter reason for suspension..."
                  }
                />
              </div>

              <div
                className={`info-box ${
                  actionType === "rejected" ? "reject-info-box" : "suspend-info-box"
                }`}
              >
                <span
                  className={`infos-icon ${
                    actionType === "rejected" ? "reject-infos-icon" : "suspend-infos-icon"
                  }`}
                >
                  {actionType === "rejected" ? "✕" : "⏸"}
                </span>
                <span>
                  {actionType === "rejected"
                    ? "The doctor will be notified about the rejection reason."
                    : "The doctor will temporarily lose access to the platform."}
                </span>
              </div>

              <div className="confirm-buttons">
                <button className="cancels-btn" onClick={closeReasonModal}>
                  Cancel
                </button>
                <button
                  className={`approve-btn ${
                    actionType === "rejected" ? "rejects-btn" : "suspend-btn"
                  }`}
                  onClick={handleSubmitReason}
                  disabled={loadingAction}
                >
                  {loadingAction
                    ? "Processing..."
                    : actionType === "rejected"
                    ? "Reject"
                    : "Suspend"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= APPROVE MODAL ================= */}
        {approveModal && (
          <div className="confirm-overlay" onClick={() => setApproveModal(false)}>
            <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
              <button className="closes-modal" onClick={() => setApproveModal(false)}>
                ×
              </button>

              <div className="approval-icon-wrapper">
                <FiCheckCircle className="approval-icon" />
              </div>

              <h2 className="confirm-title">Approve Doctor</h2>
              <p className="confirm-description">
                Are you sure you want to approve this doctor?
              </p>

              <div className="vendor-info-card">
                <div className="vendor-row">
                  <span className="label">Doctor Name</span>
                  <span className="value approve-text">
                    {doctorData?.first_name} {doctorData?.last_name}
                  </span>
                </div>
              </div>

              <div className="info-box">
                <span className="info-icon">ℹ</span>
                <span>This action will approve the doctor account.</span>
              </div>

              <div className="confirm-buttons">
                <button className="cancels-btn" onClick={() => setApproveModal(false)}>
                  Cancel
                </button>
                <button
                  className="approve-btn"
                  disabled={loadingAction}
                  onClick={() => handleAction("approved")}
                >
                  {loadingAction ? "Approving..." : "Approve"}
                </button>
              </div>
            </div>
          </div>
        )}

        <ToastContainer position="top-center" autoClose={2000} />

        {/* ================= CONSULTATION: OPTION MODAL + RIGHT DRAWER ================= */}
        <ConsultationOptionModal
          consultation={consultationActionModal}
          onClose={() => setConsultationActionModal(null)}
          onPrescription={handlePrescriptionView}
          onConsultation={handleConsultationView}
        />

        {isConsultationDrawerOpen && (
          <ConsultationDrawer
            consultation={selectedConsultation}
            onClose={closeConsultationDrawer}
          />
        )}
      </div>
    </>
  );
};

export default DoctorDetail;