
import React, { useMemo, useRef, useState } from "react";
import {
  FaFileAlt,
  FaDownload,
  FaEye,
  FaEdit,
  FaFilePdf,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import BASE_URL from "../../../Base";
import "./Documents.css";

const Documents = ({
  documentsData,
  doctorId,
  onDocumentUpdated,
}) => {
  const navigate = useNavigate();

  const [uploadingId, setUploadingId] = useState(null);
  const fileInputRefs = useRef({});

  const getFileName = (url) => {
    if (!url) return "Document";

    try {
      return decodeURIComponent(url.split("/").pop().split("?")[0]);
    } catch {
      return "Document";
    }
  };

  const labelMap = {
    medical_degree_certificate: "Medical Degree Certificate",
    registration_certificate: "Registration Certificate",
    identity_proof: "Identity Proof",
    address_proof: "Address Proof",
    passport_photo: "Passport Photo",
    signature: "Signature",
    experience_certificate: "Experience Certificate",
    pan_card: "PAN Card",
    gst_certificate: "GST Certificate",
    cancelled_cheque_or_bank_statement:
      "Cancelled Cheque / Bank Statement",
  };

  const formatDocs = (data) => {
    if (!data) return [];

    const docs = data.documents || data;

    if (Array.isArray(docs)) {
      return docs
        .filter((item) => item.file_url)
        .map((item) => ({
          id: item.id,
          key: item.medical_record_type,
          type: item.medical_record_type
            ?.replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
          description: item.description,
          fileUrl: item.file_url,
        }));
    }

    if (typeof docs !== "object") return [];

    const ignoreKeys = new Set([
      "id",
      "doctor",
      "vendor",
      "is_verified",
      "verified_at",
      "created_at",
      "updated_at",
      "is_deleted",
    ]);

    return Object.entries(docs)
      .filter(([key, value]) => {
        return (
          !ignoreKeys.has(key) &&
          value !== null &&
          value !== undefined &&
          value !== ""
        );
      })
      .map(([key, value]) => ({
        id: key,
        key,
        type:
          labelMap[key] ||
          key
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        fileUrl: value,
      }));
  };

  const docs = useMemo(
    () => formatDocs(documentsData),
    [documentsData]
  );

  // =====================================
  // UPLOAD IMAGE / DOCUMENT
  // =====================================

  const uploadImage = async (file, dir) => {
  const token = sessionStorage.getItem("superadmin_token");

  const formData = new FormData();
  formData.append("image", file);
  formData.append("dir", dir);

  const response = await fetch(`${BASE_URL}/user/upload/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "ngrok-skip-browser-warning": "true",
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Image upload failed");
  }

  return data?.data?.url;
};

  // =====================================
  // UPDATE DOCUMENT API
  // =====================================

  const handleEditDocument = async (doc, file) => {
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only PDF, JPG, PNG and WEBP files are allowed");
      return;
    }

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      toast.error("File size should not exceed 10 MB");
      return;
    }

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    try {
      setUploadingId(doc.id);
const uploadedUrl = await uploadImage(file, doc.key);

      if (!uploadedUrl) return;

      // STEP 2: Update only selected document
      const payload = {
        [doc.key]: uploadedUrl,
      };

      const response = await fetch(
        `${BASE_URL}/doctors/admin/doctor/documents/?id=${doctorId}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again.");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(
          result.message || "Failed to update document"
        );
        return;
      }

      // STEP 3: Update document in parent state
      onDocumentUpdated?.({
        ...documentsData,
        [doc.key]: uploadedUrl,
      });

      toast.success(`${doc.type} updated successfully`);

    } catch (error) {
      console.error("Document update error:", error);
      toast.error("Something went wrong while updating document");
    } finally {
      setUploadingId(null);

      if (fileInputRefs.current[doc.id]) {
        fileInputRefs.current[doc.id].value = "";
      }
    }
  };

  // =====================================
  // DOWNLOAD
  // =====================================

  const handleDownload = async (url, fileName) => {
    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName || "document";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Document download failed");
    }
  };

  // =====================================
  // DOCUMENT CARD
  // =====================================

  const DocumentCard = ({ doc }) => {
    const isUploading = uploadingId === doc.id;

    const isImage =
      /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(doc.fileUrl);

    const isPdf = /\.pdf(\?.*)?$/i.test(doc.fileUrl);

    return (
      <div className="documents-card">

        <div className="document-header">
          <div className="document-title-section">
            <FaFileAlt className="documents-icon" />
            <div className="document-type">{doc.type}</div>
          </div>
        </div>

        <div className="document-image-container">
          {doc.fileUrl ? (
            isImage ? (
              <img
                src={doc.fileUrl}
                alt={doc.type}
                className="document-image"
              />
            ) : isPdf ? (
              <div className="pdf-card">
                <FaFilePdf className="pdf-icon" />
                <h4>PDF Document</h4>
                <p>{getFileName(doc.fileUrl)}</p>
              </div>
            ) : (
              <div className="no-preview">
                No Preview Available
              </div>
            )
          ) : (
            <div className="no-preview">No File</div>
          )}
        </div>

        <div className="document-actions">

          {/* VIEW */}
          <button
            className="document-btn docview-btn"
            onClick={() => window.open(doc.fileUrl, "_blank")}
            disabled={!doc.fileUrl}
          >
            <FaEye /> View
          </button>

          {/* DOWNLOAD */}
          <button
            className="document-btn docdownload-btn"
            disabled={!doc.fileUrl}
            onClick={() =>
              handleDownload(
                doc.fileUrl,
                getFileName(doc.fileUrl)
              )
            }
          >
            <FaDownload /> Download
          </button>

          {/* EDIT */}
          <button
            type="button"
            className="document-btn"
            disabled={isUploading}
            onClick={() =>
              fileInputRefs.current[doc.id]?.click()
            }
          >
            <FaEdit />
            {isUploading ? "Updating..." : "Edit"}
          </button>

          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            style={{ display: "none" }}
            ref={(element) => {
              fileInputRefs.current[doc.id] = element;
            }}
            onChange={(e) => {
              const file = e.target.files?.[0];

              if (file) {
                handleEditDocument(doc, file);
              }
            }}
          />

        </div>
      </div>
    );
  };

  return (
    <div className="verification-container">
      <div className="documentss-section">

        {docs.length > 0 ? (
          <div className="documents-grids">
            {docs.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        ) : (
          <div className="empty-bank-state">
            <FaFileAlt size={50} className="empty-icon" />

            <h3>No Documents Available</h3>

            <p>
              This doctor has not uploaded any documents yet.
            </p>
          </div>
        )}

      </div>
    </div>
  );
};

export default Documents;
