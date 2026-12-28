
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaChartLine,
  FaCalendarAlt,
  FaEdit,
  FaSearch,
  FaTimes,
  FaCopy,
  FaFileExcel,
} from "react-icons/fa";
import { FiTrash2, FiUpload, FiEye } from "react-icons/fi";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "../../../Base";
import { BiPlus } from "react-icons/bi";
import ExcelJS from "exceljs";

const Category = () => {
  const navigate = useNavigate();

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [Loading, setLoading] = useState(true);
  const [Error, setError] = useState(null);
  const [Data, setData] = useState([]);
  const [FilteredData, setFilteredData] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [categoryName, setCategoryName] = useState("");
  const [redirectUrl, setRedirectUrl] = useState("");
  const [CategoryCode, setCategoryCode] = useState("");
  const [categoryImage, setCategoryImage] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [Sequence, setSequence] = useState("");
  const [EditSequence, setEditSequence] = useState("");
  const [isProductSale, setIsProductSale] = useState(false);

  // RELATED DRAWER
  const [showRelatedDrawer, setShowRelatedDrawer] = useState(false);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [relatedData, setRelatedData] = useState(null);

  const [selectedRelatedServiceCategory, setSelectedRelatedServiceCategory] =
    useState(null);

  const [selectedRelatedProductCategory, setSelectedRelatedProductCategory] =
    useState(null);

  const [selectedRelatedSubcategory, setSelectedRelatedSubcategory] =
    useState(null);

  // DELETE
  const [deleteModal, setDeleteModal] = useState(false);
  const [categoryId, setCategoryId] = useState(null);

  // EDIT
  const [existingImage, setExistingImage] = useState("");
  const [editModal, setEditModal] = useState(false);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryImage, setEditCategoryImage] = useState(null);
  const [editCategoryId, setEditCategoryId] = useState(null);
  const [editCategoryCode, setEditCategoryCode] = useState("");

  // VALIDATION
  const [errors, setErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});

  // OTHER
  const [previewImage, setPreviewImage] = useState("");
  const [statusModal, setStatusModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const hasFetched = useRef(false);
  const addFileRef = useRef(null);
  const editFileRef = useRef(null);

  const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

  const redirectScreenOptions = [
    { label: "Prakriti", value: "PrakritiProfile" },
    { label: "Medicine", value: "MedicineScreen" },
    { label: "Diet", value: "DietScreen" },
    { label: "Products", value: "ProductsScreen" },
    { label: "Yoga", value: "YogaScreen" },
    { label: "Doctor", value: "ConsultScreen" },
    { label: "Packages", value: "PackagesScreen" },
  ];

  // --------------------------------------------------
  // CATEGORY LIST AND FILTERS
  // --------------------------------------------------

  const calculateStats = (data) => {
    const total = data.length;
    const active = data.filter((item) => item.is_active === true).length;
    const inactive = data.filter((item) => item.is_active === false).length;

    setStats({ total, active, inactive });
  };

  const filterData = (data, search, status) => {
    let filtered = [...data];

    if (search.trim()) {
      const term = search.toLowerCase().trim();

      filtered = filtered.filter(
        (item) =>
          item.name?.toLowerCase().includes(term) ||
          item.code?.toLowerCase().includes(term)
      );
    }

    if (status === "active") {
      filtered = filtered.filter((item) => item.is_active === true);
    } else if (status === "inactive") {
      filtered = filtered.filter((item) => item.is_active === false);
    }

    return filtered;
  };

  const getCategoryList = async () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/service-category/`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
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

      const result = await response.json();

      if (response.ok && result.success) {
        const categories = result.data || [];

        setData(categories);
        calculateStats(categories);
        setFilteredData(filterData(categories, searchTerm, statusFilter));
      } else {
        toast.error(result.message || "Failed to get categories");
        setError(result.message || "Failed to fetch categories");
      }
    } catch (error) {
      console.error("Category Fetch Error:", error);
      setError("Something went wrong while fetching data.");
      toast.error("Failed to fetch category data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasFetched.current) return;

    hasFetched.current = true;
    getCategoryList();
  }, []);

  useEffect(() => {
    setFilteredData(filterData(Data, searchTerm, statusFilter));
  }, [Data, searchTerm, statusFilter]);

  // --------------------------------------------------
  // IMAGE VALIDATION AND UPLOAD
  // --------------------------------------------------

  const validateImageSize = (file) => {
    if (!file) return true;

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Image size must be 5 MB or less.");
      return false;
    }

    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      toast.error("Only PNG, JPG and JPEG images are allowed.");
      return false;
    }

    return true;
  };

  const uploadImage = async (file) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return null;
    }

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("dir", "health_issues");

      const response = await fetch(`${BASE_URL}/user/upload/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return null;
      }

      const result = await response.json();

      if (!response.ok || result.success === false) {
        toast.error(result.message || "Image upload failed.");
        return null;
      }

      return result?.data?.url || null;
    } catch (error) {
      console.error("Upload Error:", error);
      toast.error("Image upload failed");
      return null;
    }
  };

  // --------------------------------------------------
  // ADD CATEGORY
  // --------------------------------------------------

  const resetAddForm = () => {
    setCategoryName("");
    setCategoryCode("");
    setCategoryImage(null);
    setSequence("");
    setRedirectUrl("");
    setIsActive(false);
    setIsProductSale(false);
    setErrors({});

    if (addFileRef.current) {
      addFileRef.current.value = "";
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    const newErrors = {};
    const code = CategoryCode.trim().toUpperCase();
    const sequenceValue = String(Sequence ?? "").trim();

    if (!categoryName.trim()) {
      newErrors.categoryName = "Category name is required";
    }

    if (!redirectUrl) {
      newErrors.redirectUrl = "Please select a redirect screen";
    }

    if (
      !sequenceValue ||
      !Number.isInteger(Number(sequenceValue)) ||
      Number(sequenceValue) <= 0
    ) {
      newErrors.Sequence = "Please enter a valid integer for sequence";
    }

    if (!code) {
      newErrors.CategoryCode = "Category Code is required";
    } else if (code.length !== 5) {
      newErrors.CategoryCode = "Code must be exactly 5 characters";
    } else if (!/^[A-Z]+$/.test(code)) {
      newErrors.CategoryCode = "Only uppercase letters are allowed";
    }

    if (!categoryImage) {
      newErrors.categoryImage = "Category image is required";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setSubmitLoading(true);

      const imageUrl = await uploadImage(categoryImage);

      if (!imageUrl) return;

      const payload = {
        name: categoryName.trim(),
        image_url: imageUrl,
        is_active: isActive,
        code,
        redirect_url: redirectUrl,
        sequence: Number(sequenceValue),
        is_product_sale: Boolean(isProductSale),
      };

      const response = await fetch(
        `${BASE_URL}/user/admin/service-category/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (response.ok && result.success !== false) {
        toast.success("Category added successfully");
        setShowModal(false);
        resetAddForm();
        getCategoryList();
      } else if (result.errors) {
        Object.entries(result.errors).forEach(([key, value]) => {
          const message = Array.isArray(value)
            ? value.join(", ")
            : String(value);
          toast.error(`${key}: ${message}`);
        });
      } else {
        toast.error(result.message || "Failed to add category");
      }
    } catch (error) {
      console.error("Add Category Error:", error);
      toast.error("Something went wrong");
    } finally {
      setSubmitLoading(false);
    }
  };

  // --------------------------------------------------
  // EDIT CATEGORY
  // --------------------------------------------------

  const resetEditForm = () => {
    setEditCategoryName("");
    setEditCategoryCode("");
    setEditCategoryImage(null);
    setExistingImage("");
    setEditCategoryId(null);
    setEditErrors({});
    setEditSequence("");
    setRedirectUrl("");
    setIsActive(false);
    setIsProductSale(false);

    if (editFileRef.current) {
      editFileRef.current.value = "";
    }
  };

  const openEditModal = (item) => {
    setEditCategoryId(item.id);
    setEditCategoryName(item.name || "");
    setEditCategoryCode(item.code || "");
    setExistingImage(item.image_url || "");
    setIsActive(item.is_active === true);
    setEditSequence(String(item.sequence ?? ""));
    setRedirectUrl(item.redirect_url || "");

    setIsProductSale(
      item.is_product_sale === true ||
      item.is_product_sale === "true" ||
      item.is_product_sale === 1
    );

    setEditErrors({});
    setEditCategoryImage(null);
    setEditModal(true);
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    const newErrors = {};
    const sequenceValue = String(EditSequence ?? "").trim();

    if (!editCategoryName.trim()) {
      newErrors.categoryName = "Category name is required";
    }

    if (!redirectUrl) {
      newErrors.redirectUrl = "Please select a redirect screen";
    }

    if (
      !sequenceValue ||
      !Number.isInteger(Number(sequenceValue)) ||
      Number(sequenceValue) <= 0
    ) {
      newErrors.EditSequence = "Please enter a valid integer for sequence";
    }

    if (!editCategoryImage && !existingImage) {
      newErrors.categoryImage = "Category image is required";
    }

    setEditErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setSubmitLoading(true);

      let imageUrl = existingImage;

      if (editCategoryImage) {
        imageUrl = await uploadImage(editCategoryImage);
        if (!imageUrl) return;
      }

      const payload = {
        name: editCategoryName.trim(),
        image_url: imageUrl,
        is_active: isActive,
        redirect_url: redirectUrl,
        sequence: Number(sequenceValue),
        is_product_sale: Boolean(isProductSale),
      };

      const response = await fetch(
        `${BASE_URL}/user/admin/service-category/?id=${editCategoryId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (response.ok && result.success !== false) {
        toast.success("Category updated successfully");
        setEditModal(false);
        resetEditForm();
        getCategoryList();
      } else if (result.errors) {
        Object.entries(result.errors).forEach(([key, value]) => {
          const message = Array.isArray(value)
            ? value.join(", ")
            : String(value);
          toast.error(`${key}: ${message}`);
        });
      } else {
        toast.error(result.message || "Failed to update category");
      }
    } catch (error) {
      console.error("Update Category Error:", error);
      toast.error("Something went wrong");
    } finally {
      setSubmitLoading(false);
    }
  };

  // --------------------------------------------------
  // DELETE CATEGORY
  // --------------------------------------------------

  const handleDelete = async (id) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/service-category/?id=${id}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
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

      const result = await response.json();

      if (!response.ok || result.success === false) {
        toast.error(result.message || "Failed to delete category");
        return;
      }

      toast.success("Category deleted successfully");
      setDeleteModal(false);
      setCategoryId(null);
      getCategoryList();
    } catch (error) {
      console.error("Delete Error:", error);
      toast.error("Something went wrong while deleting category");
    }
  };

  // --------------------------------------------------
  // STATUS UPDATE
  // --------------------------------------------------

  const updateCategoryStatus = async (id, currentStatus) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/service-category/?id=${id}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({
            is_active: !currentStatus,
          }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (response.ok && result.success !== false) {
        toast.success(
          !currentStatus
            ? "Category Activated Successfully"
            : "Category Deactivated Successfully"
        );
        getCategoryList();
      } else {
        toast.error(result.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Status Update Error:", error);
      toast.error("Failed to update status");
    }
  };

  // --------------------------------------------------
  // RELATED CATEGORY API
  // --------------------------------------------------

  const fetchRelatedCategories = async (serviceCategoryId) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      setRelatedLoading(true);
      setRelatedData(null);

      const response = await fetch(
        `${BASE_URL}/user/admin/category-related/?service_category_id=${serviceCategoryId}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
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

      const result = await response.json();

      if (!response.ok || result.success === false) {
        toast.error(result.message || "Failed to fetch related categories");
        return;
      }

      setRelatedData(result.data);
    } catch (error) {
      console.error("Related Category API Error:", error);
      toast.error("Something went wrong while fetching related details");
    } finally {
      setRelatedLoading(false);
    }
  };

  const handleOpenRelatedDrawer = (category) => {
    setSelectedRelatedServiceCategory(category);
    setSelectedRelatedProductCategory(null);
    setSelectedRelatedSubcategory(null);
    setRelatedData(null);
    setShowRelatedDrawer(true);

    fetchRelatedCategories(category.id);
  };

  const closeRelatedDrawer = () => {
    setShowRelatedDrawer(false);
    setSelectedRelatedProductCategory(null);
    setSelectedRelatedSubcategory(null);
  };

  // --------------------------------------------------
  // RELATED CATEGORY NAVIGATION
  // --------------------------------------------------

  const handleRelatedProductCategorySelect = (category) => {
    if (!category?.id) {
      toast.error("Product Category ID not found");
      return;
    }

    navigate("/main/productcategory", {
      state: {
        categoryId: category.id,
        categoryName: category.name,
        serviceCategoryId: selectedRelatedServiceCategory?.id,
      },
    });

    closeRelatedDrawer();
  };

  const handleRelatedSubcategorySelect = (subcategory) => {
    if (!subcategory?.id) {
      toast.error("Subcategory ID not found");
      return;
    }

    navigate("/main/subcategory", {
      state: {
        subcategoryId: subcategory.id,
        subcategoryName: subcategory.name,
        productCategoryId: subcategory.product_category_id,
        serviceCategoryId: selectedRelatedServiceCategory?.id,
      },
    });

    closeRelatedDrawer();
  };

  // BRAND NAVIGATION
  const handleRelatedBrandSelect = (brand) => {
    if (!brand?.id) {
      toast.error("Brand ID not found");
      return;
    }

    navigate(`/product/brandname`, {
      state: {
        brandId: brand.id,
        brandName: brand.name,
        serviceCategoryId: selectedRelatedServiceCategory?.id,
      },
    });

    closeRelatedDrawer();
  };

  // PRODUCT NAVIGATION
  const handleRelatedProductSelect = (product) => {
    if (!product?.id) {
      toast.error("Product ID not found");
      return;
    }

    navigate(`/Productdetail/${product.id}`, {
      state: {
        productId: product.id,
        serviceCategoryId: selectedRelatedServiceCategory?.id,
      },
    });

    closeRelatedDrawer();
  };

  // --------------------------------------------------
  // RELATED DATA AND FILTERING
  // --------------------------------------------------

  const related = relatedData?.related || {};

  const relatedProductCategories = related.product_categories || [];
  const relatedSubcategories = related.product_subcategories || [];
  const relatedBrands = related.brands || [];
  const relatedProducts = related.products || [];

  const filteredRelatedSubcategories = selectedRelatedProductCategory
    ? relatedSubcategories.filter(
        (sub) =>
          String(sub.product_category_id) ===
          String(selectedRelatedProductCategory.id)
      )
    : relatedSubcategories;

  const filteredRelatedProducts = relatedProducts.filter((product) => {
    const matchesCategory =
      !selectedRelatedProductCategory ||
      String(product.product_category_id) ===
        String(selectedRelatedProductCategory.id);

    const matchesSubcategory =
      !selectedRelatedSubcategory ||
      String(product.product_subcategory_id) ===
        String(selectedRelatedSubcategory.id);

    return matchesCategory && matchesSubcategory;
  });

  // --------------------------------------------------
  // EXCEL EXPORT
  // --------------------------------------------------

  const exportToExcel = async () => {
    if (!FilteredData?.length) {
      toast.error("No category data available to export");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Categories");

      worksheet.columns = [
        { header: "#", key: "index", width: 8 },
        { header: "Service Category Name", key: "name", width: 30 },
        { header: "Service Category ID", key: "id", width: 40 },
        { header: "Category Code", key: "code", width: 20 },
        { header: "Image Link", key: "image", width: 50 },
        { header: "Status", key: "status", width: 15 },
        { header: "Created At", key: "created_at", width: 20 },
      ];

      FilteredData.forEach((item, index) => {
        const row = worksheet.addRow({
          index: index + 1,
          name: item.name || "N/A",
          id: item.id || "N/A",
          code: item.code || "N/A",
          image: item.image_url || "N/A",
          status: item.is_active ? "Active" : "Inactive",
          created_at: item.created_at
            ? new Date(item.created_at).toLocaleDateString()
            : "N/A",
        });

        if (item.image_url) {
          const imageCell = row.getCell("image");

          imageCell.value = {
            text: "View Image",
            hyperlink: item.image_url,
          };

          imageCell.font = {
            color: { argb: "0563C1" },
            underline: true,
          };
        }
      });

      worksheet.getRow(1).font = {
        bold: true,
        color: { argb: "FFFFFF" },
      };

      worksheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "0D614E" },
      };

      worksheet.getRow(1).alignment = {
        vertical: "middle",
        horizontal: "center",
      };

      worksheet.eachRow((row) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: "thin", color: { argb: "D1D5DB" } },
            left: { style: "thin", color: { argb: "D1D5DB" } },
            bottom: { style: "thin", color: { argb: "D1D5DB" } },
            right: { style: "thin", color: { argb: "D1D5DB" } },
          };

          cell.alignment = { vertical: "middle" };
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `Service_Categories_${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Excel exported successfully!");
    } catch (error) {
      console.error("Excel Export Error:", error);
      toast.error("Failed to export Excel");
    }
  };

  // --------------------------------------------------
  // REUSABLE IMAGE PREVIEW
  // --------------------------------------------------

  const getImagePreview = (file) => {
    return file ? URL.createObjectURL(file) : "";
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      <div className="page-header">
        <h1>Service Category Management</h1>
        <p className="page-paragraph">
          Manage categories and their details
        </p>
      </div>

      {/* STATS */}
      <div className="stats2-grid">
        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div
            className="stat2-icon"
            style={{ background: "#0D614E20", color: "#0D614E" }}
          >
            <FaUsers size={16} />
          </div>
          <div className="stat2-info">
            <h3>Total Categories</h3>
            <div className="stat2-value">{stats.total}</div>
          </div>
        </div>

        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div
            className="stat2-icon"
            style={{ background: "#0D614E20", color: "#0D614E" }}
          >
            <FaChartLine size={16} />
          </div>
          <div className="stat2-info">
            <h3>Active</h3>
            <div className="stat2-value">{stats.active}</div>
          </div>
        </div>

        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div
            className="stat2-icon"
            style={{ background: "#0D614E20", color: "#0D614E" }}
          >
            <FaCalendarAlt size={16} />
          </div>
          <div className="stat2-info">
            <h3>Inactive</h3>
            <div className="stat2-value">{stats.inactive}</div>
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="filter-category">
        <div className="filter-controls">
          <div className="search-wrapper">
            <FaSearch className="search-icon" />

            <input
              type="text"
              placeholder="Search by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />

            {searchTerm && (
              <button
                className="clear-search"
                onClick={() => setSearchTerm("")}
              >
                <FaTimes />
              </button>
            )}
          </div>

          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {(searchTerm || statusFilter !== "all") && (
            <button
              className="clear-filters-btn"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
              }}
            >
              <FiTrash2 />
            </button>
          )}
        </div>

        <div className="category-action-buttons">
          <button
            className="add-customer-btn"
            onClick={exportToExcel}
            disabled={!FilteredData?.length}
          >
            <FaFileExcel />
            Export Excel
          </button>

          <button
            className="add-customer-btn"
            onClick={() => {
              resetAddForm();
              setShowModal(true);
            }}
          >
            <BiPlus />
            Add Category
          </button>
        </div>
      </div>

      {/* CATEGORY TABLE */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Category Name</th>
              <th>Code</th>
              <th>Image</th>
              <th>Sequence</th>
              <th>Status</th>
              <th>Created At</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {Loading ? (
              Array(3)
                .fill(0)
                .map((_, i) => (
                  <tr key={i}>
                    <td colSpan="8">
                      <div className="skeleton-row"></div>
                    </td>
                  </tr>
                ))
            ) : Error ? (
              <tr>
                <td colSpan="8" style={{ color: "#dc2626" }}>
                  {Error}
                </td>
              </tr>
            ) : FilteredData.length > 0 ? (
              FilteredData.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>

                  <td>
                    <strong
                      className="service-category-related-click"
                      onClick={() => handleOpenRelatedDrawer(item)}
                      title="View Related Categories"
                      style={{ cursor: "pointer" }}
                    >
                      {item.name || "N/A"}
                    </strong>

                    {item.id && (
                      <div className="category-id-wrapper">
                        <span className="category-id-text">
                          {item.id}
                        </span>

                        <button
                          type="button"
                          className="copy-id-btn"
                          onClick={() => {
                            navigator.clipboard.writeText(item.id);
                            toast.success("Category ID copied!");
                          }}
                          title="Copy Category ID"
                        >
                          <FaCopy size={12} />
                        </button>
                      </div>
                    )}
                  </td>

                  <td>
                    <span className="category-code-badge">
                      {item.code || "N/A"}
                    </span>
                  </td>

                  <td>
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        width="34"
                        height="34"
                        style={{
                          objectFit: "cover",
                          borderRadius: "8px",
                          cursor: "pointer",
                          border: "1px solid #e5e7eb",
                        }}
                        onClick={() => setPreviewImage(item.image_url)}
                      />
                    ) : (
                      <span style={{ color: "#9ca3af", fontSize: "13px" }}>
                        No Image
                      </span>
                    )}
                  </td>

                  <td>{item.sequence ?? "-"}</td>

                  <td>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={item.is_active === true}
                        onChange={() => {
                          setSelectedCategory(item);
                          setStatusModal(true);
                        }}
                      />
                      <span className="slider round"></span>
                    </label>
                  </td>

                  <td style={{ color: "#6b7280", fontSize: "14px" }}>
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString()
                      : "N/A"}
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="action-btn edit"
                        title="Edit"
                        onClick={() => openEditModal(item)}
                      >
                        <FaEdit />
                      </button>

                      <button
                        className="action-btn delete"
                        title="Delete"
                        onClick={() => {
                          setCategoryId(item.id);
                          setDeleteModal(true);
                        }}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8">
                  <div className="empty-filter-state">
                    <div className="empty-filter-icon">📂</div>
                    <h3>
                      {searchTerm || statusFilter !== "all"
                        ? "No Categories Found"
                        : "No Categories Available"}
                    </h3>

                    {!searchTerm && statusFilter === "all" && (
                      <p>
                        Create your first category to get started. Click on
                        Add Category.
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ADD CATEGORY MODAL */}
      {showModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => {
            setShowModal(false);
            resetAddForm();
          }}
        >
          <div className="prakriti-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prakriti-modal-header">
              <h2>Add Category</h2>

              <button
                className="modal-close-btn"
                onClick={() => {
                  setShowModal(false);
                  resetAddForm();
                }}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="prakriti-form">
              <div className="form-group">
                <label>
                  Category Name <span className="required">*</span>
                </label>

                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => {
                    setCategoryName(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      categoryName: "",
                    }));
                  }}
                  placeholder="Enter category name"
                  className={errors.categoryName ? "error-input" : ""}
                />

                {errors.categoryName && (
                  <p className="error-text">{errors.categoryName}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Redirect Screen <span className="required">*</span>
                </label>

                <select
                  value={redirectUrl}
                  className={errors.redirectUrl ? "error-input" : ""}
                  onChange={(e) => {
                    setRedirectUrl(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      redirectUrl: "",
                    }));
                  }}
                >
                  <option value="">Select Redirect Screen</option>

                  {redirectScreenOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                {errors.redirectUrl && (
                  <p className="error-text">{errors.redirectUrl}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Category Code <span className="required">*</span>
                </label>

                <input
                  type="text"
                  value={CategoryCode}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();

                    if (/[^A-Z]/.test(value)) {
                      toast.error(
                        "Category code should contain only letters (A-Z)"
                      );
                      return;
                    }

                    setCategoryCode(value.slice(0, 5));

                    setErrors((prev) => ({
                      ...prev,
                      CategoryCode: "",
                    }));
                  }}
                  maxLength={5}
                  placeholder="Enter 5-letter code"
                  className={errors.CategoryCode ? "error-input" : ""}
                />

                {errors.CategoryCode && (
                  <p className="error-text">{errors.CategoryCode}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Sequence <span className="required">*</span>
                </label>

                <input
                  type="number"
                  value={Sequence}
                  onChange={(e) => {
                    setSequence(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      Sequence: "",
                    }));
                  }}
                  placeholder="Enter sequence"
                  className={errors.Sequence ? "error-input" : ""}
                />

                {errors.Sequence && (
                  <p className="error-text">{errors.Sequence}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Category Image <span className="required">*</span>
                </label>

                <div className="upload-box1">
                  <input
                    ref={addFileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    id="categoryUpload"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      if (!validateImageSize(file)) {
                        e.target.value = "";
                        setCategoryImage(null);
                        return;
                      }

                      setCategoryImage(file);

                      setErrors((prev) => ({
                        ...prev,
                        categoryImage: "",
                      }));
                    }}
                  />

                  {categoryImage ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={getImagePreview(categoryImage)}
                          alt="preview"
                          className="banner-preview-image"
                        />
                      </div>

                      <div className="banner-preview-actions">
                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() =>
                            window.open(
                              getImagePreview(categoryImage),
                              "_blank"
                            )
                          }
                        >
                          <FiEye />
                        </button>

                        <button
                          type="button"
                          className="delete-btn-preview"
                          onClick={() => {
                            setCategoryImage(null);
                            if (addFileRef.current) {
                              addFileRef.current.value = "";
                            }
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label htmlFor="categoryUpload" className="upload-label">
                      <div className="upload-content">
                        <span className="upload-icon">⬆</span>
                        <p>Click to upload category image</p>
                        <span className="upload-hint">PNG, JPG, JPEG</span>
                      </div>
                    </label>
                  )}
                </div>

                {errors.categoryImage && (
                  <p className="error-text">{errors.categoryImage}</p>
                )}
              </div>

              <div className="form-group">
                <label>Status</label>
                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active</span>
                </div>
              </div>

              <div className="form-group">
                <label>Product Sale</label>
                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isProductSale}
                    onChange={(e) => setIsProductSale(e.target.checked)}
                  />
                  <span>Product Sale</span>
                </div>

                <small style={{ color: "#6b7280", fontSize: "13px" }}>
                  Enable this option if products can be sold under this
                  service category.
                </small>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    resetAddForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={submitLoading}
                >
                  {submitLoading ? "Adding..." : "Add Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY MODAL */}
      {editModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => {
            setEditModal(false);
            resetEditForm();
          }}
        >
          <div className="prakriti-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prakriti-modal-header">
              <h2>Edit Category</h2>

              <button
                className="modal-close-btn"
                onClick={() => {
                  setEditModal(false);
                  resetEditForm();
                }}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleUpdateCategory} className="prakriti-form">
              <div className="form-group">
                <label>
                  Category Name <span className="required">*</span>
                </label>

                <input
                  type="text"
                  value={editCategoryName}
                  onChange={(e) => {
                    setEditCategoryName(e.target.value);
                    setEditErrors((prev) => ({
                      ...prev,
                      categoryName: "",
                    }));
                  }}
                  className={editErrors.categoryName ? "error-input" : ""}
                  placeholder="Enter category name"
                />

                {editErrors.categoryName && (
                  <p className="error-text">{editErrors.categoryName}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Redirect Screen <span className="required">*</span>
                </label>

                <select
                  value={redirectUrl}
                  className={editErrors.redirectUrl ? "error-input" : ""}
                  onChange={(e) => {
                    setRedirectUrl(e.target.value);
                    setEditErrors((prev) => ({
                      ...prev,
                      redirectUrl: "",
                    }));
                  }}
                >
                  <option value="">Select Redirect Screen</option>

                  {redirectScreenOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                {editErrors.redirectUrl && (
                  <p className="error-text">{editErrors.redirectUrl}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Sequence <span className="required">*</span>
                </label>

                <input
                  type="number"
                  value={EditSequence}
                  onChange={(e) => {
                    setEditSequence(e.target.value);
                    setEditErrors((prev) => ({
                      ...prev,
                      EditSequence: "",
                    }));
                  }}
                  placeholder="Enter sequence"
                  className={editErrors.EditSequence ? "error-input" : ""}
                />

                {editErrors.EditSequence && (
                  <p className="error-text">{editErrors.EditSequence}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Category Image <span className="required">*</span>
                </label>

                <div className="upload-box1">
                  <input
                    ref={editFileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    id="editCategoryUpload"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      if (!validateImageSize(file)) {
                        e.target.value = "";
                        setEditCategoryImage(null);
                        return;
                      }

                      setEditCategoryImage(file);

                      setEditErrors((prev) => ({
                        ...prev,
                        categoryImage: "",
                      }));
                    }}
                  />

                  {editCategoryImage || existingImage ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={
                            editCategoryImage
                              ? getImagePreview(editCategoryImage)
                              : existingImage
                          }
                          alt="preview"
                          className="banner-preview-image"
                        />
                      </div>

                      <div className="banner-preview-actions">
                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() =>
                            window.open(
                              editCategoryImage
                                ? getImagePreview(editCategoryImage)
                                : existingImage,
                              "_blank"
                            )
                          }
                        >
                          <FiEye />
                        </button>

                        <label
                          htmlFor="editCategoryUpload"
                          className="preview-btn"
                          style={{ cursor: "pointer" }}
                        >
                          <FiUpload />
                        </label>

                        <button
                          type="button"
                          className="delete-btn-preview"
                          onClick={() => {
                            setEditCategoryImage(null);
                            setExistingImage("");

                            if (editFileRef.current) {
                              editFileRef.current.value = "";
                            }
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="editCategoryUpload"
                      className="upload-label"
                    >
                      <div className="upload-content">
                        <span className="upload-icon">⬆</span>
                        <p>Click to upload category image</p>
                      </div>
                    </label>
                  )}
                </div>

                {editErrors.categoryImage && (
                  <p className="error-text">{editErrors.categoryImage}</p>
                )}
              </div>

              <div className="form-group">
                <label>Status</label>
                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active</span>
                </div>
              </div>

              <div className="form-group">
                <label>Product Sale</label>
                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isProductSale}
                    onChange={(e) => setIsProductSale(e.target.checked)}
                  />
                  <span>Product Sale</span>
                </div>

                <small style={{ color: "#6b7280", fontSize: "13px" }}>
                  Enable this option if products can be sold under this
                  service category.
                </small>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setEditModal(false);
                    resetEditForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={submitLoading}
                >
                  {submitLoading ? "Updating..." : "Update Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModal && (
        <div className="modal" onClick={() => setDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Are you sure you want to delete this Category?</h3>

            <div className="form-buttons">
              <button
                className="otp-btn verify-btn"
                onClick={() => handleDelete(categoryId)}
              >
                Yes
              </button>

              <button onClick={() => setDeleteModal(false)}>
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE PREVIEW */}
      {previewImage && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => setPreviewImage("")}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Image Preview</h2>

              <button
                className="modal-close-btn"
                onClick={() => setPreviewImage("")}
              >
                <FaTimes />
              </button>
            </div>

            <div style={{ textAlign: "center", padding: "20px" }}>
              <img
                src={previewImage}
                alt="Preview"
                style={{
                  display: "block",
                  maxWidth: "100%",
                  maxHeight: "80vh",
                  width: "auto",
                  height: "auto",
                  margin: "0 auto",
                  objectFit: "contain",
                  borderRadius: "10px",
                }}
              />
            </div>

            <div className="modal-footer">
              <button
                className="cancel-btn"
                onClick={() => setPreviewImage("")}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION MODAL */}
      {statusModal && selectedCategory && (
        <div
          className="activeModal-overlay"
          onClick={() => {
            setStatusModal(false);
            setSelectedCategory(null);
          }}
        >
          <div className="activeModal" onClick={(e) => e.stopPropagation()}>
            <button
              className="activeModal-close"
              onClick={() => {
                setStatusModal(false);
                setSelectedCategory(null);
              }}
            >
              ×
            </button>

            <div className="activeModal-icon">⚠️</div>

            <h2 className="activeModal-title">
              Confirm Status Change
            </h2>

            <p className="activeModal-text">
              Are you sure you want to
              <span
                className={
                  selectedCategory.is_active
                    ? "inactive-text"
                    : "active-text"
                }
              >
                {selectedCategory.is_active ? " Inactive " : " Active "}
              </span>
              this category?
            </p>

            <div className="activeModal-card">
              <h4>{selectedCategory.name}</h4>
            </div>

            <div className="activeModal-footer">
              <button
                className="activeModal-cancel"
                onClick={() => {
                  setStatusModal(false);
                  setSelectedCategory(null);
                }}
              >
                Cancel
              </button>

              <button
                className={`activeModal-confirm ${
                  selectedCategory.is_active
                    ? "deactivate-btn"
                    : "activate-btn"
                }`}
                onClick={() => {
                  updateCategoryStatus(
                    selectedCategory.id,
                    selectedCategory.is_active
                  );

                  setStatusModal(false);
                  setSelectedCategory(null);
                }}
              >
                Yes, {selectedCategory.is_active ? "Inactive" : "Active"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------
          RELATED CATEGORY DRAWER
      ------------------------------------------------ */}

      {showRelatedDrawer && (
        <div
          className="related-drawer-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeRelatedDrawer();
            }
          }}
        >
          <div className="related-drawer">

            {/* HEADER */}
            <div className="related-drawer-header">
              <div>
                <h2>Related Category Details</h2>
                <p>Explore all categories connected to this service.</p>
              </div>

              <button
                type="button"
                className="related-drawer-close"
                onClick={closeRelatedDrawer}
                aria-label="Close drawer"
              >
                <FaTimes />
              </button>
            </div>

            {/* CONTENT */}
            {relatedLoading ? (
              <div className="related-drawer-loading">
                Loading related details...
              </div>
            ) : relatedData ? (
              <div className="related-drawer-body">

                {/* SERVICE CATEGORY */}
                {relatedData.selection?.service_category && (
                  <div className="related-service-card">
                    <div className="related-service-image">
                      {relatedData.selection.service_category.image_url ? (
                        <img
                          src={
                            relatedData.selection.service_category.image_url
                          }
                          alt="Service Category"
                        />
                      ) : (
                        <span>📁</span>
                      )}
                    </div>

                    <div>
                      <span className="related-small-label">
                        SERVICE CATEGORY
                      </span>

                      <h3>
                        {relatedData.selection.service_category.name || "N/A"}
                      </h3>

                      <span className="related-code">
                        {relatedData.selection.service_category.code || "N/A"}
                      </span>
                    </div>
                  </div>
                )}

                {/* PRODUCT CATEGORY */}
                {relatedProductCategories.length > 0 && (
                  <div className="related-section">
                    <div className="related-section-heading">
                      <h3>Product Categories</h3>
                      <span>{relatedProductCategories.length}</span>
                    </div>

                    <div className="related-list">
                      {relatedProductCategories.map((category) => (
                        <div
                          key={category.id}
                          role="button"
                          tabIndex={0}
                          className="related-list-item"
                          onClick={() =>
                            handleRelatedProductCategorySelect(category)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleRelatedProductCategorySelect(category);
                            }
                          }}
                        >
                          <div className="related-list-image">
                            {category.image_url ? (
                              <img
                                src={category.image_url}
                                alt={category.name}
                              />
                            ) : (
                              "📁"
                            )}
                          </div>

                          <div className="related-list-info">
                            <strong>{category.name || "N/A"}</strong>
                            <span>{category.code || "N/A"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SUBCATEGORIES */}
                {filteredRelatedSubcategories.length > 0 && (
                  <div className="related-section">
                    <div className="related-section-heading">
                      <h3>Subcategories</h3>
                      <span>{filteredRelatedSubcategories.length}</span>
                    </div>

                    <div className="related-list">
                      {filteredRelatedSubcategories.map((subcategory) => (
                        <div
                          key={subcategory.id}
                          role="button"
                          tabIndex={0}
                          className="related-list-item"
                          onClick={() =>
                            handleRelatedSubcategorySelect(subcategory)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleRelatedSubcategorySelect(subcategory);
                            }
                          }}
                        >
                          <div className="related-list-image">
                            {subcategory.image_url ? (
                              <img
                                src={subcategory.image_url}
                                alt={subcategory.name}
                              />
                            ) : (
                              "📁"
                            )}
                          </div>

                          <div className="related-list-info">
                            <strong>{subcategory.name || "N/A"}</strong>
                            <span>{subcategory.code || "N/A"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RELATED BRANDS - CLICKABLE */}
                {relatedBrands.length > 0 && (
                  <div className="related-section">
                    <div className="related-section-heading">
                      <h3>Related Brands</h3>
                      <span>{relatedBrands.length}</span>
                    </div>

                    <div className="related-list">
                      {relatedBrands.map((brand) => (
                        <div
                          key={brand.id}
                          role="button"
                          tabIndex={0}
                          className="related-list-item"
                          title="View Brand Details"
                          onClick={() => handleRelatedBrandSelect(brand)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleRelatedBrandSelect(brand);
                            }
                          }}
                        >
                          <div className="related-list-image">
                            {brand.logo || brand.image_url ? (
                              <img
                                src={brand.logo || brand.image_url}
                                alt={brand.name || "Brand"}
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <span>🏷️</span>
                            )}
                          </div>

                          <div className="related-list-info">
                            <strong>{brand.name || "N/A"}</strong>
                            <span>
                              {brand.code || "View Brand Details"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RELATED PRODUCTS */}
                <div className="related-section">
                  <div className="related-section-heading">
                    <h3>
                      Related Products ({filteredRelatedProducts.length})
                    </h3>
                  </div>

                  <div className="related-products-list">
                    {filteredRelatedProducts.length > 0 ? (
                      filteredRelatedProducts.map((product) => (
                        <div
                          className="related-product-card"
                          key={product.id}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            handleRelatedProductSelect(product)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleRelatedProductSelect(product);
                            }
                          }}
                        >
                          {/* PRODUCT IMAGE */}
                          <div className="related-product-image">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={
                                  product.name ||
                                  product.title ||
                                  "Product"
                                }
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                  const fallback =
                                    e.currentTarget.parentElement.querySelector(
                                      ".related-product-no-image"
                                    );
                                  if (fallback) {
                                    fallback.style.display = "flex";
                                  }
                                }}
                              />
                            ) : null}

                            <div
                              className="related-product-no-image"
                              style={{
                                display: product.image_url ? "none" : "flex",
                              }}
                            >
                              📦
                            </div>
                          </div>

                          {/* PRODUCT INFORMATION */}
                          <div className="related-product-details">
                            <strong>
                              {product.name || product.title || "N/A"}
                            </strong>

                            <span>
                              Category:{" "}
                              {product.product_category_name || "N/A"}
                            </span>

                            <span>
                              Subcategory:{" "}
                              {product.product_subcategory_name || "N/A"}
                            </span>

                            <span>
                              Brand: {product.brand_name || "N/A"}
                            </span>

                            <span>
                              Status:{" "}
                              {product.is_active ? "Active" : "Inactive"}
                            </span>

                            <span className="related-product-view">
                              View Product Details →
                            </span>
                          </div>

                          {/* PRODUCT VARIANTS */}
                          <div className="related-variants">
                            <span className="related-variant-count">
                              {product.variants?.length || 0} Variants
                            </span>

                            {product.variants?.length > 0 ? (
                              product.variants.map((variant) => (
                                <div
                                  key={variant.id}
                                  className="related-variant-item"
                                >
                                  <span>
                                    {variant.title || "Untitled Variant"}
                                  </span>

                                  {variant.is_default && (
                                    <span className="related-default-badge">
                                      Default
                                    </span>
                                  )}
                                </div>
                              ))
                            ) : (
                              <span className="related-no-variants">
                                No variants
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="related-empty">
                        No related products found.
                      </p>
                    )}
                  </div>
                </div>

                {/* EMPTY STATE */}
                {!relatedProductCategories.length &&
                  !relatedSubcategories.length &&
                  !relatedBrands.length &&
                  !filteredRelatedProducts.length &&
                  !relatedData.selection?.service_category && (
                    <div className="related-empty">
                      No related information available.
                    </div>
                  )}

              </div>
            ) : (
              <div className="related-drawer-loading">
                No related details available.
              </div>
            )}
          </div>
        </div>
      )}

      <ToastContainer
        position="top-center"
        autoClose={5000}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
        style={{ zIndex: 999999 }}
      />
    </>
  );
};

export default Category;
