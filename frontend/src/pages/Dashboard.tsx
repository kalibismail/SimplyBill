import axios, { AxiosError } from "axios";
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
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Customer, Invoice, Seller } from "../contexts/GlobalContextProvider";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface DownloadButtonProps {
  invoiceId: number;
}

// Utility function to format numbers with commas
const formatNumberWithCommas = (number: number): string => {
  return number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const Dashboard = () => {
  const {
    sellers,
    setSellers,
    customers,
    setCustomers,
    invoices,
    setInvoices,
    token,
  } = useGlobalContext();
  const [openSections, setOpenSections] = useState({
    sellers: true,
    customers: true,
    invoices: true,
    validation: true,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [ublString, setUblString] = useState("");
  const [validationMessage, setValidationMessage] = useState("");
  const [openItems, setOpenItems] = useState<{ [key: string]: boolean }>({});
  const [page, setPage] = useState({
    sellers: 1,
    customers: 1,
    invoices: 1,
  });
  const itemsPerPage = 5;
  const navigate = useNavigate();

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadUBL = async ({ invoiceId }: DownloadButtonProps) => {
    try {
      const response = await axios.get(`/api/invoices/${invoiceId}/generate/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data.invoiceUBLString], { type: "application/xml" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Invoice_${invoiceId}.ubl`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("UBL Download failed:", error);
    }
  };

  const handleDownloadPDF = async ({ invoiceId }: DownloadButtonProps) => {
    try {
      const response = await axios.get(`/api/invoices/${invoiceId}/generate/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(
        response.data.invoiceUBLString,
        "text/xml"
      );

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      let currentY = margin;

      // Extract logo from UBL XML
      const additionalDocRef = xmlDoc.getElementsByTagName(
        "cac:AdditionalDocumentReference"
      );
      let logoBase64: string | null = null;
      for (let i = 0; i < additionalDocRef.length; i++) {
        const id =
          additionalDocRef[i].getElementsByTagName("cbc:ID")[0]?.textContent;
        if (id === "SellerLogo") {
          const base64Data = additionalDocRef[i].getElementsByTagName(
            "cbc:EmbeddedDocumentBinaryObject"
          )[0]?.textContent;
          const mimeType = additionalDocRef[i]
            .getElementsByTagName("cbc:EmbeddedDocumentBinaryObject")[0]
            ?.getAttribute("mimeCode");
          if (base64Data && mimeType) {
            logoBase64 = `data:${mimeType};base64,${base64Data}`;
          }
          break;
        }
      }

      // Header: Logo and Seller Details
      const sellerName =
        xmlDoc
          .getElementsByTagName("cac:AccountingSupplierParty")[0]
          ?.getElementsByTagName("cbc:Name")[0]?.textContent || "Unknown";
      const sellerParty = xmlDoc.getElementsByTagName(
        "cac:AccountingSupplierParty"
      )[0];
      const sellerAddress =
        sellerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:StreetName")[0]?.textContent || "N/A";
      const sellerCity =
        sellerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:CityName")[0]?.textContent || "";
      const sellerCountry =
        sellerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:CountrySubentity")[0]?.textContent || "";
      const sellerABN =
        sellerParty
          ?.getElementsByTagName("cac:PartyIdentification")[0]
          ?.getElementsByTagName("cbc:ID")[0]?.textContent || "N/A";

      // Logo in Header
      if (logoBase64) {
        try {
          doc.addImage(logoBase64, "PNG", margin, currentY, 40, 24);
        } catch (error) {
          console.error("Error adding logo to PDF:", error);
        }
      }

      // Seller Details (Right Side)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(sellerName, pageWidth - margin, currentY + 5, {
        align: "right",
      });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(sellerAddress, pageWidth - margin, currentY + 12, {
        align: "right",
      });
      doc.text(
        `${sellerCity} ${sellerCountry}`,
        pageWidth - margin,
        currentY + 18,
        { align: "right" }
      );
      doc.text(`ABN: ${sellerABN}`, pageWidth - margin, currentY + 24, {
        align: "right",
      });

      currentY += 30;

      // Invoice Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(`INVOICE #${invoiceId}`, margin, currentY);
      currentY += 10;

      // Customer Details
      const customerName =
        xmlDoc
          .getElementsByTagName("cac:AccountingCustomerParty")[0]
          ?.getElementsByTagName("cbc:Name")[0]?.textContent || "Unknown";
      const customerParty = xmlDoc.getElementsByTagName(
        "cac:AccountingCustomerParty"
      )[0];
      const customerAddress =
        customerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:StreetName")[0]?.textContent || "N/A";
      const customerCity =
        customerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:CityName")[0]?.textContent || "";
      const customerCountry =
        customerParty
          ?.getElementsByTagName("cac:PostalAddress")[0]
          ?.getElementsByTagName("cbc:CountrySubentity")[0]?.textContent || "";
      const customerABN =
        customerParty
          ?.getElementsByTagName("cac:PartyIdentification")[0]
          ?.getElementsByTagName("cbc:ID")[0]?.textContent || "N/A";
      const issueDate =
        xmlDoc.getElementsByTagName("cbc:IssueDate")[0]?.textContent || "N/A";

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text("Bill To:", margin, currentY);
      doc.setFont("helvetica", "bold");
      doc.text(customerName, margin + 20, currentY);
      doc.setFont("helvetica", "normal");
      currentY += 6;
      doc.text(customerAddress, margin + 20, currentY);
      currentY += 6;
      doc.text(`${customerCity} ${customerCountry}`, margin + 20, currentY);
      currentY += 6;
      doc.text(`ABN: ${customerABN}`, margin + 20, currentY);
      currentY += 6;
      doc.text(`Issue Date: ${issueDate}`, margin + 20, currentY);
      currentY += 10;

      // Products Table
      const invoiceLines = xmlDoc.getElementsByTagName("cac:InvoiceLine");
      let subtotal = 0;
      const tableData = Array.from(invoiceLines).map((line, index) => {
        const description =
          line.getElementsByTagName("cbc:Description")[0]?.textContent || "";
        const quantity =
          line.getElementsByTagName("cbc:InvoicedQuantity")[0]?.textContent ||
          "0";
        const amount = parseFloat(
          line.getElementsByTagName("cbc:LineExtensionAmount")[0]
            ?.textContent || "0.00"
        );
        subtotal += amount;
        return [
          index + 1,
          description,
          quantity,
          `$${formatNumberWithCommas(amount)}`,
        ];
      });

      autoTable(doc, {
        head: [["#", "Description", "Quantity", "Amount"]],
        body: tableData,
        startY: currentY,
        theme: "striped",
        headStyles: {
          fillColor: [66, 139, 202], // Blue header
          textColor: 255,
          fontSize: 12,
          fontStyle: "bold",
        },
        bodyStyles: {
          fontSize: 11,
          textColor: 50,
        },
        alternateRowStyles: {
          fillColor: [240, 240, 240], // Light gray for alternate rows
        },
        margin: { left: margin, right: margin },
        styles: {
          font: "helvetica",
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        columnStyles: {
          0: { cellWidth: 15 },
          1: { cellWidth: "auto" },
          2: { cellWidth: 30 },
          3: { cellWidth: 40, halign: "right" },
        },
      });

      // Extract Tax and Calculate Grand Total
      const taxAmount = parseFloat(
        xmlDoc
          .getElementsByTagName("cac:TaxTotal")[0]
          ?.getElementsByTagName("cbc:TaxAmount")[0]?.textContent || "0.00"
      );
      const grandTotal = subtotal + taxAmount;
      const payableAmount = parseFloat(
        xmlDoc.getElementsByTagName("cbc:PayableAmount")[0]?.textContent ||
          "0.00"
      );

      // Verify Grand Total
      if (Math.abs(grandTotal - payableAmount) > 0.01) {
        console.warn(
          `Calculated grand total ($${formatNumberWithCommas(
            grandTotal
          )}) does not match UBL payable amount ($${formatNumberWithCommas(
            payableAmount
          )})`
        );
      }

      // Totals Section
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      currentY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(11);
      doc.text(
        `Subtotal: $${formatNumberWithCommas(subtotal)}`,
        pageWidth - margin - 50,
        currentY
      );
      currentY += 6;
      doc.text(
        `GST: $${formatNumberWithCommas(taxAmount)}`,
        pageWidth - margin - 50,
        currentY
      );
      currentY += 6;
      doc.setFont("helvetica", "bold");
      doc.text(
        `Grand Total: $${formatNumberWithCommas(grandTotal)}`,
        pageWidth - margin - 50,
        currentY
      );
      doc.setFont("helvetica", "normal");

      // Footer
      autoTable(doc, {
        didDrawPage: (data) => {
          const pageCount = doc.getNumberOfPages();
          const currentPage = data.pageNumber;
          doc.setFontSize(9);
          doc.setTextColor(150);
          doc.text(
            `Page ${currentPage} of ${pageCount}`,
            pageWidth / 2,
            pageHeight - margin,
            { align: "center" }
          );
          doc.text(
            "Thank you for your business!",
            pageWidth / 2,
            pageHeight - margin + 5,
            { align: "center" }
          );
        },
      });

      doc.save(`Invoice_${invoiceId}.pdf`);
    } catch (error) {
      console.error("PDF Download failed:", error);
    }
  };

  const handleDownloadExcel = async ({ invoiceId }: DownloadButtonProps) => {
    try {
      const response = await axios.get(`/api/invoices/${invoiceId}/excel`, {
        responseType: "blob",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Invoice_${invoiceId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Excel Download failed:", error);
    }
  };

  const handleDeleteInvoice = async (invoiceId: number) => {
    try {
      await axios.delete(`/api/invoices/delete/${invoiceId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setInvoices(invoices.filter((i) => i.invoice_id !== invoiceId));
    } catch (error) {
      console.error("Delete invoice failed:", error);
    }
  };

  const handleDeleteSeller = async (sellerId: number) => {
    try {
      await axios.delete(`/api/sellers/delete/?seller_id=${sellerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setSellers(sellers.filter((s) => s.id !== sellerId));
    } catch (error) {
      console.error("Delete seller failed:", error);
    }
  };

  const handleDeleteCustomer = async (customerId: number) => {
    try {
      await axios.delete(`/api/customers/delete/${customerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setCustomers(customers.filter((c) => c.id !== customerId));
    } catch (error) {
      console.error("Delete customer failed:", error);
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
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setUblString(text);
        setValidationMessage(""); // Clear previous validation message
      };
      reader.onerror = () => {
        setValidationMessage("Failed to read the file");
      };
      reader.readAsText(file);
    }
  };

  // Handle UBL validation
  const handleValidateUBL = async () => {
    if (!ublString.trim()) {
      setValidationMessage("Please provide a UBL string to validate");
      return;
    }

    setIsLoading(true);
    setValidationMessage("");

    try {
      const response = await axios.post(
        "/api/invoices/validate-ubl",
        { invoiceUBLString: ublString },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.valid) {
        setValidationMessage("UBL invoice is valid!");
      } else {
        setValidationMessage(`Validation failed: ${response.data.error}`);
      }
    } catch (e) {
      const error = e as AxiosError<{ error: string }>;
      console.error("Failed to validate UBL invoice:", error);
      setValidationMessage(
        error.response?.data?.error || "Failed to validate UBL invoice"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-[calc(100vh-68px)] bg-gray-100 p-4 sm:p-6">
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
                              <div className="flex flex-col sm:flex-row gap-2 mt-2">
                                <Button
                                  variant="outline"
                                  onClick={() =>
                                    navigate(`/editSeller/${seller.id}`)
                                  }
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() => handleDeleteSeller(seller.id)}
                                >
                                  Delete
                                </Button>
                              </div>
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
                              <div className="flex flex-col sm:flex-row gap-2 mt-2">
                                <Button
                                  variant="outline"
                                  onClick={() =>
                                    navigate(`/editCustomer/${customer.id}`)
                                  }
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() =>
                                    handleDeleteCustomer(customer.id)
                                  }
                                >
                                  Delete
                                </Button>
                              </div>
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
                                <div className="flex flex-col sm:flex-row gap-2 mt-2">
                                  <Button
                                    variant="outline"
                                    onClick={() =>
                                      handleDownloadUBL({
                                        invoiceId: invoice.invoice_id,
                                      })
                                    }
                                  >
                                    Download UBL
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() =>
                                      handleDownloadPDF({
                                        invoiceId: invoice.invoice_id,
                                      })
                                    }
                                  >
                                    Export PDF
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() =>
                                      handleDownloadExcel({
                                        invoiceId: invoice.invoice_id,
                                      })
                                    }
                                  >
                                    Export Excel
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() =>
                                      navigate(
                                        `/editInvoice/${invoice.invoice_id}`
                                      )
                                    }
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() =>
                                      handleDeleteInvoice(invoice.invoice_id)
                                    }
                                  >
                                    Delete
                                  </Button>
                                </div>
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
          <Card className="mb-4">
            <CardHeader
              className="flex justify-between items-center cursor-pointer"
              onClick={() => toggleSection("validation")}
            >
              <CardTitle className="text-lg sm:text-xl">
                Validate UBL Invoice
              </CardTitle>
              {openSections.validation ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </CardHeader>
            {openSections.validation && (
              <>
                <CardContent>
                  <p className="text-gray-600 mb-2">
                    Paste your UBL invoice XML string or upload a file to
                    validate it.
                  </p>
                </CardContent>

                <CardContent>
                  <div className="space-y-4">
                    {/* Textarea for pasting UBL string */}
                    <div>
                      <label
                        htmlFor="ubl-input"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Paste UBL Invoice XML
                      </label>
                      <textarea
                        id="ubl-input"
                        className="w-full h-32 p-2 border rounded-md"
                        placeholder="Paste your UBL invoice XML here..."
                        value={ublString}
                        onChange={(e) => {
                          setUblString(e.target.value);
                          setValidationMessage("");
                        }}
                      />
                    </div>

                    {/* File upload for UBL XML */}
                    <div>
                      <label
                        htmlFor="ubl-file"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Or Upload UBL XML File
                      </label>
                      <input
                        id="ubl-file"
                        type="file"
                        accept=".xml"
                        onChange={handleFileUpload}
                        className="block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-semibold
                      file:bg-blue-50 file:text-blue-700
                      hover:file:bg-blue-100"
                      />
                    </div>

                    {/* Validate Button */}
                    <Button
                      onClick={handleValidateUBL}
                      disabled={isLoading || !ublString.trim()}
                    >
                      {isLoading ? "Validating..." : "Validate UBL"}
                    </Button>

                    {/* Validation Result */}
                    {validationMessage && (
                      <p
                        className={`mt-2 ${
                          validationMessage.includes("valid")
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {validationMessage}
                      </p>
                    )}
                  </div>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
