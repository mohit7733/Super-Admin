import * as XLSX from "xlsx";
import { useState, useEffect, useRef } from "react";
import { toast } from 'react-toastify';
import BASE_URL from "../../../Base";
import { apiFetch } from "../../../fetchapi";
import { BsSearch, BsThreeDots, BsThreeDotsVertical,BsDownload } from "react-icons/bs";

import { FaUsers, FaChartLine, FaCalendarAlt,  } from 'react-icons/fa';
import { FaEdit } from "react-icons/fa";
import { FiTrash2 } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { FaEye } from "react-icons/fa";

const Patient = () => {
  const [patientdata, setPatientData] = useState([]);
  const [patientError, setPatientError] = useState(null);
  const [patientloading, setPatientLoading] = useState(true);
  const [Addform, setAddform] = useState(false);
  const [editForm, setEditForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const patienttableRef = useRef(null);
  const [Currentpage, setCurrentpage] = useState(1);
  const [previousPage, setPreviousPage] = useState(null);
  const [Nextpage, setNextPage] = useState(null);
  const pagesize = 10;
  const [Count, setCount] = useState(0);
  const totalPages = Math.ceil(Count / pagesize);
  const [AddError, setAddError] = useState({});
const [patientStats, setPatientStats] = useState({
  total: 0,
  active: 0,
  inactive: 0,
});
  const [newPatient, setNewPatient] = useState({
    name: '',
    gender: '',
    age: '',
    description: '',
    relation: ''
  });
  const[PatientStatusModal,setPatientStatusModal]=useState(false);
  const[IsUpdating,setIsUpdating]=useState(false);


  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewPatient((prev) => ({ ...prev, [name]: value }));
  };
  const fetchOnce = useRef();
  const navigate = useNavigate();
   const handleNavigate = (id) => {
    console.log(id)
    navigate(`/patientdetail/${id}`)
  }


  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

 
const getAllpatientList = async (page = 1, search = searchTerm) => {
  const token = sessionStorage.getItem("superadmin_token");

  if (!token) {
    toast.error("Session expired. Please login again");
    sessionStorage.removeItem("superadmin_token");
    navigate("/login");
    return;
  }

  setPatientLoading(true);
  setPatientError(null);

  try {
    const response = await fetch(
      `${BASE_URL}/patients/admin/patients/?page=${page}&search=${encodeURIComponent(search)}`,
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

    // Session validation
    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("superadmin_token");
      toast.error("Session expired. Please login again");
      navigate("/login");
      return;
    }

    const data = await response.json();

    console.log("Patient API Response:", data);

    if (!response.ok || !data?.success) {
      throw new Error(data?.message || "Failed to fetch patient data");
    }

    
    setPatientData(data?.data?.results || []);

    setCount(data?.data?.count || 0);

   
    setPatientStats({
      total: data?.data?.total_counts?.total ?? 0,
      active: data?.data?.total_counts?.active ?? 0,
      inactive: data?.data?.total_counts?.inactive ?? 0,
    });

    
    setNextPage(data?.data?.next || null);
    setPreviousPage(data?.data?.previous || null);
    setCurrentpage(page);

  } catch (error) {
    console.error("Patient Fetch Error:", error);

    setPatientError(
      error.message || "Something went wrong while fetching patient data."
    );

    setPatientData([]);
    setCount(0);

    toast.error("Failed to fetch patient data", {
      position: "top-center",
      autoClose: 2000,
    });

  } finally {
    setPatientLoading(false);
  }
};

useEffect(() => {
  const delay = setTimeout(() => {
    if (searchTerm.trim() === "") {
      getAllpatientList(1, "");
      return;
    }

    if (searchTerm.trim().length >= 3) {
      getAllpatientList(1, searchTerm);
    }
  }, 500);

  return () => clearTimeout(delay);
}, [searchTerm]);
 const handleToggle = async (id, currentStatus) => {
  const token = sessionStorage.getItem("superadmin_token");
  if(!token){
    toast.error("Session Expired,please login Again");
    navigate("/login");
    return;
  }
if(IsUpdating)return;
setIsUpdating(true);

  try {
    const response = await fetch(
     `${BASE_URL}/patients/admin/patients/?id=${id}`,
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
    console.log(data);

    toast.success("Status updated successfully");
    setPatientStatusModal(false);
setSelectedPatient(null);

    getAllpatientList(Currentpage, searchTerm);
    
  } catch (error) {
    console.error(error);
    toast.error("Failed to update status");
  }
  finally{
    setIsUpdating(false)
  }
};

  return (
    <>
      <div className="page-header">
        <h1>Patient</h1>
      </div>

     
<div className="stats2-grid">

  
  <div className="stat2-card" style={{ borderTopColor: "#0D614E" }}>
    <div
      className="stat2-icon"
      style={{ background: "#0D614E20", color: "#0D614E" }}
    >
      <FaUsers size={16} />
    </div>

    <div className="stat2-info">
      <h3>Total Patients</h3>
      <div className="stat2-value">
        {patientStats.total}
      </div>
    </div>
  </div>

  {/* Active Patients */}
  <div className="stat2-card" style={{ borderTopColor: "#16A34A" }}>
    <div
      className="stat2-icon"
      style={{ background: "#16A34A20", color: "#16A34A" }}
    >
      <FaChartLine size={16} />
    </div>

    <div className="stat2-info">
      <h3>Active Patients</h3>
      <div className="stat2-value">
        {patientStats.active}
      </div>
    </div>
  </div>

  {/* Inactive Patients */}
  <div className="stat2-card" style={{ borderTopColor: "#DC2626" }}>
    <div
      className="stat2-icon"
      style={{ background: "#DC262620", color: "#DC2626" }}
    >
      <FaCalendarAlt size={16} />
    </div>

    <div className="stat2-info">
      <h3>Inactive Patients</h3>
      <div className="stat2-value">
        {patientStats.inactive}
      </div>
    </div>
  </div>

</div>


      <div className="controls-section">
        <div className="search-wrapper">
          <BsSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search patient by name ,phone number..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}

          />

        </div>
        <div className="action-buttons">
          {/* <button className="add-customer-btn" onClick={() => setAddform(true)}>
            + Add Patient
          </button> */}


          {/* <button className="btn-secondary" onClick={handleDownload}>
            Export Details
          </button> */}

                    {/* <button className="btn-secondary" >
                      <BsDownload size={16} />
                      Export Details
                    </button> */}
        </div>


      </div>
      <table className="data-table" >
        <thead>
          <tr>
            <th> Id</th>
            <th>Patient Name</th>
            <th>Gender</th>
        
            <th> Relation</th>
            <th> Phone Number</th>
            <th>Status</th>
            <th>Action</th>
           
          </tr>
        </thead>
        <tbody>
          {patientloading ? (
            Array(3).fill(0).map((_, i) => (
              <tr key={i}>
                <td colSpan="10"><div className="skeleton-row"></div></td>
              </tr>
            ))
          ) : patientError ? (
            <tr>
              <td colSpan="6" style={{ color: "red" }}>
                {patientError}
              </td>
            </tr>
          ) : patientdata?.length > 0 ? (
            patientdata?.map((patient, index) =>
            (
              <tr key={patient?.id}>
                <td>{index + 1}</td>
            <td>
  {[patient?.first_name, patient?.last_name]
    .filter(Boolean)
    .join(" ") || "N/A"}
</td>
                <td>{patient?.gender}</td>
              
                <td>{patient.relation}</td>
              
               
<td>{patient?.phone_number}</td>


                 
             
                  <td>
          <label className="switch">
            <input
              type="checkbox"
              checked={patient.is_active}

               onChange={() => {
  setSelectedPatient(patient);
  setPatientStatusModal(true);}}
            
            />
            <span className="slider round"></span>
          </label>
        </td>


 <td>
<div className="action-buttons">
     <button className="action-btn view" title=" View product details "onClick={()=>handleNavigate(patient.id)} >
       <FaEye/>
     </button>
       

</div>
      
  </td>

              </tr>
            )
            )
          ) : (
            <tr>
              <td colSpan="6" style={{ textAlign: "center" }}>
                No Data Found
              </td>
            </tr>
          )}
        </tbody>


      </table>
     {totalPages > 1 && (
  <div className="order-pagination-container">

   
    <div className="order-pagination-info">
      Showing{" "}
      <strong>
        {Count === 0
          ? 0
          : (Currentpage - 1) * pagesize + 1}
      </strong>{" "}
      to{" "}
      <strong>
        {Math.min(Currentpage * pagesize, Count)}
      </strong>{" "}
      of <strong>{Count}</strong> patients
    </div>

 
    <div className="order-pagination-buttons">

    
      <button
        className="order-pagination-btn order-pagination-arrow"
        disabled={!previousPage || patientloading}
        onClick={() =>
          getAllpatientList(Currentpage - 1, searchTerm)
        }
      >
        ‹
      </button>

      
      <button
        className={`order-pagination-btn ${
          Currentpage === 1
            ? "order-pagination-active"
            : ""
        }`}
        disabled={patientloading}
        onClick={() =>
          getAllpatientList(1, searchTerm)
        }
      >
        1
      </button>

     
      {Currentpage > 3 && (
        <span className="order-pagination-dots">
          ...
        </span>
      )}

     
      {Array.from(
        { length: totalPages },
        (_, index) => index + 1
      )
        .filter((page) => {
          return (
            page !== 1 &&
            page !== totalPages &&
            page >= Currentpage - 1 &&
            page <= Currentpage + 1
          );
        })
        .map((page) => (
          <button
            key={page}
            className={`order-pagination-btn ${
              Currentpage === page
                ? "order-pagination-active"
                : ""
            }`}
            disabled={patientloading}
            onClick={() =>
              getAllpatientList(page, searchTerm)
            }
          >
            {page}
          </button>
        ))}

      {/* RIGHT DOTS */}
      {Currentpage < totalPages - 2 && (
        <span className="order-pagination-dots">
          ...
        </span>
      )}

      {/* LAST PAGE */}
      {totalPages > 1 && (
        <button
          className={`order-pagination-btn ${
            Currentpage === totalPages
              ? "order-pagination-active"
              : ""
          }`}
          disabled={patientloading}
          onClick={() =>
            getAllpatientList(totalPages, searchTerm)
          }
        >
          {totalPages}
        </button>
      )}

      {/* NEXT */}
      <button
        className="order-pagination-btn order-pagination-arrow"
        disabled={!Nextpage || patientloading}
        onClick={() =>
          getAllpatientList(Currentpage + 1, searchTerm)
        }
      >
        ›
      </button>

    </div>
  </div>
)}

      {/* {Addform && (

        <div className="modal">
          <form className="customer-form" onSubmit={handleAddPatient}>
            <h3>Add New Patient</h3>

            <label>Name:</label>
            <input
              type="text"
              name="name"
              value={newPatient.name}
              onChange={handleInputChange}

            />
            {AddError?.name && <p className="error">{AddError.name}</p>}

            <label>Age:</label>
            <input
              type="number"
              name="age"
              value={newPatient.age}
              onChange={handleInputChange}
              required
            />
            {AddError?.age && <p className="error">{AddError.age}</p>}

            <label>Gender:</label>
            <select
              name="gender"
              value={newPatient.gender}
              onChange={handleInputChange}

            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>

            </select>
            {AddError?.gender && <p className="error">{AddError.gender} </p>}


            <label> Relation</label>
            <select
              name="relation"
              value={newPatient.relation}
              onChange={handleInputChange}
            >
              <option value=""> Select Relation from given Option</option>
              <option value="self"> Self</option>
              <option value="father"> Father</option>
              <option value="mother"> Mother</option>
              <option value="other">Other</option>
            </select>
            <label>Description:</label>
            <textarea
              name="description"
              value={newPatient.description}
              onChange={handleInputChange}
            />



            {AddError?.description && <p className="error">{AddError.description}</p>}
            <div className="form-buttons">

              <button type="submit">Add Patient</button>
              <button type="button" onClick={() => setAddform(false)}>Cancel</button>
            </div>
          </form>

        </div>
      )} */}


      {/* {editForm && selectedPatient && (
        <div className="modal">
          <form className='customer-form' onSubmit={handleEditPatient}>
            <h2>Edit Patient</h2>
            <label>Name:</label>
            <input
              type="text"
              name="name"
              value={selectedPatient.name}
              onChange={handleEditInputChange}

            />


            <label>Gender:</label>
            <select
              name="gender"
              value={selectedPatient.gender}
              onChange={handleEditInputChange}
              required
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>



            <label>Age:</label>
            <input
              type="number"
              name="age"
              value={selectedPatient.age}
              onChange={handleEditInputChange}
              required
            />

            <label>Relation:</label>
            <label> Relation</label>
            <select
              name="relation"
              value={newPatient.relation}
              onChange={handleEditInputChange}
            >
              <option value=""> Select Relation from given Option</option>
              <option value="self"> Self</option>
              <option value="father"> Father</option>
              <option value="mother"> Mother</option>
              <option value="other">Other</option>
            </select>

            <label>Description:</label>
            <textarea
              name="description"
              value={selectedPatient.description}
              onChange={handleEditInputChange}
            />


            <div className="form-buttons">

              <button type="submit">Save Changes</button>
              <button type="button" onClick={() => setEditForm(false)}>Cancel</button>
            </div>
          </form>

        </div>
      )} */}


{/* 
      {deleteConfirmModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Are you sure you want to delete this patient?</h3>
            <div className="form-buttons">
              <button
                className="otp-btn verify-btn"
                onClick={() => {
                  handlePatientDelete(selectedPatientId);
                  setDeleteConfirmModal(false);
                }}
              >
                Yes
              </button>
              <button onClick={() => setDeleteConfirmModal(false)}>No</button>
            </div>
          </div>
        </div>
      )} */}

       {PatientStatusModal &&selectedPatient && (
   <div
    className="activeModal-overlay"
    onClick={() => {
      setPatientStatusModal(false);
      setSelectedPatient(null);
    }}
  >
    <div
      className="activeModal"
      onClick={(e) => e.stopPropagation()}
    >

      <button
        className="activeModal-close"
        onClick={() => {
          setPatientStatusModal(false);
          setSelectedPatient(null);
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
            selectedPatient.is_active
              ? "inactive-text"
              : "active-text"
          }
        >
          {selectedPatient.is_active
            ? " Inactive "
            : " Active "}
        </span>
        this Customer?
      </p>

      <div className="activeModal-card">
        <h4>{selectedPatient.first_name}</h4>
     
      </div>

      <div className="activeModal-footer">
        <button
          className="activeModal-cancel"
          onClick={() => {
            setPatientStatusModal(false);
            setSelectedPatient(null);
          }}
        >
          Cancel
        </button>

     <button
  disabled={IsUpdating}
  className={`activeModal-confirm ${
    selectedPatient.is_active
      ? "deactivate-btn"
      : "activate-btn"
  }`}
  onClick={() => {
    handleToggle(
    selectedPatient.id,
      selectedPatient.is_active
    );
  }}
>
  {IsUpdating
    ? "Updating..."
    : `Yes, ${
        selectedPatient.is_active
          ? "Deactivate"
          : "Activate"
      }`}
</button>
      </div>

    </div>
  </div>
)}





    </>
  )
}

export default Patient;

