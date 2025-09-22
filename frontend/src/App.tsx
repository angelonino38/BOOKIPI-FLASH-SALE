import React, { useState, useEffect } from "react";
import { User, SaleStatus as SaleStatusType } from "./types";
import { SaleStatus } from "./components/SaleStatus";
import { UserForm } from "./components/UserForm";
import { PurchaseButton } from "./components/PurchaseButton";
import { useSaleStatus } from "./hooks/useSaleStatus";
import { useUser } from "./hooks/useUser";
import { usePurchase } from "./hooks/usePurchase";
import { apiService } from "./services/api";
import { BookOpen, Zap, Shield, Clock } from "lucide-react";

const SALE_ID = "550e8400-e29b-41d4-a716-446655440001"; // Default sale ID

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCreating, setIsCreating] = useState(true);

  const {
    saleStatus,
    loading: statusLoading,
    error: statusError,
    countdown,
    refetch: refetchSaleStatus,
  } = useSaleStatus(SALE_ID);
  const {
    user,
    loading: userLoading,
    error: userError,
    createUser,
    getUserByEmail,
  } = useUser();

  const {
    purchaseResult,
    loading: purchaseLoading,
    error: purchaseError,
    attemptPurchase,
    clearResult,
  } = usePurchase();

  // Update current user when user state changes
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  // Initialize sale when component mounts
  useEffect(() => {
    const initializeSale = async () => {
      try {
        await apiService.initializeSale(SALE_ID);
      } catch (error) {
        console.error("Failed to initialize sale:", error);
      }
    };

    initializeSale();
  }, []);

  const handleUserCreated = async (email: string, username: string) => {
    try {
      await createUser(email, username);
    } catch (error) {
      console.error("Error creating user:", error);
    }
  };

  const handleUserFound = async (email: string) => {
    try {
      await getUserByEmail(email);
    } catch (error) {
      console.error("Error finding user:", error);
    }
  };

  const handlePurchase = async () => {
    if (!currentUser || !saleStatus) return;

    clearResult();
    await attemptPurchase(currentUser.id, SALE_ID);
    // Refetch sale status to update items remaining in real time
    await refetchSaleStatus();
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-red-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-red-600 text-white p-2 rounded-lg">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Flash Sale</h1>
                <p className="text-sm text-gray-600">Limited Edition Book</p>
              </div>
            </div>

            {currentUser && (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Welcome,{" "}
                  <span className="font-semibold">{currentUser.username}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="text-sm text-gray-500 hover:text-gray-700 underline"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Sale Status */}
          <div className="lg:col-span-2">
            <SaleStatus
              saleStatus={saleStatus!}
              countdown={countdown}
              loading={statusLoading}
              error={statusError}
            />

            {/* Product Information */}
            <div className="mt-8 bg-white rounded-lg shadow-lg p-6 border-2 border-gray-200">
              <div className="flex items-center space-x-3 mb-4">
                <BookOpen className="w-8 h-8 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-800">
                  Limited Edition Book
                </h2>
              </div>

              <p className="text-gray-600 mb-4">
                A rare, limited edition book with only 100 copies available
                worldwide. This exclusive release features unique content and
                premium materials.
              </p>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="text-2xl font-bold text-green-600">
                    $99.99
                  </div>
                  <div className="text-sm text-green-700">Special Price</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <div className="text-2xl font-bold text-red-600">100</div>
                  <div className="text-sm text-red-700">Total Copies</div>
                </div>
              </div>

              {/* Features */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-600" />
                  <span>Authentic & Original</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span>Limited Time Only</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Zap className="w-4 h-4 text-yellow-600" />
                  <span>Flash Sale Price</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - User Actions */}
          <div className="space-y-6">
            {!currentUser ? (
              <UserForm
                onUserCreated={handleUserCreated}
                onUserFound={handleUserFound}
                loading={userLoading}
                error={userError}
              />
            ) : (
              <PurchaseButton
                user={currentUser}
                saleStatus={saleStatus!}
                onPurchase={handlePurchase}
                loading={purchaseLoading}
                purchaseResult={purchaseResult}
                error={purchaseError}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">
              © 2025 Flash Sale System. Built with React, Node.js, and Redis.
            </p>
            <p className="text-sm text-gray-500 mt-2">
              High-performance flash sale system with concurrency controls and
              distributed locking.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
