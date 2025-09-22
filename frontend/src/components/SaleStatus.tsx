import React from "react";
import { SaleStatus as SaleStatusType } from "../types";
import { CountdownTimer } from "./CountdownTimer";
import {
  ShoppingCart,
  Clock,
  AlertCircle,
  CheckCircle,
  Package,
  Users,
} from "lucide-react";

interface SaleStatusProps {
  saleStatus: SaleStatusType | null;
  countdown: any;
  loading: boolean;
  error: string | null;
}

export const SaleStatus: React.FC<SaleStatusProps> = ({
  saleStatus,
  countdown,
  loading,
  error,
}) => {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-gray-200">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
        <div className="flex items-center space-x-2 text-red-600">
          <AlertCircle className="w-5 h-5" />
          <span className="font-semibold">Unable to load sale status</span>
        </div>
        <p className="text-red-500 mt-2">
          {error}
          <br />
          Please check your connection or try refreshing the page.
        </p>
      </div>
    );
  }

  if (!saleStatus) {
    return (
      <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-6">
        <div className="flex items-center space-x-2 text-gray-600">
          <AlertCircle className="w-5 h-5" />
          <span className="font-semibold">No sale information available</span>
        </div>
      </div>
    );
  }

  const getStatusConfig = () => {
    switch (saleStatus.status) {
      case "upcoming":
        return {
          icon: <Clock className="w-6 h-6" />,
          title: "Sale Starting Soon",
          description: "Get ready! The flash sale will begin shortly.",
          bgColor: "bg-blue-50",
          borderColor: "border-blue-200",
          textColor: "text-blue-800",
          iconColor: "text-blue-600",
        };
      case "active":
        return {
          icon: <ShoppingCart className="w-6 h-6" />,
          title: "Flash Sale Active!",
          description:
            "Hurry! Every second counts. Items Remaining updates in real time.",
          bgColor: "bg-red-50",
          borderColor: "border-red-200",
          textColor: "text-red-800",
          iconColor: "text-red-600",
        };
      case "ended":
        return {
          icon: <CheckCircle className="w-6 h-6" />,
          title: "Sale Ended",
          description:
            "The sale has ended. All purchase records are preserved. Thank you for participating!",
          bgColor: "bg-gray-50",
          borderColor: "border-gray-200",
          textColor: "text-gray-800",
          iconColor: "text-gray-600",
        };
      default:
        return {
          icon: <AlertCircle className="w-6 h-6" />,
          title: "Unknown Status",
          description: "Unable to determine sale status.",
          bgColor: "bg-gray-50",
          borderColor: "border-gray-200",
          textColor: "text-gray-800",
          iconColor: "text-gray-600",
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <div
      className={`${statusConfig.bgColor} ${statusConfig.borderColor} border-2 rounded-lg p-6 shadow-lg`}
    >
      {/* Status Header */}
      <div className="flex items-center space-x-3 mb-4">
        <div className={statusConfig.iconColor}>{statusConfig.icon}</div>
        <div>
          <h2 className={`text-xl font-bold ${statusConfig.textColor}`}>
            {statusConfig.title}
          </h2>
          <p className={`text-sm ${statusConfig.textColor} opacity-80`}>
            {statusConfig.description}
          </p>
        </div>
      </div>

      {/* Countdown Timer */}
      <div className="mb-6">
        <CountdownTimer
          countdown={countdown}
          status={saleStatus.status}
          className="justify-start"
        />
      </div>

      {/* Sale Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Items Remaining */}
        {saleStatus.itemsRemaining !== undefined && (
          <div className="flex items-center space-x-2 p-3 bg-white rounded-lg border border-gray-200">
            <Package className="w-5 h-5 text-green-600" />
            <div>
              <span className="text-sm text-gray-600">Items Remaining</span>
              <div className="font-bold text-lg text-green-600">
                {saleStatus.itemsRemaining}
              </div>
            </div>
          </div>
        )}

        {/* Sale Duration */}
        {saleStatus.startTime && saleStatus.endTime && (
          <div className="flex items-center space-x-2 p-3 bg-white rounded-lg border border-gray-200">
            <Users className="w-5 h-5 text-blue-600" />
            <div>
              <span className="text-sm text-gray-600">Sale Duration</span>
              <div className="text-sm font-semibold text-blue-600">
                {new Date(saleStatus.startTime).toLocaleTimeString()} -{" "}
                {new Date(saleStatus.endTime).toLocaleTimeString()}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Status Badge */}
      <div className="mt-4 flex justify-center">
        <span
          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
            saleStatus.status === "active"
              ? "bg-red-100 text-red-800 animate-pulse-slow"
              : saleStatus.status === "upcoming"
              ? "bg-blue-100 text-blue-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {saleStatus.status.toUpperCase()}
        </span>
      </div>
    </div>
  );
};
