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
import axios, { AxiosError } from "axios";
import { useGlobalContext } from "../../contexts/GlobalContext";
import { useNavigate } from "react-router-dom";

export default function BusinessForm({ formType }: { formType: string }) {
  const [abn, setAbn] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUploadMessage, setLogoUploadMessage] = useState<string | null>(
    null
  );
  const { token, sellers, setSellers, customers, setCustomers } =
    useGlobalContext();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    if (!(abn || formType === "customer") || !name || !address) {
      setErrorMsg("All fields are required.");
      setIsLoading(false);
      return;
    }

    const abnCleaned = abn.replace(/\s/g, "");
    if (formType === "seller" && !/^\d{11}$/.test(abnCleaned)) {
      setErrorMsg("ABN must be an 11-digit number.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        `/api/${formType}s/create`,
        {
          abn: Number(abnCleaned) || null,
          name,
          address,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update context with new seller/customer
      if (formType === "seller") {
        setSellers([...sellers.filter((s) => s), response.data]);
      } else {
        setCustomers([...customers.filter((c) => c), response.data]);
      }

      // If creating a seller and a logo is selected, upload the logo
      if (formType === "seller" && logoFile) {
        if (!["image/png", "image/jpeg"].includes(logoFile.type)) {
          setErrorMsg("Logo must be a PNG or JPEG file.");
          setIsLoading(false);
          return;
        }

        const formData = new FormData();
        formData.append("logo", logoFile);
        formData.append("seller_id", response.data.id.toString());

        try {
          await axios.post("/api/sellers/logo", formData, {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          });
          setLogoUploadMessage("Logo uploaded successfully");
        } catch (e) {
          const error = e as AxiosError;
          console.error(error.response?.data);
          setErrorMsg("Failed to upload logo");
          setIsLoading(false);
          return;
        }
      }

      setAbn("");
      setName("");
      setAddress("");
      setLogoFile(null);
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
    <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-68px)]">
      <Card
        className={`w-full max-w-md ${
          isLoading ? "cursor-wait" : "cursor-default"
        }`}
      >
        <CardHeader>
          <CardTitle>{formType.toLowerCase()} Details</CardTitle>
          <CardDescription>
            Enter your {formType.toLowerCase()} information below.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4 mb-3">
            <div className="space-y-2">
              <Label htmlFor="abn">ABN</Label>
              <Input
                id="abn"
                type="text"
                placeholder="e.g. 12 345 678 901"
                value={abn}
                onChange={(e) => setAbn(e.target.value)}
                required={formType === "seller"}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">{formType.toLowerCase()} Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="e.g. My Business Pty Ltd"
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
                placeholder="e.g. 123 Main St, Sydney NSW 2000"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            {/* Logo Upload (only for sellers) */}
            {formType === "seller" && (
              <div className="space-y-2">
                <Label htmlFor="logo">Upload Logo (PNG or JPEG)</Label>
                <Input
                  id="logo"
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) =>
                    setLogoFile(e.target.files ? e.target.files[0] : null)
                  }
                  disabled={isLoading}
                />
                {logoUploadMessage && (
                  <p
                    className={`text-sm ${
                      logoUploadMessage.includes("success")
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {logoUploadMessage}
                  </p>
                )}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Submitting..." : "Submit"}
            </Button>
            {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
