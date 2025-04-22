import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios, { AxiosError } from "axios";
import { useGlobalContext } from "../contexts/GlobalContext";

interface LineItem {
  itemDescription: string;
  unitPrice: number;
  quantity: number;
}

interface Party {
  partyName: string;
}

interface OrderDetails {
  sellerParty: Party;
  buyerParty: Party;
  issueDate?: string;
  currencyCode: string;
  lineItems: LineItem[];
}

import Navbar from "../components/ui/navbar";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Invoice, Product } from "../contexts/GlobalContextProvider";

const Orders = () => {
  const { token, setInvoices } = useGlobalContext();
  const navigate = useNavigate();
  const [orderId, setOrderId] = useState("");
  const [invoiceMessage, setInvoiceMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginMessage, setLoginMessage] = useState("");
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  // Function to log in to the external Order Management API via your backend
  const handleLogin = async () => {
    try {
      const response = await axios.post(
        "/api/orders/login",
        { email, password },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setLoginMessage(response.data.message);
      setIsLoggedIn(true);
      setEmail("");
      setPassword("");
      setTimeout(() => setLoginMessage(""), 3000);
    } catch (e) {
      const error = e as AxiosError<{ error: string }>;
      console.error("Failed to log in to Order Management API:", error);
      setLoginMessage(
        error.response?.data?.error ||
          "Failed to log in to Order Management API"
      );
    }
  };

  // Function to fetch order details via your backend
  const handleFetchOrderDetails = async () => {
    try {
      const response = await axios.get(`/api/orders/fetch-order/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setOrderDetails(response.data.orderDetails);
      setInvoiceMessage(response.data.message);
    } catch (e) {
      const error = e as AxiosError<{ error: string }>;
      console.error("Failed to fetch order details:", error);
      setInvoiceMessage(
        error.response?.data?.error || "Failed to fetch order details"
      );
      setOrderDetails(null);
    }
  };

  // Function to create an invoice from the fetched order details
  const handleCreateInvoiceFromOrder = async () => {
    if (!orderDetails) {
      setInvoiceMessage("No order details available");
      return;
    }

    try {
      const response = await axios.post(
        "/api/orders/create-invoice",
        orderDetails,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      // Transform the backend response into the expected Invoice format
      const backendInvoice = response.data.invoice; // { id, seller_id, customer_id }
      const backendProducts = response.data.products; // Array of { id, invoice_id, description, quantity, rate }

      const newInvoice: Invoice = {
        invoice_id: backendInvoice.id,
        seller_id: backendInvoice.seller_id,
        customer_id: backendInvoice.customer_id,
        products: backendProducts.map((product: Product) => ({
          description: product.description,
          rate: product.rate,
          quantity: product.quantity,
        })),
      };

      // Update the invoices array in GlobalContext
      setInvoices((prevInvoices) => [...prevInvoices, newInvoice]);

      setInvoiceMessage(response.data.message);
      setOrderId("");
      setOrderDetails(null);
      setIsLoggedIn(false);
      setTimeout(() => {
        setInvoiceMessage("");
        navigate("/dashboard");
      }, 1500);
    } catch (e) {
      const error = e as AxiosError<{ error: string }>;
      console.error("Failed to create invoice from order:", error);
      setInvoiceMessage(
        error.response?.data?.error || "Failed to create invoice from order"
      );
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-[calc(100vh-68px)] bg-gray-100 p-4 sm:p-6">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-2xl sm:text-3xl font-bold mb-6 text-gray-800">
            Orders
          </h1>

          {/* Login Section */}
          {!isLoggedIn && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">
                  Log in to Order Management API
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button onClick={handleLogin} disabled={!email || !password}>
                    Log In
                  </Button>
                </div>
                {loginMessage && (
                  <p
                    className={`mt-2 ${
                      loginMessage.includes("successfully")
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {loginMessage}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Fetch Order Details Section */}
          {isLoggedIn && (
            <>
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="text-lg sm:text-xl">
                    Fetch Order Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      type="text"
                      placeholder="Enter Order ID"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      className="w-full sm:w-64"
                    />
                    <Button
                      onClick={handleFetchOrderDetails}
                      disabled={!orderId}
                    >
                      Fetch Order Details
                    </Button>
                  </div>
                  {orderDetails && (
                    <div className="mt-4">
                      <h3 className="text-lg font-semibold">Order Details</h3>
                      <p>Seller: {orderDetails.sellerParty.partyName}</p>
                      <p>Buyer: {orderDetails.buyerParty.partyName}</p>
                      <p>Issue Date: {orderDetails.issueDate || "N/A"}</p>
                      <p>Currency: {orderDetails.currencyCode}</p>
                      <p>Products:</p>
                      <ul className="list-disc pl-5">
                        {orderDetails.lineItems.map(
                          (item: LineItem, index: number) => (
                            <li key={index}>
                              {item.itemDescription} - ${item.unitPrice} x{" "}
                              {item.quantity}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Create Invoice Section */}
              {orderDetails && (
                <Card className="mb-4">
                  <CardHeader>
                    <CardTitle className="text-lg sm:text-xl">
                      Create Invoice from Order
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button onClick={handleCreateInvoiceFromOrder}>
                      Create Invoice
                    </Button>
                    {invoiceMessage && (
                      <p
                        className={`mt-2 ${
                          invoiceMessage.includes("successfully")
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {invoiceMessage}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default Orders;
