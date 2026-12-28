
import React, { useState, useEffect, useRef } from "react";
import { FaDisease, FaFileExcel, FaCheckCircle, FaTimesCircle, FaEdit, FaCopy } from "react-icons/fa";
import { BsPlus, BsSearch } from "react-icons/bs";
import { FiTrash2, FiEye, FiUpload } from "react-icons/fi";
import BASE_URL from "../../../Base";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import Categoryrelated from "../Category/Categoryrelated";

import ExcelJS from "exceljs";
import "./Disease.css";

const Disease = () => {
  const [Loading, setLoading] = useState(false);
  const [Error, setError] = useState(null);
  const [Data, setData] = useState([]);
  const [FilteredData, setFilteredData] = useState([]);

  const [AddDiseaseformModal, setAddDiseaseformModal] = useState(false);
  const [AddcategoryModal, setAddCategoryModal] = useState(false);

  const [imageFile, setImageFile] = useState(null);
  const [healthcategoryname, setHealthcategory] = useState("");
  const [Description, setDescription] = useState("");
  const [CategoryCode, setCategoryCode] = useState("");
  const [HealthCategoryImage, setHealthCategoryImage] = useState(null);

  const [HealthCategoryData, setHealthcategoryData] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState(null);

  const [pagesize] = useState(5);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / pagesize);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const [currentpage, setCurrentPage] = useState(1);
  const [Nextpage, setNextpage] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);

  const navigate = useNavigate();

  const [deleteConfirmModal, setDeleteConfirmModal] = useState(false);
  const [selectedDiseaseId, setSelectedDiseaseId] = useState(null);

  const [editModal, setEditModal] = useState(false);
  const [editDiseaseId, setEditDiseaseId] = useState(null);

  const [previewModal, setPreviewModal] = useState(false);

  const [diseaseErrors, setDiseaseErrors] = useState({});
  const [categoryErrors, setCategoryErrors] = useState({});

  const [ServiceCategoryData, setServiceCategoryData] = useState([]);
  const [ServiceCategoryLoading, setServiceCategoryLoading] = useState(false);
  const [ServiceCategoryError, setServiceCategoryError] = useState(null);
  const [ServicecategoryId, setServiceCategoryId] = useState("");

  const [SelectedDisease, setSelectedDisease] = useState(null);
  const [StatusModal, setStatusModal] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [HealthCategoryFilter, setHealthCategoryFilter] = useState("all");

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  const diseaseFileRef = useRef(null);
  const healthCategoryInputRef = useRef(null);

  // Related disease drawer state
  const [isRelatedDrawerOpen, setIsRelatedDrawerOpen] = useState(false);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [relatedData, setRelatedData] = useState(null);

  // Image validation: maximum 5 MB
  const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

  const ALLOWED_IMAGE_TYPES = [
    "image/png",
    "image/jpeg",
    "image/webp",
  ];

  const validateImage = (file) => {
    if (!file) {
      toast.error("Please select an image.");
      return false;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Only PNG, JPG, JPEG and WEBP images are allowed.");
      return false;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Image size must not exceed 5 MB.");
      return false;
    }

    return true;
  };

  const [editForm, setEditForm] = useState({
    health_category_id: "",
    name: "",
    code: "",
    alternate_name: "",
    description: "",
    prakriti: "",
    symptoms: [""],
    is_active: false,
    image_url: null,
    sequence: "",
  });

  const [formData, setFormData] = useState({
    health_category_id: "",
    name: "",
    alternate_name: "",
    description: "",
    prakriti: "",
    symptoms: [""],
    is_active: false,
    image_url: null,
    code: "",
    sequence: "",
  });

  const calculateStats = (data) => {
    const total = data?.length || 0;
    const active = data?.filter((item) => item.is_active === true).length || 0;
    const inactive = data?.filter((item) => item.is_active === false).length || 0;

    setStats({ total, active, inactive });
  };

  const filterData = (data, search, status, healthCategory) => {
    if (!data) return [];

    let filtered = [...data];

    if (search.trim()) {
      const term = search.toLowerCase().trim();

      filtered = filtered.filter(
        (item) =>
          item.name?.toLowerCase().includes(term) ||
          item.code?.toLowerCase().includes(term) ||
          item.prakriti?.toLowerCase().includes(term) ||
          item.health_category_name?.toLowerCase().includes(term)
      );
    }

    if (status === "active") {
      filtered = filtered.filter((item) => item.is_active === true);
    } else if (status === "inactive") {
      filtered = filtered.filter((item) => item.is_active === false);
    }

    if (healthCategory && healthCategory !== "all") {
      filtered = filtered.filter(
        (item) => String(item.health_category_id) === String(healthCategory)
      );
    }

    return filtered;
  };

  const resetDiseaseImage = () => {
    setImageFile(null);

    if (diseaseFileRef.current) {
      diseaseFileRef.current.value = "";
    }

    const addInput = document.getElementById("diseaseUpload");
    if (addInput) addInput.value = "";

    const editInput = document.getElementById("editDiseaseUpload");
    if (editInput) editInput.value = "";
  };

  const resetCategoryImage = () => {
    setHealthCategoryImage(null);

    if (healthCategoryInputRef.current) {
      healthCategoryInputRef.current.value = "";
    }
  };

  // Add Disease image handler
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!validateImage(file)) {
      e.target.value = "";
      return;
    }

    setImageFile(file);

    setDiseaseErrors((prev) => ({
      ...prev,
      image: "",
    }));
  };

  // Edit Disease image handler
  const handleEditImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!validateImage(file)) {
      e.target.value = "";
      return;
    }

    setImageFile(file);

    setDiseaseErrors((prev) => ({
      ...prev,
      image: "",
    }));
  };

  // Add Health Category image handler
  const handleCategoryImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!validateImage(file)) {
      e.target.value = "";
      return;
    }

    setHealthCategoryImage(file);

    setCategoryErrors((prev) => ({
      ...prev,
      HealthCategoryImage: "",
    }));
  };

  const openEditModal = (item) => {
    setEditDiseaseId(item.id);

    setEditForm({
      health_category_id: item.health_category_id || "",
      name: item.name || "",
      code: item.code || "",
      alternate_name: item.alternate_name || "",
      description: item.description || "",
      prakriti: item.prakriti || "",
      symptoms: item.symptoms?.length ? item.symptoms : [""],
      is_active: item.is_active || false,
      image_url: item.image_url || null,
      sequence: item.sequence ?? "",
    });

    resetDiseaseImage();
    setDiseaseErrors({});
    setEditModal(true);
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setDiseaseErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleEditSymptom = (index, value) => {
    const updated = [...editForm.symptoms];
    updated[index] = value;

    setEditForm((prev) => ({
      ...prev,
      symptoms: updated,
    }));
  };

  const addEditSymptom = () => {
    setEditForm((prev) => ({
      ...prev,
      symptoms: [...prev.symptoms, ""],
    }));
  };

  const removeEditSymptom = (index) => {
    const updated = editForm.symptoms.filter((_, i) => i !== index);

    setEditForm((prev) => ({
      ...prev,
      symptoms: updated,
    }));
  };

  const validateDiseaseForm = () => {
    let errors = {};

    if (!formData.health_category_id) {
      errors.health_category_id = "Category is required";
    }

    if (!formData.prakriti) {
      errors.prakriti = "Prakriti is required";
    }

    if (!formData.name || !formData.name.trim()) {
      errors.name = "Disease name is required";
    }

    const code = formData.code;

    if (!code) {
      errors.code = "Disease code is required";
    } else if (!/^[A-Z]{5}$/.test(code)) {
      errors.code = "Disease code must be exactly 5 uppercase letters";
    }

    if (!imageFile) {
      errors.image = "Disease image is required";
    } else if (!validateImage(imageFile)) {
      errors.image = "Please select a valid image not exceeding 5 MB";
    }

    const validSymptoms = formData.symptoms.filter(
      (item) => item.trim() !== ""
    );

    if (validSymptoms.length === 0) {
      errors.symptoms = "At least one symptom is required";
    }

    setDiseaseErrors(errors);

    if (Object.keys(errors).length > 0) {
      Object.values(errors).forEach((message, index) => {
        setTimeout(() => toast.error(message), index * 100);
      });

      return false;
    }

    return true;
  };

  const validateEditDiseaseForm = () => {
    const errors = {};

    if (!editForm.health_category_id) {
      errors.health_category_id = "Category is required";
    }

    if (!editForm.prakriti) {
      errors.prakriti = "Prakriti is required";
    }

    if (!editForm.name || !editForm.name.trim()) {
      errors.name = "Disease name is required";
    }

    const code = (editForm.code || "").trim();

    if (!code) {
      errors.code = "Disease code is required";
    } else if (!/^[A-Z]{5}$/.test(code)) {
      errors.code = "Disease code must be exactly 5 uppercase letters";
    }

    if (!editForm.image_url && !imageFile) {
      errors.image = "Disease image is required";
    }

    if (imageFile && !validateImage(imageFile)) {
      errors.image = "Please select a valid image not exceeding 5 MB";
    }

    const validSymptoms = (editForm.symptoms || []).filter(
      (item) => item.trim() !== ""
    );

    if (validSymptoms.length === 0) {
      errors.symptoms = "At least one symptom is required";
    }

    setDiseaseErrors(errors);

    if (Object.keys(errors).length > 0) {
      Object.values(errors).forEach((message, index) => {
        setTimeout(() => toast.error(message), index * 100);
      });

      return false;
    }

    return true;
  };

  const validateCategoryForm = () => {
    let errors = {};

    if (!ServicecategoryId) {
      errors.ServicecategoryId = "Please select service category";
    }

    if (!healthcategoryname.trim()) {
      errors.healthcategoryname = "Category name is required";
    }

    const code = CategoryCode;

    if (!code) {
      errors.code = "Disease Code is required";
    } else if (code.length > 10) {
      errors.code = "Code maximum 10 characters allowed";
    } else if (!/^[A-Z]+$/.test(code)) {
      errors.code = "Only uppercase letters are allowed";
    }

    if (!HealthCategoryImage) {
      errors.HealthCategoryImage = "Category image is required";
    } else if (!ALLOWED_IMAGE_TYPES.includes(HealthCategoryImage.type)) {
      errors.HealthCategoryImage = "Only PNG, JPG, JPEG and WEBP images are allowed";
    } else if (HealthCategoryImage.size > MAX_IMAGE_SIZE) {
      errors.HealthCategoryImage = "Image size must not exceed 5 MB";
    }

    setCategoryErrors(errors);

    if (Object.keys(errors).length > 0) {
      Object.values(errors).forEach((message, index) => {
        setTimeout(() => toast.error(message), index * 100);
      });

      return false;
    }

    return true;
  };
const getServiceCategoryList = async () => {
  try {
    const token = sessionStorage.getItem("superadmin_token");

    const response = await fetch(`${BASE_URL}/logs/admin/options/`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("superadmin_token");
      navigate("/login");
      return;
    }

    const data = await response.json();

    console.log("Service Category API Response:", data);

    if (!response.ok || !data.success) {
      setServiceCategoryData([]);
      toast.error(data.message || "Failed to fetch service categories");
      return;
    }

    // Ensure ServiceCategoryData is always an array
    let categories = [];

    if (Array.isArray(data.data)) {
      categories = data.data;
    } else if (Array.isArray(data.data?.results)) {
      categories = data.data.results;
    } else if (Array.isArray(data.data?.service_categories)) {
      categories = data.data.service_categories;
    } else if (Array.isArray(data.results)) {
      categories = data.results;
    }

    setServiceCategoryData(categories);
  } catch (error) {
    console.error("Error fetching service categories:", error);
    setServiceCategoryData([]);
    toast.error("Something went wrong while fetching service categories");
  }
};

  const getHealthCategoryList = async () => {
    const token = sessionStorage.getItem("superadmin_token");

    try {
      setCatLoading(true);

      const response = await fetch(`${BASE_URL}/user/admin/health-category/`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (data.success) {
        setHealthcategoryData(data.data);
      }
    } catch (error) {
      console.error(error.message);
      setCatError("Something went wrong while fetching categories");
      toast.error("Failed to fetch Category Data");
    } finally {
      setCatLoading(false);
    }
  };

  useEffect(() => {
    getHealthCategoryList();
    getServiceCategoryList();
  }, []);

  const handleCategoryChange = (e) => {
    const { name, value } = e.target;

    if (name === "name") {
      setHealthcategory(value);

      setCategoryErrors((prev) => ({
        ...prev,
        healthcategoryname: "",
      }));
    }

    if (name === "description") {
      setDescription(value);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setDiseaseErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const getDiseaseList = async (page = 1) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/health-disease/?page=${page}`,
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
        const results = data?.data?.results || [];

        setData(results);
        calculateStats(results);

        setFilteredData(
          filterData(results, searchTerm, statusFilter, HealthCategoryFilter)
        );

        setTotalCount(data?.data?.count || 0);
        setNextpage(data?.data?.next);
        setPreviousPage(data?.data?.previous);
        setCurrentPage(page);
      } else {
        toast.error(data.message || "Failed to fetch diseases");
        setError(data.message || "Failed to fetch diseases");
      }
    } catch (err) {
      console.error(err.message);
      toast.error("Failed to fetch Disease Data");
      setError("Something went wrong while fetching disease data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getDiseaseList();
  }, []);

  useEffect(() => {
    setFilteredData(
      filterData(Data, searchTerm, statusFilter, HealthCategoryFilter)
    );
  }, [Data, searchTerm, statusFilter, HealthCategoryFilter]);

  const addSymptomField = () => {
    setFormData((prev) => ({
      ...prev,
      symptoms: [...prev.symptoms, ""],
    }));
  };

  const removeSymptomField = (index) => {
    const updatedSymptoms = formData.symptoms.filter((_, i) => i !== index);

    setFormData((prev) => ({
      ...prev,
      symptoms: updatedSymptoms,
    }));
  };

  const handleSymptomChange = (index, value) => {
    const updatedSymptoms = [...formData.symptoms];
    updatedSymptoms[index] = value;

    setFormData((prev) => ({
      ...prev,
      symptoms: updatedSymptoms,
    }));

    if (value.trim() !== "") {
      setDiseaseErrors((prev) => ({
        ...prev,
        symptoms: "",
      }));
    }
  };

  const prakritiTypes = [
    "Vata",
    "Pitta",
    "Kapha",
    "Vata-Pitta",
    "Pitta-Vata",
    "Vata-Kapha",
    "Kapha-Vata",
    "Pitta-Kapha",
    "Kapha-Pitta",
    "Tridosha",
  ];

  const handleToggle = async (id, currentStatus) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session Expired, please login Again");
      navigate("/login");
      return;
    }

    setIsStatusChanging(true);

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/health-disease/?id=${id}`,
        {
          method: "PATCH",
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

      const data = await response.json();

      if (response.ok) {
        toast.success(
          !currentStatus
            ? "Disease Activated Successfully"
            : "Disease Deactivated Successfully"
        );

        getDiseaseList(currentpage);
      } else {
        toast.error(data.message || "Failed to update status");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to update status");
    } finally {
      setIsStatusChanging(false);
    }
  };

  const uploadImage = async (file) => {
    if (!validateImage(file)) return null;

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return null;
    }

    try {
      const uploadData = new FormData();
      uploadData.append("image", file);
      uploadData.append("dir", "health_issues");

      const response = await fetch(`${BASE_URL}/user/upload/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: uploadData,
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again");
        navigate("/login");
        return null;
      }

      const data = await response.json();

      if (!response.ok) {
        toast.error(data?.message || "Image upload failed");
        return null;
      }

      return data?.data?.url || null;
    } catch (error) {
      console.error(error);
      toast.error("Image upload failed");
      return null;
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem("superadmin_token");

    if (!validateCategoryForm()) return;

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      setIsSubmitting(true);

      let uploadedImageUrl = null;

      if (HealthCategoryImage) {
        uploadedImageUrl = await uploadImage(HealthCategoryImage);

        if (!uploadedImageUrl) {
          toast.error("Image upload failed");
          return;
        }
      }

      const payload = {
        name: healthcategoryname.trim(),
        service_category_id: ServicecategoryId,
        description: Description,
        image_url: uploadedImageUrl,
        code: CategoryCode.toUpperCase().trim(),
      };

      const response = await fetch(`${BASE_URL}/user/admin/health-category/`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("Category Added Successfully");

        setHealthcategory("");
        setCategoryCode("");
        setDescription("");
        resetCategoryImage();
        setServiceCategoryId("");
        setCategoryErrors({});
        setAddCategoryModal(false);

        getHealthCategoryList();
      } else {
        if (data?.errors) {
          Object.values(data.errors).forEach((err) => {
            toast.error(Array.isArray(err) ? err[0] : err);
          });
        } else {
          toast.error(data?.message || "Failed to add category");
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddDisease = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem("superadmin_token");

    if (!validateDiseaseForm()) return;

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      setIsSubmitting(true);

      let uploadedImageUrl = null;

      if (imageFile) {
        uploadedImageUrl = await uploadImage(imageFile);

        if (!uploadedImageUrl) {
          toast.error("Image upload failed");
          return;
        }
      }

      const cleanSymptoms = formData.symptoms.filter(
        (item) => item.trim() !== ""
      );

      const payload = {
        health_category_id: formData.health_category_id,
        name: formData.name.trim(),
        code: formData.code.toUpperCase().trim(),
        alternate_name: formData.alternate_name,
        description: formData.description,
        prakriti: formData.prakriti,
        symptoms: cleanSymptoms,
        is_active: formData.is_active,
        image_url: uploadedImageUrl,
        sequence: formData.sequence,
      };

      const response = await fetch(`${BASE_URL}/user/admin/health-disease/`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("Disease Added Successfully");

        setFormData({
          health_category_id: "",
          name: "",
          alternate_name: "",
          description: "",
          prakriti: "",
          symptoms: [""],
          code: "",
          is_active: false,
          image_url: null,
          sequence: "",
        });

        resetDiseaseImage();
        setDiseaseErrors({});
        setAddDiseaseformModal(false);

        getDiseaseList(1);
      } else {
        if (data?.errors) {
          Object.values(data.errors).forEach((err) => {
            toast.error(Array.isArray(err) ? err[0] : err);
          });
        } else {
          toast.error(data?.message || "Failed to add disease");
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateDisease = async (e) => {
    e.preventDefault();

    if (!validateEditDiseaseForm()) return;

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    try {
      setIsUpdating(true);

      let imageUrl = editForm.image_url;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);

        if (!imageUrl) {
          toast.error("Image upload failed");
          return;
        }
      }

      const payload = {
        health_category_id: editForm.health_category_id,
        name: editForm.name.trim(),
        code: editForm.code.trim().toUpperCase(),
        alternate_name: editForm.alternate_name,
        description: editForm.description,
        prakriti: editForm.prakriti,
        symptoms: editForm.symptoms.filter((i) => i.trim() !== ""),
        is_active: editForm.is_active,
        image_url: imageUrl,
        sequence: editForm.sequence,
      };

      const response = await fetch(
        `${BASE_URL}/user/admin/health-disease/?id=${editDiseaseId}`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (response.ok) {
        toast.success("Disease updated successfully");

        setEditModal(false);
        setEditDiseaseId(null);
        resetDiseaseImage();
        setDiseaseErrors({});

        getDiseaseList(currentpage);
      } else {
        if (data?.errors) {
          Object.values(data.errors).forEach((err) => {
            toast.error(Array.isArray(err) ? err[0] : err);
          });
        } else {
          toast.error(data?.message || "Update failed");
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDiseaseDelete = async (id) => {
    if (isDeleting) return;

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/health-disease/?id=${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (response.status === 401 || response.status === 403) {
        toast.error("Session expired. Please login again");
        sessionStorage.removeItem("superadmin_token");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        toast.error("Failed to delete disease");
        return;
      }

      toast.success("Disease deleted successfully");
      setDeleteConfirmModal(false);
      setSelectedDiseaseId(null);

      getDiseaseList(currentpage);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete disease");
    } finally {
      setIsDeleting(false);
    }
  };

  const exportToExcel = async () => {
    if (!FilteredData?.length) {
      toast.error("No disease data available to export");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Diseases");

      worksheet.columns = [
        { header: "#", key: "index", width: 8 },
        { header: "Disease Name", key: "name", width: 30 },
        { header: "Health Category", key: "health_category", width: 30 },
        { header: "Disease Code", key: "code", width: 20 },
        { header: "Prakriti", key: "prakriti", width: 20 },
        { header: "Alternate Name", key: "alternate_name", width: 30 },
        { header: "Description", key: "description", width: 45 },
        { header: "Symptoms", key: "symptoms", width: 50 },
        { header: "Disease ID", key: "id", width: 40 },
        { header: "Image Link", key: "image", width: 45 },
        { header: "Active Status", key: "status", width: 18 },
      ];

      FilteredData.forEach((item, index) => {
        const row = worksheet.addRow({
          index: index + 1,
          name: item.name || "N/A",
          health_category: item.health_category_name || "N/A",
          code: item.code || "N/A",
          prakriti: item.prakriti || "N/A",
          alternate_name: item.alternate_name || "N/A",
          description: item.description || "N/A",
          symptoms: Array.isArray(item.symptoms)
            ? item.symptoms.join(", ")
            : item.symptoms || "N/A",
          id: item.id || "N/A",
          image: item.image_url || "N/A",
          status: item.is_active ? "Active" : "Inactive",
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

      const headerRow = worksheet.getRow(1);

      headerRow.font = {
        bold: true,
        color: { argb: "FFFFFF" },
      };

      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "0D614E" },
      };

      headerRow.alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      headerRow.height = 25;

      worksheet.eachRow((row) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: "thin", color: { argb: "D1D5DB" } },
            left: { style: "thin", color: { argb: "D1D5DB" } },
            bottom: { style: "thin", color: { argb: "D1D5DB" } },
            right: { style: "thin", color: { argb: "D1D5DB" } },
          };

          cell.alignment = {
            vertical: "top",
            wrapText: true,
          };
        });
      });

      worksheet.getColumn("index").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      worksheet.getColumn("code").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      worksheet.getColumn("prakriti").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      worksheet.getColumn("status").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      worksheet.autoFilter = {
        from: "A1",
        to: "K1",
      };

      worksheet.views = [
        {
          state: "frozen",
          ySplit: 1,
        },
      ];

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `Diseases_${new Date().toISOString().slice(0, 10)}.xlsx`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);

      toast.success("Disease Excel exported successfully!");
    } catch (error) {
      console.error("Disease Excel Export Error:", error);
      toast.error("Failed to export disease Excel");
    }
  };

  const handleOpenRelatedDrawer = async (item) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    if (!item?.id) {
      toast.error("Disease ID is not available");
      return;
    }

    setIsRelatedDrawerOpen(true);
    setRelatedLoading(true);
    setRelatedData(null);

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/category-related/?health_disease_id=${encodeURIComponent(item.id)}`,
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
        setIsRelatedDrawerOpen(false);
        return;
      }

      const responseText = await response.text();
      let result = {};

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Invalid server response");
      }

      if (!response.ok || result.success === false) {
        toast.error(result.message || "Failed to fetch related details");
        setIsRelatedDrawerOpen(false);
        return;
      }

      setRelatedData(result.data ?? null);
    } catch (error) {
      console.error("Disease Related Details Error:", error);
      toast.error(error.message || "Failed to fetch related details");
      setIsRelatedDrawerOpen(false);
    } finally {
      setRelatedLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setHealthCategoryFilter("all");
  };

  const closeAddDiseaseModal = () => {
    setAddDiseaseformModal(false);
    setDiseaseErrors({});
    resetDiseaseImage();
  };

  const closeCategoryModal = () => {
    setAddCategoryModal(false);
    setHealthcategory("");
    setCategoryCode("");
    setDescription("");
    setServiceCategoryId("");
    resetCategoryImage();
    setCategoryErrors({});
  };

  const closeEditModal = () => {
    setEditModal(false);
    setDiseaseErrors({});
    resetDiseaseImage();
  };

  return (
    <>
      <div className="page-header">
        <h1>Disease Management</h1>
        <p className="page-paragraph">
          Manage diseases, their category and status
        </p>
      </div>

      <div className="stats2-grid">
        <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
          <div
            className="stat2-icon"
            style={{ background: "#0D614E20", color: "#0D614E" }}
          >
            <FaDisease size={12} />
          </div>
          <div className="stat2-info">
            <h3>Total Diseases</h3>
            <div className="stat2-value">{stats.total}</div>
          </div>
        </div>

        <div className="stat2-card" style={{ borderTopColor: "#28a745" }}>
          <div
            className="stat2-icon"
            style={{ background: "#28a74520", color: "#28a745" }}
          >
            <FaCheckCircle size={12} />
          </div>
          <div className="stat2-info">
            <h3>Active Diseases</h3>
            <div className="stat2-value">{stats.active}</div>
          </div>
        </div>

        <div className="stat2-card" style={{ borderTopColor: "#dc3545" }}>
          <div
            className="stat2-icon"
            style={{ background: "#dc354520", color: "#dc3545" }}
          >
            <FaTimesCircle size={12} />
          </div>
          <div className="stat2-info">
            <h3>Inactive Diseases</h3>
            <div className="stat2-value">{stats.inactive}</div>
          </div>
        </div>
      </div>

      <div className="filter-category">
        <div className="filter-controls">
          <div className="search-wrapper">
            <BsSearch className="search-icon" />

            <input
              type="text"
              placeholder="Search by name, code, prakriti or health category.."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />

            {searchTerm && (
              <button
                className="clear-search"
                onClick={() => setSearchTerm("")}
              >
                ✕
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

          <select
            className="status-filter-select"
            value={HealthCategoryFilter}
            onChange={(e) => setHealthCategoryFilter(e.target.value)}
          >
            <option value="all">All Health Categories</option>

            {HealthCategoryData.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {(searchTerm ||
            statusFilter !== "all" ||
            HealthCategoryFilter !== "all") && (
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
              setFormData({
                health_category_id: "",
                name: "",
                alternate_name: "",
                description: "",
                prakriti: "",
                symptoms: [""],
                is_active: false,
                image_url: null,
                code: "",
                sequence: "",
              });

              resetDiseaseImage();
              setDiseaseErrors({});
              setAddDiseaseformModal(true);
            }}
          >
            <BsPlus size={20} />
            Add Disease
          </button>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Disease Name</th>
              <th>Health Category</th>
              <th>Code</th>
              <th>Prakriti</th>
              <th>Image</th>
              <th>Status</th>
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
                <td colSpan="8" style={{ color: "red", textAlign: "center" }}>
                  {Error}
                </td>
              </tr>
            ) : FilteredData?.length > 0 ? (
              FilteredData.map((item, index) => (
                <tr key={item.id}>
                  <td>{(currentpage - 1) * pagesize + index + 1}</td>

                  <td>
                    <strong
                      className="disease-related-click"
                      onClick={() => handleOpenRelatedDrawer(item)}
                      title="View Related Details"
                    >
                      {item.name}
                    </strong>

                    {item.id && (
                      <div className="category-id-wrapper">
                        <span className="category-id-text">{item.id}</span>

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
                    <span className="category-badge">
                      {item.health_category_name || "N/A"}
                    </span>
                  </td>

                  <td>
                    <span className="code-badge">{item.code || "N/A"}</span>
                  </td>

                  <td>
                    <span className="prakriti-badge">
                      {item.prakriti || "N/A"}
                    </span>
                  </td>

                  <td>
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        width="30"
                        height="30"
                        style={{
                          objectFit: "cover",
                          borderRadius: "6px",
                          cursor: "pointer",
                          border: "1px solid #e0e0e0",
                        }}
                        onClick={() => setPreviewModal(item.image_url)}
                      />
                    ) : (
                      <span style={{ color: "#999", fontSize: "12px" }}>
                        No image
                      </span>
                    )}
                  </td>

                  <td>
                    <span
                      className={`status-badge ${
                        item.is_active ? "status-active" : "status-inactive"
                      }`}
                    >
                      {item.is_active ? "Active" : "Inactive"}
                    </span>

                    <br />

                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={item.is_active}
                        onChange={() => {
                          setSelectedDisease(item);
                          setStatusModal(true);
                        }}
                      />
                      <span className="slider round"></span>
                    </label>
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="action-btn edit"
                        onClick={() => openEditModal(item)}
                        title="Edit"
                      >
                        <FaEdit />
                      </button>

                      <button
                        className="action-btn delete"
                        onClick={() => {
                          setSelectedDiseaseId(item.id);
                          setDeleteConfirmModal(true);
                        }}
                        title="Delete"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="8"
                  style={{ textAlign: "center", padding: "40px" }}
                >
                  {searchTerm ||
                  statusFilter !== "all" ||
                  HealthCategoryFilter !== "all" ? (
                    <div>
                      <p>No matching diseases found</p>

                      <button
                        className="clear-filters-btn"
                        onClick={clearFilters}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  ) : (
                    <p>
                      No diseases found. Click "Add Disease" to create one.
                    </p>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ADD DISEASE MODAL */}
      {AddDiseaseformModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={closeAddDiseaseModal}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Add Disease</h2>

              <button
                className="modal-close-btn"
                onClick={closeAddDiseaseModal}
              >
                ✕
              </button>
            </div>

            <form className="prakriti-form" onSubmit={handleAddDisease}>
              <div className="form-group">
                <label>
                  Health Category <span className="required">*</span>
                </label>

                <div className="category-row">
                  <select
                    name="health_category_id"
                    value={formData.health_category_id}
                    onChange={handleChange}
                    className={
                      diseaseErrors.health_category_id ? "error-input" : ""
                    }
                  >
                    <option value="">Select Health Category</option>

                    {HealthCategoryData?.filter(
                      (cat) =>
                        cat.is_active === true || cat.is_active === "true"
                    ).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({cat.code}) - {cat.service_category_name}
                      </option>
                    ))}
                  </select>

                  {/* <button
                    type="button"
                    className="add-category-btn"
                    onClick={() => {
                      setAddCategoryModal(true);
                      setServiceCategoryId("");
                      setHealthcategory("");
                      setCategoryCode("");
                      setDescription("");
                      resetCategoryImage();
                      setCategoryErrors({});
                    }}
                  >
                    + Health Category
                  </button> */}
                </div>

                {diseaseErrors.health_category_id && (
                  <p className="error-text">
                    {diseaseErrors.health_category_id}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Prakriti <span className="required">*</span>
                </label>

                <select
                  name="prakriti"
                  value={formData.prakriti}
                  onChange={handleChange}
                  className={diseaseErrors.prakriti ? "error-input" : ""}
                >
                  <option value="">Select Prakriti</option>

                  {prakritiTypes.map((prakriti, index) => (
                    <option key={index} value={prakriti}>
                      {prakriti}
                    </option>
                  ))}
                </select>

                {diseaseErrors.prakriti && (
                  <p className="error-text">{diseaseErrors.prakriti}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Disease Name <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  placeholder="Enter disease name"
                  onChange={handleChange}
                  className={diseaseErrors.name ? "error-input" : ""}
                />

                {diseaseErrors.name && (
                  <p className="error-text">{diseaseErrors.name}</p>
                )}
              </div>

              <div className="form-group">
                <label>Alternate Name</label>

                <input
                  type="text"
                  name="alternate_name"
                  value={formData.alternate_name}
                  placeholder="Enter Alternate Name of Disease"
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>
                  Disease Code <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();

                    if (/[^A-Z]/.test(value)) {
                      toast.error(
                        "Disease code should contain only letters (A-Z)"
                      );
                      return;
                    }

                    setFormData((prev) => ({
                      ...prev,
                      code: value.slice(0, 5),
                    }));

                    setDiseaseErrors((prev) => ({
                      ...prev,
                      code: "",
                    }));
                  }}
                  placeholder="Enter Category Code (A-Z, Max 5 Letters)"
                  maxLength="5"
                  className={diseaseErrors.code ? "error-input" : ""}
                />

                {diseaseErrors.code && (
                  <p className="error-text">{diseaseErrors.code}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Disease Image <span className="required">*</span>
                </label>

                <div className="upload-box1">
                  <input
                    ref={diseaseFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    id="diseaseUpload"
                    name="image"
                    onChange={handleImageChange}
                    style={{ display: "none" }}
                  />

                  {imageFile ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={URL.createObjectURL(imageFile)}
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
                              URL.createObjectURL(imageFile),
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
                            resetDiseaseImage();

                            setDiseaseErrors((prev) => ({
                              ...prev,
                              image: "Disease image is required",
                            }));
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="diseaseUpload"
                      className="upload-label"
                    >
                      <div className="upload-content">
                        <span className="upload-icon">⬆</span>
                        <p>Click to upload disease image</p>
                        <span className="upload-hint">
                          PNG, JPG, JPEG, WEBP (Max 5MB)
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                {diseaseErrors.image && (
                  <p className="error-text">{diseaseErrors.image}</p>
                )}
              </div>

              <div className="form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  rows="3"
                  value={formData.description}
                  placeholder="Enter disease description"
                  onChange={handleChange}
                />
              </div>

              <div className="dynamic-section">
                <div className="section-header">
                  <h3>
                    Symptoms <span className="required">*</span>
                  </h3>

                  <button
                    type="button"
                    onClick={addSymptomField}
                    className="add-btn"
                  >
                    + Add
                  </button>
                </div>

                <div className="dynamic-list">
                  {formData.symptoms.map((item, index) => (
                    <div className="dynamic-input" key={index}>
                      <span>{index + 1}</span>

                      <div className="input-wrapper">
                        <input
                          type="text"
                          placeholder={`Enter symptom ${index + 1}`}
                          value={item}
                          onChange={(e) =>
                            handleSymptomChange(index, e.target.value)
                          }
                          className={
                            diseaseErrors.symptoms ? "error-input" : ""
                          }
                        />

                        <button
                          type="button"
                          className="delete-icon-btn"
                          onClick={() => removeSymptomField(index)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {diseaseErrors.symptoms && (
                  <p className="error-text">{diseaseErrors.symptoms}</p>
                )}
              </div>

              <div className="form-group">
                <label>Status</label>

                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                  />

                  <span>{formData.is_active ? "Active" : "Inactive"}</span>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeAddDiseaseModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Adding..." : "Add Disease"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD HEALTH CATEGORY MODAL */}
      {AddcategoryModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={closeCategoryModal}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Add Health Category</h2>

              <button
                className="modal-close-btn"
                onClick={closeCategoryModal}
              >
                ✕
              </button>
            </div>

            <form className="prakriti-form" onSubmit={handleAddCategory}>
              <div className="form-group">
                <label>
                  Service Category <span className="required">*</span>
                </label>

                <select
                  value={ServicecategoryId}
                  onChange={(e) => {
                    setServiceCategoryId(e.target.value);

                    setCategoryErrors((prev) => ({
                      ...prev,
                      ServicecategoryId: "",
                    }));
                  }}
                  className={
                    categoryErrors.ServicecategoryId ? "error-input" : ""
                  }
                >
                  <option value="">-- Select Service Category --</option>

                
               {(Array.isArray(ServiceCategoryData) ? ServiceCategoryData : [])
  .filter(
    (cat) =>
      cat.is_active === true || cat.is_active === "true"
  )
  .map((cat) => (
      <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.code})
                    </option>
    // Keep your existing option JSX here
  ))}
                </select>

                {categoryErrors.ServicecategoryId && (
                  <p className="error-text">
                    {categoryErrors.ServicecategoryId}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Health Category Name <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  placeholder="Enter Category Name"
                  value={healthcategoryname}
                  onChange={(e) => {
                    setHealthcategory(e.target.value);

                    setCategoryErrors((prev) => ({
                      ...prev,
                      healthcategoryname: "",
                    }));
                  }}
                  className={
                    categoryErrors.healthcategoryname ? "error-input" : ""
                  }
                />

                {categoryErrors.healthcategoryname && (
                  <p className="error-text">
                    {categoryErrors.healthcategoryname}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Category Code <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="code"
                  value={CategoryCode}
                  onChange={(e) => {
                    let value = e.target.value.toUpperCase();
                    value = value.replace(/[^A-Z]/g, "");

                    setCategoryCode(value);

                    setCategoryErrors((prev) => ({
                      ...prev,
                      code: "",
                    }));
                  }}
                  placeholder="Enter Category Code (A-Z, Max 10 Letters)"
                  maxLength="10"
                  className={categoryErrors.code ? "error-input" : ""}
                />

                {categoryErrors.code && (
                  <p className="error-text">{categoryErrors.code}</p>
                )}
              </div>

              <div className="form-group">
                <label>Description</label>

                <textarea
                  rows="3"
                  placeholder="Enter category description"
                  value={Description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>
                  Category Image <span className="required">*</span>
                </label>

                <div className="upload-box1">
                  <input
                    ref={healthCategoryInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    id="healthCategoryUpload"
                    style={{ display: "none" }}
                    onChange={handleCategoryImageChange}
                  />

                  {HealthCategoryImage ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={URL.createObjectURL(HealthCategoryImage)}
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
                              URL.createObjectURL(HealthCategoryImage),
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
                            resetCategoryImage();

                            setCategoryErrors((prev) => ({
                              ...prev,
                              HealthCategoryImage: "Category image is required",
                            }));
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="healthCategoryUpload"
                      className="upload-label"
                    >
                      <div className="upload-content">
                        <span className="upload-icon">⬆</span>
                        <p>Click to upload category image</p>
                        <span className="upload-hint">
                          PNG, JPG, JPEG, WEBP (Max 5MB)
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                {categoryErrors.HealthCategoryImage && (
                  <p className="error-text">
                    {categoryErrors.HealthCategoryImage}
                  </p>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeCategoryModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Adding..." : "Add Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DISEASE MODAL */}
      {editModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={closeEditModal}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Edit Disease</h2>

              <button
                className="modal-close-btn"
                onClick={closeEditModal}
              >
                ✕
              </button>
            </div>

            <form className="prakriti-form" onSubmit={handleUpdateDisease}>
              <div className="form-group">
                <label>
                  Health Category <span className="required">*</span>
                </label>

                <select
                  name="health_category_id"
                  value={editForm.health_category_id}
                  onChange={handleEditChange}
                  className={
                    diseaseErrors.health_category_id ? "error-input" : ""
                  }
                >
                  <option value="">Select Health Category</option>

                  {HealthCategoryData?.filter(
                    (cat) =>
                      cat.is_active === true || cat.is_active === "true"
                  ).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.code}) - {cat.service_category_name}
                    </option>
                  ))}
                </select>

                {diseaseErrors.health_category_id && (
                  <p className="error-text">
                    {diseaseErrors.health_category_id}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Prakriti <span className="required">*</span>
                </label>

                <select
                  name="prakriti"
                  value={editForm.prakriti}
                  onChange={handleEditChange}
                  className={diseaseErrors.prakriti ? "error-input" : ""}
                >
                  <option value="">Select Prakriti</option>

                  {prakritiTypes.map((prakriti, index) => (
                    <option key={index} value={prakriti}>
                      {prakriti}
                    </option>
                  ))}
                </select>

                {diseaseErrors.prakriti && (
                  <p className="error-text">{diseaseErrors.prakriti}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Disease Name <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={editForm.name}
                  placeholder="Enter disease name"
                  onChange={handleEditChange}
                  className={diseaseErrors.name ? "error-input" : ""}
                />

                {diseaseErrors.name && (
                  <p className="error-text">{diseaseErrors.name}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Disease Code <span className="required">*</span>
                </label>

                <input
                  type="text"
                  name="code"
                  value={editForm.code}
                  placeholder="Enter Disease Code (A-Z, 5 Letters)"
                  maxLength={5}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();

                    if (/[^A-Z]/.test(value)) {
                      toast.error(
                        "Disease code should contain only letters (A-Z)"
                      );
                      return;
                    }

                    setEditForm((prev) => ({
                      ...prev,
                      code: value.slice(0, 5),
                    }));

                    setDiseaseErrors((prev) => ({
                      ...prev,
                      code: "",
                    }));
                  }}
                  className={diseaseErrors.code ? "error-input" : ""}
                />

                {diseaseErrors.code && (
                  <p className="error-text">{diseaseErrors.code}</p>
                )}
              </div>

              <div className="form-group">
                <label>Alternate Name</label>

                <input
                  type="text"
                  name="alternate_name"
                  value={editForm.alternate_name}
                  placeholder="Enter alternate name"
                  onChange={handleEditChange}
                />
              </div>

              <div className="form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  rows="3"
                  value={editForm.description}
                  placeholder="Enter disease description"
                  onChange={handleEditChange}
                />
              </div>

              <div className="dynamic-section">
                <div className="section-header">
                  <h3>
                    Symptoms <span className="required">*</span>
                  </h3>

                  <button
                    type="button"
                    onClick={addEditSymptom}
                    className="add-btn"
                  >
                    + Add
                  </button>
                </div>

                <div className="dynamic-list">
                  {editForm.symptoms.map((item, index) => (
                    <div className="dynamic-input" key={index}>
                      <span>{index + 1}</span>

                      <div className="input-wrapper">
                        <input
                          type="text"
                          placeholder={`Enter symptom ${index + 1}`}
                          value={item}
                          onChange={(e) => {
                            handleEditSymptom(index, e.target.value);

                            if (e.target.value.trim()) {
                              setDiseaseErrors((prev) => ({
                                ...prev,
                                symptoms: "",
                              }));
                            }
                          }}
                          className={
                            diseaseErrors.symptoms ? "error-input" : ""
                          }
                        />

                        <button
                          type="button"
                          className="delete-icon-btn"
                          onClick={() => removeEditSymptom(index)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {diseaseErrors.symptoms && (
                  <p className="error-text">{diseaseErrors.symptoms}</p>
                )}
              </div>

              <div className="form-group">
                <label>
                  Disease Image <span className="required">*</span>
                </label>

                <div
                  className={`upload-box1 ${
                    diseaseErrors.image ? "error-input" : ""
                  }`}
                >
                  <input
                    ref={diseaseFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    id="editDiseaseUpload"
                    style={{ display: "none" }}
                    onChange={handleEditImageChange}
                  />

                  {imageFile || editForm.image_url ? (
                    <div className="banner-preview-wrapper">
                      <div className="banner-preview-left">
                        <img
                          src={
                            imageFile
                              ? URL.createObjectURL(imageFile)
                              : editForm.image_url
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
                              imageFile
                                ? URL.createObjectURL(imageFile)
                                : editForm.image_url,
                              "_blank"
                            )
                          }
                        >
                          <FiEye />
                        </button>

                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() => {
                            document
                              .getElementById("editDiseaseUpload")
                              .click();
                          }}
                        >
                          <FiUpload />
                        </button>

                        <button
                          type="button"
                          className="delete-btn-preview"
                          onClick={() => {
                            resetDiseaseImage();

                            setEditForm((prev) => ({
                              ...prev,
                              image_url: null,
                            }));

                            setDiseaseErrors((prev) => ({
                              ...prev,
                              image: "Disease image is required",
                            }));
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="editDiseaseUpload"
                      className="upload-label"
                    >
                      <div className="upload-content">
                        <span className="upload-icon">⬆</span>
                        <p>Click to upload disease image</p>
                        <span className="upload-hint">
                          PNG, JPG, JPEG, WEBP (Max 5MB)
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                {diseaseErrors.image && (
                  <p className="error-text">{diseaseErrors.image}</p>
                )}
              </div>

              <div className="form-group">
                <label>Status</label>

                <div className="checkbox-row">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={editForm.is_active}
                    onChange={handleEditChange}
                  />

                  <span>{editForm.is_active ? "Active" : "Inactive"}</span>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeEditModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-btn"
                  disabled={isUpdating}
                >
                  {isUpdating ? "Updating..." : "Update Disease"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Are you sure you want to delete this disease?</h3>

            <div className="form-buttons">
              <button
                className="otp-btn verify-btn"
                disabled={isDeleting}
                onClick={() => handleDiseaseDelete(selectedDiseaseId)}
              >
                {isDeleting ? "Deleting..." : "Yes"}
              </button>

              <button
                disabled={isDeleting}
                onClick={() => {
                  setDeleteConfirmModal(false);
                  setSelectedDiseaseId(null);
                }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION MODAL */}
      {StatusModal && SelectedDisease && (
        <div
          className="activeModal-overlay"
          onClick={() => {
            setStatusModal(false);
            setSelectedDisease(null);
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
                setSelectedDisease(null);
              }}
            >
              ×
            </button>

            <div className="activeModal-icon">⚠️</div>

            <h2 className="activeModal-title">Confirm Status Change</h2>

            <p className="activeModal-text">
              Are you sure you want to
              <span
                className={
                  SelectedDisease.is_active
                    ? "inactive-text"
                    : "active-text"
                }
              >
                {SelectedDisease.is_active ? " Inactive " : " Active "}
              </span>
              this category?
            </p>

            <div className="activeModal-card">
              <h4>{SelectedDisease.name}</h4>
            </div>

            <div className="activeModal-footer">
              <button
                className="activeModal-cancel"
                onClick={() => {
                  setStatusModal(false);
                  setSelectedDisease(null);
                }}
              >
                Cancel
              </button>

              <button
                className={`activeModal-confirm ${
                  SelectedDisease.is_active
                    ? "deactivate-btn"
                    : "activate-btn"
                }`}
                disabled={isStatusChanging}
                onClick={() => {
                  handleToggle(
                    SelectedDisease.id,
                    SelectedDisease.is_active
                  );

                  setStatusModal(false);
                  setSelectedDisease(null);
                }}
              >
                {isStatusChanging
                  ? "Updating..."
                  : `Yes, ${
                      SelectedDisease.is_active ? "Deactivate" : "Activate"
                    }`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE PREVIEW MODAL */}
      {previewModal && (
        <div
          className="prakriti-modal-overlay"
          onClick={() => setPreviewModal(false)}
        >
          <div
            className="prakriti-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prakriti-modal-header">
              <h2>Image Preview</h2>

              <button
                className="modal-close-btn"
                onClick={() => setPreviewModal(false)}
              >
                ✕
              </button>
            </div>

            <div style={{ textAlign: "center", padding: "20px" }}>
              <img
                src={previewModal}
                alt="preview"
                style={{
                  width: "100%",
                  maxHeight: "500px",
                  objectFit: "contain",
                  borderRadius: "10px",
                }}
              />
            </div>

            <div className="modal-footer">
              <button
                className="cancel-btn"
                onClick={() => setPreviewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Categoryrelated
        isOpen={isRelatedDrawerOpen}
        onClose={() => {
          setIsRelatedDrawerOpen(false);
          setRelatedData(null);
        }}
        loading={relatedLoading}
        relatedData={relatedData}
      />

      <ToastContainer position="top-center" autoClose={2000} />
    </>
  );
};

export default Disease;
