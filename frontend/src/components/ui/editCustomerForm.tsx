import { useState, useEffect } from "react";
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
import Navbar from "./navbar";

export default function EditCustomerForm() {
  const { customer_id } = useParams<{ customer_id: string }>();
  const { customers, setCustomers, token } = useGlobalContext();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [abn, setAbn] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Load customer data on mount
  useEffect(() => {
    const customer = customers.find(
      (c) => c.id === parseInt(customer_id || "0")
    );
    if (customer) {
      setName(customer.name);
      setAddress(customer.address);
      setAbn(customer.abn?.toString() || "");
    } else {
      setErrorMsg("Customer not found");
    }
  }, [customer_id, customers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    // Validate inputs
    if (!name || !address) {
      setErrorMsg("Name and address are required.");
      setIsLoading(false);
      return;
    }

    try {
      await axios.patch(
        `/api/customers/edit/${customer_id}`,
        {
          name,
          address,
          abn: abn ? parseInt(abn) : null,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update customers in context
      setCustomers(
        customers.map((c) =>
          c.id === parseInt(customer_id || "0")
            ? { ...c, name, address, abn: abn ? parseInt(abn) : undefined }
            : c
        )
      );

      navigate("/dashboard");
    } catch (e) {
      const error = e as AxiosError;
      if (error.response) {
        const msg = (error.response.data as { error: string }).error;
        setErrorMsg(msg);
      } else if (error.code === "ERR_NETWORK") {
        setErrorMsg(
          "Network error: Please check if the backend server is running."
        );
      } else {
        setErrorMsg("Server Error");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-68px)]">
        <Card
          className={`w-full max-w-md ${
            isLoading ? "cursor-wait" : "cursor-default"
          }`}
        >
          <CardHeader>
            <CardTitle>Edit Customer</CardTitle>
            <CardDescription>Update customer details below.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter customer name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="Enter customer address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2 mb-2">
                <Label htmlFor="abn">ABN (Optional)</Label>
                <Input
                  id="abn"
                  type="number"
                  placeholder="Enter customer ABN"
                  value={abn}
                  onChange={(e) => setAbn(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
              {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}
            </CardFooter>
          </form>
        </Card>
      </div>
    </>
  );
}
