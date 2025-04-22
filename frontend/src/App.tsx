import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import CreateSeller from "./pages/CreateSeller";
import CreateCustomer from "./pages/CreateCustomer";
import CreateInvoice from "./pages/CreateInvoice";
import EditInvoiceForm from "./components/ui/EditInvoiceForm";
import EditSellerForm from "./components/ui/editSellerForm";
import EditCustomerForm from "./components/ui/editCustomerForm";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Orders from "./pages/Orders";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/createSeller" element={<CreateSeller />} />
      <Route path="/createCustomer" element={<CreateCustomer />} />
      <Route path="/createInvoice" element={<CreateInvoice />} />
      <Route path="/editInvoice/:invoice_id" element={<EditInvoiceForm />} />
      <Route path="/editSeller/:seller_id" element={<EditSellerForm />} />
      <Route path="/editCustomer/:customer_id" element={<EditCustomerForm />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/*" element={<Navigate to="/login" replace />} />{" "}
      {/* Default route */}
    </Routes>
  );
}

export default App;
