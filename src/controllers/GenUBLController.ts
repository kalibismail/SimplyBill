import { create } from "xmlbuilder2";
import pool from "../db";
import { AuthenticatedRequest } from "../middleware/auth"; // Fixed import as per your setup
import { Response } from "express";
import * as fs from "fs";
import * as path from "path";
import { validateXML } from "xsd-schema-validator";

export const generateInvoiceUBL = async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log("Function started for generating UBL invoice.");
    const { invoice_id } = req.params;
    const userId = req.user?.userId;
    console.log(`Received invoice_id: ${invoice_id} | User ID: ${userId}`);

    const invoiceQuery = await pool.query('SELECT * FROM invoices WHERE id = $1', [invoice_id]);
    if (invoiceQuery.rows.length === 0) {
      console.log("Invoice not found in database.");
      res.status(400).json({ error: "Invalid invoice ID" });
      return;
    }
    const invoice = invoiceQuery.rows[0];
    console.log("Invoice found:", invoice);

    // Dynamic issueDate (from DB or current date)
    let issueDate = new Date().toISOString().split("T")[0]; // Default to today
    if (invoice.issue_date) {
      const parsedDate = new Date(invoice.issue_date);
      if (!isNaN(parsedDate.getTime())) {
        issueDate = parsedDate.toISOString().split("T")[0];
      }
    }
    console.log(`Processed Issue Date: ${issueDate}`);

    const sellerQuery = await pool.query('SELECT * FROM sellers WHERE id = $1', [invoice.seller_id]);
    if (sellerQuery.rows.length === 0) {
      console.log("Seller not found in database.");
      res.status(400).json({ error: "Seller not found" });
      return;
    }
    const seller = sellerQuery.rows[0];
    console.log("Seller found:", seller);

    const customerQuery = await pool.query('SELECT * FROM customers WHERE id = $1', [invoice.customer_id]);
    if (customerQuery.rows.length === 0) {
      console.log("Customer not found in database.");
      res.status(400).json({ error: "Customer not found" });
      return;
    }
    const customer = customerQuery.rows[0];
    console.log("Customer found:", customer);

    const productQuery = await pool.query('SELECT * FROM products WHERE invoice_id = $1', [invoice_id]);
    if (productQuery.rows.length === 0) {
      console.log("No products found for this invoice.");
      res.status(400).json({ error: "Invoice must have at least one product" });
      return;
    }
    const products = productQuery.rows;
    console.log("Products found:", products);

    // Dynamic totalAmount and taxTotal from products
    const totalAmount = products.reduce((sum, p) => sum + Number(p.rate) * Number(p.quantity), 0).toFixed(2);
    const taxTotal = (Number(totalAmount) * 0.1).toFixed(2); // 10% tax

    const xmlInvoice = create({ version: "1.0", encoding: "UTF-8" })
      .ele("Invoice", {
        "xmlns": "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
        "xmlns:cbc": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
        "xmlns:cac": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
      })
      .ele("cbc:UBLVersionID").txt("2.1").up()
      .ele("cbc:ID").txt(invoice_id).up()
      .ele("cbc:IssueDate").txt(issueDate).up()
      .ele("cbc:InvoiceTypeCode").txt("380").up()
      .ele("cac:AccountingSupplierParty")
        .ele("cac:Party")
          .ele("cac:PartyIdentification")
            .ele("cbc:ID").txt(seller.abn).up()
          .up()
          .ele("cac:PartyName")
            .ele("cbc:Name").txt(seller.name).up()
          .up()
          .ele("cac:PostalAddress")
            .ele("cbc:StreetName").txt(seller.address).up()
          .up()
        .up()
      .up()
      .ele("cac:AccountingCustomerParty")
        .ele("cac:Party")
          .ele("cac:PartyIdentification")
            .ele("cbc:ID").txt(customer.abn || "").up()
          .up()
          .ele("cac:PartyName")
            .ele("cbc:Name").txt(customer.name).up()
          .up()
          .ele("cac:PostalAddress")
            .ele("cbc:StreetName").txt(customer.address).up()
          .up()
        .up()
      .up()
      .ele("cac:TaxTotal")
        .ele("cbc:TaxAmount", { currencyID: "AUD" }).txt(taxTotal).up()
      .up()
      .ele("cac:LegalMonetaryTotal")
        .ele("cbc:PayableAmount", { currencyID: "AUD" }).txt(totalAmount).up()
      .up();

    products.forEach((product: any, index: number) => {
      const lineAmount = (product.rate * product.quantity).toFixed(2);
      xmlInvoice
        .ele("cac:InvoiceLine")
          .ele("cbc:ID").txt((index + 1).toString()).up()
          .ele("cbc:InvoicedQuantity", { unitCode: "EA" }).txt(product.quantity.toString()).up()
          .ele("cbc:LineExtensionAmount", { currencyID: "AUD" }).txt(lineAmount).up()
          .ele("cac:Item")
            .ele("cbc:Description").txt(product.description).up()
          .up()
          .ele("cac:Price")
            .ele("cbc:PriceAmount", { currencyID: "AUD" }).txt(product.rate.toFixed(2)).up()
          .up()
        .up();
    });

    const invoiceUBLString = xmlInvoice.end({ prettyPrint: true });
    console.log("Generated UBL XML:\n", invoiceUBLString);
    fs.writeFileSync("test-invoice.xml", invoiceUBLString);

    // Validate with xsd-schema-validator
    const schemaPath = path.join(__dirname, "../schemas/UBL-Invoice-2.1.xsd");
    console.log("Schema path:", schemaPath);
    console.log("XSD exists:", fs.existsSync(schemaPath));
    console.log("Extension XSD exists:", fs.existsSync(path.join(__dirname, "../schemas/UBL-CommonExtensionComponents-2.1.xsd")));
    try {
      const validationResult = await validateXML(invoiceUBLString, schemaPath);
      console.log("UBL XML is valid according to xsd-schema-validator!");
    } catch (validationError: any) {
      console.error("UBL validation failed:", validationError.message);
      res.status(400).json({
        error: "Generated invoice does not comply with UBL 2.1",
        validationError: validationError.message,
      });
      return;
    }

    res.status(200).json({ invoiceUBLString });
  } catch (e) {
    console.error("Error generating or validating UBL invoice:", e);
    res.status(500).json({ error: "An error occurred while processing the invoice" });
  }
};

if (require.main === module) {
  console.log("Running function manually for invoice_id = 398");
  generateInvoiceUBL(
    { params: { invoice_id: "398" } } as unknown as AuthenticatedRequest,
    { status: (code: number) => ({ json: (obj: any) => console.log("API Response:", obj) }) } as unknown as Response
  );
}