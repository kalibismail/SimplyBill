import { create } from "xmlbuilder2";
import pool from "../db";
import { AuthenticatedRequest } from "../middleware/auth";
import { Response } from "express";
import * as fs from "fs";
import * as path from "path";
import { validateXML } from "xsd-schema-validator";
import XLSX from "xlsx";

// Helper function for UBL validation
export async function validateUBLString(
  invoiceUBLString: string
): Promise<{ valid: boolean; error?: string }> {
  const schemaPath = path.join(__dirname, "../schemas/UBL-Invoice-2.1.xsd");
  try {
    await validateXML(invoiceUBLString, schemaPath);
    console.log("UBL validation successful");
    return { valid: true };
  } catch (validationError: any) {
    const errorMessage = validationError.message || "Unknown validation error";
    console.error("UBL validation failed:", errorMessage);
    return { valid: false, error: errorMessage };
  }
}

async function getSellerLogoBase64(sellerId: number): Promise<string | null> {
  try {
    const logoQuery = await pool.query(
      "SELECT image, mime_type FROM LOGOS WHERE seller_id = $1",
      [sellerId]
    );

    if (logoQuery.rows.length === 0) {
      return null;
    }

    const logo = logoQuery.rows[0];
    const base64String = Buffer.from(logo.image).toString("base64");
    return `data:${logo.mime_type};base64,${base64String}`;
  } catch (error) {
    console.error("Error fetching logo:", error);
    return null;
  }
}

// Generate UBL invoice endpoint
export const generateInvoiceUBL = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { invoice_id } = req.params;
    const userId = req.user?.userId;

    // Check if invoice_id is valid
    if (!invoice_id || isNaN(Number(invoice_id))) {
      console.log("Invalid invoice_id provided:", invoice_id);
      res.status(400).json({ error: "Invalid invoice ID" });
      return;
    }

    const invoiceQuery = await pool.query(
      "SELECT * FROM invoices WHERE id = $1",
      [invoice_id]
    );
    console.log("invoice_id:", invoice_id);

    if (invoiceQuery.rows.length === 0) {
      console.log("Invoice not found in database for id:", invoice_id);
      res.status(400).json({ error: "Invalid invoice ID" });
      return;
    }
    const invoice = invoiceQuery.rows[0];

    // Dynamic issueDate (from DB or current date)
    let issueDate = new Date().toISOString().split("T")[0]; // Default to today
    if (invoice.issue_date) {
      const parsedDate = new Date(invoice.issue_date);
      if (!isNaN(parsedDate.getTime())) {
        issueDate = parsedDate.toISOString().split("T")[0];
      }
    }

    const sellerQuery = await pool.query(
      "SELECT * FROM sellers WHERE id = $1",
      [invoice.seller_id]
    );
    if (sellerQuery.rows.length === 0) {
      res.status(400).json({ error: "Seller not found" });
      return;
    }
    const seller = sellerQuery.rows[0];

    const customerQuery = await pool.query(
      "SELECT * FROM customers WHERE id = $1",
      [invoice.customer_id]
    );
    if (customerQuery.rows.length === 0) {
      res.status(400).json({ error: "Customer not found" });
      return;
    }
    const customer = customerQuery.rows[0];

    const productQuery = await pool.query(
      "SELECT * FROM products WHERE invoice_id = $1",
      [invoice_id]
    );
    if (productQuery.rows.length === 0) {
      res.status(400).json({ error: "Invoice must have at least one product" });
      return;
    }
    const products = productQuery.rows;

    const logoBase64 = await getSellerLogoBase64(seller.id);

    // Dynamic totalAmount and taxTotal from products
    const totalAmount = products
      .reduce((sum, p) => sum + Number(p.rate) * Number(p.quantity), 0)
      .toFixed(2);
    const taxTotal = (Number(totalAmount) * 0.1).toFixed(2); // 10% tax

    const xmlInvoice = create({ version: "1.0", encoding: "UTF-8" })
      .ele("Invoice", {
        xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
        "xmlns:cbc":
          "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
        "xmlns:cac":
          "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
      })
      .ele("cbc:UBLVersionID")
      .txt("2.1")
      .up()
      .ele("cbc:ID")
      .txt(invoice_id)
      .up()
      .ele("cbc:IssueDate")
      .txt(issueDate)
      .up()
      .ele("cbc:InvoiceTypeCode")
      .txt("380")
      .up();

    // Add logo as an attachment if it exists
    if (logoBase64) {
      const mimeType = logoBase64.split(";")[0].split(":")[1]; // e.g., image/png
      const base64Data = logoBase64.split(",")[1]; // Extract base64 data
      xmlInvoice
        .ele("cac:AdditionalDocumentReference")
        .ele("cbc:ID")
        .txt("SellerLogo")
        .up()
        .ele("cac:Attachment")
        .ele("cbc:EmbeddedDocumentBinaryObject", { mimeCode: mimeType })
        .txt(base64Data)
        .up()
        .up()
        .up();
    }

    xmlInvoice
      .ele("cac:AccountingSupplierParty")
      .ele("cac:Party")
      .ele("cac:PartyIdentification")
      .ele("cbc:ID")
      .txt(seller.abn)
      .up()
      .up()
      .ele("cac:PartyName")
      .ele("cbc:Name")
      .txt(seller.name)
      .up()
      .up()
      .ele("cac:PostalAddress")
      .ele("cbc:StreetName")
      .txt(seller.address)
      .up()
      .up()
      .up()
      .up()
      .ele("cac:AccountingCustomerParty")
      .ele("cac:Party")
      .ele("cac:PartyIdentification")
      .ele("cbc:ID")
      .txt(customer.abn || "")
      .up()
      .up()
      .ele("cac:PartyName")
      .ele("cbc:Name")
      .txt(customer.name)
      .up()
      .up()
      .ele("cac:PostalAddress")
      .ele("cbc:StreetName")
      .txt(customer.address)
      .up()
      .up()
      .up()
      .up()
      .ele("cac:TaxTotal")
      .ele("cbc:TaxAmount", { currencyID: "AUD" })
      .txt(taxTotal)
      .up()
      .up()
      .ele("cac:LegalMonetaryTotal")
      .ele("cbc:PayableAmount", { currencyID: "AUD" })
      .txt(totalAmount)
      .up()
      .up();

    products.forEach((product: any, index: number) => {
      const lineAmount = (product.rate * product.quantity).toFixed(2);
      xmlInvoice
        .ele("cac:InvoiceLine")
        .ele("cbc:ID")
        .txt((index + 1).toString())
        .up()
        .ele("cbc:InvoicedQuantity", { unitCode: "EA" })
        .txt(product.quantity.toString())
        .up()
        .ele("cbc:LineExtensionAmount", { currencyID: "AUD" })
        .txt(lineAmount)
        .up()
        .ele("cac:Item")
        .ele("cbc:Description")
        .txt(product.description)
        .up()
        .up()
        .ele("cac:Price")
        .ele("cbc:PriceAmount", { currencyID: "AUD" })
        .txt(product.rate.toFixed(2))
        .up()
        .up()
        .up();
    });

    const invoiceUBLString = xmlInvoice.end({ prettyPrint: true });
    fs.writeFileSync("test-invoice.xml", invoiceUBLString);

    // Validate the generated UBL
    const validationResult = await validateUBLString(invoiceUBLString);
    if (!validationResult.valid) {
      res.status(400).json({
        error: "Generated invoice does not comply with UBL 2.1",
        validationError: validationResult.error,
      });
      return;
    }

    res.status(200).json({ invoiceUBLString });
  } catch (e) {
    console.error("Error generating or validating UBL invoice:", e);
    res
      .status(500)
      .json({ error: "An error occurred while processing the invoice" });
  }
};

// Separate validation endpoint
export const validateInvoiceUBL = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { invoiceUBLString } = req.body;

    if (!invoiceUBLString || typeof invoiceUBLString !== "string") {
      console.log("No valid UBL string provided");
      res.status(400).json({ valid: false, error: "UBL string is required" });
      return;
    }

    const validationResult = await validateUBLString(invoiceUBLString);
    if (validationResult.valid) {
      res.status(200).json({ valid: true });
      return;
    } else {
      res.status(400).json({ valid: false, error: validationResult.error });
      return;
    }
  } catch (e) {
    console.error("Error validating UBL invoice:", e);
    res
      .status(500)
      .json({ error: "An error occurred while validating the invoice" });
  }
};

// Existing Excel generation endpoint (unchanged)
export const generateInvoiceExcel = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const invoiceId = req.params.id;
    const userId = req.user?.userId;

    // Query invoice details
    const invoiceQuery = `
      SELECT i.id, s.id AS seller_id, s.name AS seller_name, s.abn AS seller_abn, s.address AS seller_address,
             c.id AS customer_id, c.name AS customer_name, c.abn AS customer_abn, c.address AS customer_address
      FROM INVOICES i
      JOIN SELLERS s ON i.seller_id = s.id
      JOIN CUSTOMERS c ON i.customer_id = c.id
      WHERE i.id = $1 AND s.user_id = $2 AND c.user_id = $2
    `;
    const invoiceResult = await pool.query(invoiceQuery, [invoiceId, userId]);

    if (invoiceResult.rows.length === 0) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }

    const invoice = invoiceResult.rows[0];

    // Query products
    const productsQuery = `
      SELECT description, rate, quantity
      FROM PRODUCTS
      WHERE invoice_id = $1
    `;
    const productsResult = await pool.query(productsQuery, [invoiceId]);
    const products = productsResult.rows;

    // Create Excel workbook
    const wb = XLSX.utils.book_new();
    const wsData = [
      ["Invoice ID", invoice.invoice_id],
      ["Seller", `${invoice.seller_name} (ID: ${invoice.seller_id})`],
      ["Seller ABN", invoice.seller_abn || "N/A"],
      ["Seller Address", invoice.seller_address],
      ["Customer", `${invoice.customer_name} (ID: ${invoice.customer_id})`],
      ["Customer ABN", invoice.customer_abn || "N/A"],
      ["Customer Address", invoice.customer_address],
      [],
      ["Products"],
      ["Description", "Rate ($)", "Quantity", "Total ($)"],
    ];

    products.forEach((p) => {
      wsData.push([
        p.description,
        p.rate,
        p.quantity,
        (p.rate * p.quantity).toFixed(2),
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, `Invoice_${invoiceId}`);

    // Generate buffer
    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });

    // Set headers for download
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Invoice_${invoiceId}.xlsx`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Excel generation failed:", error);
    res.status(500).json({ error: "Server error" });
  }
};
