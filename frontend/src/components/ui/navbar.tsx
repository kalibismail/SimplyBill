import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "./button";
import { useGlobalContext } from "../../contexts/GlobalContext";
import logo from "../../../src/logo4.png";

export default function Navbar() {
  const navigate = useNavigate();
  const { setToken } = useGlobalContext();
  const [isMenuOpen, setIsMenuOpen] = useState(false); // State for mobile menu toggle

  useEffect(() => {
    const token = localStorage.getItem("token");
    setToken(String(token));
    if (!token) {
      navigate("/login");
    }
  }, [navigate, setToken]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <nav className="bg-gray-800 text-white p-4 shadow-md">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <img src={logo} alt="SimplyBill Logo" className="h-8 w-8" />{" "}
          {/* Adjust size as needed */}
          <div className="text-lg font-bold">
            <Link to="/dashboard">SimplyBill</Link>
          </div>
        </div>
        {/* Hamburger Menu Button (Visible on Mobile) */}
        <button
          className="md:hidden text-white focus:outline-none"
          onClick={toggleMenu}
          aria-label="Toggle navigation menu"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d={
                isMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"
              }
            />
          </svg>
        </button>
        {/* Navigation Links */}
        {/* Desktop: Always visible, Mobile: Hidden unless menu is open */}
        <div
          className={`${
            isMenuOpen ? "block" : "hidden"
          } md:flex md:items-center md:space-x-4 absolute md:static top-16 left-0 w-full md:w-auto bg-gray-800 md:bg-transparent p-4 md:p-0`}
        >
          <Link
            to="/dashboard"
            className="block md:inline-block hover:text-gray-300 py-2 md:py-0"
            onClick={() => setIsMenuOpen(false)} // Close menu on link click (mobile)
          >
            Dashboard
          </Link>
          <Link
            to="/createSeller"
            className="block md:inline-block hover:text-gray-300 py-2 md:py-0"
            onClick={() => setIsMenuOpen(false)}
          >
            Create Seller
          </Link>
          <Link
            to="/createCustomer"
            className="block md:inline-block hover:text-gray-300 py-2 md:py-0"
            onClick={() => setIsMenuOpen(false)}
          >
            Create Customer
          </Link>
          <Link
            to="/createInvoice"
            className="block md:inline-block hover:text-gray-300 py-2 md:py-0"
            onClick={() => setIsMenuOpen(false)}
          >
            Create Invoice
          </Link>
          <Link
            to="/orders"
            className="block md:inline-block hover:text-gray-300 py-2 md:py-0"
            onClick={() => setIsMenuOpen(false)}
          >
            Orders
          </Link>
          <Button
            variant="outline"
            className="block md:inline-block text-white border-white bg-gray-700 w-full md:w-auto mt-2 md:mt-0"
            onClick={() => {
              handleLogout();
              setIsMenuOpen(false); // Close menu on logout
            }}
          >
            Logout
          </Button>
        </div>
      </div>
    </nav>
  );
}
