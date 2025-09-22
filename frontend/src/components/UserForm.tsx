import React, { useState } from "react";
import { User } from "../types";
import { Mail, User as UserIcon, Loader2 } from "lucide-react";

interface UserFormProps {
  onUserCreated: (email: string, username: string) => void;
  onUserFound: (email: string) => void;
  loading: boolean;
  error: string | null;
}

export const UserForm: React.FC<UserFormProps> = ({
  onUserCreated,
  onUserFound,
  loading,
  error,
}) => {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [isCreating, setIsCreating] = useState(true);
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});

  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    // Always validate email
    if (!email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email address";
    }

    // Only validate username if creating
    if (isCreating) {
      if (!username) {
        errors.username = "Username is required";
      } else if (username.length < 3) {
        errors.username = "Username must be at least 3 characters long";
      } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        errors.username =
          "Username can only contain letters, numbers, and underscores";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (isCreating) {
      // Create new user
      try {
        await onUserCreated(email, username);
      } catch (err) {
        console.error("Error creating user:", err);
      }
    } else {
      // Find existing user by email
      try {
        await onUserFound(email);
      } catch (err) {
        console.error("Error finding user:", err);
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-gray-200">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-800 mb-2">Get Started</h3>
        <p className="text-gray-600 text-sm">
          {isCreating
            ? "Create an account to participate in the flash sale"
            : "Already have an account? Enter your email to continue"}
        </p>
      </div>

      {/* Toggle between create and find */}
      <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            isCreating
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => setIsCreating(false)}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            !isCreating
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Find Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            <Mail className="w-4 h-4 inline mr-1" />
            Email Address
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              validationErrors.email ? "border-red-300" : "border-gray-300"
            }`}
            placeholder="Enter your email address"
            disabled={loading}
          />
          {validationErrors.email && (
            <p className="mt-1 text-sm text-red-600">
              {validationErrors.email}
            </p>
          )}
        </div>

        {/* Username Field (only show when creating) */}
        {isCreating && (
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              <UserIcon className="w-4 h-4 inline mr-1" />
              Username
            </label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                validationErrors.username ? "border-red-300" : "border-gray-300"
              }`}
              placeholder="Choose a username"
              disabled={loading}
            />
            {validationErrors.username && (
              <p className="mt-1 text-sm text-red-600">
                {validationErrors.username}
              </p>
            )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white transition-colors ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {isCreating ? "Creating Account..." : "Finding Account..."}
            </>
          ) : isCreating ? (
            "Create Account"
          ) : (
            "Find My Account"
          )}
        </button>
      </form>

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 rounded-md">
        <h4 className="text-sm font-semibold text-blue-800 mb-2">Important:</h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Each user can only purchase one item during the sale</li>
          <li>• Make sure your email is correct for purchase confirmations</li>
          <li>• Username will be displayed on your purchase record</li>
        </ul>
      </div>
    </div>
  );
};
