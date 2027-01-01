
import React, { useEffect, useState } from "react";
import {
  FaTimes,
  FaFileMedical,
  FaUser,
  FaCalendarAlt,
  FaPhone,
  FaEnvelope,
  FaHeartbeat,
  FaPills,
  FaUtensils,
  FaFolderOpen,
  FaPrint,
  FaSyncAlt,
  FaExclamationCircle,
  FaNotesMedical,
  FaInfoCircle,
} from "react-icons/fa";

import { toast } from "react-toastify";
import BASE_URL from "../../../Base";
import "./PrescriptionDetail.css";

const PrescriptionDetail= ({
  appointmentId,
  prescriptionType = "Appointment",
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!appointmentId) {
      setError("Appointment ID not found.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchPrescription = async () => {
      setLoading(true);
      setError("");

      try {
        const token = sessionStorage.getItem("superadmin_token");

        const response = await fetch(
          `${BASE_URL}/customers/admin/prescriptions/?appointment_id=${encodeURIComponent(
            appointmentId
          )}`,
          {
            method: "GET",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
              "ngrok-skip-browser-warning": "true",
            },
          }
        );

        if (response.status === 401 || response.status === 403) {
          sessionStorage.removeItem("superadmin_token");
          window.location.href = "/login";
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to fetch prescription."
          );
        }

        setData(result.data);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Prescription API Error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchPrescription();

    return () => controller.abort();
  }, [appointmentId]);

  const patient = data?.patient;
  const prescriptions = data?.prescriptions?.results || [];

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value) => {
    if (!value) return "-";

    const [hours, minutes] = value.split(":");
    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatStatus = (value) =>
    value
      ? value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())
      : "-";

  const DetailGrid = ({ items }) => (
    <div className="pd-grid">
      {items.map(([label, value]) => (
        <div className="pd-grid-item" key={label}>
          <span>{label}</span>
          <strong>{value ?? "-"}</strong>
        </div>
      ))}
    </div>
  );

  const InfoItem = ({ label, value }) => {
    if (!value) return null;

    return (
      <div className="pd-info-item">
        <span>{label}</span>
        <p>{value}</p>
      </div>
    );
  };

  const printPrescription = () => {
    const printArea = document.getElementById("pd-print-content");

    if (!printArea) {
      toast.error("Prescription content not available.");
      return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      toast.error("Please allow pop-ups to print the prescription.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Prescription Details</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 25px;
              color: #263b35;
            }

            h2, h3, h4 {
              color: #0d614e;
            }

            .pd-print-section {
              margin-bottom: 20px;
              padding-bottom: 12px;
              border-bottom: 1px solid #ddd;
            }

            .pd-print-section p {
              line-height: 1.5;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }

            th, td {
              border: 1px solid #ddd;
              padding: 9px;
              text-align: left;
              font-size: 12px;
            }

            th {
              background: #eaf5ef;
            }

            @media print {
              body {
                padding: 0;
              }
            }
          </style>
        </head>

        <body>
          <h2>AyurMuni - Prescription Details</h2>
          ${printArea.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div
      className="pd-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pd-drawer">

        {/* Header */}
        <div className="pd-header">
          <div>
            <h2>
              <FaFileMedical /> Prescription Details
            </h2>
            <p>{prescriptionType}</p>
          </div>

          <button onClick={onClose} title="Close">
            <FaTimes />
          </button>
        </div>

        {/* Body */}
        <div className="pd-body">

          {loading ? (
            <div className="pd-state">
              <FaSyncAlt className="pd-spin" />
              <p>Loading prescription details...</p>
            </div>
          ) : error ? (
            <div className="pd-state pd-error">
              <FaExclamationCircle />
              <p>{error}</p>
              <button onClick={onClose}>Close</button>
            </div>
          ) : !prescriptions.length ? (
            <div className="pd-state">
              <FaFileMedical />
              <h3>No Prescription Found</h3>
              <p>
                No prescription has been created for this appointment.
              </p>
            </div>
          ) : (
            <div id="pd-print-content">

              {/* Patient Information */}
              <section className="pd-card">
                <div className="pd-section-heading">
                  <h3>
                    <FaUser /> Patient Information
                  </h3>
                </div>

                <div className="pd-patient">
                  {patient?.profile_picture ? (
                    <img
                      src={patient.profile_picture}
                      alt="Patient"
                    />
                  ) : (
                    <div className="pd-avatar">
                      {patient?.name?.charAt(0)?.toUpperCase() || "P"}
                    </div>
                  )}

                  <div>
                    <strong>{patient?.name || "-"}</strong>
                    <span>
                      <FaPhone /> {patient?.phone_number || "-"}
                    </span>
                    <span>
                      <FaEnvelope /> {patient?.email || "-"}
                    </span>
                  </div>
                </div>

                <DetailGrid
                  items={[
                    ["Date of Birth", formatDate(patient?.dob)],
                    ["Gender", formatStatus(patient?.gender)],
                    ["Blood Group", patient?.blood_group],
                    [
                      "Height",
                      patient?.height != null
                        ? `${patient.height} cm`
                        : "-",
                    ],
                    [
                      "Weight",
                      patient?.weight
                        ? `${patient.weight} kg`
                        : "-",
                    ],
                    ["Relation", formatStatus(patient?.relation)],
                  ]}
                />
              </section>

              {/* Prescription Records */}
              {prescriptions.map((prescription, index) => (
                <div className="pd-card" key={prescription.id}>

                  <div className="pd-record-heading">
                    <div>
                      <h3>
                        <FaNotesMedical /> Prescription #{index + 1}
                      </h3>

                      <span>
                        Appointment: {prescription.appointment_id}
                      </span>
                    </div>

                    <span className="pd-status">
                      {formatStatus(prescription.status)}
                    </span>
                  </div>

                  {/* Appointment Information */}
                  <section className="pd-section">
                    <h4>
                      <FaCalendarAlt /> Appointment Information
                    </h4>

                    <DetailGrid
                      items={[
                        [
                          "Appointment Date",
                          formatDate(prescription.appointment_date),
                        ],
                        [
                          "Start Time",
                          formatTime(prescription.start_time),
                        ],
                        [
                          "End Time",
                          formatTime(prescription.end_time),
                        ],
                        [
                          "Created At",
                          prescription.created_at
                            ? new Date(
                                prescription.created_at
                              ).toLocaleString("en-IN")
                            : "-",
                        ],
                      ]}
                    />
                  </section>

                  {/* Clinical Information */}
                  <section className="pd-section">
                    <h4>
                      <FaHeartbeat /> Clinical Information
                    </h4>

                    <div className="pd-info-list">
                      <InfoItem
                        label="Symptoms"
                        value={prescription.symptom_description}
                      />

                      <InfoItem
                        label="History of Past Illness"
                        value={prescription.history_of_past_illness}
                      />

                      <InfoItem
                        label="Allergies"
                        value={prescription.allergies}
                      />

                      <InfoItem
                        label="Family History"
                        value={prescription.family_history}
                      />

                      <InfoItem
                        label="Gynaecological History"
                        value={prescription.gynaecological}
                      />

                      <InfoItem
                        label="Personal History"
                        value={prescription.personal_history}
                      />

                      <InfoItem
                        label="Clinical Notes"
                        value={prescription.clinical_notes}
                      />

                      <InfoItem
                        label="Diagnosis & Advice"
                        value={prescription.diagnosis_advice}
                      />
                    </div>
                  </section>

                  {/* Medicines */}
                  <section className="pd-section">
                    <h4>
                      <FaPills /> Prescribed Medicines
                    </h4>

                    {prescription.prescription_items?.length ? (
                      <div className="pd-table-wrap">
                        <table className="pd-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Medicine</th>
                              <th>Dosage</th>
                              <th>Frequency</th>
                              <th>Duration</th>
                              <th>Quantity</th>
                              <th>Instructions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {prescription.prescription_items.map(
                              (medicine, i) => (
                                <tr key={medicine.id}>
                                  <td>{i + 1}</td>
                                  <td>
                                    <strong>
                                      {medicine.product_name || "-"}
                                    </strong>
                                  </td>
                                  <td>{medicine.dosage || "-"}</td>
                                  <td>{medicine.frequency || "-"}</td>
                                  <td>{medicine.duration || "-"}</td>
                                  <td>{medicine.quantity ?? "-"}</td>
                                  <td>{medicine.instruction || "-"}</td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="pd-empty-text">
                        No medicines prescribed.
                      </p>
                    )}
                  </section>

                  {/* Dos and Don'ts */}
                  <section className="pd-section">
                    <div className="pd-two-column">

                      <div className="pd-advice-box">
                        <h4 className="pd-do">Do's</h4>

                        {prescription.dos?.length ? (
                          <ul>
                            {prescription.dos.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p>No instructions available.</p>
                        )}
                      </div>

                      <div className="pd-advice-box">
                        <h4 className="pd-dont">Don'ts</h4>

                        {prescription.donts?.length ? (
                          <ul>
                            {prescription.donts.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p>No restrictions available.</p>
                        )}
                      </div>

                    </div>
                  </section>

                  {/* Diet Plans */}
                  <section className="pd-section">
                    <h4>
                      <FaUtensils /> Diet Plans
                    </h4>

                    {prescription.diets?.length ? (
                      prescription.diets.map((diet) => (
                        <div className="pd-product" key={diet.id}>
                          <strong>{diet.name}</strong>
                          <span>
                            Duration: {diet.duration ?? "-"} days
                          </span>
                          <span>
                            Meals per day: {diet.meals_per_day ?? "-"}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="pd-empty-text">
                        No diet plans prescribed.
                      </p>
                    )}
                  </section>

                  {/* Packages */}
                  <section className="pd-section">
                    <h4>
                      <FaFolderOpen /> Prescribed Packages
                    </h4>

                    {prescription.prescribe_package?.length ? (
                      prescription.prescribe_package.map((pkg) => (
                        <div className="pd-product" key={pkg.id}>
                          <strong>{pkg.name}</strong>
                          <span>{pkg.category_name || "-"}</span>
                          <span>
                            Original Price: ₹
                            {pkg.original_price ?? "-"}
                          </span>
                          <span>
                            Selling Price: ₹
                            {pkg.selling_price ?? "-"}
                          </span>
                          <span>
                            Validity: {pkg.validity_days ?? "-"} days
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="pd-empty-text">
                        No packages prescribed.
                      </p>
                    )}
                  </section>

                  {/* Follow Up */}
                  <section className="pd-section">
                    <h4>
                      <FaCalendarAlt /> Follow-up Details
                    </h4>

                    <DetailGrid
                      items={[
                        [
                          "Follow-up Scheduled",
                          prescription.follow_up?.schedule == null
                            ? "-"
                            : prescription.follow_up.schedule
                            ? "Yes"
                            : "No",
                        ],
                        [
                          "Follow-up Date",
                          formatDate(prescription.follow_up?.date),
                        ],
                        [
                          "Reason",
                          prescription.follow_up?.reason || "-",
                        ],
                      ]}
                    />
                  </section>

                  {/* Editable Information */}
                  <div className="pd-edit-info">
                    <FaInfoCircle />

                    <span>
                      {prescription.is_editable
                        ? "This prescription is editable by the doctor."
                        : "This prescription is not currently editable."}
                    </span>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pd-footer">
          <button
            className="pd-close-btn"
            onClick={onClose}
          >
            Close
          </button>

          <button
            className="pd-print-btn"
            onClick={printPrescription}
            disabled={
              loading || !!error || !prescriptions.length
            }
          >
            <FaPrint /> Print Prescription
          </button>
        </div>

      </div>
    </div>
  );
};

export default PrescriptionDetail;
