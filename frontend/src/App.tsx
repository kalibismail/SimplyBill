import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import CreateSeller from "./pages/CreateSeller";
import CreateCustomer from "./pages/CreateCustomer";
import CreateInvoice from "./pages/CreateInvoice";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/createSeller" element={<CreateSeller />} />
      <Route path="/createCustomer" element={<CreateCustomer />} />
      <Route path="/createInvoice" element={<CreateInvoice />} />
      <Route path="/*" element={<Navigate to="/login" replace />} />{" "}
      {/* Default route */}
    </Routes>
  );
}

export default App;
