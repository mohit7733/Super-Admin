// ProductDetail.js – cleaned up version (API logic same, UI improved)
import React, { useState, useEffect } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import {
  BsSearch,
  BsX,
  BsCheck2,
  BsChevronLeft,
  BsChevronRight,
  BsArrowLeft,
  BsDownload,
} from "react-icons/bs";
import { FaCheckCircle, FaTimesCircle, FaBan, FaFilter } from "react-icons/fa";
import { FiPackage, FiClock, FiCheck, FiX } from "react-icons/fi";
import BASE_URL from "../../../Base";
import "./ProductDetail.css";

/* ---------------------------------------------------------
   Small helpers (component ke bahar – re-create nahi hote)
--------------------------------------------------------- */
const fmtDate = (value, opts = { year: "numeric", month: "short", day: "numeric" }) =>
  value ? new Date(value).toLocaleDateString("en-US", opts) : "N/A";

const fmtMoney = (value) => `₹${(parseFloat(value) || 0).toFixed(2)}`;

// API kabhi `quantity` bhejti hai kabhi `stock` – dono handle
const getStock = (v) => Number(v?.quantity ?? v?.stock ?? 0);
const isLowStock = (v) => getStock(v) < Number(v?.low_stock_threshold ?? 10);

const getVariantTaxes = (variant) => {
  if (Array.isArray(variant?.taxes)) return variant.taxes;
  if (variant?.taxes && typeof variant.taxes === "object") return [variant.taxes];
  return [];
};

const getExistingGst = (variant) =>
  getVariantTaxes(variant).find((tax) => tax.tax_type === "GST") || null;

const getCoverImage = (variant) =>
  variant?.media?.find((m) => m.is_cover)?.media_url || variant?.media?.[0]?.media_url || null;

const STATUS_MAP = {
  approved: { cls: "pdx-badge-approved", label: "Approved", icon: <FaCheckCircle /> },
  pending: { cls: "pdx-badge-pending", label: "Pending", icon: <FiClock /> },
  rejected: { cls: "pdx-badge-rejected", label: "Rejected", icon: <FaTimesCircle /> },
  suspended: { cls: "pdx-badge-suspended", label: "Suspended", icon: <FaBan /> },
};

const StatusBadge = ({ status }) => {
  const info = STATUS_MAP[status?.toLowerCase()] || STATUS_MAP.pending;
  return (
    <span className={`pdx-status-badge ${info.cls}`}>
      {info.icon} {info.label}
    </span>
  );
};

const YesNo = ({ value }) => (
  <span className={`pdx-flag ${value ? "pdx-flag-yes" : "pdx-flag-no"}`}>
    {value ? <FiCheck /> : <FiX />} {value ? "Yes" : "No"}
  </span>
);

// Approve se pehle admin ko ek nazar mein dikhe kya theek hai / kya nahi
const getChecklist = (v, product) => {
  const imgs = v.media?.length || 0;
  const stock = getStock(v);
  const gst = getVariantTaxes(v)[0];
  return [
    { ok: imgs > 0, label: imgs > 0 ? "Images added" : "No images", sub: imgs > 0 ? `${imgs} image${imgs > 1 ? "s" : ""}` : "" },
    { ok: !!product?.full_description, label: product?.full_description ? "Description complete" : "Description missing", sub: "" },
    {
      ok: parseFloat(v.selling_price) > 0,
      label: parseFloat(v.selling_price) > 0 ? "Price set" : "Price missing",
      sub: parseFloat(v.selling_price) > 0 ? `₹${parseFloat(v.selling_price).toFixed(0)}${gst ? `, ${/%/.test(gst.name || "") ? gst.name : `${gst.name || "Tax"} ${gst.percent ?? gst.rate ?? ""}%`}` : ""}` : "",
    },
    { ok: stock > 0, label: stock > 0 ? "In stock" : "No stock", sub: `${stock} units available` },
    { ok: !!v.hsn_code, label: v.hsn_code ? "HSN code set" : "HSN code missing", sub: v.hsn_code ? "" : "Added while approving" },
  ];
};

const STATUS_FILTERS = ["all", "approved", "pending", "rejected", "suspended"];

const authHeaders = (token) => ({
  Accept: "application/json",
  Authorization: `Bearer ${token}`,
  "ngrok-skip-browser-warning": "true",
});

/* ========================================================= */
function ProductDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { productId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [productData, setProductData] = useState(null);
  const [variants, setVariants] = useState([]);
  const [taxClasses, setTaxClasses] = useState([]);

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // modal
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedVariantForAction, setSelectedVariantForAction] = useState(null);
  const [actionType, setActionType] = useState("");
  const [reason, setReason] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [taxClass, setTaxClass] = useState("");
  const [hsnError, setHsnError] = useState("");
  const [taxClassError, setTaxClassError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleBack = () => navigate(`/Product${location.search}`);

  /* ---------------- data loading ---------------- */
  useEffect(() => {
    fetchProductDetails();
    fetchTaxClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  // selected variant badalne par cover image set karo
  useEffect(() => {
    const media = selectedVariant?.media || [];
    if (media.length === 0) {
      setSelectedImage(null);
      setCurrentImageIndex(0);
      return;
    }
    const coverIndex = Math.max(
      0,
      media.findIndex((m) => m.is_cover)
    );
    setCurrentImageIndex(coverIndex);
    setSelectedImage(media[coverIndex].media_url);
  }, [selectedVariant?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape dabane par modal band
  useEffect(() => {
    if (!showActionModal) return undefined;
    const onKey = (e) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showActionModal]); // eslint-disable-line react-hooks/exhaustive-deps

  // silent = true: page ka full-screen loader mat dikhao (action ke baad refresh ke liye)
  const fetchProductDetails = async (silent = false) => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired. Please login again");
      setLoading(false);
      navigate("/login");
      return;
    }

    try {
      if (!silent) setLoading(true);
      setError(null);

      const response = await fetch(`${BASE_URL}/vendors/admin/product/?id=${productId}`, {
        method: "GET",
        headers: authHeaders(token),
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        navigate("/login");
        return;
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result?.message || "Failed to fetch product details");
      }

      const list = result?.data?.variants || [];
      setProductData(result?.data?.product || {});
      setVariants(list);

      // Pehli baar: pehla variant auto-select. Refresh par: wahi variant (naye data ke saath).
      setSelectedVariant((prev) => {
        if (prev) return list.find((v) => v.id === prev.id) || null;
        return silent ? null : list[0] || null;
      });
    } catch (err) {
      console.error("Product Details Error:", err);
      setError(err.message || "Failed to fetch product details");
      toast.error(err.message || "Failed to fetch product details");
    } finally {
      setLoading(false);
    }
  };

  const fetchTaxClasses = async () => {
    try {
      const token = sessionStorage.getItem("superadmin_token");
      const response = await fetch(`${BASE_URL}/vendors/admin/unicommerce-tax-class/`, {
        method: "GET",
        headers: authHeaders(token),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch tax classes");
      }
      setTaxClasses(result.data || []);
    } catch (err) {
      console.error("Tax classes error:", err);
      toast.error("Failed to load tax classes");
    }
  };

  /* ---------------- filters ---------------- */
  const filteredVariants = variants.filter((v) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      v.title?.toLowerCase().includes(q) ||
      v.variant_code?.toLowerCase().includes(q) ||
      v.size?.toLowerCase().includes(q);
    const status = (v.approval_status || v.status || "").toLowerCase();
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCount = (s) =>
    variants.filter((v) => (v.approval_status || v.status || "").toLowerCase() === s).length;

  /* ---------------- modal helpers ---------------- */
  const getMatchingTaxClass = (variant) => {
    const gst = getExistingGst(variant);
    if (!gst || !taxClasses.length) return "";
    const pct = Number(gst.percent ?? gst.rate ?? gst.percentage);
    const match = taxClasses.find(
      (t) => Number(t.percentage ?? t.rate ?? t.gst_percentage) === pct
    );
    return match ? String(match.id) : "";
  };

  const resetModalFields = () => {
    setHsnCode("");
    setTaxClass("");
    setHsnError("");
    setTaxClassError("");
    setReason("");
  };

  const closeModal = () => {
    setShowActionModal(false);
    setSelectedVariantForAction(null);
    resetModalFields();
  };

  const openApprovalModal = (variant) => {
    resetModalFields();
    setSelectedVariantForAction(variant);
    setHsnCode(variant?.hsn_code || "");
    setTaxClass(getMatchingTaxClass(variant));
    setActionType("approve");
    setShowActionModal(true);
  };

  const openReasonModal = (variant, type) => {
    resetModalFields();
    setSelectedVariantForAction(variant);
    setActionType(type);
    setShowActionModal(true);
  };

  /* ---------------- review action (approve / reject / suspend) ---------------- */
  const handleVariantAction = async (variantId, action, reasonText = "") => {
    try {
      const token = sessionStorage.getItem("superadmin_token");
      if (!variantId) return toast.error("Variant ID is missing");

      if ((action === "reject" || action === "suspend") && !reasonText.trim()) {
        return toast.error("Please enter reason");
      }

      const payload = {
        status: action === "approve" ? "approved" : action === "reject" ? "rejected" : "suspended",
      };

      if (action === "approve") {
        if (!/^\d{8}$/.test(hsnCode.trim())) return toast.error("Please enter a valid 8-digit HSN Code");
        if (!taxClass) return toast.error("Please select Tax Class");
        payload.hsn_code = hsnCode.trim();
        payload.gst_tax_class_id = taxClass;
      } else {
        payload.reason = reasonText.trim();
      }

      setSubmitting(true);
      const response = await fetch(`${BASE_URL}/vendors/admin/variant/${variantId}/review-status/`, {
        method: "PATCH",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update variant status");
      }

      closeModal();
      await fetchProductDetails(true); // silent refresh – page jump nahi karega
      toast.success(`Variant ${payload.status} successfully`);
    } catch (err) {
      console.error("Variant action error:", err);
      toast.error(err.message || "Server Error. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitModal = () => {
    if (actionType === "approve") {
      if (!/^\d{8}$/.test(hsnCode)) {
        setHsnError("HSN Code must be exactly 8 digits.");
        return toast.error("Please enter a valid 8-digit HSN Code.");
      }
      if (!taxClass) {
        setTaxClassError("Please select Tax Class.");
        return toast.error("Please select Tax Class.");
      }
    }
    if ((actionType === "reject" || actionType === "suspend") && !reason.trim()) {
      return toast.error(
        actionType === "reject" ? "Please enter rejection reason." : "Please enter suspension reason."
      );
    }
    handleVariantAction(selectedVariantForAction.id, actionType, reason);
  };

  /* ---------------- gallery ---------------- */
  const showImage = (index) => {
    const media = selectedVariant?.media || [];
    if (!media.length) return;
    const next = (index + media.length) % media.length;
    setCurrentImageIndex(next);
    setSelectedImage(media[next].media_url);
  };

  /* ---------------- export ---------------- */
  const exportVariants = () => {
    if (!variants.length) return;
    const rows = variants.map((v) => ({
      "Variant Name": v.title,
      SKU: v.variant_code,
      Size: `${v.size ?? ""} ${v.weightage ?? ""}`.trim(),
      MRP: v.mrp,
      "Selling Price": v.selling_price,
      Stock: getStock(v),
      Status: v.approval_status || v.status,
    }));
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")),
    ].join("\n");
    const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "variants_data.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  /* ---------------- early returns ---------------- */
  if (loading) {
    return (
      <div className="pdx-loading-container">
        <div className="pdx-spinner"></div>
        <p className="pdx-loading-text">Loading product details...</p>
        <div className="pdx-loading-progress-bar">
          <div className="pdx-progress-fill"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pdx-error-container">
        <div className="pdx-error-icon">⚠️</div>
        <h3>Error Loading Product</h3>
        <p>{error}</p>
        <button onClick={() => fetchProductDetails()} className="pdx-btns-primary">
          Retry
        </button>
      </div>
    );
  }

  if (!productData) {
    return (
      <div className="pdx-error-container">
        <p>No product found</p>
      </div>
    );
  }

  const sv = selectedVariant;
  const discount =
    sv && parseFloat(sv.mrp) > 0
      ? Math.max(0, (1 - parseFloat(sv.selling_price) / parseFloat(sv.mrp)) * 100)
      : 0;
  const modalIsApprove = actionType === "approve";
  const modalTone = actionType === "reject" ? "reject" : actionType === "suspend" ? "suspend" : "approve";
  const approveReady = /^\d{8}$/.test(hsnCode) && !!taxClass;

  /* ========================= RENDER ========================= */
  const checklist = sv ? getChecklist(sv, productData) : [];
  const issues = checklist.filter((c) => !c.ok).length;
  const media = sv?.media || [];

  return (
    <>
      <div className="pdx-root">
        <button type="button" className="pdx-product-back-btn" onClick={handleBack}>
          <BsArrowLeft /> Back to Products
        </button>

        {/* ---------- Title ---------- */}
        <div className="pdx-pd-title">
          <h1 className="pdx-product-title">{productData.name}</h1>
          <div className="pdx-product-meta-tags">
            {variants.length === 1 && sv && <StatusBadge status={sv.approval_status} />}
            <span className="pdx-meta-text">Added {fmtDate(productData.created_at, { year: "numeric", month: "short", day: "numeric" })}</span>
            <span className="pdx-meta-text">{productData.vendor_business_name}</span>
            <span className="pdx-meta-text">
              {variants.length} variant{variants.length !== 1 ? "s" : ""}
            </span>
            {variants.length > 1 &&
              ["pending", "approved", "rejected", "suspended"].map(
                (st) =>
                  statusCount(st) > 0 && (
                    <span key={st} className={`pdx-meta-tag pdx-meta-${st}`}>
                      {statusCount(st)} {st}
                    </span>
                  )
              )}
          </div>
        </div>

        <div className="pdx-pd-layout">
          {/* ================= MAIN ================= */}
          <div className="pdx-pd-main">
            {/* ---- Product details ---- */}
            <section className="pdx-pd-card">
              <header className="pdx-pd-card-head">
                <h2>Product details</h2>
              </header>
              <div className="pdx-pd-card-body">
                <div className="pdx-pd-prod">
                  <div className="pdx-variant-gallery">
                    <div className="pdx-main-image-container">
                      {media.length > 0 ? (
                        <>
                          <img src={selectedImage} alt={sv?.title} className="pdx-main-gallery-image" />
                          {media.length > 1 && (
                            <>
                              <button className="pdx-gallery-nav pdx-prev" onClick={() => showImage(currentImageIndex - 1)} aria-label="Previous image">
                                <BsChevronLeft />
                              </button>
                              <button className="pdx-gallery-nav pdx-next" onClick={() => showImage(currentImageIndex + 1)} aria-label="Next image">
                                <BsChevronRight />
                              </button>
                              <div className="pdx-image-counter">
                                {currentImageIndex + 1} / {media.length}
                              </div>
                            </>
                          )}
                        </>
                      ) : (
                        <div className="pdx-no-image-placeholder">
                          <FiPackage className="pdx-no-image-icon" />
                          <span>No Image Available</span>
                        </div>
                      )}
                    </div>
                    {media.length > 1 && (
                      <div className="pdx-thumbnail-strip">
                        {media.map((m, idx) => (
                          <div key={idx} className={`pdx-thumbnail-item ${currentImageIndex === idx ? "pdx-active" : ""}`} onClick={() => showImage(idx)}>
                            <img src={m.media_url} alt={`Thumbnail ${idx + 1}`} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <dl className="pdx-kv">
                    <div>
                      <dt>Brand</dt>
                      <dd className="pdx-brand-name">{productData.brand_name || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Manufacturer</dt>
                      <dd>{productData.manufacturer || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Category</dt>
                      <dd>{productData.product_category_name || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Subcategory</dt>
                      <dd>{productData.subcategory || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Origin</dt>
                      <dd>{productData.origin || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Treatment type</dt>
                      <dd>{productData.treatment_type || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Featured</dt>
                      <dd>{productData.is_featured ? "Featured" : "Not featured"}</dd>
                    </div>
                    <div>
                      <dt>Nutrition</dt>
                      <dd className={productData.is_nutrition ? "pdx-txt-ok" : "pdx-txt-bad"}>{productData.is_nutrition ? "Yes" : "No"}</dd>
                    </div>
                  </dl>
                </div>

                <div className="pdx-pd-desc">
                  <div>
                    <small>Description</small>
                    <p>{productData.full_description || "No description available"}</p>
                  </div>
                  {productData.short_description && (
                    <div>
                      <small>Short description</small>
                      <p>{productData.short_description}</p>
                    </div>
                  )}
                  {productData.how_to_use && (
                    <div>
                      <small>How to use</small>
                      <p>{productData.how_to_use}</p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* ---- Variants ---- */}
            <section className="pdx-pd-card">
              <header className="pdx-pd-card-head">
                <h2>Variants</h2>
                <span className="pdx-variant-count">
                  {variants.length} variant{variants.length !== 1 ? "s" : ""}
                </span>
              </header>

              {variants.length > 1 && (
                <div className="pdx-variants-toolbar">
                  <div className="pdx-search-box">
                    <BsSearch className="pdx-search-icon" />
                    <input type="text" placeholder="Search variants by name, SKU..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    {searchTerm && (
                      <button className="pdx-clear-search" onClick={() => setSearchTerm("")} aria-label="Clear search">
                        <BsX />
                      </button>
                    )}
                  </div>
                  <div className="pdx-filter-wrapper">
                    <button className="pdx-filter-btn" onClick={() => setShowFilters((x) => !x)}>
                      <FaFilter /> Filter
                      {statusFilter !== "all" && <span className="pdx-filter-active-dot"></span>}
                    </button>
                    {showFilters && (
                      <div className="pdx-filter-dropdown">
                        {STATUS_FILTERS.map((st) => (
                          <div
                            key={st}
                            className="pdx-filter-option"
                            onClick={() => {
                              setStatusFilter(st);
                              setShowFilters(false);
                            }}
                          >
                            <span style={{ textTransform: "capitalize" }}>{st}</span>
                            {statusFilter === st && <BsCheck2 className="pdx-filter-check" />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="pdx-table-wrapper">
                <table className="pdx-data-table">
                  <thead>
                    <tr>
                      <th>Variant</th>
                      <th>Size</th>
                      <th>MRP</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVariants.length > 0 ? (
                      filteredVariants.map((variant) => {
                        const cover = getCoverImage(variant);
                        return (
                          <tr key={variant.id} className={selectedVariant?.id === variant.id ? "pdx-selected-row" : ""} onClick={() => setSelectedVariant(variant)}>
                            <td>
                              <div className="pdx-variant-info">
                                {cover ? (
                                  <img src={cover} alt={variant.title} className="pdx-variant-image-small" />
                                ) : (
                                  <span className="pdx-variant-image-small pdx-variant-image-empty">
                                    <FiPackage />
                                  </span>
                                )}
                                <div className="pdx-variant-details">
                                  <span className="pdx-variant-title">{variant.title}</span>
                                  <span className="pdx-variant-sku">SKU {variant.sku_code || variant.variant_code}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              {variant.size} {variant.weightage}
                            </td>
                            <td>{fmtMoney(variant.mrp)}</td>
                            <td>{fmtMoney(variant.selling_price)}</td>
                            <td className={`pdx-stock-cell ${isLowStock(variant) ? "pdx-low-stock" : ""}`}>{getStock(variant)}</td>
                            <td>
                              <StatusBadge status={variant.approval_status} />
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="6" className="pdx-table-empty">
                          No Variants Found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pdx-table-footer">
                <span>
                  Showing {filteredVariants.length} of {variants.length} variants
                </span>
                <button className="pdx-footer-btn" onClick={exportVariants}>
                  <BsDownload /> Export
                </button>
              </div>
            </section>

            {/* ---- Selected variant ---- */}
            {sv && (
              <section className="pdx-pd-card">
                <header className="pdx-pd-card-head">
                  <h2>
                    Selected variant · {sv.size} {sv.weightage}
                  </h2>
                </header>
                <div className="pdx-pd-card-body">
                  <div className="pdx-stats">
                    <div className="pdx-stat">
                      <small>MRP</small>
                      <strong>{fmtMoney(sv.mrp)}</strong>
                    </div>
                    <div className="pdx-stat">
                      <small>Selling price</small>
                      <strong>{fmtMoney(sv.selling_price)}</strong>
                    </div>
                    <div className="pdx-stat">
                      <small>Discount</small>
                      <strong>{discount.toFixed(0)}%</strong>
                    </div>
                    <div className="pdx-stat">
                      <small>Stock</small>
                      <strong className={isLowStock(sv) ? "pdx-txt-bad" : ""}>{getStock(sv)} units</strong>
                    </div>
                  </div>

                  <dl className="pdx-kv pdx-kv-3">
                    <div>
                      <dt>SKU</dt>
                      <dd>{sv.sku_code || sv.variant_code || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Vendor SKU</dt>
                      <dd>{sv.vendor_sku_code || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>HSN code</dt>
                      <dd>{sv.hsn_code || "N/A"}</dd>
                    </div>
                    <div>
                      <dt>Tax</dt>
                      <dd>
                        {getVariantTaxes(sv).length > 0
                          ? getVariantTaxes(sv).map((tax, idx) => (
                              <span key={tax.id || idx} className="pdx-tax-tag">
                                {tax.name}: {tax.percent ?? tax.rate ?? 0}%
                              </span>
                            ))
                          : "N/A"}
                      </dd>
                    </div>
                    <div>
                      <dt>Low stock threshold</dt>
                      <dd>{sv.low_stock_threshold ?? 10} units</dd>
                    </div>
                    <div>
                      <dt>Returnable</dt>
                      <dd>
                        <YesNo value={sv.is_returnable} />
                      </dd>
                    </div>
                    <div>
                      <dt>Pay on delivery</dt>
                      <dd>
                        <YesNo value={sv.pay_on_delivery} />
                      </dd>
                    </div>
                    <div>
                      <dt>Free shipping</dt>
                      <dd>
                        <YesNo value={sv.is_free_shipping} />
                      </dd>
                    </div>
                    {sv.reason && (
                      <div>
                        <dt>Reason</dt>
                        <dd className="pdx-reason-text">{sv.reason}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </section>
            )}
          </div>

          {/* ================= RIGHT RAIL ================= */}
          <aside className="pdx-pd-rail">
            <section className="pdx-pd-card">
              <header className="pdx-pd-card-head">
                <h2>Review decision</h2>
                {sv && <StatusBadge status={sv.approval_status} />}
              </header>
              <div className="pdx-pd-card-body">
                {sv ? (
                  <>
                    {variants.length > 1 && <p className="pdx-rail-variant">{sv.title}</p>}
                    <ul className="pdx-check">
                      {checklist.map((c, i) => (
                        <li key={i}>
                          <span className={`pdx-dot ${c.ok ? "pdx-y" : "pdx-n"}`}>{c.ok ? "✓" : "!"}</span>
                          <div>
                            {c.label}
                            {c.sub && <small>{c.sub}</small>}
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="pdx-rail-btns">
                      <button className="pdx-rail-btn pdx-rail-approve" onClick={() => openApprovalModal(sv)}>
                        Approve variant
                      </button>
                      <button className="pdx-rail-btn pdx-rail-reject" onClick={() => openReasonModal(sv, "reject")}>
                        Reject
                      </button>
                      <button className="pdx-rail-btn pdx-rail-suspend" onClick={() => openReasonModal(sv, "suspend")}>
                        Suspend
                      </button>
                    </div>
                    <p className="pdx-rail-note">
                      {issues > 0
                        ? `${issues} item${issues > 1 ? "s" : ""} need${issues > 1 ? "" : "s"} attention before you approve.`
                        : "All checks passed."}
                    </p>
                  </>
                ) : (
                  <p className="pdx-rail-note">Select a variant from the table to review it.</p>
                )}
              </div>
            </section>

            <section className="pdx-pd-card">
              <header className="pdx-pd-card-head">
                <h2>Vendor</h2>
              </header>
              <div className="pdx-pd-card-body">
                <div className="pdx-line">
                  <span>Name</span>
                  <b className="pdx-vendor-name">{productData.vendor_business_name}</b>
                </div>
                <div className="pdx-line">
                  <span>Phone</span>
                  <b>{productData.vendor_phone_number || "N/A"}</b>
                </div>
                <div className="pdx-line">
                  <span>Added on</span>
                  <b>
                    {fmtDate(productData.created_at, { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </b>
                </div>
                <div className="pdx-line">
                  <span>Last updated</span>
                  <b>{fmtDate(productData.updated_at)}</b>
                </div>
              </div>
            </section>
          </aside>
        </div>

        {/* ---------- Approve / Reject / Suspend modal ---------- */}
        {showActionModal && selectedVariantForAction && (
          <div className="pdx-confirm-overlay" onClick={closeModal}>
            <div
              className={`pdx-reason-modal pdx-modern-reason-modal ${modalIsApprove ? "pdx-product-approve-modal" : ""}`}
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="pdx-closes-modal" onClick={closeModal} aria-label="Close">
                <BsX />
              </button>

              <div className={`pdx-reason-icon pdx-${modalTone}-bg`}>
                {modalTone === "reject" ? <FaTimesCircle /> : modalTone === "suspend" ? <FaBan /> : <FaCheckCircle />}
              </div>

              <h2>
                {modalIsApprove
                  ? "Approve Product Variant"
                  : modalTone === "reject"
                  ? "Reject Product Variant"
                  : "Suspend Product Variant"}
              </h2>
              <p className="pdx-reason-subtitle">
                {modalIsApprove
                  ? "Review the variant details before approving."
                  : `Please provide a reason for ${modalTone === "reject" ? "rejecting" : "suspending"} this variant.`}
              </p>

              <div className={`pdx-vendor-info-card ${modalTone === "approve" ? "" : `pdx-${modalTone}-card`}`}>
                <div className="pdx-vendor-row">
                  <span className="pdx-label">Variant Name</span>
                  <span className={`pdx-value pdx-${modalTone}-text`}>{selectedVariantForAction.title || "N/A"}</span>
                </div>
                <div className="pdx-vendor-row">
                  <span className="pdx-label">SKU</span>
                  <span className="pdx-value">
                    {selectedVariantForAction.sku_code || selectedVariantForAction.variant_code || "N/A"}
                  </span>
                </div>

                {modalIsApprove && (
                  <>
                    <div className="pdx-form-group">
                      <label htmlFor="hsn">HSN Code *</label>
                      <input
                        id="hsn"
                        type="text"
                        inputMode="numeric"
                        value={hsnCode}
                        maxLength={8}
                        placeholder="Enter 8 digit HSN Code"
                        onChange={(e) => {
                          setHsnCode(e.target.value.replace(/\D/g, "").slice(0, 8));
                          setHsnError("");
                        }}
                      />
                      {hsnError && <span className="pdx-error-message">{hsnError}</span>}
                    </div>

                    <div className="pdx-form-group">
                      <label htmlFor="taxClass">GST Tax Class *</label>
                      <select
                        id="taxClass"
                        value={taxClass}
                        onChange={(e) => {
                          setTaxClass(e.target.value);
                          setTaxClassError("");
                        }}
                      >
                        <option value="">Select Tax Class</option>
                        {taxClasses.map((tax) => (
                          <option key={tax.id} value={String(tax.id)}>
                            {tax.name} ({tax.percentage ?? tax.rate}%)
                          </option>
                        ))}
                      </select>
                      {taxClassError && <span className="pdx-error-message">{taxClassError}</span>}
                    </div>
                  </>
                )}
              </div>

              {!modalIsApprove && (
                <div className="pdx-reason-field">
                  <label htmlFor="reason">
                    Reason <span>*</span>
                  </label>
                  <textarea
                    id="reason"
                    className={`pdx-reason-box pdx-${modalTone}-reason-box`}
                    value={reason}
                    autoFocus
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={`Enter reason for ${modalTone === "reject" ? "rejection" : "suspension"}...`}
                  />
                </div>
              )}

              <div className={`pdx-info-box ${modalTone === "approve" ? "" : `pdx-${modalTone}-info-box`}`}>
                <span className={`pdx-infos-icon ${modalTone === "approve" ? "" : `pdx-${modalTone}-infos-icon`}`}>
                  {modalTone === "reject" ? "✕" : modalTone === "suspend" ? "⏸" : "ℹ"}
                </span>
                <span>
                  {modalIsApprove
                    ? "HSN Code and Tax Class are required before approving this variant."
                    : modalTone === "reject"
                    ? "The variant will be rejected and hidden from the catalog."
                    : "The variant will temporarily lose availability on the platform."}
                </span>
              </div>

              <div className="pdx-confirm-buttons">
                <button type="button" className="pdx-cancels-btn" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  className={`pdx-approve-btn ${
                    modalTone === "reject"
                      ? "pdx-rejects-btn"
                      : modalTone === "suspend"
                      ? "pdx-suspend-btn"
                      : !approveReady
                      ? "pdx-approve-btn-disabled"
                      : ""
                  }`}
                  onClick={submitModal}
                >
                  {submitting
                    ? "Please wait..."
                    : modalIsApprove
                    ? "Approve"
                    : modalTone === "reject"
                    ? "Reject"
                    : "Suspend"}
                </button>
              </div>
            </div>
          </div>
        )}

        <ToastContainer position="top-center" autoClose={2000} />
      </div>
    </>
  );
}

export default ProductDetail;
