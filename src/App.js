

import './App.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import AllNotification from './Components/Pages/Header/AllNotification';
import PanelDiscussion from './Components/Pages/Doctor/PanelDisscussion';

import Sidebar from './Components/Sidebar/Sidebar';
import Appmangement from './Components/Pages/App/Appmangement';
import Header from './Components/Pages/Header/Header'
import PolicyHistory from './Components/Pages/Policy/PolicyHistory';

import Login from './Components/Pages/Auth/login';
import ProtectedRoute from './Components/Pages/Auth/ProtectedRoute';
import Register from './Components/Pages/Auth/Register';
import Admin from './Components/Pages/Admin/Admin'

import ApproveMedicine from './Components/Pages/Mangement/ApproveMedicine';
import Product from './Components/Pages/Product/Product';

import OrderRefundRequest from './Components/Pages/Order/OrderRefundRequest';
import Customer from './Components/Pages/Customer/Customer'
import CustomerDetailPage from './Components/Pages/Customer/CustomerDetailPage';

import Vendor from './Components/Pages/Vendor/Vendor';


import Doctor from './Components/Pages/Doctor/Doctor';
import DoctorDetail from './Components/Pages/Doctor/DoctorDetail';
import ActiveOrders from './Components/Pages/Order/ActiveOrders';

import MangementHistory from './Components/Pages/Mangement/MangementHistory';
import Patient from './Components/Pages/Patient/Patient';


import PackageDetails from './Components/Pages/Packages/PackageDetails'

import History from './Components/Pages/History/History';
import Items from './Components/Pages/History/Items';

import Wellnesscenter from './Components/Pages/Wellnesscenter/Wellnesscenter';
import StarRating from './Components/Pages/Wellnesscenter/StarRating';

import Dashboard from './Components/Pages/Dashboard/Dashboard'
import Support from './Components/Pages/Support/Support';

import ForgotPassword from './Components/Pages/Auth/ForgotPassword';

import ResetPassword from './Components/Pages/Auth/ResetPassword';
import Question from './Components/Question/Question';
import Prakriti from './Components/Question/Prakirti';
import Medical from './Components/Question/Medical';
import Diet from './Components/Pages/Diet/Diet'
import Testing from './Components/Pages/Customer/testing';

import Presceptions from './Components/Pages/Customer/Presceptions';
import ConsultationOrder from './Components/Pages/Customer/ConsultationOrder'
import ActivityLog from './Components/Pages/Customer/ActivityLog';

import Prakiritianalysis from './Components/Question/Prakiritianalysis';
import Disease from './Components/Pages/Disease/Disease';
import Category from './Components/Pages/Category/Category';
import VendorDetail from './Components/Pages/Vendor/VendorDetail';

import Productcategory from './Components/Pages/Category/Productcategory';
import Brand from './Components/Pages/Product/Brand';
import Banner from './Components/Pages/Banner/Banner'
import SubProductCategory from './Components/Pages/Category/SubProductCategory';
import Healthcategory from './Components/Pages/Category/Healthcategory';
import ProductDetail from './Components/Pages/Product/ProductDetail';
import Review from './Components/Pages/Review/Review';
import Doctorreview from './Components/Pages/Review/Doctorreview';
import YogaCategory from './Components/Pages/Yoga/YogaCategory';
import YogaSession from './Components/Pages/Yoga/YogaSession';
import PatientDetails from './Components/Pages/Patient/PatientDetails';
import Management from './Components/Pages/Mangement/Management';
import AddRoles from './Components/Pages/Admin/AddRoles';
import Unicommerece from './Components/Pages/Unicomerece/Unicommerece';
import AddDiet from './Components/Pages/Diet/AddDiet';
import Faq from './Components/Pages/Faq/Faq';
import BulkUpload from './Components/Pages/Product/BulkUpload';
import PatientHistory from './Components/Pages/Doctor/PatientHistory';
import PrescriptionHistory from './Components/Pages/Patient/PrescriptionHistory'
import OrderTracking from './Components/Pages/Order/OrderTracking'
import DietReview from './Components/Pages/Review/DietReview'
import Coupons from './Components/Pages/Coupon/Coupons';
import Reward from './Components/Pages/Reward/Reward';
import AddReward from './Components/Pages/Reward/AddReward';
import EditReward from './Components/Pages/Reward/EditReward';
import DiseaseMangement from './Components/Pages/Mangement/DiseaseMangement';
import Policy from './Components/Pages/Policy/Policy';
import AddPolicy from './Components/Pages/Policy/AddPolicy';
import EditPolicy from './Components/Pages/Policy/EditPolicy';
import ReschudleRequest from './Components/Pages/Mangement/ReschudleRequest';
import ConsultationRefundRequest from './Components/Pages/Order/ConsultationRefundRequest';
import BannerEvent from './Components/Pages/Banner/BannerEvent';

import Subscription from './Components/Pages/Subscription/Subscription';
import EventBanner from './Components/Pages/Banner/Eventbanner';

import Packages from './Components/Pages/Packages/Packages';
import Packagescategory from './Components/Pages/Packages/Packagescategory';
import AddPackages from './Components/Pages/Packages/AddPackages';
import EditPackage from './Components/Pages/Packages/EditPackage';
import ReturnRequests from './Components/Pages/Order/ReturnRequests';
import Customerpurchase from './Components/Pages/Packages/Customerpurchase';
import AppReview from './Components/Pages/Review/AppReview';
import StockManagement from './Components/Pages/Product/StockManagement';
import AllActivities from './Components/Pages/AllActivities/AllActivities'
import FaqCategory from './Components/Pages/Faq/FaqCategory';
import DietPlanPurchase from './Components/Pages/Diet/DietPlanPurchase';
import DoctorEditprofile from './Components/Pages/Doctor/DoctorEditprofile';
import Log from './Components/Pages/Auditlog/Log';
import PanelDisscusionDetail from './Components/Pages/Doctor/PanelDisscusionDetail';
import Refraal from './Components/Pages/Refraal/Refraal';
const Layout = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <>
      <Header
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
      />
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <div className={`main-content ${sidebarCollapsed ? "collapsed" : "expanded"}`}>
        {children}
      </div>
    </>
  );
};


function App() {
  return (
    <Router>
      <Routes>


        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />
        <Route path="/testing" element={<Testing />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute permission="view_dashboard">
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
         <Route
          path="/app-version-management"
          element={
            <ProtectedRoute permission="view_app_version">
              <Layout>
          <Appmangement/>
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Policy/Edit_Policy/:id"
          element={
            <ProtectedRoute permission="edit_Policy">
              <Layout>
                <EditPolicy />
              </Layout>
            </ProtectedRoute>
          }
        />
<Route
  path="/panel-discussions/:id"
  element={
    <ProtectedRoute permission="view_panel_discussions">
      <Layout>
        <PanelDisscusionDetail />
      </Layout>
    </ProtectedRoute>
  }
/>
        <Route
          path="/packages/edit/:id"
          element={
            <ProtectedRoute >
              <Layout>
                <EditPackage />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
  path="/Referral"
  element={
    <ProtectedRoute >
      <Layout>
          <Refraal/>
      </Layout>
     
    </ProtectedRoute>
  }
/>

         <Route
          path="/Review/App"
          element={
            <ProtectedRoute permission="view_app_review">
              <Layout>
                <AppReview />
              </Layout>
            </ProtectedRoute>
          }
        />

<Route
  path="/all-notifications"
  element={
    <ProtectedRoute permission="view_notifications">
      <Layout>
        <AllNotification />
      </Layout>
    </ProtectedRoute>
  }
/>
        
        <Route
          path="/get buyers detail"
          element={
            <ProtectedRoute permission="manage_buy_packages">
              <Layout>
                <Customerpurchase />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Add-Reward"
          element={
            <ProtectedRoute >
              <Layout>
                <AddReward />
              </Layout>
            </ProtectedRoute>
          }
        />
  <Route
          path="/Patientdetail/:PatientId"
          element={


            <ProtectedRoute>
              <Layout>
                <PatientDetails />
              </Layout>
            </ProtectedRoute>
          }
        />
      

<Route
  path="/Doctor/edit/:id"
  element={
    <ProtectedRoute>
      <Layout>
        <DoctorEditprofile/>
      </Layout>
    </ProtectedRoute>
  }
/>
        <Route
          path="/reward/edit/:id"
          element={
            <ProtectedRoute >
              <Layout>
                <EditReward />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/AddPolicy"
          element={
            <ProtectedRoute permission="Add_Policy">
              <Layout>
                <AddPolicy />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
  path="/FAQ/Category"
  element={
    <ProtectedRoute permission="view_faq_category">
      <Layout>
        <FaqCategory />
      </Layout>
    </ProtectedRoute>
  }
/>
      <Route
  path="/Order/OrderRefundRequest"
  element={
    <ProtectedRoute permission="view_order_refund">
      <Layout>
        <OrderRefundRequest />
      </Layout>
    </ProtectedRoute>
  }
/>
        <Route
          path="/LegalPolicies"
          element={
            <ProtectedRoute permission="view_legal_policies">
              <Layout>
                <Policy />
              </Layout>
            </ProtectedRoute>
          }
        />
         <Route
          path="/ReturnRequests"
          element={
            <ProtectedRoute permission="view_return_request">
              <Layout>
                <ReturnRequests />
              </Layout>
            </ProtectedRoute>
          }
        />

       <Route
  path="/reward/edit/:id"
  element={
    <ProtectedRoute permission="view_edit_reward">
      <Layout>
        <EditReward />
      </Layout>
    </ProtectedRoute>
  }
/>
   <Route
  path="/Order/ConsultationRefundRequests"
  element={
    <ProtectedRoute permission="view_consultation_requests">
      <Layout>
        <ConsultationRefundRequest />
      </Layout>
    </ProtectedRoute>
  }
/>
   <Route
  path="/AddPolicy"
  element={
    <ProtectedRoute permission="Add_Policy">
      <Layout>
    <AddPolicy/>
      </Layout>
    </ProtectedRoute>
  }
/>
 <Route
  path="/ApprovePrescription/:id"
  element={
    <ProtectedRoute >
      <Layout>
  <ApproveMedicine />
      </Layout>
    </ProtectedRoute>
  }
/>
 <Route
  path="/PackageDetails/:id"
  element={
    <ProtectedRoute >
      <Layout>
  <PackageDetails />
      </Layout>
    </ProtectedRoute>
  }
/>
 
<Route
  path="/content/bannerEvent"
  element={
    <ProtectedRoute permission="view_banner_events">
      <Layout>
    <BannerEvent/>
      </Layout>
    </ProtectedRoute>
  }
/>
    {/* <Route
  path="/LegalPolicies"
  element={
    <ProtectedRoute permission="view_legal_policies">
      <Layout>
        <Policy />
      </Layout>
    </ProtectedRoute>
  }
/> */}

        <Route
          path="/question"
          element={
            <ProtectedRoute permission="view_question">
              <Layout>
                <Question />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/main/category"
          element={
            <ProtectedRoute permission="view_service_category">
              <Layout>
                <Category />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/packages/add"
          element={
            <ProtectedRoute >
              <Layout>
                <AddPackages/>
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/admin/role"
          element={
            <ProtectedRoute permission="view_admin_role">
              <Layout>
                <AddRoles />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/bulk-upload-products"
          element={
            <ProtectedRoute permission="manage_product_bulk">
              <Layout>
                <BulkUpload />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/diet/add"
          element={
            <ProtectedRoute permission="add_diet_plan">
              <Layout>
                <AddDiet />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Review/Diet"
          element={
            <ProtectedRoute permission="view_diet_review">
              <Layout>
                <DietReview />
              </Layout>
            </ProtectedRoute>
          }
        />
        import DietPurchase from "./Components/Pages/Diet/DietPurchase";

<Route
  path="/diet/purchases"
  element={
    <ProtectedRoute permission="view_diet_purchases">
      <Layout>
        <DietPlanPurchase />
      </Layout>
    </ProtectedRoute>
  }
/>
    <Route
          path="/package-category"
          element={
            <ProtectedRoute permission="view_packages_category">
              <Layout>
                <Packagescategory/>
              </Layout>
            </ProtectedRoute>
          }
        />
           <Route
          path="/packages"
          element={
            <ProtectedRoute permission="manage_packages">
              <Layout>
                <Packages/>
              </Layout>
            </ProtectedRoute>
          }
        />
                <Route
          path="/AddPolicy"
          element={
            <ProtectedRoute permission="Add_Policy">
              <Layout>
                <AddPolicy />
              </Layout>
            </ProtectedRoute>
          }
        />

  
        <Route
          path="/reward"
          element={
            <ProtectedRoute permission="view_reward">
              <Layout>
                <Reward />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/subscription/packages"
          element={
            <ProtectedRoute permission="manage_subscription_packages">
              <Layout>
                <Subscription />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Magement/MedicineApproval"
          element={
            <ProtectedRoute permission="view_medicine_approval">
              <Layout>
                <DiseaseMangement />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/main/subcategory"
          element={
            <ProtectedRoute permission="view_sub_product_category">
              <Layout>
                <SubProductCategory />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/OrderTracking/:OrderId"
          element={
            <ProtectedRoute>
              <Layout>
                <OrderTracking />
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/FAQ/Management"
          element={
            <ProtectedRoute permission="view_faq">
              <Layout>
                <Faq />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dietplans"
          element={
            <ProtectedRoute permission="view_dietplans">
              <Layout>
                <Diet />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/question/prakriti"
          element={
            <ProtectedRoute permission="view_prakriti_questions">
              <Layout>
                <Prakriti />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Review/Product"
          element={
            <ProtectedRoute permission="view_Product_review">
              <Layout>
                <Review />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/PatientHistory/:consultationId"
          element={
            <ProtectedRoute permission="view_patient_history">
              <Layout>
                <PatientHistory />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/PrescriptionHistory/:PatientHistoryId"
          element={
            <ProtectedRoute permission="view_patient_history">
              <Layout>
                <PrescriptionHistory />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/ActiveOrder"
          element={
            <ProtectedRoute permission="manage_orders">
              <Layout>
                <ActiveOrders />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Review/doctor"
          element={
            <ProtectedRoute permission="view_doctor_review">
              <Layout>
                <Doctorreview />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/disease"
          element={
            <ProtectedRoute permission="view_disease">
              <Layout>
                <Disease />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/yoga/category"
          element={
            <ProtectedRoute permission="view_yoga_category">
              <Layout>
                <YogaCategory />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/yoga/sessions"
          element={
            <ProtectedRoute permission="view_yoga_sessions">
              <Layout>
                <YogaSession />
              </Layout>
            </ProtectedRoute>
          }
        />
            <Route
          path="/Stock/Management"
          element={
            <ProtectedRoute permission="manage__stock">
              <Layout>
                <StockManagement />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/content/banner"
          element={
            <ProtectedRoute permission="view_inner_banner">
              <Layout>
                <Banner />
              </Layout>
            </ProtectedRoute>
          }
        />

{/* <Route
          path="/content/eventbanner"
          element={
            <ProtectedRoute permission="manage_event_banner">
              <Layout>
                <EventBanner />
              </Layout>
            </ProtectedRoute>
          }
        /> */}

        

        <Route
          path="/question/medical"
          element={
            <ProtectedRoute permission="view_medical_questions">
              <Layout>
                <Medical />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/category/healthcategory"
          element={
            <ProtectedRoute permission="view_health_category">
              <Layout>
                <Healthcategory />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/product"
          element={
            <ProtectedRoute permission="view_products">
              <Layout>
                <Product />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Admin"
          element={
            <ProtectedRoute permission="manage_admin">
              <Layout>
                <Admin />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/main/productcategory"
          element={
            <ProtectedRoute permission="view_product_category" >
              <Layout>
                <Productcategory />
              </Layout>
            </ProtectedRoute>
          }
        />




        <Route
          path="/Productdetail/:productId"
          element={
            <ProtectedRoute permission="view_productdetail" >
              <Layout>
                <ProductDetail />
              </Layout>
            </ProtectedRoute>

          }
        />
        <Route
          path="/VendorDetail/:vendorId"
          element={
            <ProtectedRoute permission="view_vendordetail" >
              <Layout>
                <VendorDetail />
              </Layout>
            </ProtectedRoute>

          }
        />

        <Route
          path="/Doctor"
          element={
            <ProtectedRoute permission="view_doctors">
              <Layout>
                <Doctor />
              </Layout>
            </ProtectedRoute>
          }
        />

<Route
  path="/all-activities"
  element={
    <ProtectedRoute permission="view_all_activities">
      <Layout>
        <AllActivities />
      </Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/PanelDiscussion/Management"
  element={
    <ProtectedRoute permission="view_panel_discussion">
      <Layout>
        <PanelDiscussion />
      </Layout>
    </ProtectedRoute>
  }
/>

        <Route
          path="/customer"
          element={
            <ProtectedRoute permission="view_customers" >
              <Layout>
                <Customer />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tax-class"
          element={
            <ProtectedRoute permission="view_tax_class" >
              <Layout>
                <Unicommerece />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vendor"
          element={
            <ProtectedRoute permission="view_vendors">
              <Layout>
                <Vendor />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/prakirti"
          element={

            <ProtectedRoute permission="view_prakriti_analysis">
              <Layout>
                <Prakiritianalysis />
              </Layout>
            </ProtectedRoute>

          }
        />

        <Route
          path="/product/brandname"
          element={
            <ProtectedRoute permission="view_brand_name">
              <Layout>
                <Brand />
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/ForgotPassword"
          element={

            <ForgotPassword />

          }
        />
        <Route
          path="/ResetPassword"
          element={

            <ResetPassword />

          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute permission="view_order_history">
              <Layout>
                <History />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Patient"
          element={
            <ProtectedRoute permission="view_patients">
              <Layout>
                <Patient />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Wellnesscenter"
          element={
            <ProtectedRoute>
              <Layout>
                < Wellnesscenter />
              </Layout>
            </ProtectedRoute>
          }
        />



        <Route
          path="/Prescription"
          element={
            <ProtectedRoute>
              <Layout>
                <Presceptions />
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/consultationorder"
          element={
            <ProtectedRoute>
              <Layout>
                <ConsultationOrder />
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/Activitylogs"
          element={
            <ProtectedRoute>
              <Layout>
                <ActivityLog />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Support"
          element={
            <ProtectedRoute>
              <Layout>
                <Support />
              </Layout>
            </ProtectedRoute>
          }
        />




        <Route
          path="/CustomerDetailPage/:customerId"
          element={
            <ProtectedRoute>
              <Layout>
                <CustomerDetailPage />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/CustomerDetailPage/:customerId"
          element={
            <ProtectedRoute>
              <Layout>
                <CustomerDetailPage />
              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/CustomerDetailPage/:customerId"
          element={
            <ProtectedRoute>
              <Layout>

              </Layout>
            </ProtectedRoute>
          }
        />


        <Route
          path="/Magement/Appointment"
          element={
            <ProtectedRoute permission="view_cancellation_request">
              <Layout>
                <Management />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Management/Reschedule"
          element={
            <ProtectedRoute permission="view_cancellation_request">
              <Layout>
                <ReschudleRequest />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/StarRating"
          element={
            <ProtectedRoute>
              <Layout>
                <StarRating />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/Mangement/History"
          element={
            <ProtectedRoute permission="view_all_consultation">
              <Layout>
                <MangementHistory />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/Policy/History/:id"
          element={
            <ProtectedRoute>
              <Layout>
                <PolicyHistory />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/StarRating"
          element={
            <ProtectedRoute>
              <Layout>
                <StarRating />
              </Layout>
            </ProtectedRoute>
          }
        />

   <Route
          path="/AuditLogs"
          element={
            <ProtectedRoute>
              <Layout>
            <Log/>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/DoctorDetail/:DoctorId"
          element={


            <ProtectedRoute>
              <Layout>
                <DoctorDetail />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/diet/all"
          element={


            <ProtectedRoute>
              <Layout>
                <Diet />
              </Layout>
            </ProtectedRoute>
          }
        />



        <Route
          path="/Items/:PaymentId"
          element={
            <ProtectedRoute>
              <Layout>
                <Items />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <ProtectedRoute permission="view_coupons">
              <Layout>
                <Coupons />
              </Layout>
            </ProtectedRoute>
          }
        />


      

      </Routes>
    </Router>
  );
}

export default App;


