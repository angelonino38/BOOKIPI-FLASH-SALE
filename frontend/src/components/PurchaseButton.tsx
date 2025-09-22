import React from "react";
import { User, SaleStatus as SaleStatusType } from "../types";
import {
  ShoppingCart,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface PurchaseButtonProps {
  user: User;
  saleStatus: SaleStatusType;
  onPurchase: () => void;
  loading: boolean;
  purchaseResult: any;
  error: string | null;
}

export const PurchaseButton: React.FC<PurchaseButtonProps> = ({
  user,
  saleStatus,
  onPurchase,
  loading,
  purchaseResult,
  error,
}) => {
  const isSaleActive = saleStatus.status === "active";
  const hasItemsRemaining =
    saleStatus.itemsRemaining && saleStatus.itemsRemaining > 0;
  const canPurchase = isSaleActive && hasItemsRemaining;

  const getButtonState = () => {
    if (purchaseResult) {
      if (purchaseResult.success) {
        return {
          icon: <CheckCircle className="w-5 h-5" />,
          text: "Purchase Successful!",
          className: "bg-green-600 hover:bg-green-700 text-white",
          disabled: true,
        };
      } else {
        return {
          icon: <XCircle className="w-5 h-5" />,
          text: getPurchaseErrorMessage(purchaseResult.reason),
          className: "bg-red-600 hover:bg-red-700 text-white",
          disabled: false,
        };
      }
    }

    if (loading) {
      return {
        icon: <Loader2 className="w-5 h-5 animate-spin" />,
        text: "Processing...",
        className: "bg-blue-600 text-white cursor-not-allowed",
        disabled: true,
      };
    }

    if (!canPurchase) {
      if (saleStatus.status === "upcoming") {
        return {
          icon: <AlertTriangle className="w-5 h-5" />,
          text: "Sale Not Started",
          className: "bg-gray-400 text-white cursor-not-allowed",
          disabled: true,
        };
      } else if (saleStatus.status === "ended") {
        return {
          icon: <XCircle className="w-5 h-5" />,
          text: "Sale Ended",
          className: "bg-gray-400 text-white cursor-not-allowed",
          disabled: true,
        };
      } else if (!hasItemsRemaining) {
        return {
          icon: <XCircle className="w-5 h-5" />,
          text: "Sold Out",
          className: "bg-red-400 text-white cursor-not-allowed",
          disabled: true,
        };
      }
    }

    return {
      icon: <ShoppingCart className="w-5 h-5" />,
      text: "Buy Now",
      className: "bg-red-600 hover:bg-red-700 text-white animate-pulse",
      disabled: false,
    };
  };

  const getPurchaseErrorMessage = (reason?: string) => {
    switch (reason) {
      case "sale_not_active":
        return "Sale Not Active";
      case "already_purchased":
        return "Already Purchased";
      case "out_of_stock":
        return "Sold Out";
      case "user_not_found":
        return "User Not Found";
      case "error":
      default:
        return "Purchase Failed";
    }
  };

  const buttonState = getButtonState();

  return (
    <div className="space-y-4">
      {/* Purchase Button */}
      <button
        onClick={onPurchase}
        disabled={buttonState.disabled || loading}
        className={`w-full flex items-center justify-center space-x-2 px-6 py-4 rounded-lg font-bold text-lg transition-all duration-200 shadow-lg ${
          buttonState.disabled
            ? buttonState.className
            : `${buttonState.className} transform hover:scale-105 active:scale-95`
        }`}
      >
        {buttonState.icon}
        <span>{buttonState.text}</span>
      </button>

      {/* Purchase Result Message */}
      {purchaseResult && (
        <div
          className={`p-4 rounded-lg border-2 ${
            purchaseResult.success
              ? "bg-green-50 border-green-200"
              : "bg-red-50 border-red-200"
          }`}
        >
          <div
            className={`flex items-center space-x-2 ${
              purchaseResult.success ? "text-green-800" : "text-red-800"
            }`}
          >
            {purchaseResult.success ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span className="font-semibold">
              {purchaseResult.success
                ? "Purchase Successful!"
                : "Purchase Failed"}
            </span>
          </div>
          <p
            className={`mt-2 text-sm ${
              purchaseResult.success ? "text-green-700" : "text-red-700"
            }`}
          >
            {purchaseResult.success
              ? `Congratulations! Your order was successful. ${
                  purchaseResult.message || ""
                }`
              : `Sorry, your purchase could not be completed. ${
                  purchaseResult.message || ""
                }`}
          </p>
          {purchaseResult.purchaseId && (
            <p className="mt-1 text-xs text-green-600">
              Purchase ID: {purchaseResult.purchaseId}
            </p>
          )}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-red-800">
            <XCircle className="w-5 h-5" />
            <span className="font-semibold">Error</span>
          </div>
          <p className="mt-2 text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* User Info */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-700 mb-2">
          Account Information
        </h4>
        <div className="space-y-1 text-sm text-gray-600">
          <p>
            <span className="font-medium">Username:</span> {user.username}
          </p>
          <p>
            <span className="font-medium">Email:</span> {user.email}
          </p>
        </div>
      </div>

      {/* Sale Information */}
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
        <h4 className="text-sm font-semibold text-blue-800 mb-2">
          Sale Information
        </h4>
        <div className="space-y-1 text-sm text-blue-700">
          <p>
            <span className="font-medium">Status:</span>{" "}
            {saleStatus.status.toUpperCase()}
          </p>
          {saleStatus.itemsRemaining !== undefined && (
            <p>
              <span className="font-medium">Items Left:</span>{" "}
              {saleStatus.itemsRemaining}
            </p>
          )}
          {saleStatus.timeRemaining && (
            <p>
              <span className="font-medium">Time Left:</span>{" "}
              {Math.floor(saleStatus.timeRemaining / 1000)} seconds
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

