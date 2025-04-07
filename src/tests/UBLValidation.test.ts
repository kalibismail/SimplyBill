
// src/tests/validateInvoiceUBL.test.ts
import request from "supertest";
import app from "../app";
import { create } from "xmlbuilder2";

jest.mock("../middleware/auth", () => ({
  validateToken: (req: Request, _: Response, next: Function) => {
    (req as any).user = { userId: "123" };
    next();
  },
}));

const validUBL = create({ version: "1.0", encoding: "UTF-8" })
  .ele("Invoice", {
    xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    "xmlns:cbc": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    "xmlns:cac": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
  })
  .ele("cbc:UBLVersionID").txt("2.1").up()
  .ele("cbc:ID").txt("999").up()
  .ele("cbc:IssueDate").txt("2023-10-01").up()
  .ele("cbc:InvoiceTypeCode").txt("380").up()
  .ele("cac:AccountingSupplierParty")
    .ele("cac:Party")
      .ele("cac:PartyIdentification")
        .ele("cbc:ID").txt("51824753556").up()
      .up()
      .ele("cac:PartyName")
        .ele("cbc:Name").txt("Test Seller Pty Ltd").up()
      .up()
      .ele("cac:PostalAddress")
        .ele("cbc:StreetName").txt("123 Seller St").up()
      .up()
    .up()
  .up()
  .ele("cac:AccountingCustomerParty")
    .ele("cac:Party")
      .ele("cac:PartyIdentification")
        .ele("cbc:ID").txt("").up()
      .up()
      .ele("cac:PartyName")
        .ele("cbc:Name").txt("Test Customer Pty Ltd").up()
      .up()
      .ele("cac:PostalAddress")
        .ele("cbc:StreetName").txt("456 Customer St").up()
      .up()
    .up()
  .up()
  .ele("cac:TaxTotal")
    .ele("cbc:TaxAmount", { currencyID: "AUD" }).txt("10.00").up()
  .up()
  .ele("cac:LegalMonetaryTotal")
    .ele("cbc:PayableAmount", { currencyID: "AUD" }).txt("100.00").up()
  .up()
  .ele("cac:InvoiceLine")
    .ele("cbc:ID").txt("1").up()
    .ele("cbc:InvoicedQuantity", { unitCode: "EA" }).txt("2").up()
    .ele("cbc:LineExtensionAmount", { currencyID: "AUD" }).txt("100.00").up()
    .ele("cac:Item")
      .ele("cbc:Description").txt("Test Widget").up()
    .up()
    .ele("cac:Price")
      .ele("cbc:PriceAmount", { currencyID: "AUD" }).txt("50.00").up()
    .up()
  .up()
  .end({ prettyPrint: true });

const invalidUBL = create({ version: "1.0", encoding: "UTF-8" })
  .ele("Invoice", {
    xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    "xmlns:cbc": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    "xmlns:cac": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
  })
  .ele("cbc:UBLVersionID").txt("2.1").up()
  .ele("cbc:ID").txt("999").up()
  .ele("cac:AccountingSupplierParty")
    .ele("cac:Party")
      .ele("cac:PartyName")
        .ele("cbc:Name").txt("Test Seller Pty Ltd").up()
      .up()
    .up()
  .up()
  .ele("cac:AccountingCustomerParty")
    .ele("cac:Party")
      .ele("cac:PartyName")
        .ele("cbc:Name").txt("Test Customer Pty Ltd").up()
      .up()
    .up()
  .up()
  .ele("cac:TaxTotal")
    .ele("cbc:TaxAmount", { currencyID: "AUD" }).txt("10.00").up()
  .up()
  .ele("cac:LegalMonetaryTotal")
    .ele("cbc:PayableAmount", { currencyID: "AUD" }).txt("100.00").up()
  .up()
  .end({ prettyPrint: true });

describe("POST /invoices/validate-ubl", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return a 200 status when the UBL XML is valid", async () => {
    const response = await request(app)
      .post("/invoices/validate-ubl") // Updated to match route
      .set("Authorization", "Bearer mockToken")
      .send({ invoiceUBLString: validUBL });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ valid: true });
  });

  it("should return a 400 status when the UBL XML is invalid", async () => {
    const response = await request(app)
      .post("/invoices/validate-ubl") // Updated to match route
      .set("Authorization", "Bearer mockToken")
      .send({ invoiceUBLString: invalidUBL });
    expect(response.status).toBe(400);
    expect(response.body.valid).toBe(false);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 400 status when no UBL string is provided", async () => {
    const response = await request(app)
      .post("/invoices/validate-ubl") // Updated to match route
      .set("Authorization", "Bearer mockToken")
      .send({});
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ valid: false, error: "UBL string is required" });
  });
});