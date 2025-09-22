import React from "react";
import { CountdownTime } from "../types";
import { Clock, Timer } from "lucide-react";

interface CountdownTimerProps {
  countdown: CountdownTime | null;
  status: "upcoming" | "active" | "ended";
  className?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  countdown,
  status,
  className = "",
}) => {
  if (!countdown) {
    return (
      <div
        className={`flex items-center justify-center space-x-2 ${className}`}
      >
        <Timer className="w-5 h-5 text-gray-500" />
        <span className="text-gray-500">
          {status === "ended" ? "Sale has ended" : "Sale time not available"}
        </span>
      </div>
    );
  }

  const { days, hours, minutes, seconds } = countdown;
  const isActive = status === "active";
  const isUpcoming = status === "upcoming";

  const getStatusColor = () => {
    if (isActive) return "text-red-600";
    if (isUpcoming) return "text-blue-600";
    return "text-gray-600";
  };

  const getStatusText = () => {
    if (isActive) return "Sale ends in:";
    if (isUpcoming) return "Sale starts in:";
    return "Sale ended";
  };

  return (
    <div className={`flex flex-col items-center space-y-3 ${className}`}>
      <div className="flex items-center space-x-2">
        <Clock className={`w-5 h-5 ${getStatusColor()}`} />
        <span className={`font-semibold ${getStatusColor()}`}>
          {getStatusText()}
        </span>
      </div>

      <div className="flex space-x-2">
        {days > 0 && (
          <div className="flex flex-col items-center bg-white rounded-lg p-3 shadow-md border-2 border-gray-200">
            <span className="text-2xl font-bold text-gray-800">{days}</span>
            <span className="text-xs text-gray-600 uppercase">Days</span>
          </div>
        )}

        <div className="flex flex-col items-center bg-white rounded-lg p-3 shadow-md border-2 border-gray-200">
          <span className="text-2xl font-bold text-gray-800">
            {hours.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-gray-600 uppercase">Hours</span>
        </div>

        <div className="flex flex-col items-center bg-white rounded-lg p-3 shadow-md border-2 border-gray-200">
          <span className="text-2xl font-bold text-gray-800">
            {minutes.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-gray-600 uppercase">Minutes</span>
        </div>

        <div
          className={`flex flex-col items-center rounded-lg p-3 shadow-md border-2 ${
            isActive
              ? "bg-red-50 border-red-200 animate-pulse"
              : "bg-white border-gray-200"
          }`}
        >
          <span
            className={`text-2xl font-bold ${
              isActive ? "text-red-600" : "text-gray-800"
            }`}
          >
            {seconds.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-gray-600 uppercase">Seconds</span>
        </div>
      </div>
    </div>
  );
};
