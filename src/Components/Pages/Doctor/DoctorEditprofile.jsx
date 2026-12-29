
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate, useParams } from "react-router-dom";

import {
  FaArrowLeft,
  FaEye,
  FaCamera,
  FaUser,
  FaBriefcaseMedical,
  FaMapMarkerAlt,
  FaPhone,
  FaCheck,
  FaTimes,
  FaStethoscope,
} from "react-icons/fa";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./EditProfile.css";
import BASE_URL from "../../../Base";

/* =========================
   FORM CONTEXT
========================= */

const DoctorFormContext = createContext(null);

/* =========================
   DEFAULT DOCTOR DATA
========================= */

const defaultDoctor = {
  title: "Dr.",
  first_name: "",
  last_name: "",
  dob: "",
  gender: "",
  nationality: "Indian",
  bio: "",
  specialized_bio: [],
  languages_spoken: [],
  email: "",
  secondary_number: "",
  address_line: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  emergency_contact_name: "",
  emergency_contact_relation: "",
  emergency_contact_phone: "",
  experience_years: "",
  years_of_practice: "",
  qualification: "",
  registration_number: "",
  registration_council: "",
  registration_year: "",
  consultation_fee: "",
  followup_fee: "",
  consultation_modes: [],
  average_consultation_time: "",
  max_patients_per_day: "",
  primary_dosha_expertise: "",
  specialized_therapies: [],
  is_panchakarma_certified: false,
  is_dietitian: false,
  ayurveda_practice_years: "",
  practicing_since: "",
  linkedin_url: "",
  twitter_url: "",
  facebook_url: "",
  instagram_url: "",
  sequence: "",
  is_active: true,
  is_verified: false,
  health_diseases: [],
};

/* =========================
   NORMALIZE DISEASE IDS
   Supports:
   ["uuid1", "uuid2"]
   [{id: "uuid1", name: "..."}]
========================= */

const normalizeHealthDiseases = (diseases) => {
  if (!Array.isArray(diseases)) return [];

  return [
    ...new Set(
      diseases
        .map((item) =>
          typeof item === "string" ? item : item?.id
        )
        .filter(Boolean)
    ),
  ];
};

/* =========================
   FIELD LABELS
========================= */

const fieldLabels = {
  title: "Title",
  first_name: "First Name",
  last_name: "Last Name",
  dob: "Date of Birth",
  gender: "Gender",
  nationality: "Nationality",
  bio: "Bio",
  specialized_bio: "Specialized Bio",
  languages_spoken: "Languages Spoken",
  email: "Email Address",
  secondary_number: "Secondary Number",
  address_line: "Address",
  city: "City",
  state: "State",
  pincode: "PIN Code",
  country: "Country",
  emergency_contact_name: "Emergency Contact Name",
  emergency_contact_relation: "Emergency Contact Relation",
  emergency_contact_phone: "Emergency Contact Phone",
  experience_years: "Experience",
  qualification: "Qualification",
  registration_number: "Registration Number",
  registration_council: "Registration Council",
  registration_year: "Registration Year",
  consultation_fee: "Consultation Fee",
  followup_fee: "Follow-up Fee",
  average_consultation_time: "Average Consultation Time",
  max_patients_per_day: "Maximum Patients Per Day",
  primary_dosha_expertise: "Primary Dosha Expertise",
  ayurveda_practice_years: "Ayurveda Practice Years",
  practicing_since: "Practicing Since",
  linkedin_url: "LinkedIn URL",
  twitter_url: "Twitter URL",
  facebook_url: "Facebook URL",
  instagram_url: "Instagram URL",
  sequence: "Sequence",
};

/* =========================
   VALIDATION HELPERS
========================= */

const isValidIndianPhone = (value) => /^[6-9]\d{9}$/.test(value);

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const validateDoctorProfile = (data) => {
  const errors = {};
  const currentYear = new Date().getFullYear();
  const today = new Date().toISOString().split("T")[0];

  const firstName = String(data.first_name || "").trim();
  const lastName = String(data.last_name || "").trim();
  const email = String(data.email || "").trim();
  const registrationNumber = String(data.registration_number || "").trim();
  // const registrationCouncil = String(data.registration_council || "").trim();
  const qualification = String(data.qualification || "").trim();
  const pincode = String(data.pincode || "").trim();
  const city = String(data.city || "").trim();
  const state = String(data.state || "").trim();
  const country = String(data.country || "").trim();
  const address = String(data.address_line || "").trim();

  if (!firstName) {
    errors.first_name = "Please enter the doctor's first name.";
  } else if (firstName.length < 2) {
    errors.first_name = "First name must contain at least 2 characters.";
  } else if (firstName.length > 50) {
    errors.first_name = "First name cannot exceed 50 characters.";
  } else if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(firstName)) {
    errors.first_name =
      "Only letters, spaces, dots, apostrophes and hyphens are allowed.";
  } else if (!/^[A-Z]/.test(firstName)) {
    errors.first_name = "First name must start with a capital letter.";
  }

  if (!lastName) {
    errors.last_name = "Please enter the doctor's last name.";
  } else if (lastName.length < 2) {
    errors.last_name = "Last name must contain at least 2 characters.";
  } else if (lastName.length > 50) {
    errors.last_name = "Last name cannot exceed 50 characters.";
  } else if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(lastName)) {
    errors.last_name = "Please enter a valid last name.";
  }

  if (!data.dob) {
    errors.dob = "Please select the date of birth.";
  } else if (data.dob > today) {
    errors.dob = "Date of birth cannot be in the future.";
  } else {
    const dobDate = new Date(data.dob);
    const age = new Date().getFullYear() - dobDate.getFullYear();

    if (Number.isNaN(dobDate.getTime()) || age > 120) {
      errors.dob = "Please enter a valid date of birth.";
    }
  }

  if (!data.gender) {
    errors.gender = "Please select gender.";
  }

  if (!data.nationality?.trim()) {
    errors.nationality = "Please select nationality.";
  }

  if (!email) {
    errors.email = "Please enter an email address.";
  } else if (
    !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)
  ) {
    errors.email = "Please enter a valid email address.";
  }

  // if (
  //   !Array.isArray(data.languages_spoken) ||
  //   data.languages_spoken.length === 0
  // ) {
  //   errors.languages_spoken = "Please select at least one language.";
  // }

  if (!qualification) {
    errors.qualification = "Please enter your qualification.";
  } else if (qualification.length < 2 || qualification.length > 100) {
    errors.qualification =
      "Qualification must contain between 2 and 100 characters.";
  }

  if (!registrationNumber) {
    errors.registration_number = "Please enter your medical registration number.";
  } else if (!/^[A-Za-z0-9/-]{3,30}$/.test(registrationNumber)) {
    errors.registration_number =
      "Enter a valid registration number (letters, numbers, / and - only).";
  }

  // if (!registrationCouncil) {
  //   errors.registration_council = "Please enter your registration council.";
  // } else if (registrationCouncil.length < 2) {
  //   errors.registration_council =
  //     "Registration council must contain at least 2 characters.";
  // }

  // if (!data.registration_year) {
  //   errors.registration_year = "Please enter your registration year.";
  // } else if (
  //   !/^\d{4}$/.test(String(data.registration_year)) ||
  //   Number(data.registration_year) < 1900 ||
  //   Number(data.registration_year) > currentYear
  // ) {
  //   errors.registration_year =
  //     `Enter a valid registration year between 1900 and ${currentYear}.`;
  // }

  if (
    data.experience_years === "" ||
    data.experience_years === null ||
    data.experience_years === undefined
  ) {
    errors.experience_years = "Please enter years of experience.";
  } else if (
    !/^\d+(\.\d{1,2})?$/.test(String(data.experience_years)) ||
    Number(data.experience_years) > 60
  ) {
    errors.experience_years = "Experience must be between 0 and 60 years.";
  }

  // if (!data.practicing_since) {
  //   errors.practicing_since = "Please select your practice start date.";
  // } else if (data.practicing_since > today) {
  //   errors.practicing_since = "Practice start date cannot be in the future.";
  // }

  // if (!address) {
  //   errors.address_line = "Please enter your complete address.";
  // } else if (address.length < 5) {
  //   errors.address_line = "Address must contain at least 5 characters.";
  // } else if (address.length > 250) {
  //   errors.address_line = "Address cannot exceed 250 characters.";
  // }

  if (!city) {
    errors.city = "Please enter your city.";
  } else if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(city)) {
    errors.city = "Please enter a valid city name.";
  }

  if (!state) {
    errors.state = "Please enter your state.";
  } else if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(state)) {
    errors.state = "Please enter a valid state name.";
  }

  if (!pincode) {
    errors.pincode = "Please enter your 6-digit PIN code.";
  } else if (!/^[1-9]\d{5}$/.test(pincode)) {
    errors.pincode =
      "Invalid PIN code. Enter exactly 6 digits and do not start with 0.";
  }

  if (!country) {
    errors.country = "Please enter your country.";
  }

  // if (data.consultation_fee !== "" && data.consultation_fee !== null) {
  //   if (
  //     !/^\d+(\.\d{1,2})?$/.test(String(data.consultation_fee)) ||
  //     Number(data.consultation_fee) <= 0 ||
  //     Number(data.consultation_fee) > 100000
  //   ) {
  //     errors.consultation_fee =
  //       "Enter a valid consultation fee greater than ₹0.";
  //   }
  // }

  // if (data.followup_fee !== "" && data.followup_fee !== null) {
  //   if (
  //     !/^\d+(\.\d{1,2})?$/.test(String(data.followup_fee)) ||
  //     Number(data.followup_fee) < 0
  //   ) {
  //     errors.followup_fee = "Please enter a valid follow-up fee.";
  //   }
  // }

  // if (data.secondary_number) {
  //   if (!isValidIndianPhone(String(data.secondary_number))) {
  //     errors.secondary_number =
  //       "Enter a valid 10-digit secondary mobile number starting with 6–9.";
  //   }
  // }

  // const emergencyName = String(data.emergency_contact_name || "").trim();
  // const emergencyRelation = String(data.emergency_contact_relation || "").trim();
  // const emergencyPhone = String(data.emergency_contact_phone || "").trim();

  // const hasEmergencyDetails =
  //   emergencyName || emergencyRelation || emergencyPhone;

  // if (hasEmergencyDetails) {
  //   if (!emergencyName) {
  //     errors.emergency_contact_name =
  //       "Please enter the emergency contact person's name.";
  //   } else if (!/^[A-Za-z][A-Za-z\s.'-]{1,59}$/.test(emergencyName)) {
  //     errors.emergency_contact_name =
  //       "Please enter a valid emergency contact name.";
  //   }
  // }

  // if (
  //   !/^\d+$/.test(String(data.max_patients_per_day)) ||
  //   Number(data.max_patients_per_day) < 1 ||
  //   Number(data.max_patients_per_day) > 500
  // ) {
  //   errors.max_patients_per_day =
  //     "Maximum patients must be a whole number between 1 and 500.";
  // }

  // if (
  //   data.average_consultation_time !== "" &&
  //   data.average_consultation_time !== null
  // ) {
  //   if (
  //     !/^\d+$/.test(String(data.average_consultation_time)) ||
  //     Number(data.average_consultation_time) < 1 ||
  //     Number(data.average_consultation_time) > 240
  //   ) {
  //     errors.average_consultation_time =
  //       "Consultation time must be between 1 and 240 minutes.";
  //   }
  // }

  // if (
  //   data.ayurveda_practice_years !== "" &&
  //   data.ayurveda_practice_years !== null
  // ) {
  //   if (
  //     !/^\d+$/.test(String(data.ayurveda_practice_years)) ||
  //     Number(data.ayurveda_practice_years) > 100
  //   ) {
  //     errors.ayurveda_practice_years =
  //       "Ayurveda practice years must be between 0 and 100.";
  //   }
  // }

  if (data.sequence !== "" && data.sequence !== null) {
    if (!/^\d+$/.test(String(data.sequence)) || Number(data.sequence) < 0) {
      errors.sequence = "Sequence must be a valid non-negative number.";
    }
  }

  // [
  //   "linkedin_url",
  //   "twitter_url",
  //   "facebook_url",
  //   "instagram_url",
  // ].forEach((field) => {
  //   const value = String(data[field] || "").trim();

  //   if (value && !isValidUrl(value)) {
  //     errors[field] =
  //       `Please enter a valid ${field.replace("_url", "").replace("_", " ")} URL starting with https://`;
  //   }
  // });

  // if (data.bio && String(data.bio).trim().length > 1000) {
  //   errors.bio = "Bio cannot exceed 1000 characters.";
  // }

  return errors;
};

/* =========================
   REUSABLE FIELD COMPONENT
========================= */

const Field = ({
  label,
  name,
  type = "text",
  required = false,
  placeholder = "",
  children,
}) => {
  const {
    formData,
    handleChange,
    validationErrors,
    fieldRefs,
  } = useContext(DoctorFormContext);

  const isNumeric = [
    "pincode",
    "secondary_number",
    "emergency_contact_phone",
  ].includes(name);

  const maxLength =
    name === "pincode"
      ? 6
      : ["secondary_number", "emergency_contact_phone"].includes(name)
        ? 10
        : undefined;

  return (
    <div
      ref={(el) => {
        fieldRefs.current[name] = el;
      }}
      className={`edit-field ${validationErrors[name] ? "has-error" : ""}`}
    >
      <label>
        {label} {required && <span>*</span>}
      </label>

      {children || (
        <input
          type={isNumeric ? "text" : type}
          name={name}
          value={formData[name] ?? ""}
          onChange={handleChange}
          placeholder={placeholder || `Enter ${label}`}
          required={required}
          inputMode={isNumeric ? "numeric" : undefined}
          maxLength={maxLength}
        />
      )}

      {validationErrors[name] && (
        <small className="field-error">
          {validationErrors[name]}
        </small>
      )}
    </div>
  );
};

/* =========================
   SECTION COMPONENT
========================= */

const Section = ({ icon, title, children, className = "" }) => (
  <div className={`edit-section ${className}`}>
    <div className="edit-section-heading">
      <div className="edit-section-icon">{icon}</div>
      <h3>{title}</h3>
    </div>

    <div className="edit-section-content">{children}</div>
  </div>
);

/* =========================
   MAIN COMPONENT
========================= */

const DoctorEditprofile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const fieldRefs = useRef({});
  const imageObjectUrl = useRef(null);

  const [formData, setFormData] = useState(() => ({
    ...defaultDoctor,
    ...(location.state?.doctor || {}),
    health_diseases: normalizeHealthDiseases(
      location.state?.doctor?.health_diseases
    ),
  }));

  const [profileImage, setProfileImage] = useState(
    location.state?.doctor?.profile_image || ""
  );

  const [previewImage, setPreviewImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [languageDropdownOpen, setLanguageDropdownOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  const [diseaseList, setDiseaseList] = useState([]);
  const [diseaseDropdownOpen, setDiseaseDropdownOpen] = useState(false);
  const [diseaseSearch, setDiseaseSearch] = useState("");

  const languageOptions = [
    "English",
    "Hindi",
    "Tamil",
    "Telugu",
    "Malayalam",
    "Kannada",
    "Marathi",
    "Gujarati",
    "Bengali",
    "Punjabi",
  ];

  const handleNavigateDoctor = (doctorId) => {
    navigate(`/DoctorDetail/${doctorId}`);
  };

  /* =========================
     SCROLL TO ERROR
  ========================= */

  const scrollToError = (fieldName) => {
    setTimeout(() => {
      const element = fieldRefs.current[fieldName];

      if (!element) return;

      element.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      const input = element.matches("input, select, textarea")
        ? element
        : element.querySelector("input, select, textarea");

      if (input) {
        input.focus({ preventScroll: true });
      }
    }, 150);
  };

  /* =========================
     DISEASE TOGGLE
  ========================= */

  const handleDiseaseToggle = (diseaseId) => {
    setFormData((prev) => {
      const selected = normalizeHealthDiseases(prev.health_diseases);

      return {
        ...prev,
        health_diseases: selected.includes(diseaseId)
          ? selected.filter((item) => item !== diseaseId)
          : [...selected, diseaseId],
      };
    });
  };

  /* =========================
     VALIDATION
  ========================= */

  const runValidation = () => {
    const errors = validateDoctorProfile(formData);

    setValidationErrors(errors);

    const errorFields = Object.keys(errors);

    if (errorFields.length > 0) {
      const firstError = errorFields[0];
      const fieldLabel = fieldLabels[firstError] || firstError;

      toast.dismiss();

      toast.error(`${fieldLabel}: ${errors[firstError]}`, {
        autoClose: 4000,
      });

      scrollToError(firstError);

      return false;
    }

    return true;
  };

  /* =========================
     IMAGE UPLOAD
  ========================= */

  const uploadImage = async (file) => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return null;
    }

    try {
      const imageFormData = new FormData();

      imageFormData.append("image", file);
      imageFormData.append("dir", "doctors");

      const response = await fetch(`${BASE_URL}/user/upload/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: imageFormData,
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("superadmin_token");
        toast.error("Session expired. Please login again.");
        navigate("/login");
        return null;
      }

      const data = await response.json();

      if (!response.ok || data.success === false) {
        toast.error(data.message || "Image upload failed.");
        return null;
      }

      const imageUrl = data?.data?.url;

      if (!imageUrl) {
        toast.error("Image URL was not received from server.");
        return null;
      }

      return imageUrl;
    } catch (error) {
      console.error("Upload Error:", error);
      toast.error("Image upload failed.");
      return null;
    }
  };

  /* =========================
     PRAKRITI API
  ========================= */

  const getPrakritiList = async () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `${BASE_URL}/customers/prakriti/admin/analysis-contents/`,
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
        toast.error("Session expired. Please login again.");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success === false) {
        toast.error(data.message || "Failed to get Prakriti types.");
        return;
      }

      console.log("Prakriti Types:", data.data || []);
    } catch (error) {
      console.error("Prakriti Fetch Error:", error);
      toast.error("Failed to fetch Prakriti types.");
    }
  };

  /* =========================
     DISEASE API
     NO PAGINATION
     ONLY ACTIVE DISEASES
  ========================= */

  const getDiseaseList = async () => {
    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `${BASE_URL}/user/admin/health-disease/`,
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
        toast.error("Session expired. Please login again.");
        navigate("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success === false) {
        toast.error(data.message || "Failed to fetch diseases.");
        setDiseaseList([]);
        return;
      }

      // API results are used directly. No page/page_size parameters.
      // Support common API response shapes: data.results, data array,
      // or results at the root level.
      const allDiseases = Array.isArray(data?.data?.results)
        ? data.data.results
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.results)
            ? data.results
            : [];

      // Keep only records with an ID and an active status.
      const activeDiseases = allDiseases.filter(
        (disease) => disease?.id && disease.is_active === true
      );

      setDiseaseList(activeDiseases);

      console.log("Active Diseases:", activeDiseases);
    } catch (error) {
      console.error("Disease API Error:", error);
      toast.error("Failed to fetch diseases.");
      setDiseaseList([]);
    }
  };

  /* =========================
     INITIAL API CALLS
  ========================= */

  useEffect(() => {
    getPrakritiList();
    getDiseaseList();

    return () => {
      if (imageObjectUrl.current) {
        URL.revokeObjectURL(imageObjectUrl.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* =========================
     PREFILL DOCTOR DATA
  ========================= */

  useEffect(() => {
    if (location.state?.doctor) {
      const doctor = location.state.doctor;

      setFormData({
        ...defaultDoctor,
        ...doctor,

        // Convert disease objects into UUID strings.
        health_diseases: normalizeHealthDiseases(
          doctor.health_diseases
        ),

        languages_spoken: Array.isArray(doctor.languages_spoken)
          ? doctor.languages_spoken
          : [],

        specialized_bio: Array.isArray(doctor.specialized_bio)
          ? doctor.specialized_bio
          : [],

        consultation_modes: Array.isArray(doctor.consultation_modes)
          ? doctor.consultation_modes
          : [],

        specialized_therapies: Array.isArray(doctor.specialized_therapies)
          ? doctor.specialized_therapies
          : [],
      });

      setProfileImage(doctor.profile_image || "");
    }
  }, [location.state]);

  /* =========================
     HANDLE INPUT CHANGE
  ========================= */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    let updatedValue = type === "checkbox" ? checked : value;

    if (name === "first_name") {
      updatedValue = value
        .replace(/[^a-zA-Z\s.'-]/g, "")
        .replace(/^([a-z])/, (match) => match.toUpperCase());
    }

    if (name === "last_name") {
      updatedValue = value.replace(/[^a-zA-Z\s.'-]/g, "");
    }

    if (
      name === "secondary_number" ||
      name === "emergency_contact_phone"
    ) {
      updatedValue = value.replace(/\D/g, "").slice(0, 10);
    }

    if (name === "pincode") {
      updatedValue = value.replace(/\D/g, "").slice(0, 6);
    }

    if (name === "registration_year") {
      updatedValue = value.replace(/\D/g, "").slice(0, 4);
    }

    if (
      [
        "experience_years",
        "consultation_fee",
        "followup_fee",
        "max_patients_per_day",
        "average_consultation_time",
        "ayurveda_practice_years",
        "sequence",
      ].includes(name)
    ) {
      updatedValue = value.replace(/[^\d.]/g, "");
    }

    setFormData((prev) => ({
      ...prev,
      [name]: updatedValue,
    }));

    setValidationErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  /* =========================
     ARRAY CHANGE
  ========================= */

  const handleArrayChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    }));

    setValidationErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  /* =========================
     LANGUAGE TOGGLE
  ========================= */

  const handleLanguageToggle = (language) => {
    setFormData((prev) => {
      const selected = Array.isArray(prev.languages_spoken)
        ? prev.languages_spoken
        : [];

      return {
        ...prev,
        languages_spoken: selected.includes(language)
          ? selected.filter((item) => item !== language)
          : [...selected, language],
      };
    });

    setValidationErrors((prev) => ({
      ...prev,
      languages_spoken: "",
    }));
  };

  /* =========================
     IMAGE CHANGE
  ========================= */

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/jpg", "image/webp"].includes(
        file.type
      )
    ) {
      toast.error("Please upload a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile image cannot exceed 5 MB.");
      e.target.value = "";
      return;
    }

    if (imageObjectUrl.current) {
      URL.revokeObjectURL(imageObjectUrl.current);
    }

    const objectUrl = URL.createObjectURL(file);
    imageObjectUrl.current = objectUrl;

    setFormData((prev) => ({
      ...prev,
      profile_image: file,
    }));

    setPreviewImage(objectUrl);
  };

  /* =========================
     BACKEND ERRORS
  ========================= */

  const showBackendErrors = (data) => {
    const backendErrors =
      data?.errors ||
      (typeof data?.detail === "object" ? data.detail : null) ||
      data?.data?.errors ||
      null;

    if (
      backendErrors &&
      typeof backendErrors === "object" &&
      !Array.isArray(backendErrors)
    ) {
      const formattedErrors = {};

      Object.entries(backendErrors).forEach(([key, value]) => {
        if (["non_field_errors", "detail"].includes(key)) return;

        formattedErrors[key] = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "string"
            ? value
            : JSON.stringify(value);
      });

      setValidationErrors((prev) => ({
        ...prev,
        ...formattedErrors,
      }));

      const firstError = Object.keys(formattedErrors)[0];

      if (firstError) {
        const label = fieldLabels[firstError] || firstError;

        toast.dismiss();
        toast.error(`${label}: ${formattedErrors[firstError]}`, {
          autoClose: 4000,
        });

        scrollToError(firstError);
        return;
      }

      const generalError =
        backendErrors.non_field_errors ||
        backendErrors.detail ||
        data.message;

      toast.error(
        Array.isArray(generalError)
          ? generalError.join(", ")
          : generalError || "Unable to update doctor profile."
      );

      return;
    }

    if (typeof data?.detail === "string") {
      toast.error(data.detail);
      return;
    }

    toast.error(data?.message || "Unable to update doctor profile.");
  };

  /* =========================
     SUBMIT FORM
  ========================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!runValidation()) return;

    const token = sessionStorage.getItem("superadmin_token");

    if (!token) {
      toast.error("Session expired. Please login again.");
      navigate("/login");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...formData,

        // Always send disease UUIDs, never objects.
        health_diseases: normalizeHealthDiseases(
          formData.health_diseases
        ),

        languages_spoken: formData.languages_spoken || [],
        specialized_bio: formData.specialized_bio || [],
        specialized_therapies: formData.specialized_therapies || [],
        consultation_modes: formData.consultation_modes || [],
      };

      delete payload.profile_image;
      delete payload.profile_file;

      if (formData.profile_image instanceof File) {
        const uploadedImage = await uploadImage(formData.profile_image);

        if (!uploadedImage) return;

        payload.profile_image = uploadedImage;
      }

      const response = await fetch(
        `${BASE_URL}/doctors/admin/doctor/?id=${id}`,
        {
          method: "PATCH",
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

      const data = await response.json();

      if (!response.ok || data.success === false) {
        showBackendErrors(data);
        return;
      }

      toast.success(
        data.message || "Doctor profile updated successfully!"
      );

      navigate("/Doctor");
    } catch (error) {
      console.error("Doctor Update Error:", error);
      toast.error("Unable to update doctor profile.");
    } finally {
      setSaving(false);
    }
  };

  /* =========================
     CONTEXT VALUE
  ========================= */

  const contextValue = {
    formData,
    handleChange,
    validationErrors,
    fieldRefs,
  };

  /* =========================
     DISEASE SEARCH RESULTS
  ========================= */

  const filteredDiseases = diseaseList.filter(
    (item) =>
      item.is_active === true &&
      item.name?.toLowerCase().includes(diseaseSearch.toLowerCase())
  );

  const selectedDiseaseIds = normalizeHealthDiseases(
    formData.health_diseases
  );

  return (
    <DoctorFormContext.Provider value={contextValue}>
      <div className="edit-doctor-page">

        {/* HEADER */}

        <div className="edit-doctor-header">
          <div className="edit-page-title">
            <button
              type="button"
              className="edit-back-btn"
              onClick={() => navigate("/Doctor")}
            >
              <FaArrowLeft />
            </button>

            <h2>Edit Doctor Profile</h2>
          </div>

          <button
            type="button"
            className="view-profile-btn"
            onClick={() => handleNavigateDoctor(id)}
          >
            <FaEye /> View Profile
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>

          {/* BASIC DETAILS */}

          <div className="edit-top-grid">

            <Section
              icon={<FaUser />}
              title="Basic Details"
              className="basic-details-section"
            >
              <div className="basic-details-layout">

                <div className="doctor-photo-area">
                  <div className="doctor-photo-preview">
                    {previewImage || profileImage ? (
                      <img
                        src={previewImage || profileImage}
                        alt="Doctor"
                      />
                    ) : (
                      <FaUser />
                    )}
                  </div>

                  <label className="change-photo-btn">
                    <FaCamera /> Change Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                    />
                  </label>
                </div>

                <div className="basic-fields">

                  <div className="edit-form-grid three-columns">

                    <Field label="Title" name="title" required>
                      <select
                        name="title"
                        value={formData.title || "Dr."}
                        onChange={handleChange}
                      >
                        <option>Dr.</option>
                        <option>Mr.</option>
                        <option>Ms.</option>
                        <option>Mrs.</option>
                      </select>
                    </Field>

                    <Field label="First Name" name="first_name" required />

                    <Field label="Last Name" name="last_name" required />

                  </div>

                  <div className="edit-form-grid three-columns">

                    <Field
                      label="Date of Birth"
                      name="dob"
                      type="date"
                      required
                    />

                    <Field label="Gender" name="gender" required>
                      <select
                        name="gender"
                        value={formData.gender || ""}
                        onChange={handleChange}
                      >
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>

                    <Field
                      label="Nationality"
                      name="nationality"
                      required
                    >
                      <select
                        name="nationality"
                        value={formData.nationality || ""}
                        onChange={handleChange}
                      >
                        <option value="">Select Nationality</option>
                        <option value="Indian">Indian</option>
                        <option value="Other">Other</option>
                      </select>
                    </Field>

                  </div>

                  <div className="edit-form-grid languages-grid">

                    <Field
                      label="Consultation Fee"
                      name="consultation_fee"
                    />

                    <Field
                      label="Email Address"
                      name="email"
                      type="email"
                      required
                    />

                  </div>

                  {/* LANGUAGES */}

                  <div
                    ref={(el) => {
                      fieldRefs.current.languages_spoken = el;
                    }}
                    className={`edit-field language-field ${
                      validationErrors.languages_spoken ? "has-error" : ""
                    }`}
                  >
                    <label>
                      Languages Spoken <span>*</span>
                    </label>

                    <div className="language-select-wrapper">

                      <div
                        className="language-select-input"
                        tabIndex={0}
                        onClick={() =>
                          setLanguageDropdownOpen(!languageDropdownOpen)
                        }
                      >
                        <div className="language-chips">
                          {(formData.languages_spoken || []).length > 0 ? (
                            formData.languages_spoken.map((language) => (
                              <span
                                className="language-chip"
                                key={language}
                              >
                                {language}

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleLanguageToggle(language);
                                  }}
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="language-placeholder">
                              Select Languages
                            </span>
                          )}
                        </div>

                        <span className="language-arrow">⌄</span>
                      </div>

                      {languageDropdownOpen && (
                        <div className="language-dropdown">
                          {languageOptions.map((language) => (
                            <label
                              key={language}
                              className="language-option"
                            >
                              <input
                                type="checkbox"
                                checked={(
                                  formData.languages_spoken || []
                                ).includes(language)}
                                onChange={() =>
                                  handleLanguageToggle(language)
                                }
                              />

                              {language}
                            </label>
                          ))}
                        </div>
                      )}

                    </div>

                    {validationErrors.languages_spoken && (
                      <small className="field-error">
                        {validationErrors.languages_spoken}
                      </small>
                    )}
                  </div>

                </div>
              </div>
            </Section>

            {/* PROFESSIONAL INFO */}

            <Section
              icon={<FaBriefcaseMedical />}
              title="Professional Info"
            >
              <div className="edit-form-grid two-columns">

                <Field
                  label="Qualification"
                  name="qualification"
                  required
                />

                <Field
                  label="Registration Number"
                  name="registration_number"
                  required
                />

                <Field
                  label="Registration Council"
                  name="registration_council"
                 
                />

                <Field
                  label="Registration Year"
                  name="registration_year"
                  type="text"
                
                />

                <Field
                  label="Experience (Years)"
                  name="experience_years"
                  required
                />

                <Field
                  label="Practice Since"
                  name="practicing_since"
                  type="date"
                
                />

                <Field
                  label="Max Patients Per Day"
                  name="max_patients_per_day"
                  type="number"
                />

                <Field
                  label="Sequence"
                  name="sequence"
                  type="number"
                  required
                />

                <Field
                  label="Follow-up Fee"
                  name="followup_fee"
                />

                <Field
                  label="Average Consultation Time (Minutes)"
                  name="average_consultation_time"
                />

              </div>
            </Section>

          </div>

          {/* ADDRESS AND CONTACT */}

          <div className="edit-middle-grid">

            <Section
              icon={<FaMapMarkerAlt />}
              title="Address"
            >
              <div className="edit-address-layout">

                <Field
                  label="Address Line"
                  name="address_line"
                >
                  <textarea
                    name="address_line"
                    value={formData.address_line || ""}
                    onChange={handleChange}
                    rows={3}
                    maxLength={250}
                    placeholder="Enter complete address"
                  />
                </Field>

                <Field label="City" name="city" required />

                <Field label="State" name="state" required />

                <Field label="Pincode" name="pincode" required>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode || ""}
                    onChange={handleChange}
                    placeholder="Enter 6-digit PIN Code"
                    inputMode="numeric"
                    maxLength={6}
                  />
                </Field>

                <Field label="Country" name="country" required />

              </div>
            </Section>

            <Section
              icon={<FaPhone />}
              title="Contact & Emergency"
            >
              <div className="contact-emergency-wrapper">

                <div className="edit-form-grid contact-emergency-grid">

                  <Field
                    label="Secondary Number"
                    name="secondary_number"
                  >
                    <input
                      type="text"
                      name="secondary_number"
                      value={formData.secondary_number || ""}
                      onChange={handleChange}
                      placeholder="Enter 10-digit number"
                      inputMode="numeric"
                      maxLength={10}
                    />
                  </Field>

                  <Field
                    label="Emergency Contact Name"
                    name="emergency_contact_name"
                  />

                  <Field
                    label="Emergency Contact Relation"
                    name="emergency_contact_relation"
                  />

                  <Field
                    label="Emergency Contact Phone"
                    name="emergency_contact_phone"
                  >
                    <input
                      type="text"
                      name="emergency_contact_phone"
                      value={formData.emergency_contact_phone || ""}
                      onChange={handleChange}
                      placeholder="Enter 10-digit number"
                      inputMode="numeric"
                      maxLength={10}
                    />
                  </Field>

                </div>

                {/* SOCIAL MEDIA */}

                <div className="social-media-wrapper">

                  <div className="social-media-heading">
                    <h4>Social Media</h4>
                    <p>Add doctor's social media profile links</p>
                  </div>

                  <div className="edit-form-grid two-columns">

                    <Field
                      label="LinkedIn URL"
                      name="linkedin_url"
                      type="url"
                      placeholder="https://www.linkedin.com/in/username"
                    />

                    <Field
                      label="Twitter URL"
                      name="twitter_url"
                      type="url"
                      placeholder="https://twitter.com/username"
                    />

                    <Field
                      label="Facebook URL"
                      name="facebook_url"
                      type="url"
                      placeholder="https://www.facebook.com/username"
                    />

                    <Field
                      label="Instagram URL"
                      name="instagram_url"
                      type="url"
                      placeholder="https://www.instagram.com/username"
                    />

                  </div>

                </div>

              </div>
            </Section>

          </div>

          {/* SPECIALIZATION */}

          <Section
            icon={<FaStethoscope />}
            title="Specialization & Practice"
          >
            <div className="edit-specialization-layout">

              <Field label="Bio" name="bio">
                <textarea
                  name="bio"
                  value={formData.bio || ""}
                  onChange={handleChange}
                  rows={3}
               
                  placeholder="Enter doctor bio"
                />
              </Field>

              <Field
                label="Specialized Bio"
                name="specialized_bio"
              >
                <textarea
                  name="specialized_bio"
                  value={
                    Array.isArray(formData.specialized_bio)
                      ? formData.specialized_bio.join(", ")
                      : formData.specialized_bio || ""
                  }
                  onChange={(e) =>
                    handleArrayChange("specialized_bio", e.target.value)
                  }
                  rows={3}
                  placeholder="Enter specialized bio"
                />
              </Field>

              {/* HEALTH DISEASES */}

              <div className="doctor-health-disease-wrapper">
                <label className="doctor-health-disease-label">
                  Health Diseases
                </label>

                <div className="doctor-health-disease-dropdown">

                  <div
                    className="doctor-health-disease-select"
                    onClick={() =>
                      setDiseaseDropdownOpen((prev) => !prev)
                    }
                  >
                    <div className="doctor-health-disease-selected-chips">

                      {selectedDiseaseIds.length > 0 ? (
                        selectedDiseaseIds.map((diseaseId) => {
                          const disease = diseaseList.find(
                            (item) => item.id === diseaseId
                          );

                          // Keep a visible fallback for prefilled IDs that
                          // are not present in the active-disease response.
                          if (!disease) {
                            return (
                              <span
                                className="doctor-health-disease-chip"
                                key={diseaseId}
                                title="This disease is not available in the active disease list"
                              >
                                Unavailable disease
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDiseaseToggle(diseaseId);
                                  }}
                                >
                                  ×
                                </button>
                              </span>
                            );
                          }

                          return (
                            <span
                              className="doctor-health-disease-chip"
                              key={diseaseId}
                            >
                              {disease.name}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDiseaseToggle(diseaseId);
                                }}
                              >
                                ×
                              </button>
                            </span>
                          );
                        })
                      ) : (
                        <span className="doctor-health-disease-placeholder">
                          Select Health Diseases
                        </span>
                      )}

                    </div>

                    <span className="doctor-health-disease-arrow">
                      ⌄
                    </span>
                  </div>

                  {diseaseDropdownOpen && (
                    <div className="doctor-health-disease-options">

                      <input
                        type="text"
                        className="doctor-health-disease-search"
                        placeholder="Search diseases..."
                        value={diseaseSearch}
                        onChange={(e) =>
                          setDiseaseSearch(e.target.value)
                        }
                      />

                      {filteredDiseases.length > 0 ? (
                        filteredDiseases.map((item) => (
                          <label
                            className="doctor-health-disease-option"
                            key={item.id}
                          >
                            <input
                              type="checkbox"
                              checked={selectedDiseaseIds.includes(item.id)}
                              onChange={() =>
                                handleDiseaseToggle(item.id)
                              }
                            />

                            <span>{item.name}</span>
                          </label>
                        ))
                      ) : (
                        <p className="doctor-health-disease-empty">
                          No active diseases found.
                        </p>
                      )}

                    </div>
                  )}

                </div>
              </div>

              <Field
                label="Ayurveda Practice Years"
                name="ayurveda_practice_years"
              >
                <input
                  type="number"
                  name="ayurveda_practice_years"
                  value={formData.ayurveda_practice_years ?? ""}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  placeholder="Enter practice years"
                />
              </Field>

              <div className="edit-specialization-toggles">

                <div className="edit-specialization-toggle-item">
                  <label>Is Panchakarma Certified</label>

                  <label className="edit-toggle">
                    <input
                      type="checkbox"
                      name="is_panchakarma_certified"
                      checked={!!formData.is_panchakarma_certified}
                      onChange={handleChange}
                    />
                    <span></span>
                  </label>
                </div>

                <div className="edit-specialization-toggle-item">
                  <label>Is Dietitian</label>

                  <label className="edit-toggle">
                    <input
                      type="checkbox"
                      name="is_dietitian"
                      checked={!!formData.is_dietitian}
                      onChange={handleChange}
                    />
                    <span></span>
                  </label>
                </div>

              </div>

            </div>
          </Section>

          {/* FOOTER */}

          <div className="edit-footer">

            <button
              type="button"
              className="edit-cancel-btn"
              onClick={() => navigate("/Doctor")}
              disabled={saving}
            >
              <FaTimes /> Cancel
            </button>

            <button
              type="submit"
              className="edit-update-btn"
              disabled={saving}
            >
              <FaCheck />
              {saving ? "Updating..." : "Update Profile"}
            </button>

          </div>

        </form>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3500}
        theme="colored"
        newestOnTop
        closeOnClick
      />
    </DoctorFormContext.Provider>
  );
};

export default DoctorEditprofile;
