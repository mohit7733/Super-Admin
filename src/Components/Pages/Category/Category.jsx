import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUsers, FaChartLine, FaCalendarAlt, FaEdit, FaSearch, FaTimes, FaCopy, FaFileExcel, } from 'react-icons/fa';
import { FiTrash2, FiUpload, FiEye } from 'react-icons/fi';
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "../../../Base";
import { BiPlus } from 'react-icons/bi';
import { FiSearch, FiRefreshCw } from "react-icons/fi";
import ExcelJS from "exceljs";


const Category = () => {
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
  const [Sequence,setSequence]=useState("");
  const[EditSequence,setEditSequence]=useState("");
  const [isProductSale, setIsProductSale] = useState(false);
  const [showRelatedDrawer, setShowRelatedDrawer] = useState(false);
const [relatedLoading, setRelatedLoading] = useState(false);
const [relatedData, setRelatedData] = useState(null);

const [selectedRelatedServiceCategory, setSelectedRelatedServiceCategory] =
  useState(null);

const [selectedRelatedProductCategory, setSelectedRelatedProductCategory] =
  useState(null);

const [selectedRelatedSubcategory, setSelectedRelatedSubcategory] =
  useState(null);

  const [deleteModal, setDeleteModal] = useState(false);
  const [categoryId, setCategoryId] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [editModal, setEditModal] = useState(false);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryImage, setEditCategoryImage] = useState(null);
  const [editCategoryId, setEditCategoryId] = useState(null);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const [previewImage, setPreviewImage] = useState("");
  const [statusModal, setStatusModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editCategoryCode, setEditCategoryCode] = useState("");
  const [editErrors, setEditErrors] = useState({});
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0
  });
  const hasFetched = useRef(false);
  const addFileRef = useRef(null);
  const editFileRef = useRef(null);



  const calculateStats = (data) => {
    const total = data.length;
    const active = data.filter(item => item.is_active === true).length;
    const inactive = data.filter(item => item.is_active === false).length;
    setStats({ total, active, inactive });
  };

  const filterData = (data, search, status) => {
    let filtered = data;

    if (search.trim()) {
      const term = search.toLowerCase().trim();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(term) ||
        item.code?.toLowerCase().includes(term)
      );
    }


    if (status === "active") {
      filtered = filtered.filter(item => item.is_active === true);
    } else if (status === "inactive") {
      filtered = filtered.filter(item => item.is_active === false);
    }

    return filtered;
  };
  const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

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

      if (data.success) {
       
        setData(data.data);
        calculateStats(data.data);
        setFilteredData(filterData(data.data, searchTerm, statusFilter));
      } else {
        toast.error(data.message || "Failed to get categories");
        setError(data.message || "Failed to fetch categories");
      }

    } catch (error) {
      console.error("Category Fetch Error:", error);
      setError("Something went wrong while fetching data.");
      toast.error("Failed to fetch category data");
    } finally {
      setLoading(false);
    }
  };
  const redirectScreenOptions = [
    { label: "Prakriti", value: "PrakritiProfile" },
    { label: "Medicine", value: "MedicineScreen" },
    { label: "Diet", value: "DietScreen" },
    { label: "Products", value: "ProductsScreen" },
    { label: "Yoga", value: "YogaScreen" },
    { label: "Doctor", value: "ConsultScreen" },
    {label:"Packages",value:"PackagesScreen"},
   
  ];
  



  useEffect(() => {
    if (hasFetched.current) return;

    hasFetched.current = true;
    getCategoryList();
  }, []);

  useEffect(() => {
    setFilteredData(filterData(Data, searchTerm, statusFilter));
  }, [Data, searchTerm, statusFilter]);


  const uploadImage = async (file) => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session Expired, Please Login Again");
      navigate("/login");
      return null;
    }

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("dir", "health_issues");

      const response = await fetch(
        `${BASE_URL}/user/upload/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return null;
      }

     const data = await response.json();

if (!response.ok || data.success === false) {
  toast.error(
    data.message || "Image upload failed. Please try again."
  );
  return null;
}

return data?.data?.url || null;
  
    } catch (error) {
      console.error("Upload Error:", error);
      toast.error("Image upload failed");
      return null;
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

    let newErrors = {};
    if (!categoryName.trim()) {
      newErrors.categoryName = "Category name is required";
    }
    const code = CategoryCode.trim().toUpperCase();
    if (!redirectUrl) {
  newErrors.redirectUrl = "Please select a redirect screen .if redirect screen  is not service-related. Please contact the developer to add a new redirect screen";
}

const sequenceValue = String(Sequence ?? "").trim();

if (
  sequenceValue === "" ||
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

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    try {
      setSubmitLoading(true);

      let imageUrl = "";
      if (categoryImage) {
        imageUrl = await uploadImage(categoryImage);
        if (!imageUrl) {
          toast.error("Image upload failed");
          return;
        }
      }

      const payload = {
        name: categoryName.trim(),
        image_url: imageUrl,
        is_active: isActive,
        code: CategoryCode.toUpperCase().trim(),
        redirect_url: redirectUrl,
   sequence: Number(String(Sequence ?? "").trim()),
        is_product_sale: Boolean(isProductSale)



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

      const data = await response.json();

      if (response.ok && data.success !== false) {
        toast.success("Category added successfully");
        setShowModal(false);
        setCategoryName("");
        setCategoryCode("");
        setCategoryImage(null);
        setSequence("");
        setRedirectUrl("");
        setIsActive(false);
        setIsProductSale(false);
        setErrors({});
        getCategoryList();
      } else {
        const apiErrors = {};
        const fieldMap = {
          name: "categoryName",
          code: "CategoryCode",
          image_url: "categoryImage",
          is_product_sale: "isProductSale",
        };

        if (data.errors && typeof data.errors === "object" && Object.keys(data.errors).length > 0) {
        
         
          Object.entries(data.errors).forEach(([key, value]) => {
            const message = Array.isArray(value)
              ? value.join(", ")
              : String(value ?? "Invalid value");
            const fieldName = fieldMap[key];

            // if (fieldName) {
            //   apiErrors[fieldName] = message;
            

            
            toast.error(`${key}: ${message}`);
          });

          setErrors((prev) => ({ ...prev, ...apiErrors }));
        } else {
          toast.error( "Failed to add category");
        }
      }
    } catch (error) {
      console.error("Add Category Error:", error);
      toast.error("Something went wrong");
    } finally {
      setSubmitLoading(false);
    }
  };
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
  setShowRelatedDrawer(true);

  fetchRelatedCategories(category.id);
};

  const validateImageSize = (file) => {
  if (!file) return true;

  if (file.size > MAX_IMAGE_SIZE) {
    toast.error("Image size must be 5 MB or less.");

    return false;
  }

  return true;
};

  const handleUpdateCategory = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    let newErrors = {};

    if (!editCategoryName.trim()) {
      newErrors.categoryName = "Category name is required";
    }

if (!redirectUrl) {
  newErrors.redirectUrl = "Please select a redirect screen .if redirect screen  is not service-related. Please contact the developer to add a new redirect scr ";
}

const editSequenceValue = String(EditSequence ?? "").trim();

if (
  editSequenceValue === "" ||
  !Number.isInteger(Number(editSequenceValue)) ||
  Number(editSequenceValue) <= 0
) {
  newErrors.EditSequence = "Please enter a valid integer for sequence";
}
    if (!editCategoryImage && !existingImage) {
      newErrors.categoryImage = "Category image is required";
    }

    setEditErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    try {
      setSubmitLoading(true);

      let imageUrl = existingImage;
      if (editCategoryImage) {
        imageUrl = await uploadImage(editCategoryImage);
        if (!imageUrl) {
          toast.error("Image upload failed");
          return;
        }
      }

      const payload = {
        name: editCategoryName.trim(),
        image_url: imageUrl,
        is_active: isActive,
        redirect_url: redirectUrl,
      sequence: Number(String(EditSequence ?? "").trim()),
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

      const data = await response.json();

      if (response.ok && data.success !== false) {
        toast.success("Category updated successfully");
        setEditModal(false);
        setEditCategoryName("");
        setEditCategoryCode("");
        setEditCategoryImage(null);
        setEditCategoryId(null);
        setExistingImage("");
        setEditErrors({});
        setEditSequence("");
        setRedirectUrl("");
        setIsActive(false);
        setIsProductSale(false);
        getCategoryList();
      } else {
        const apiErrors = {};
        const fieldMap = {
          name: "categoryName",
          code: "CategoryCode",
          image_url: "categoryImage",
          is_product_sale: "isProductSale",
        };

        if (data.errors && typeof data.errors === "object" && Object.keys(data.errors).length > 0) {
          // Show the general backend message as well as field-level errors.
          // if (data.message) toast.error(data.message);
          Object.entries(data.errors).forEach(([key, value]) => {
            const message = Array.isArray(value)
              ? value.join(", ")
              : String(value ?? "Invalid value");
            const fieldName = fieldMap[key];

            if (fieldName) {
              apiErrors[fieldName] = message;
            }

            toast.error(`${key}: ${message}`);
          });

          setEditErrors((prev) => ({ ...prev, ...apiErrors }));
        } else {
          toast.error(data.message || "Failed to update category");
        }
      }
    } catch (error) {
      console.error("Update Category Error:", error);
      toast.error("Something went wrong");
    } finally {
      setSubmitLoading(false);
    }
  };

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

      if (!response.ok || data.success === false) {
        const errorMsg = data?.message || "Failed to delete category";
        toast.error(errorMsg);
        return;
      }

      toast.success("Category deleted successfully");
      setDeleteModal(false);
      getCategoryList();

    } catch (error) {
      console.error("Delete Error:", error);
      toast.error("Something went wrong while deleting category");
    }
  };

  const updateCategoryStatus = async (id, currentStatus) => {
    const token = sessionStorage.getItem("superadmin_token");
    if (!token) {
      toast.error("Session Expired, please login Again");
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

      const data = await response.json();

      if (response.ok) {
        toast.success(
          !currentStatus ? "Category Activated Successfully" : "Category Deactivated Successfully"
        );
        getCategoryList();
      } else {
        toast.error(data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Status Update Error:", error);
      toast.error("Failed to update status");
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
  };
  const related = relatedData?.related || {};

const relatedProductCategories = related.product_categories || [];
const relatedSubcategories = related.product_subcategories || [];
const relatedBrands = related.brands || [];
const relatedProducts = related.products || [];

const filteredRelatedSubcategories = selectedRelatedProductCategory
  ? relatedSubcategories.filter(
      (sub) =>
        sub.product_category_id === selectedRelatedProductCategory.id
    )
  : relatedSubcategories;

const filteredRelatedProducts = relatedProducts.filter((product) => {
  const matchesCategory =
    !selectedRelatedProductCategory ||
    product.product_category_id === selectedRelatedProductCategory.id;

  const matchesSubcategory =
    !selectedRelatedSubcategory ||
    product.product_subcategory_id === selectedRelatedSubcategory.id;

  return matchesCategory && matchesSubcategory;
});

const handleRelatedProductCategorySelect = (category) => {
  setSelectedRelatedProductCategory(category);
  setSelectedRelatedSubcategory(null);
};

const handleRelatedSubcategorySelect = (subcategory) => {
  setSelectedRelatedSubcategory(subcategory);
};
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
        { header: " Service Category Name", key: "name", width: 30 },
        { header: " Service Category ID", key: "id", width: 40 },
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

      // Borders
      worksheet.eachRow((row) => {
        row.eachCell((cell) => {
          cell.border = {
            top: {
              style: "thin",
              color: { argb: "D1D5DB" },
            },
            left: {
              style: "thin",
              color: { argb: "D1D5DB" },
            },
            bottom: {
              style: "thin",
              color: { argb: "D1D5DB" },
            },
            right: {
              style: "thin",
              color: { argb: "D1D5DB" },
            },
          };

          cell.alignment = {
            vertical: "middle",
          };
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
  
  return (
    <>
      <div className="page-header">
        <h1>Service Category Management</h1>
        <p className="page-paragraph">Manage categories and their details</p>
      </div>


      <div className="stats2-grid">
        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div className="stat2-icon" style={{ background: "#0D614E20", color: "#0D614E" }}>
            <FaUsers size={16} />
          </div>
          <div className="stat2-info">
            <h3>Total Categories</h3>
            <div className="stat2-value">{stats.total}</div>
          </div>
        </div>
        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div className="stat2-icon" style={{ background: "#0D614E20", color: "#0D614E" }}>
            <FaChartLine size={16} />
          </div>
          <div className="stat2-info">
            <h3>Active</h3>
            <div className="stat2-value">{stats.active}</div>
          </div>
        </div>
        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div className="stat2-icon" style={{ background: "#0D614E20", color: "#0D614E" }}>
            <FaCalendarAlt size={16} />
          </div>
          <div
           className="stat2-info">
            <h3>Inactive</h3>
            <div className="stat2-value">{stats.inactive}</div>
          </div>
        </div>
      </div>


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
              <button className="clear-search" onClick={() => setSearchTerm("")}>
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
            <button className="clear-filters-btn" onClick={clearFilters}>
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
              setShowModal(true);
              setCategoryName("");
              setCategoryCode("");
              setCategoryImage(null);
              setErrors({});
              setIsActive(false);
              setIsProductSale(false);
              setSequence("");
              setRedirectUrl("");
              if (addFileRef.current) addFileRef.current.value = "";
            }}
          >
            <BiPlus />
            Add Category
          </button>
        </div>
      </div>


      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Category Name</th>
              <th>Code</th>
              <th>Image</th>
             <th> Sequence</th>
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
                    <td colSpan="7">
                      <div className="skeleton-row"></div>
                    </td>
                  </tr>
                ))
            ) : Error ? (
              <tr>
                <td
                  colSpan="9"
                  style={{
                    color: "#dc2626",


                  }}
                >
                  {Error}
                </td>
              </tr>
            ) : FilteredData?.length > 0 ? (
              FilteredData.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>

                  <td>
     
  <strong
    className="service-category-related-click"
    onClick={() => handleOpenRelatedDrawer(item)}
    title="View Related Categories"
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
                      <span
                        style={{
                          color: "#9ca3af",
                          fontSize


                            : "13px",
                        }}
                      >
                        No Image
                      </span>
                    )}
                  </td>
                  
                  <td> {item.sequence ||"-"}</td>

                  <td>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={item.is_active}
                        onChange={() => {
                          setSelectedCategory(item);
                          setStatusModal(true);
                        }}
                      />
                      <span className="slider round"></span>
                    </label>
                  </td>

                  <td
                    style={{
                      color: "#6b7280",
                      fontSize: "14px",
                    }}
                  >
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="action-btn edit"
                        title="Edit"
                        onClick={() => {
                          setEditCategoryId(item.id);
                          setEditCategoryName(item.name);
                          setExistingImage(item.image_url);
                          setIsActive(item.is_active);
                          setEditModal(true);
                          setEditCategoryCode(item.code || "");
                          setEditErrors({});
                          setRedirectUrl(item.redirect_url ?? "");
                    setEditSequence(String(item.sequence ?? ""));
                          setIsProductSale(item.is_product_sale === true || item.is_product_sale === "true" || item.is_product_sale === 1)
                        }}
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
                <td colSpan="7">
                  {searchTerm || statusFilter !== "all" ? (
                    <div className="empty-filter-state">

                    

                      <h3>No Categories Found</h3>

                    
                     
                    </div>
                  ) : (
                    <div className="empty-filter-state">

                      <div className="empty-filter-icon">
                        📂
                      </div>

                      <h3>No Categories Available</h3>

                      <p>
                        Create your first
                        category to get started.Click  "on Add Category" to Create
                      </p>
                      {/* 
              <button
                className="add-customer-btn"
                onClick={() => {
                  setShowModal(true);
                  setCategoryName("");
                  setCategoryCode("");
                  setCategoryImage(null);
                  setErrors({});
                  setIsActive(false);
                }}
              >
                <BiPlus />
                Add Category
              </button> */}

                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>


      {showModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => {
            setShowModal(false);
            setCategoryName("");
            setCategoryCode("");
            setCategoryImage(null);
            setErrors({});
            setRedirectUrl("");
            setSequence("");
            setIsActive(false);
            setIsProductSale(false);
            if (addFileRef.current) addFileRef.current.value = "";
          }}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Add Category</h2>
              <button className="modal-close-btn" onClick={() => {
                setShowModal(false);
                setCategoryName("");
                setCategoryCode("");
                setCategoryImage(null);
                setErrors({});
                setRedirectUrl("");
                setSequence("");
                setIsActive(false);
                setRedirectUrl("");
                setSequence("");
                setIsProductSale(false);
                if (addFileRef.current) addFileRef.current.value = "";
              }}>
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="prakriti-form">
              <div className="form-group">
                <label>Category Name <span className="required">*</span></label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => {
                    setCategoryName(e.target.value);
                    if (e.target.value.trim()) {
                      setErrors((prev) => ({ ...prev, categoryName: "" }));
                    }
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
        redirectUrl: ""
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
                <label>Category Code <span className="required">*</span></label>
                <input
                  type="text"
                  value={CategoryCode}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();


                    if (/[^A-Z]/.test(value)) {
                      toast.error("Category code should contain only letters (A-Z)");
                      return;
                    }

                    setCategoryCode(value.slice(0, 5));

                    setErrors((prev) => ({
                      ...prev,
                      CategoryCode: "",
                    }));
                  }}
                  maxLength={5}
                 placeholder="e.g. MEDIC only characters are allowed "
                  className={errors.CategoryCode ? "error-input" : ""}
                />
                {errors.CategoryCode && (
                  <p className="error-text">{errors.CategoryCode}</p>
                )}
              </div>
                <div className="form-group">
                <label>Sequence  <span className="required">*</span></label>
                <div className="checkbox-row">
               <input
  type="number"
  value={Sequence}
  onChange={(e) => setSequence(e.target.value)}
  placeholder="Enter Sequence for the Service Category"
/>
               
                </div>
                   {errors.Sequence && (
                  <p className="error-text">{errors.Sequence}</p>
                )}
              </div>
              

              <div className="form-group">
                <label>Category Image <span className="required">*</span></label>
                <div className="upload-box1">
                  <input
                    ref={addFileRef}
                    type="file"
                    accept="image/*"
                    id="categoryUpload"
                   onChange={(e) => {
  const file = e.target.files[0];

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
                          src={URL.createObjectURL(categoryImage)}
                          alt="preview"
                          className="banner-preview-image"
                        />
                      </div>
                      <div className="banner-preview-actions">
                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() => window.open(URL.createObjectURL(categoryImage), "_blank")}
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
    Enable this option if products can be sold under this service category.
  </small>
</div>


              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    setCategoryName("");
                    setCategoryCode("");
                    setCategoryImage(null);
                    setErrors({});
                    setRedirectUrl("");
                    setSequence("");
                    setIsActive(false);
                    setIsProductSale(false);
                    if (addFileRef.current) addFileRef.current.value = "";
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


      {editModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => {
            setEditModal(false);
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
          }}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Edit Category</h2>
              <button className="modal-close-btn" onClick={() => {
                setEditModal(false);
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
              }}>
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleUpdateCategory} className="prakriti-form">
              <div className="form-group">
                <label>Category Name <span className="required">*</span></label>
                <input
                  type="text"
                  value={editCategoryName}
                  onChange={(e) => {
                    setEditCategoryName(e.target.value);

                    if (e.target.value.trim()) {
                      setEditErrors((prev) => ({
                        ...prev,
                        categoryName: "",
                      }));
                    }
                  }}
                  className={editErrors.categoryName ? "error-input" : ""}
                  placeholder="Enter category name"
                />
                {editErrors.categoryName && (
                  <p className="error-text">
                    {editErrors.categoryName}
                  </p>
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
    <p className="error-text">
      {editErrors.redirectUrl}
    </p>
  )}
</div>
                            <div className="form-group">
                <label>Sequence <span className="required">*</span></label>
                <div className="checkbox-row">
                  <input
                    type="number"  
                    value={EditSequence}    
                    onChange={(e) => {
                      setEditSequence(e.target.value);
                      setEditErrors((prev) => ({ ...prev, EditSequence: "" }));
                    }}
                    placeholder='Enter Sequence for the Service Category'

                  />
      
                </div>
                                         {editErrors.EditSequence && (
    <p className="error-text">
      {editErrors.EditSequence}
    </p>
  )}
                </div>
   

              <div className="form-group">
                <label>Category Image <span className="required">*</span></label>
                <div className="upload-box1">
                  <input
                    ref={editFileRef}
                    type="file"
                    accept="image/*"
                    id="editCategoryUpload"
                    style={{ display: "none" }}onChange={(e) => {
  const file = e.target.files[0];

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
                  {(editCategoryImage || existingImage) ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={
                            editCategoryImage
                              ? URL.createObjectURL(editCategoryImage)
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
                          onClick={() => window.open(
                            editCategoryImage
                              ? URL.createObjectURL(editCategoryImage)
                              : existingImage,
                            "_blank"
                          )}
                        >
                          <FiEye />
                        </button>
                        <label htmlFor="editCategoryUpload" className="preview-btn" style={{ cursor: "pointer" }}>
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
                    <label htmlFor="editCategoryUpload" className="upload-label">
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
    Enable this option if products can be sold under this service category.
  </small>
</div>
              

              <div className="modal-footer">
                <button type="button" className="cancel-btn" onClick={() => {
                  setEditModal(false);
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
                }}>
                  Cancel
                </button>
                <button type="submit" className="save-btn" disabled={submitLoading}>
                  {submitLoading ? "Updating..." : "Update Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteModal && (
        <div className="modal"onClick={() => setDeleteModal(false)}>
          <div className="modal-content"
            onClick={(e) => e.stopPropagation()}>
            <h3>
              Are you sure you want to delete this Category?
            </h3>

            <div className="form-buttons">
              <button
                className="otp-btn verify-btn"
                onClick={() => {
                  handleDelete(categoryId);
                  setDeleteModal(false);
                }}
              >
                Yes
              </button>

              <button
                onClick={() => setDeleteModal(false)}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}


      {previewImage && (
        <div className="prakriti-modal-overlay" onClick={() => setPreviewImage("")}>
          <div className="prakriti-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prakriti-modal-header">
              <h2>Image Preview</h2>
              <button className="modal-close-btn" onClick={() => setPreviewImage("")}>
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
              <button className="cancel-btn" onClick={() => setPreviewImage("")}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      


      {statusModal && selectedCategory && (
        <div
          className="activeModal-overlay"
          onClick={() => {
            setStatusModal(false);
            setSelectedCategory(null);
          }}
        >
          <div
            className="activeModal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="activeModal-close"
              onClick={() => {
                setStatusModal(false);
                setSelectedCategory(null);
              }}
            >
              ×
            </button>

            <div className="activeModal-icon">
              ⚠️
            </div>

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
                {selectedCategory.is_active
                  ? " Inactive "
                  : " Active "}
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
                className={`activeModal-confirm ${selectedCategory.is_active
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
                Yes,{" "}
                {selectedCategory.is_active
                  ? "Inactive"
                  : "Active"}
              </button>
            </div>

          </div>
        </div>
      )}
      {showRelatedDrawer && (
  <div
    className="related-drawer-overlay"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) {
        setShowRelatedDrawer(false);
      }
    }}
  >
    <div className="related-drawer">

      {/* Header */}
      <div className="related-drawer-header">
        <div>
          <h2>Related Category Details</h2>
          <p>
            Explore all categories connected to this service.
          </p>
        </div>

        <button
          type="button"
          className="related-drawer-close"
          onClick={() => setShowRelatedDrawer(false)}
        >
          <FaTimes />
        </button>
      </div>

      {relatedLoading ? (
        <div className="related-drawer-loading">
          Loading related details...
        </div>
      ) : relatedData ? (
        <div className="related-drawer-body">

          {/* Selected Service Category */}
          <div className="related-service-card">
            <div className="related-service-image">
              {relatedData.selection?.service_category?.image_url ? (
                <img
                  src={relatedData.selection.service_category.image_url}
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
                {relatedData.selection?.service_category?.name || "N/A"}
              </h3>

              <span className="related-code">
                {relatedData.selection?.service_category?.code || "N/A"}
              </span>
            </div>
          </div>

          {/* Summary */}
          <div className="related-summary-grid">
            <div className="related-summary-card">
              <span>Product Categories</span>
              <strong>{relatedProductCategories.length}</strong>
            </div>

            <div className="related-summary-card">
              <span>Subcategories</span>
              <strong>{relatedSubcategories.length}</strong>
            </div>

            <div className="related-summary-card">
              <span>Brands</span>
              <strong>{relatedBrands.length}</strong>
            </div>

            <div className="related-summary-card">
              <span>Products</span>
              <strong>{relatedProducts.length}</strong>
            </div>
          </div>

          {/* Product Categories */}
          <div className="related-section">

            <div className="related-section-heading">
              <h3>Product Categories</h3>

              <button
                type="button"
                onClick={() => {
                  setSelectedRelatedProductCategory(null);
                  setSelectedRelatedSubcategory(null);
                }}
              >
                View All
              </button>
            </div>

            <div className="related-list">

              {relatedProductCategories.length > 0 ? (
                relatedProductCategories.map((category) => (
                  <div
                    key={category.id}
                    className={`related-list-item ${
                      selectedRelatedProductCategory?.id === category.id
                        ? "related-item-active"
                        : ""
                    }`}
                    onClick={() =>
                      handleRelatedProductCategorySelect(category)
                    }
                  >
                    <div className="related-list-image">
                      {category.image_url ? (
                        <img src={category.image_url} alt={category.name} />
                      ) : (
                        "📁"
                      )}
                    </div>

                    <div className="related-list-info">
                      <strong>{category.name}</strong>
                      <span>{category.code}</span>
                    </div>

                    <span className="related-arrow">›</span>
                  </div>
                ))
              ) : (
                <p className="related-empty">No product categories found.</p>
              )}

            </div>
          </div>

          {/* Subcategories */}
          <div className="related-section">

            <div className="related-section-heading">
              <h3>
                Subcategories
                {selectedRelatedProductCategory &&
                  ` - ${selectedRelatedProductCategory.name}`}
              </h3>

              {selectedRelatedProductCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedRelatedSubcategory(null)}
                >
                  View All
                </button>
              )}
            </div>

            <div className="related-list">

              {filteredRelatedSubcategories.length > 0 ? (
                filteredRelatedSubcategories.map((subcategory) => (
                  <div
                    key={subcategory.id}
                    className={`related-list-item ${
                      selectedRelatedSubcategory?.id === subcategory.id
                        ? "related-item-active"
                        : ""
                    }`}
                    onClick={() =>
                      handleRelatedSubcategorySelect(subcategory)
                    }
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
                      <strong>{subcategory.name}</strong>
                      <span>{subcategory.code}</span>
                    </div>

                    <span className="related-arrow">›</span>
                  </div>
                ))
              ) : (
                <p className="related-empty">No subcategories found.</p>
              )}

            </div>
          </div>

          {/* Brands */}
          <div className="related-section">

            <div className="related-section-heading">
              <h3>Related Brands</h3>
            </div>

            <div className="related-brand-grid">

              {relatedBrands.length > 0 ? (
                relatedBrands.map((brand) => (
                  <div className="related-brand-card" key={brand.id}>
                    {brand.logo ? (
                      <img src={brand.logo} alt={brand.name} />
                    ) : (
                      <span>🏷️</span>
                    )}

                    <strong>{brand.name}</strong>
                  </div>
                ))
              ) : (
                <p className="related-empty">No brands found.</p>
              )}

            </div>
          </div>

          {/* Products */}
          <div className="related-section">

            <div className="related-section-heading">
              <h3>
                Related Products ({filteredRelatedProducts.length})
              </h3>

              {selectedRelatedSubcategory && (
                <button
                  type="button"
                  onClick={() => setSelectedRelatedSubcategory(null)}
                >
                  View All
                </button>
              )}
            </div>

            <div className="related-products-list">

              {filteredRelatedProducts.length > 0 ? (
                filteredRelatedProducts.map((product) => (
                  <div className="related-product-card" key={product.id}>

                    <div className="related-product-details">
                      <strong>{product.name}</strong>

                      <span>
                        Category: {product.product_category_name || "N/A"}
                      </span>

                      <span>
                        Subcategory: {product.product_subcategory_name || "N/A"}
                      </span>

                      <span>
                        Brand: {product.brand_name || "N/A"}
                      </span>

                      <span>
                        Status: {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="related-variants">
                      <span>
                        {product.variants?.length || 0} Variants
                      </span>

                      {product.variants?.map((variant) => (
                        <div
                          key={variant.id}
                          className="related-variant-item"
                        >
                          <span>{variant.title}</span>

                          {variant.is_default && (
                            <span className="related-default-badge">
                              Default
                            </span>
                          )}
                        </div>
                      ))}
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