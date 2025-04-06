import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "./button";

export default function Navbar() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <nav className="bg-gray-800 text-white p-4 shadow-md">
      <div className="container mx-auto flex items-center justify-between">
        {/* Brand/Logo */}
        <Link to="/dashboard" className="text-xl font-bold">
          Error404NotFound
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex space-x-4 items-center">
          <Link to="/createSeller" className="hover:text-gray-300">
            Create Seller
          </Link>
          <Link to="/createCustomer" className="hover:text-gray-300">
            Create Customer
          </Link>
          <Link to="/createInvoice" className="hover:text-gray-300">
            Create Invoice
          </Link>
          <Link to="/dashboard" className="hover:text-gray-300">
            Dashboard
          </Link>
          <Button
            variant="outline"
            className="text-white border-white bg-gray-700"
            onClick={handleLogout}
          >
            Logout
          </Button>
        </div>
      </div>
    </nav>
  );
}
