import { useState, useEffect } from "react";
import axios, { AxiosError } from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";

interface ApiErrorResponse {
  error: string; // Or whatever the type of your error message is
  message?: string; // Optional: You might have other error details
  // Add other properties that might be present in your error response
}

const ResetPassword = () => {
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("Invalid or missing reset token");
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const response = await axios.post("/api/users/reset-password", {
        token,
        newPassword,
      });
      setMessage(response.data.message);
      setError("");
      setTimeout(() => navigate("/login"), 2000); // Redirect to login after 2 seconds
    } catch (e) {
      const err = e as AxiosError;
      const error = err.response?.data as ApiErrorResponse;
      if (error) {
        setError(error.error);
      } else {
        setError("An error occurred");
      }
      setMessage("");
    }
  };

  return (
    <div className="container mx-auto max-w-md p-4">
      <h1 className="text-2xl font-bold mb-4">Reset Password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="newPassword" className="block text-sm font-medium">
            New Password
          </label>
          <input
            type="password"
            id="newPassword"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full border rounded p-2"
            required
          />
        </div>
        {message && <p className="text-green-600">{message}</p>}
        {error && <p className="text-red-600">{error}</p>}
        <button
          type="submit"
          className="w-full bg-blue-600 text-white p-2 rounded"
        >
          Reset Password
        </button>
      </form>
      <button
        onClick={() => navigate("/login")}
        className="mt-4 text-blue-600 underline"
      >
        Back to Login
      </button>
    </div>
  );
};

export default ResetPassword;
