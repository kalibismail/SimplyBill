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

export default function BusinessForm() {
  const [abn, setAbn] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    if (!abn || !name || !address) {
      setErrorMsg("All fields are required.");
      setIsLoading(false);
      return;
    }

    const abnCleaned = abn.replace(/\s/g, "");
    if (!/^\d{11}$/.test(abnCleaned)) {
      setErrorMsg("ABN must be an 11-digit number.");
      setIsLoading(false);
      return;
    }

    try {
      console.log("Submitting:", { abn: abnCleaned, name, address });
      setAbn("");
      setName("");
      setAddress("");
      alert("Business details submitted successfully!");
    } catch (error) {
      console.error("Submission error:", error);
      setErrorMsg("Failed to submit business details. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-gray-100 h-[calc(100vh-4rem)]">
      <Card
        className={`w-full max-w-md ${
          isLoading ? "cursor-wait" : "cursor-default"
        }`}
      >
        <CardHeader>
          <CardTitle>Business Details</CardTitle>
          <CardDescription>
            Enter your business information below.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="abn">ABN</Label>
              <Input
                id="abn"
                type="text"
                placeholder="e.g., 12 345 678 901"
                value={abn}
                onChange={(e) => setAbn(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Business Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="e.g., My Business Pty Ltd"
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
                placeholder="e.g., 123 Main St, Sydney NSW 2000"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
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
