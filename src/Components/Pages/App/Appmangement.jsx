
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import {
  FaAndroid,
  FaApple,
  FaMobileAlt,
  FaLayerGroup,
  FaShieldAlt,
  FaCheckCircle,
  FaEdit,
  FaTrashAlt,
  FaPlus,
  FaTimes,
  FaCalendarAlt,
  FaExternalLinkAlt,
  FaLightbulb,
  FaSave,
  FaInfoCircle,
} from "react-icons/fa";

import BASE_URL from "../../../Base";
import "./Appmanngement.css";

const API_URL = `${BASE_URL}/app-versions/admin/`;

const EMPTY_FORM = {
  platform: "android",
  latest_version: "",
  latest_build: "",
  minimum_version: "",
  minimum_build: "",
  force_update: false,
  store_url: "",
  update_title: "",
  update_message: "",
  release_notes: "",
  reminder_interval_hours: "",
};

const VERSION_REGEX = /^\d+\.\d+\.\d+$/;

const FIELD_LABELS = {
  platform: "Platform",
  latest_version: "Latest Version",
  latest_build: "Latest Build",
  minimum_version: "Minimum Version",
  minimum_build: "Minimum Build",
  store_url: "Store URL",
  update_title: "Update Title",
  update_message: "Update Message",
  reminder_interval_hours: "Reminder Interval",
  force_update: "Force Update",
  release_notes: "Release Notes",
};

const getAuthHeaders = (includeContentType = true) => {
  const token = sessionStorage.getItem("superadmin_token");

  return {
    Accept: "application/json",
    ...(includeContentType
      ? { "Content-Type": "application/json" }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "ngrok-skip-browser-warning": "true",
  };
};


const compareVersions = (first, second) => {
  const a = first.split(".").map(Number);
  const b = second.split(".").map(Number);

  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return 1;
    if (a[i] < b[i]) return -1;
  }

  return 0;
};

// Positive whole number validation
const isValidPositiveInteger = (value) => {
  return (
    String(value ?? "").trim() !== "" &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 1
  );
};


const isValidStoreUrl = (value) => {
  try {
    const url = new URL(value.trim());

    return (
      ["http:", "https:"].includes(url.protocol) &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
};

// Extract backend field errors
const extractApiErrors = (result) => {
  const source =
    result?.errors ||
    result?.data?.errors ||
    (result?.data && typeof result.data === "object"
      ? result.data
      : null);

  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return {};
  }

  const apiErrors = {};

  Object.keys(FIELD_LABELS).forEach((field) => {
    if (source[field] !== undefined) {
      const value = source[field];

      apiErrors[field] = Array.isArray(value)
        ? value.map(String).join(" ")
        : typeof value === "string"
        ? value
        : JSON.stringify(value);
    }
  });

  return apiErrors;
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const AppVersionManagement = () => {
  const navigate = useNavigate();

  const [configurations, setConfigurations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [fieldErrors, setFieldErrors] = useState({});


  const fetchConfigurations = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || "Unable to fetch app versions."
        );
      }

      setConfigurations(
        Array.isArray(result.data) ? result.data : []
      );
    } catch (error) {
      toast.error(
        error.message ||
          "Something went wrong while fetching configurations."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  // Platform configurations
  const androidConfig = useMemo(
    () =>
      configurations.find(
        (item) => item.platform?.toLowerCase() === "android"
      ),
    [configurations]
  );

  const iosConfig = useMemo(
    () =>
      configurations.find(
        (item) => item.platform?.toLowerCase() === "ios"
      ),
    [configurations]
  );

  const forceUpdateCount = configurations.filter(
    (item) => item.force_update
  ).length;

  // Open Add Modal
  const openAddModal = (platform = "android") => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, platform });
    setFieldErrors({});
    setModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (item) => {
    setEditingId(item.id);

    setForm({
      ...EMPTY_FORM,
      ...item,
      latest_build: String(item.latest_build ?? ""),
      minimum_build: String(item.minimum_build ?? ""),
      reminder_interval_hours: String(
        item.reminder_interval_hours ?? 24
      ),
    });

    setFieldErrors({});
    setModalOpen(true);
  };

  // Close Modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFieldErrors({});
  };

  // Update field and clear its error
  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    const updatedValue =
      type === "checkbox" ? checked : value;

    const updatedForm = {
      ...form,
      [name]: updatedValue,
    };

    setForm(updatedForm);

    setFieldErrors((previousErrors) => {
      const updatedErrors = { ...previousErrors };

      delete updatedErrors[name];

      // Build comparison
      if (name === "latest_build" || name === "minimum_build") {
        delete updatedErrors.minimum_build;

        if (
          isValidPositiveInteger(updatedForm.latest_build) &&
          isValidPositiveInteger(updatedForm.minimum_build) &&
          Number(updatedForm.minimum_build) >
            Number(updatedForm.latest_build)
        ) {
          updatedErrors.minimum_build =
            "Minimum build cannot be greater than latest build.";
        }
      }

      // Version comparison
      if (
        name === "latest_version" ||
        name === "minimum_version"
      ) {
        delete updatedErrors.minimum_version;

        if (
          VERSION_REGEX.test(updatedForm.latest_version.trim()) &&
          VERSION_REGEX.test(updatedForm.minimum_version.trim()) &&
          compareVersions(
            updatedForm.minimum_version.trim(),
            updatedForm.latest_version.trim()
          ) > 0
        ) {
          updatedErrors.minimum_version =
            "Minimum version cannot be greater than latest version.";
        }
      }

      return updatedErrors;
    });
  };

  // Frontend validation
  const validateForm = () => {
    const errors = {};

    // Platform
    if (!["android", "ios"].includes(form.platform)) {
      errors.platform = "Please select a valid platform.";
    }

    // Latest Version
    if (!form.latest_version.trim()) {
      errors.latest_version = "Latest version is required.";
    } else if (!VERSION_REGEX.test(form.latest_version.trim())) {
      errors.latest_version =
        "Enter a valid version (e.g. 1.0.0).";
    }

    // Minimum Version
    if (!form.minimum_version.trim()) {
      errors.minimum_version = "Minimum version is required.";
    } else if (!VERSION_REGEX.test(form.minimum_version.trim())) {
      errors.minimum_version =
        "Enter a valid version (e.g. 1.0.0).";
    }

    // Compare Versions
    if (
      VERSION_REGEX.test(form.latest_version.trim()) &&
      VERSION_REGEX.test(form.minimum_version.trim()) &&
      compareVersions(
        form.minimum_version.trim(),
        form.latest_version.trim()
      ) > 0
    ) {
      errors.minimum_version =
        "Minimum version cannot be greater than latest version.";
    }

    // Latest Build
    if (String(form.latest_build).trim() === "") {
      errors.latest_build = "Latest build is required.";
    } else if (!isValidPositiveInteger(form.latest_build)) {
      errors.latest_build =
        "Latest build must be a whole number greater than or equal to 1.";
    }

    // Minimum Build
    if (String(form.minimum_build).trim() === "") {
      errors.minimum_build = "Minimum build is required.";
    } else if (!isValidPositiveInteger(form.minimum_build)) {
      errors.minimum_build =
        "Minimum build must be a whole number greater than or equal to 1.";
    }

    // Compare Builds
    if (
      isValidPositiveInteger(form.latest_build) &&
      isValidPositiveInteger(form.minimum_build) &&
      Number(form.minimum_build) > Number(form.latest_build)
    ) {
      errors.minimum_build =
        "Minimum build cannot be greater than latest build.";
    }

    // Store URL
    if (!form.store_url.trim()) {
      errors.store_url = "Store URL is required.";
    } else if (!isValidStoreUrl(form.store_url)) {
      errors.store_url =
        "Please enter a valid HTTP or HTTPS store URL.";
    }

    // Update Title
    if (!form.update_title.trim()) {
      errors.update_title = "Update title is required.";
    }

    // Update Message
    if (!form.update_message.trim()) {
      errors.update_message = "Update message is required.";
    }

   
    if (String(form.reminder_interval_hours).trim() === "") {
      errors.reminder_interval_hours =
        "Reminder interval is required.";
    } else if (
      !isValidPositiveInteger(form.reminder_interval_hours)
    ) {
      errors.reminder_interval_hours =
        "Reminder interval must be a positive whole number.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  // Save configuration
  const handleSave = async (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    const payload = {
      ...form,
      platform: form.platform.toLowerCase(),
      latest_version: form.latest_version.trim(),
      latest_build: Number(form.latest_build),
      minimum_version: form.minimum_version.trim(),
      minimum_build: Number(form.minimum_build),
      reminder_interval_hours: Number(
        form.reminder_interval_hours
      ),
      store_url: form.store_url.trim(),
      update_title: form.update_title.trim(),
      update_message: form.update_message.trim(),
      release_notes: form.release_notes.trim(),
    };

    setSaving(true);

    try {
      const url = editingId
        ? `${API_URL}?id=${encodeURIComponent(editingId)}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success === false) {
        const apiErrors = extractApiErrors(result);

        if (Object.keys(apiErrors).length > 0) {
          setFieldErrors(apiErrors);
          return;
        }

        throw new Error(
          result.message ||
            result.detail ||
            "Unable to save app version configuration."
        );
      }

      toast.success(
        result.message ||
          (editingId
            ? "Configuration updated successfully."
            : "Configuration added successfully.")
      );

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...EMPTY_FORM });
      setFieldErrors({});

      await fetchConfigurations();
    } catch (error) {
      toast.error(
        error.message || "Unable to save configuration."
      );
    } finally {
      setSaving(false);
    }
  };

 
  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}${deleteTarget.id}/`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        navigate("/login");
        return;
      }

      const result =
        response.status === 204
          ? { success: true }
          : await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || "Unable to delete configuration."
        );
      }

      toast.success(
        result.message || "Configuration deleted successfully."
      );

      setDeleteTarget(null);
      await fetchConfigurations();
    } catch (error) {
      toast.error(
        error.message || "Unable to delete configuration."
      );
    } finally {
      setDeleting(false);
    }
  };


  const renderFieldError = (field) => {
    if (!fieldErrors[field]) return null;

    return (
      <span className="appversion-field-error" role="alert">
        <FaInfoCircle />
        {fieldErrors[field]}
      </span>
    );
  };

  
  const getInputErrorClass = (field) =>
    fieldErrors[field] ? "appversion-input-error" : "";

  // Platform card
  const renderPlatformCard = (item, platform) => {
    const isAndroid = platform === "android";
    const PlatformIcon = isAndroid ? FaAndroid : FaApple;

    return (
      <article
        className={`appversion-platform-card ${
          isAndroid ? "appversion-android" : "appversion-ios"
        }`}
        key={platform}
      >
        <div className="appversion-card-heading">
          <div className="appversion-platform-identity">
            <div
              className={`appversion-platform-logo ${
                isAndroid
                  ? "appversion-android-logo"
                  : "appversion-ios-logo"
              }`}
            >
              <PlatformIcon />
            </div>

            <div>
              <h2>{isAndroid ? "Android" : "iOS"}</h2>
              <p>
                Manage {isAndroid ? "Android" : "iOS"} app version
                configuration
              </p>
            </div>
          </div>

          <div className="appversion-card-actions">
            {item ? (
              <>
                <span className="appversion-configured">
                  <FaCheckCircle /> Configured
                </span>

                <button
                  type="button"
                  className="appversion-icon-btn appversion-edit-btn"
                  onClick={() => openEditModal(item)}
                  aria-label={`Edit ${platform}`}
                >
                  <FaEdit />
                  <span>Edit</span>
                </button>

                {/* Delete button can be enabled when required */}
                {/* 
                <button
                  type="button"
                  className="appversion-icon-btn appversion-delete-btn"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${platform}`}
                >
                  <FaTrashAlt />
                </button>
                */}
              </>
            ) : (
              <button
                type="button"
                className="appversion-add-small"
                onClick={() => openAddModal(platform)}
              >
                <FaPlus /> Add
              </button>
            )}
          </div>
        </div>

        {item ? (
          <>
            <div className="appversion-card-details">
              <div className="appversion-detail-column">
                <div className="appversion-detail-pair">
                  <span>Latest Version</span>
                  <strong>{item.latest_version || "—"}</strong>
                </div>

                <div className="appversion-detail-pair">
                  <span>Minimum Version</span>
                  <strong>{item.minimum_version || "—"}</strong>
                </div>
              </div>

              <div className="appversion-detail-column">
                <div className="appversion-detail-pair">
                  <span>Latest Build</span>
                  <strong>{item.latest_build ?? "—"}</strong>
                </div>

                <div className="appversion-detail-pair">
                  <span>Minimum Build</span>
                  <strong>{item.minimum_build ?? "—"}</strong>
                </div>
              </div>

              <div className="appversion-detail-column appversion-update-column">
                <div className="appversion-detail-pair">
                  <span>Store URL</span>

                  {item.store_url ? (
                    <a
                      href={item.store_url}
                      target="_blank"
                      rel="noreferrer"
                      className="appversion-store-link"
                    >
                      {item.store_url}
                      <FaExternalLinkAlt />
                    </a>
                  ) : (
                    <span>Not added</span>
                  )}
                </div>

                <div className="appversion-detail-pair">
                  <span>Update Type</span>

                  <div className="appversion-update-type">
                    <span
                      className={
                        item.force_update
                          ? "appversion-force-pill"
                          : "appversion-optional-pill"
                      }
                    >
                      {item.force_update
                        ? "Force Update"
                        : "Optional Update"}
                    </span>

                    <span
                      className="appversion-info-wrap"
                      title={
                        item.force_update
                          ? "Users must update before continuing."
                          : "Users can choose when to update."
                      }
                    >
                      <FaInfoCircle />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="appversion-last-updated">
              <FaCalendarAlt />
              <span>
                Last Updated: {formatDate(item.updated_at)}
              </span>
            </div>
          </>
        ) : (
          <div className="appversion-empty-platform">
            <span>No {platform} configuration found.</span>

            <button
              type="button"
              onClick={() => openAddModal(platform)}
            >
              Configure {isAndroid ? "Android" : "iOS"}
            </button>
          </div>
        )}
      </article>
    );
  };

  return (
    <>
      {/* Page Header */}
      <div className="appversion-page-header">
        <div className="appversion-page-title-icon">
          <FaMobileAlt className="app-mobile-icon" />
        </div>

        <div>
          <h1>App Version Management</h1>
          <p>
            Manage Android and iOS application versions and update
            policies.
          </p>
        </div>

        {/* <button
          type="button"
          className="appversion-primary-btn appversion-header-add"
          onClick={() => openAddModal()}
        >
          <FaPlus /> Add Configuration
        </button> */}
      </div>

      {/* Statistics */}
      <div className="appversion-stats-grid">
        <div className="appversion-stat-card">
          <div className="appversion-stat-icon appversion-stat-green">
            <FaLayerGroup />
          </div>

          <div>
            <span>Total Platforms</span>
            <strong>{configurations.length}</strong>
          </div>
        </div>

        <div className="appversion-stat-card">
          <div className="appversion-stat-icon appversion-stat-shield">
            <FaShieldAlt />
          </div>

          <div>
            <span>Force Updates Enabled</span>
            <strong>{forceUpdateCount}</strong>
          </div>
        </div>
      </div>

      {/* Main Content */}
     {/* Main Content */}
{loading ? (
  <div className="appversion-content-grid">
    <div className="appversion-platform-grid">

      {/* Android Skeleton */}
      {[1, 2].map((item) => (
        <article
          className="appversion-platform-card appversion-skeleton-card"
          key={item}
        >
          {/* Card Header */}
          <div className="appversion-skeleton-header">
            <div className="appversion-skeleton-identity">
              <div className="appversion-skeleton-logo"></div>

              <div className="appversion-skeleton-heading">
                <div className="appversion-skeleton-line appversion-skeleton-title"></div>
                <div className="appversion-skeleton-line appversion-skeleton-subtitle"></div>
              </div>
            </div>

            <div className="appversion-skeleton-action"></div>
          </div>

          {/* Card Details */}
          <div className="appversion-skeleton-details">

            <div className="appversion-skeleton-column">
              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-line appversion-skeleton-value"></div>
              </div>

              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-line appversion-skeleton-value"></div>
              </div>
            </div>

            <div className="appversion-skeleton-column">
              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-line appversion-skeleton-value"></div>
              </div>

              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-line appversion-skeleton-value"></div>
              </div>
            </div>

            <div className="appversion-skeleton-column">
              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-line appversion-skeleton-link"></div>
              </div>

              <div className="appversion-skeleton-detail">
                <div className="appversion-skeleton-line appversion-skeleton-label"></div>
                <div className="appversion-skeleton-pill"></div>
              </div>
            </div>

          </div>

          {/* Last Updated */}
          <div className="appversion-skeleton-footer">
            <div className="appversion-skeleton-line appversion-skeleton-date"></div>
          </div>
        </article>
      ))}

    </div>

    {/* Help Card Skeleton */}
    <aside className="appversion-help-card appversion-skeleton-help">
      <div className="appversion-skeleton-line appversion-skeleton-help-title"></div>

      {[1, 2, 3].map((item) => (
        <div className="appversion-skeleton-help-item" key={item}>
          <div className="appversion-skeleton-help-icon"></div>
          <div className="appversion-skeleton-line appversion-skeleton-help-text"></div>
        </div>
      ))}
    </aside>
  </div>
) : (
        <div className="appversion-content-grid">
          <div className="appversion-platform-grid">
            {renderPlatformCard(androidConfig, "android")}
            {renderPlatformCard(iosConfig, "ios")}
          </div>

          <aside className="appversion-help-card">
            <div className="appversion-help-title">
              <FaLightbulb />
              <h3>How It Works?</h3>
            </div>

            <ul>
              <li>
                <FaCheckCircle />
                <span>
                  System checks app version against configured versions.
                </span>
              </li>

              <li>
                <FaCheckCircle />
                <span>
                  Users with older versions will be prompted to update.
                </span>
              </li>

              <li>
                <FaCheckCircle />
                <span>
                  Force update ensures mandatory update if enabled.
                </span>
              </li>
            </ul>
          </aside>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="appversion-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="appversion-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="appversion-modal-title"
          >
            {/* Modal Header */}
            <div className="appversion-modal-header">
              <h2 id="appversion-modal-title">
                <FaEdit />{" "}
                {editingId
                  ? "Edit App Version Configuration"
                  : "Add App Version Configuration"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                disabled={saving}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSave} noValidate>
              <div className="appversion-modal-body">
                {/* Left Side */}
                <div className="appversion-form-left">
                  <label className="appversion-field-label">
                    Platform <b>*</b>
                  </label>

                  <div className="appversion-platform-select">
                    <button
                      type="button"
                      className={
                        form.platform === "android" ? "active" : ""
                      }
                      onClick={() => {
                        setForm((p) => ({
                          ...p,
                          platform: "android",
                        }));

                        setFieldErrors((prev) => ({
                          ...prev,
                          platform: "",
                        }));
                      }}
                    >
                      <FaAndroid /> Android
                    </button>

                    <button
                      type="button"
                      className={
                        form.platform === "ios" ? "active" : ""
                      }
                      onClick={() => {
                        setForm((p) => ({
                          ...p,
                          platform: "ios",
                        }));

                        setFieldErrors((prev) => ({
                          ...prev,
                          platform: "",
                        }));
                      }}
                    >
                      <FaApple /> iOS
                    </button>
                  </div>

                  {renderFieldError("platform")}

                  <div className="appversion-two-fields">
                    {/* Latest Version */}
                    <div className="appversion-form-group">
                      <label>
                        Latest Version <b>*</b>
                      </label>

                      <input
                        type="text"
                        name="latest_version"
                        value={form.latest_version}
                        onChange={updateField}
                        placeholder="e.g. 1.2.0"
                        className={getInputErrorClass("latest_version")}
                      />

                      {renderFieldError("latest_version")}
                    </div>

                    {/* Latest Build */}
                    <div className="appversion-form-group">
                      <label>
                        Latest Build <b>*</b>
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        name="latest_build"
                        value={form.latest_build}
                        onChange={updateField}
                        placeholder="e.g. 15"
                        className={getInputErrorClass("latest_build")}
                      />

                      {renderFieldError("latest_build")}
                    </div>

                    {/* Minimum Version */}
                    <div className="appversion-form-group">
                      <label>
                        Minimum Version <b>*</b>
                      </label>

                      <input
                        type="text"
                        name="minimum_version"
                        value={form.minimum_version}
                        onChange={updateField}
                        placeholder="e.g. 1.0.0"
                        className={getInputErrorClass("minimum_version")}
                      />

                      {renderFieldError("minimum_version")}
                    </div>

                    {/* Minimum Build */}
                    <div className="appversion-form-group">
                      <label>
                        Minimum Build <b>*</b>
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        name="minimum_build"
                        value={form.minimum_build}
                        onChange={updateField}
                        placeholder="e.g. 10"
                        className={getInputErrorClass("minimum_build")}
                      />

                      {renderFieldError("minimum_build")}
                    </div>
                  </div>

                  {/* Force Update */}
                  <div className="appversion-force-row">
                    <div>
                      <label>Force Update</label>

                      <small>
                        Require users to update before continuing.
                      </small>
                    </div>

                    <label className="appversion-switch">
                      <input
                        type="checkbox"
                        name="force_update"
                        checked={Boolean(form.force_update)}
                        onChange={updateField}
                      />

                      <span className="appversion-switch-track" />
                      <em>{form.force_update ? "On" : "Off"}</em>
                    </label>
                  </div>
                </div>

                {/* Right Side */}
                <div className="appversion-form-right">
                  {/* Store URL */}
                  <div className="appversion-form-group">
                    <label>
                      Store URL <b>*</b>
                    </label>

    <input
  type="text"
  name="store_url"
  value={form.store_url}
  onChange={updateField}
  placeholder="https://..."
  className="appversion-input"
  disabled={!!editingId}
/>

                    {renderFieldError("store_url")}
                  </div>

                  {/* Update Title */}
                  <div className="appversion-form-group">
                    <label>
                      Update Title <b>*</b>
                    </label>

                    <input
                      type="text"
                      name="update_title"
                      value={form.update_title}
                      onChange={updateField}
                      placeholder="A New Experience Awaits!"
                      className={getInputErrorClass("update_title")}
                    />

                    {renderFieldError("update_title")}
                  </div>

                  {/* Update Message */}
                  <div className="appversion-form-group">
                    <label>
                      Update Message <b>*</b>
                    </label>

                    <textarea
                      name="update_message"
                      value={form.update_message}
                      onChange={updateField}
                      rows="3"
                      placeholder="Write the update message shown to users..."
                      className={getInputErrorClass("update_message")}
                    />

                    {renderFieldError("update_message")}
                  </div>

                  {/* Release Notes */}
                  <div className="appversion-form-group">
                    <label>Release Notes</label>

                    <textarea
                      name="release_notes"
                      value={form.release_notes}
                      onChange={updateField}
                      rows="2"
                      placeholder="Mention improvements and bug fixes..."
                      className={getInputErrorClass("release_notes")}
                    />

                    {renderFieldError("release_notes")}
                  </div>

                  {/* Reminder Interval */}
                  <div className="appversion-form-group appversion-reminder-field">
                    <label>
                      Reminder Interval (Hours) <b>*</b>
                    </label>

                    <input
                      type="number"
                      min="1"
                      step="1"
                      name="reminder_interval_hours"
                      value={form.reminder_interval_hours}
                      onChange={updateField}
                      className={getInputErrorClass(
                        "reminder_interval_hours"
                      )}
                    />

                    {renderFieldError("reminder_interval_hours")}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="appversion-modal-footer">
                <button
                  type="button"
                  className="appversion-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="appversion-primary-btn"
                  disabled={saving}
                >
                  <FaSave />

                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Configuration"
                    : "Save Configuration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="appversion-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div
            className="appversion-delete-modal"
            role="alertdialog"
            aria-modal="true"
          >
            <div className="appversion-delete-icon">
              <FaTrashAlt />
            </div>

            <h2>Delete Configuration?</h2>

            <p>
              Are you sure you want to delete the{" "}
              <strong>
                {deleteTarget.platform?.toUpperCase()}
              </strong>{" "}
              app version configuration? This action cannot be undone.
            </p>

            <div className="appversion-modal-footer">
              <button
                type="button"
                className="appversion-cancel-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="appversion-confirm-delete"
                onClick={handleDelete}
                disabled={deleting}
              >
                <FaTrashAlt />
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
       <ToastContainer
      position="top-center"
      autoClose={3000}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      draggable
      theme="light"
    />
    </>
  );
};

export default AppVersionManagement;
