import { useState } from "react";
import { Input } from "./input";
import { Button } from "./button";
import { Label } from "./label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { useGlobalContext } from "../../contexts/GlobalContext";
import axios, { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import {
  Product,
  Seller,
  Customer,
} from "../../contexts/GlobalContextProvider";

export default function InvoiceForm() {
  const [sellerName, setSellerName] = useState("");
  const [customSellerName, setCustomSellerName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customCustomerName, setCustomCustomerName] = useState("");
  const [products, setProducts] = useState<Product[]>([
    { description: "", rate: 0, quantity: 0 },
  ]);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { sellers, customers, invoices, setInvoices, token } =
    useGlobalContext();
  const navigate = useNavigate();

  const addProduct = () => {
    setProducts([...products, { description: "", rate: 0, quantity: 0 }]);
  };

  const removeProduct = (index: number) => {
    setProducts(products.filter((_, i) => i !== index));
  };

  const updateProduct = (
    index: number,
    field: keyof Product,
    value: string | number
  ) => {
    const updatedProducts = [...products];
    updatedProducts[index] = { ...updatedProducts[index], [field]: value };
    setProducts(updatedProducts);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const finalSellerName =
      sellerName === "custom" ? customSellerName : sellerName;
    const finalCustomerName =
      customerName === "custom" ? customCustomerName : customerName;

    if (!finalSellerName || !finalCustomerName) {
      setErrorMsg("Seller and Customer are required.");
      setIsLoading(false);
      return;
    }

    // Find seller and customer by name or display string
    const selectedSeller = sellers.find(
      (s: Seller) =>
        `${s.name} (ID: ${s.id})` === finalSellerName ||
        s.name === finalSellerName
    );
    const selectedCustomer = customers.find(
      (c: Customer) =>
        `${c.name} (ID: ${c.id})` === finalCustomerName ||
        c.name === finalCustomerName
    );

    if (!selectedSeller || !selectedCustomer) {
      setErrorMsg(
        "Selected seller or customer not found. Please select an existing entry or create a new one."
      );
      setIsLoading(false);
      return;
    }

    if (
      products.length === 0 ||
      products.some((p) => !p.description || p.rate <= 0 || p.quantity <= 0)
    ) {
      setErrorMsg(
        "All products must have a description, rate, and quantity greater than 0."
      );
      setIsLoading(false);
      return;
    }

    try {
      const responseInvoice = await axios.post(
        "http://localhost:3000/invoices/create",
        {
          seller: selectedSeller,
          customer: selectedCustomer,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const invoiceId = responseInvoice.data.invoice_id;
      const responseProducts = [];

      for (const p of products) {
        const response = await axios.post(
          "http://localhost:3000/products/create",
          {
            invoice_id: invoiceId,
            ...p,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        responseProducts.push(response.data);
      }

      setInvoices([
        ...invoices,
        {
          invoice_id: invoiceId,
          seller_id: selectedSeller.id,
          customer_id: selectedCustomer.id,
          products,
        },
      ]);
      setSellerName("");
      setCustomSellerName("");
      setCustomerName("");
      setCustomCustomerName("");
      setProducts([{ description: "", rate: 0, quantity: 0 }]);
      navigate("/dashboard");
    } catch (e) {
      const error = e as AxiosError;
      if (error.response) {
        const msg = (error.response.data as { error: string }).error;
        setErrorMsg(msg);
      } else {
        setErrorMsg("Server Error");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-4rem)]">
      <Card
        className={`w-full max-w-2xl ${
          isLoading ? "cursor-wait" : "cursor-default"
        }`}
      >
        <CardHeader>
          <CardTitle>Create Invoice</CardTitle>
          <CardDescription>Enter invoice details below.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <div className="max-h-[60vh] overflow-y-auto px-6">
            <CardContent className="space-y-6">
              {/* Seller Selection */}
              <div className="space-y-2">
                <Label htmlFor="sellerName">Seller</Label>
                <Select
                  value={sellerName}
                  onValueChange={setSellerName}
                  disabled={isLoading}
                >
                  <SelectTrigger id="sellerName">
                    <SelectValue placeholder="Select or type Seller" />
                  </SelectTrigger>
                  <SelectContent>
                    {sellers.map((seller: Seller) => (
                      <SelectItem
                        key={seller.id}
                        value={`${seller.name} (ID: ${seller.id})`}
                      >
                        {seller.name} (ID: {seller.id})
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Seller</SelectItem>
                  </SelectContent>
                </Select>
                {sellerName === "custom" && (
                  <Input
                    type="text"
                    placeholder="Enter custom Seller name"
                    value={customSellerName}
                    onChange={(e) => setCustomSellerName(e.target.value)}
                    disabled={isLoading}
                  />
                )}
              </div>

              {/* Customer Selection */}
              <div className="space-y-2">
                <Label htmlFor="customerName">Customer</Label>
                <Select
                  value={customerName}
                  onValueChange={setCustomerName}
                  disabled={isLoading}
                >
                  <SelectTrigger id="customerName">
                    <SelectValue placeholder="Select or type Customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer: Customer) => (
                      <SelectItem
                        key={customer.id}
                        value={`${customer.name} (ID: ${customer.id})`}
                      >
                        {customer.name} (ID: {customer.id})
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Customer</SelectItem>
                  </SelectContent>
                </Select>
                {customerName === "custom" && (
                  <Input
                    type="text"
                    placeholder="Enter custom Customer name"
                    value={customCustomerName}
                    onChange={(e) => setCustomCustomerName(e.target.value)}
                    disabled={isLoading}
                  />
                )}
              </div>

              {/* Products */}
              <div className="space-y-4">
                <Label>Products</Label>
                {products.map((product, index) => (
                  <div key={index} className="space-y-2 border p-4 rounded-md">
                    <div className="space-y-2">
                      <Label htmlFor={`description-${index}`}>
                        Description
                      </Label>
                      <Input
                        id={`description-${index}`}
                        type="text"
                        placeholder="e.g., Widget"
                        value={product.description}
                        onChange={(e) =>
                          updateProduct(index, "description", e.target.value)
                        }
                        disabled={isLoading}
                      />
                    </div>
                    <div className="flex space-x-2">
                      <div className="space-y-2 flex-1">
                        <Label htmlFor={`rate-${index}`}>Rate ($)</Label>
                        <Input
                          id={`rate-${index}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={product.rate}
                          onChange={(e) =>
                            updateProduct(
                              index,
                              "rate",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          disabled={isLoading}
                        />
                      </div>
                      <div className="space-y-2 flex-1">
                        <Label htmlFor={`quantity-${index}`}>Quantity</Label>
                        <Input
                          id={`quantity-${index}`}
                          type="number"
                          min="0"
                          value={product.quantity}
                          onChange={(e) =>
                            updateProduct(
                              index,
                              "quantity",
                              parseInt(e.target.value) || 0
                            )
                          }
                          disabled={isLoading}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full"
                      onClick={() => removeProduct(index)}
                      disabled={isLoading || products.length === 1}
                    >
                      Remove Product
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  className="mb-2"
                  onClick={addProduct}
                  disabled={isLoading}
                >
                  Add Product
                </Button>
              </div>
            </CardContent>
          </div>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Submitting..." : "Submit Invoice"}
            </Button>
            {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
