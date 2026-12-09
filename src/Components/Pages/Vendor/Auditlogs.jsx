import React, { useState } from "react";
import VendorAuditlogs from "./VendorAuditlogs";
import InventoryAuditlog from "./InventoryAuditlog";
import "../Doctor/DoctorAuditLog.css";
import VendorAuditLogs from "./VendorAuditlogs";

const Auditlogs = ({ vendorId, BASE_URL }) => {
  const [activeTab, setActiveTab] = useState("vendor");

  return (
    <div className="consultation-main-card">

      <div className="doctor-audit-header">
        <div>
          <h2>Audit Logs</h2>
          <p>Track vendor and inventory activities</p>
        </div>
      </div>

      <div className="audit-tabs">
        <button
          className={activeTab === "vendor" ? "active" : ""}
          onClick={() => setActiveTab("vendor")}
        >
          Vendor
        </button>

        <button
          className={activeTab === "inventory" ? "active" : ""}
          onClick={() => setActiveTab("inventory")}
        >
          Inventory
        </button>
      </div>

      {activeTab === "vendor" && (
        <VendorAuditLogs
          vendorId={vendorId}
          BASE_URL={BASE_URL}
        />
      )}

      {activeTab === "inventory" && (
        <InventoryAuditlog
          vendorId={vendorId}
          BASE_URL={BASE_URL}
        />
      )}

    </div>
  );
};

export default Auditlogs;