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

export default function EditSellerForm() {
  const { seller_id } = useParams<{ seller_id: string }>();
  const { sellers, setSellers, token } = useGlobalContext();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [abn, setAbn] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUploadMessage, setLogoUploadMessage] = useState<string | null>(
    null
  );

  // Load seller data on mount
  useEffect(() => {
    const seller = sellers.find((s) => s.id === parseInt(seller_id || "0"));
    if (seller) {
      setName(seller.name);
      setAddress(seller.address);
      setAbn(seller.abn?.toString() || "");
    } else {
      setErrorMsg("Seller not found");
    }
  }, [seller_id, sellers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    // Validate inputs
    if (!name || !address || !abn) {
      setErrorMsg("All fields are required, including ABN.");
      setIsLoading(false);
      return;
    }

    try {
      await axios.patch(
        `/api/sellers/edit/${seller_id}`,
        {
          name,
          address,
          abn: parseInt(abn),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update sellers in context
      setSellers(
        sellers.map((s) =>
          s.id === parseInt(seller_id || "0")
            ? { ...s, name, address, abn: parseInt(abn) }
            : s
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

  // Handle logo upload
  const handleLogoUpload = async () => {
    if (!logoFile) {
      setLogoUploadMessage("Please select a logo file");
      return;
    }

    if (!["image/png", "image/jpeg"].includes(logoFile.type)) {
      setLogoUploadMessage("Only PNG and JPEG formats are allowed");
      return;
    }

    const formData = new FormData();
    formData.append("logo", logoFile);
    formData.append("seller_id", seller_id || "");

    try {
      setLogoUploadMessage(null);
      await axios.post("/api/sellers/logo", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      setLogoUploadMessage("Logo uploaded successfully");
      setLogoFile(null); // Reset file input
    } catch (e) {
      const error = e as AxiosError;
      console.error("Logo upload failed:", error);
      setLogoUploadMessage("Failed to upload logo");
    }
  };

  return (
    <>
      <Navbar />
      <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-4rem)]">
        <Card
          className={`w-full max-w-md ${
            isLoading ? "cursor-wait" : "cursor-default"
          }`}
        >
          <CardHeader>
            <CardTitle>Edit Seller</CardTitle>
            <CardDescription>Update seller details below.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter seller name"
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
                  placeholder="Enter seller address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2 mb-2">
                <Label htmlFor="abn">ABN</Label>
                <Input
                  id="abn"
                  type="number"
                  placeholder="Enter seller ABN"
                  value={abn}
                  onChange={(e) => setAbn(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              {/* Logo Upload */}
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
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLogoUpload}
                  disabled={isLoading || !logoFile}
                  className="w-full"
                >
                  Upload Logo
                </Button>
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
