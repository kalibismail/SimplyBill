import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios, { AxiosError } from "axios";
import { useGlobalContext } from "../../contexts/GlobalContext";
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
import {
  Seller,
  Customer,
  Product,
} from "../../contexts/GlobalContextProvider";
import Navbar from "./navbar";

export default function EditInvoiceForm() {
  const { invoice_id } = useParams<{ invoice_id: string }>();
  const { invoices, setInvoices, sellers, customers, token, isLoading } =
    useGlobalContext();
  const navigate = useNavigate();

  const [sellerId, setSellerId] = useState<number | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([
    { description: "", rate: 0, quantity: 0 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Use refs to force Select components to update, typed as HTMLButtonElement
  const sellerSelectRef = useRef<HTMLButtonElement>(null);
  const customerSelectRef = useRef<HTMLButtonElement>(null);

  // Handle navigation and form setup once loading is complete
  useEffect(() => {
    if (isLoading) return; // Wait for context to finish loading

    // If no token, redirect to login
    if (!token) {
      navigate("/login");
      return;
    }

    // If token exists, check for the specific invoice
    const invoice = invoices.find(
      (i) => i.invoice_id === parseInt(invoice_id || "0")
    );

    if (!invoice) {
      // If invoice not found and user is authenticated, navigate to dashboard
      navigate("/dashboard");
      return;
    }

    const selectedSeller = sellers.find((s) => s.id === invoice.seller_id);
    const selectedCustomer = customers.find(
      (c) => c.id === invoice.customer_id
    );

    if (selectedSeller) {
      setSellerId(invoice.seller_id);
    } else {
      console.warn(`Seller with ID ${invoice.seller_id} not found in sellers`);
      setSellerId(null);
    }

    if (selectedCustomer) {
      setCustomerId(invoice.customer_id);
    } else {
      console.warn(
        `Customer with ID ${invoice.customer_id} not found in customers`
      );
      setCustomerId(null);
    }

    setProducts(
      invoice.products?.length > 0
        ? invoice.products
        : [{ description: "", rate: 0, quantity: 0 }]
    );
  }, [invoice_id, invoices, sellers, customers, token, isLoading, navigate]);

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
    setFormError(null);
    setIsSubmitting(true);

    // Validate inputs
    if (!sellerId || !customerId) {
      setFormError("Seller and Customer are required.");
      setIsSubmitting(false);
      return;
    }

    if (
      products.length === 0 ||
      products.some((p) => !p.description || p.rate <= 0 || p.quantity <= 0)
    ) {
      setFormError(
        "All products must have a description, rate, and quantity greater than 0."
      );
      setIsSubmitting(false);
      return;
    }

    try {
      console.log("Submitting:", {
        seller_id: sellerId,
        customer_id: customerId,
        products,
      });
      const response = await axios.patch(
        `/api/invoices/edit/${invoice_id}`,
        {
          seller_id: sellerId,
          customer_id: customerId,
          products,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log("Backend response:", response.data);

      // Update invoices in context
      setInvoices(
        invoices.map((i) =>
          i.invoice_id === parseInt(invoice_id || "0")
            ? {
                ...i,
                seller_id: sellerId,
                customer_id: customerId,
                products,
              }
            : i
        )
      );

      navigate("/dashboard");
    } catch (e) {
      const error = e as AxiosError;
      console.error("Submit error:", error.response?.data || error.message);
      if (error.response) {
        const msg =
          (error.response.data as { error: string })?.error ||
          "Failed to update invoice";
        setFormError(msg);
      } else if (error.code === "ERR_NETWORK") {
        setFormError(
          "Network error: Please check if the backend server is running."
        );
      } else {
        setFormError("Server Error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading state while GlobalContext is fetching
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-4rem)]">
        <Card
          className={`w-full max-w-2xl ${
            isSubmitting ? "cursor-wait" : "cursor-default"
          }`}
        >
          <CardHeader>
            <CardTitle>Edit Invoice</CardTitle>
            <CardDescription>Update invoice details below.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <div className="max-h-[60vh] overflow-y-auto px-6">
              <CardContent className="space-y-6">
                {/* Seller Selection */}
                <div className="space-y-2">
                  <Label htmlFor="sellerId">Seller</Label>
                  <Select
                    key={`seller-${sellerId}`} // Force re-render when sellerId changes
                    value={sellerId?.toString() || ""}
                    onValueChange={(value) => setSellerId(parseInt(value))}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="sellerId" ref={sellerSelectRef}>
                      <SelectValue placeholder="Select Seller" />
                    </SelectTrigger>
                    <SelectContent>
                      {sellers.map((seller: Seller) => (
                        <SelectItem
                          key={seller.id}
                          value={seller.id.toString()}
                        >
                          {seller.name} (ID: {seller.id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Customer Selection */}
                <div className="space-y-2">
                  <Label htmlFor="customerId">Customer</Label>
                  <Select
                    key={`customer-${customerId}`} // Force re-render when customerId changes
                    value={customerId?.toString() || ""}
                    onValueChange={(value) => setCustomerId(parseInt(value))}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="customerId" ref={customerSelectRef}>
                      <SelectValue placeholder="Select Customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer: Customer) => (
                        <SelectItem
                          key={customer.id}
                          value={customer.id.toString()}
                        >
                          {customer.name} (ID: {customer.id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Products */}
                <div className="space-y-4">
                  <Label>Products</Label>
                  {products.map((product, index) => (
                    <div
                      key={index}
                      className="space-y-2 border p-4 rounded-md"
                    >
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
                          disabled={isSubmitting}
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
                            disabled={isSubmitting}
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
                            disabled={isSubmitting}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="destructive"
                        className="w-full"
                        onClick={() => removeProduct(index)}
                        disabled={isSubmitting || products.length === 1}
                      >
                        Remove Product
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    className="mb-2"
                    onClick={addProduct}
                    disabled={isSubmitting}
                  >
                    Add Product
                  </Button>
                </div>
              </CardContent>
            </div>
            <CardFooter className="flex flex-col gap-2">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
              {formError && <p className="text-sm text-red-600">{formError}</p>}
            </CardFooter>
          </form>
        </Card>
      </div>
    </>
  );
}
