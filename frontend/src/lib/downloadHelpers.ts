import axios from "axios";
import jsPDF from "jspdf";
import { DownloadButtonProps } from "../pages/Dashboard";
import { useGlobalContext } from "../contexts/GlobalContext";

export const handleDownloadPDF = async ({ invoiceId }: DownloadButtonProps) => {
  const { token } = useGlobalContext();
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
        ?.getElementsByTagName("cac:PartyTaxScheme")[0]
        ?.getElementsByTagName("cbc:CompanyID")[0]?.textContent || "N/A";

    // Logo in Header
    if (logoBase64) {
      try {
        doc.addImage(logoBase64, "PNG", margin, currentY, 40, 24); // Reduced size for better fit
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
        ?.getElementsByTagName("cac:PartyTaxScheme")[0]
        ?.getElementsByTagName("cbc:CompanyID")[0]?.textContent || "N/A";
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
        line.getElementsByTagName("cbc:LineExtensionAmount")[0]?.textContent ||
          "0.00"
      );
      subtotal += amount;
      return [index + 1, description, quantity, `$${amount.toFixed(2)}`];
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

    // Calculate Taxes and Grand Total
    const taxRate = 0.1; // 10% GST
    const taxAmount = subtotal * taxRate;
    const grandTotal = subtotal + taxAmount;
    const payableAmount = parseFloat(
      xmlDoc.getElementsByTagName("cbc:PayableAmount")[0]?.textContent || "0.00"
    );

    // Verify Grand Total
    if (Math.abs(grandTotal - payableAmount) > 0.01) {
      console.warn(
        `Calculated grand total ($${grandTotal.toFixed(
          2
        )}) does not match UBL payable amount ($${payableAmount.toFixed(2)})`
      );
    }

    // Totals Section
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currentY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text(
      `Subtotal: $${subtotal.toFixed(2)}`,
      pageWidth - margin - 50,
      currentY
    );
    currentY += 6;
    doc.text(
      `GST (10%): $${taxAmount.toFixed(2)}`,
      pageWidth - margin - 50,
      currentY
    );
    currentY += 6;
    doc.setFont("helvetica", "bold");
    doc.text(
      `Grand Total: $${grandTotal.toFixed(2)}`,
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
