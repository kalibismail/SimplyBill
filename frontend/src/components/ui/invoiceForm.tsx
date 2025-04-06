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

interface Product {
  description: string;
  rate: number;
  quantity: number;
}

export default function InvoiceForm() {
  const [sellerId, setSellerId] = useState("");
  const [customSellerId, setCustomSellerId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customCustomerId, setCustomCustomerId] = useState("");
  const [products, setProducts] = useState<Product[]>([
    { description: "", rate: 0, quantity: 0 },
  ]);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { sellers, customers, invoices, setInvoices, token } =
    useGlobalContext();

  const navigate = useNavigate();

  const sellerOptions = sellers.map((s) => s.id);
  const customerOptions = customers.map((c) => c.id);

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

    const finalSellerId = sellerId === "custom" ? customSellerId : sellerId;
    const finalCustomerId =
      customerId === "custom" ? customCustomerId : customerId;

    if (!finalSellerId || !finalCustomerId) {
      setErrorMsg("Seller ID and Customer ID are required.");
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
          seller: sellers.filter((s) => s.id === Number(finalSellerId))[0],
          customer: customers.filter(
            (c) => c.id === Number(finalCustomerId)
          )[0],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const invoiceId = responseInvoice.data.invoice_id;
      console.log(invoiceId);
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
          seller_id: Number(finalCustomerId),
          customer_id: Number(finalCustomerId),
          products,
        },
      ]);
      setSellerId("");
      setCustomSellerId("");
      setCustomerId("");
      setCustomCustomerId("");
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
          {/* Scrollable Content Area */}
          <div className="max-h-[60vh] overflow-y-auto px-6">
            <CardContent className="space-y-6">
              {/* Seller ID */}
              <div className="space-y-2">
                <Label htmlFor="sellerId">Seller ID</Label>
                <Select
                  value={sellerId}
                  onValueChange={setSellerId}
                  disabled={isLoading}
                >
                  <SelectTrigger id="sellerId">
                    <SelectValue placeholder="Select or type Seller ID" />
                  </SelectTrigger>
                  <SelectContent>
                    {sellerOptions.map((id) => (
                      <SelectItem key={id} value={String(id)}>
                        {id}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Seller ID</SelectItem>
                  </SelectContent>
                </Select>
                {sellerId === "custom" && (
                  <Input
                    type="text"
                    placeholder="Enter custom Seller ID"
                    value={customSellerId}
                    onChange={(e) => setCustomSellerId(e.target.value)}
                    disabled={isLoading}
                  />
                )}
              </div>

              {/* Customer ID */}
              <div className="space-y-2">
                <Label htmlFor="customerId">Customer ID</Label>
                <Select
                  value={customerId}
                  onValueChange={setCustomerId}
                  disabled={isLoading}
                >
                  <SelectTrigger id="customerId">
                    <SelectValue placeholder="Select or type Customer ID" />
                  </SelectTrigger>
                  <SelectContent>
                    {customerOptions.map((id) => (
                      <SelectItem key={id} value={String(id)}>
                        {id}
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Custom Customer ID</SelectItem>
                  </SelectContent>
                </Select>
                {customerId === "custom" && (
                  <Input
                    type="text"
                    placeholder="Enter custom Customer ID"
                    value={customCustomerId}
                    onChange={(e) => setCustomCustomerId(e.target.value)}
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
