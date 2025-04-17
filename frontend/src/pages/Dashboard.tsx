import axios from "axios";
import { Button } from "../components/ui/button";
import Navbar from "../components/ui/navbar";
import { useGlobalContext } from "../contexts/GlobalContext";
import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Seller, Customer, Invoice } from "../contexts/GlobalContextProvider";

interface DownloadButtonProps {
  invoiceId: number;
}

const Dashboard = () => {
  const { sellers, customers, invoices, token } = useGlobalContext();
  const [openSections, setOpenSections] = useState({
    sellers: true,
    customers: true,
    invoices: true,
  });
  const [openItems, setOpenItems] = useState<{ [key: string]: boolean }>({});
  const [page, setPage] = useState({
    sellers: 1,
    customers: 1,
    invoices: 1,
  });
  const itemsPerPage = 5;

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownload = async ({ invoiceId }: DownloadButtonProps) => {
    try {
      const response = await axios.get(`/api/invoices/${invoiceId}/generate/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data.invoiceUBLString])
      );
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Invoice ${invoiceId}.ubl`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const getPaginatedItems = <T,>(items: T[], pageNum: number): T[] => {
    const startIndex = (pageNum - 1) * itemsPerPage;
    return items.slice(startIndex, startIndex + itemsPerPage);
  };

  const getTotalPages = (items: unknown[]): number => {
    return Math.ceil(items.length / itemsPerPage);
  };

  const handlePageChange = (
    section: keyof typeof page,
    direction: "prev" | "next"
  ) => {
    setPage((prev) => {
      const totalPages = getTotalPages(
        section === "sellers"
          ? sellers
          : section === "customers"
          ? customers
          : invoices
      );
      const newPage =
        direction === "prev"
          ? Math.max(1, prev[section] - 1)
          : Math.min(totalPages, prev[section] + 1);
      return { ...prev, [section]: newPage };
    });
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-2xl sm:text-3xl font-bold mb-6 text-gray-800">
            Dashboard
          </h1>

          {/* Sellers Section */}
          <Card className="mb-4">
            <CardHeader
              className="flex justify-between items-center cursor-pointer"
              onClick={() => toggleSection("sellers")}
            >
              <CardTitle className="text-lg sm:text-xl">Sellers</CardTitle>
              {openSections.sellers ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </CardHeader>
            {openSections.sellers && (
              <CardContent>
                {sellers.length === 0 ? (
                  <p className="text-gray-600">No sellers found.</p>
                ) : (
                  <>
                    {getPaginatedItems(sellers, page.sellers).map(
                      (seller: Seller) => (
                        <Card key={seller.id} className="mb-2">
                          <CardHeader
                            className="flex justify-between items-center cursor-pointer"
                            onClick={() => toggleItem(`seller-${seller.id}`)}
                          >
                            <CardTitle className="text-base sm:text-lg">
                              {seller.name}
                            </CardTitle>
                            {openItems[`seller-${seller.id}`] ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </CardHeader>
                          {openItems[`seller-${seller.id}`] && (
                            <CardContent>
                              <p>ID: {seller.id}</p>
                              <p>ABN: {seller.abn || "N/A"}</p>
                              <p>Address: {seller.address}</p>
                            </CardContent>
                          )}
                        </Card>
                      )
                    )}
                    <div className="flex justify-between items-center mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("sellers", "prev")}
                        disabled={page.sellers === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600">
                        Page {page.sellers} of {getTotalPages(sellers)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("sellers", "next")}
                        disabled={page.sellers >= getTotalPages(sellers)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </>
                )}
                <Button asChild className="mt-4 w-full sm:w-auto">
                  <Link to="/createSeller">Add Seller</Link>
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Customers Section */}
          <Card className="mb-4">
            <CardHeader
              className="flex justify-between items-center cursor-pointer"
              onClick={() => toggleSection("customers")}
            >
              <CardTitle className="text-lg sm:text-xl">Customers</CardTitle>
              {openSections.customers ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </CardHeader>
            {openSections.customers && (
              <CardContent>
                {customers.length === 0 ? (
                  <p className="text-gray-600">No customers found.</p>
                ) : (
                  <>
                    {getPaginatedItems(customers, page.customers).map(
                      (customer: Customer) => (
                        <Card key={customer.id} className="mb-2">
                          <CardHeader
                            className="flex justify-between items-center cursor-pointer"
                            onClick={() =>
                              toggleItem(`customer-${customer.id}`)
                            }
                          >
                            <CardTitle className="text-base sm:text-lg">
                              {customer.name}
                            </CardTitle>
                            {openItems[`customer-${customer.id}`] ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </CardHeader>
                          {openItems[`customer-${customer.id}`] && (
                            <CardContent>
                              <p>ID: {customer.id}</p>
                              <p>ABN: {customer.abn || "N/A"}</p>
                              <p>Address: {customer.address}</p>
                            </CardContent>
                          )}
                        </Card>
                      )
                    )}
                    <div className="flex justify-between items-center mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("customers", "prev")}
                        disabled={page.customers === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600">
                        Page {page.customers} of {getTotalPages(customers)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("customers", "next")}
                        disabled={page.customers >= getTotalPages(customers)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </>
                )}
                <Button asChild className="mt-4 w-full sm:w-auto">
                  <Link to="/createCustomer">Add Customer</Link>
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Invoices Section */}
          <Card className="mb-4">
            <CardHeader
              className="flex justify-between items-center cursor-pointer"
              onClick={() => toggleSection("invoices")}
            >
              <CardTitle className="text-lg sm:text-xl">Invoices</CardTitle>
              {openSections.invoices ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </CardHeader>
            {openSections.invoices && (
              <CardContent>
                {invoices.length === 0 ? (
                  <p className="text-gray-600">No invoices found.</p>
                ) : (
                  <>
                    {getPaginatedItems(invoices, page.invoices).map(
                      (invoice: Invoice) => {
                        const seller = sellers.find(
                          (s) => s.id === invoice.seller_id
                        );
                        const customer = customers.find(
                          (c) => c.id === invoice.customer_id
                        );
                        return (
                          <Card key={invoice.invoice_id} className="mb-2">
                            <CardHeader
                              className="flex justify-between items-center cursor-pointer"
                              onClick={() =>
                                toggleItem(`invoice-${invoice.invoice_id}`)
                              }
                            >
                              <CardTitle className="text-base sm:text-lg">
                                Invoice #{invoice.invoice_id}
                              </CardTitle>
                              {openItems[`invoice-${invoice.invoice_id}`] ? (
                                <ChevronUp className="h-5 w-5" />
                              ) : (
                                <ChevronDown className="h-5 w-5" />
                              )}
                            </CardHeader>
                            {openItems[`invoice-${invoice.invoice_id}`] && (
                              <CardContent>
                                <p>
                                  Seller:{" "}
                                  {seller
                                    ? `${seller.name} (ID: ${seller.id})`
                                    : "Unknown"}
                                </p>
                                <p>
                                  Customer:{" "}
                                  {customer
                                    ? `${customer.name} (ID: ${customer.id})`
                                    : "Unknown"}
                                </p>
                                <p>Products:</p>
                                <ul className="list-disc pl-5">
                                  {invoice.products.map((product, index) => (
                                    <li key={index}>
                                      {product.description} - ${product.rate} x{" "}
                                      {product.quantity}
                                    </li>
                                  ))}
                                </ul>
                                <Button
                                  variant="outline"
                                  className="mt-2"
                                  onClick={() =>
                                    handleDownload({
                                      invoiceId: invoice.invoice_id,
                                    })
                                  }
                                >
                                  Download UBL
                                </Button>
                              </CardContent>
                            )}
                          </Card>
                        );
                      }
                    )}
                    <div className="flex justify-between items-center mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("invoices", "prev")}
                        disabled={page.invoices === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600">
                        Page {page.invoices} of {getTotalPages(invoices)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange("invoices", "next")}
                        disabled={page.invoices >= getTotalPages(invoices)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </>
                )}
                <Button asChild className="mt-4 w-full sm:w-auto">
                  <Link to="/createInvoice">Create Invoice</Link>
                </Button>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
