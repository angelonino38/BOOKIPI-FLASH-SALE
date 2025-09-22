import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { CountdownTimer } from "../components/CountdownTimer";
import { SaleStatus } from "../components/SaleStatus";
import { UserForm } from "../components/UserForm";
import { PurchaseButton } from "../components/PurchaseButton";
import { SaleStatus as SaleStatusType, User, PurchaseResult } from "../types";

describe("Components", () => {
  describe("CountdownTimer", () => {
    it("should render countdown with all time units", () => {
      const countdown = {
        days: 1,
        hours: 2,
        minutes: 3,
        seconds: 4,
      };

      render(<CountdownTimer countdown={countdown} status="active" />);

      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("02")).toBeInTheDocument();
      expect(screen.getByText("03")).toBeInTheDocument();
      expect(screen.getByText("04")).toBeInTheDocument();
      expect(screen.getByText("Days")).toBeInTheDocument();
      expect(screen.getByText("Hours")).toBeInTheDocument();
      expect(screen.getByText("Minutes")).toBeInTheDocument();
      expect(screen.getByText("Seconds")).toBeInTheDocument();
    });

    it("should render without days when days is 0", () => {
      const countdown = {
        days: 0,
        hours: 2,
        minutes: 3,
        seconds: 4,
      };

      render(<CountdownTimer countdown={countdown} status="active" />);

      expect(screen.queryByText("0")).not.toBeInTheDocument();
      expect(screen.getByText("02")).toBeInTheDocument();
      expect(screen.getByText("03")).toBeInTheDocument();
      expect(screen.getByText("04")).toBeInTheDocument();
    });

    it("should show sale ended message when countdown is null", () => {
      render(<CountdownTimer countdown={null} status="ended" />);

      expect(screen.getByText("Sale has ended")).toBeInTheDocument();
    });

    it("should show correct status text for active sale", () => {
      const countdown = {
        days: 0,
        hours: 1,
        minutes: 30,
        seconds: 45,
      };

      render(<CountdownTimer countdown={countdown} status="active" />);

      expect(screen.getByText("Sale ends in:")).toBeInTheDocument();
    });

    it("should show correct status text for upcoming sale", () => {
      const countdown = {
        days: 0,
        hours: 1,
        minutes: 30,
        seconds: 45,
      };

      render(<CountdownTimer countdown={countdown} status="upcoming" />);

      expect(screen.getByText("Sale starts in:")).toBeInTheDocument();
    });
  });

  describe("SaleStatus", () => {
    it("should render loading state", () => {
      render(
        <SaleStatus
          saleStatus={null}
          countdown={null}
          loading={true}
          error={null}
        />
      );

      // Check for the skeleton loader by class
      expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
    });

    it("should render error state", () => {
      const errorMessage = "Failed to fetch sale status";

      render(
        <SaleStatus
          saleStatus={null}
          countdown={null}
          loading={false}
          error={errorMessage}
        />
      );

      expect(
        screen.getByText("Unable to load sale status")
      ).toBeInTheDocument();
      // Error text may be split by markup (e.g. <br/>); use a non-exact match
      expect(
        screen.getByText(errorMessage, { exact: false })
      ).toBeInTheDocument();
    });

    it("should render active sale status", () => {
      const saleStatus: SaleStatusType = {
        status: "active",
        timeRemaining: 3600000,
        itemsRemaining: 50,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7200000).toISOString(),
      };

      const countdown = {
        days: 0,
        hours: 1,
        minutes: 0,
        seconds: 0,
      };

      render(
        <SaleStatus
          saleStatus={saleStatus}
          countdown={countdown}
          loading={false}
          error={null}
        />
      );

      expect(screen.getByText("Flash Sale Active!")).toBeInTheDocument();
      // Match a substring of the actual active description
      expect(
        screen.getByText(/Every second counts/i, { exact: false })
      ).toBeInTheDocument();
      expect(screen.getByText("50")).toBeInTheDocument();
      expect(screen.getByText("Items Remaining")).toBeInTheDocument();
      expect(screen.getByText("ACTIVE")).toBeInTheDocument();
    });

    it("should render upcoming sale status", () => {
      const saleStatus: SaleStatusType = {
        status: "upcoming",
        timeRemaining: 7200000,
        itemsRemaining: 100,
        startTime: new Date(Date.now() + 3600000).toISOString(),
        endTime: new Date(Date.now() + 7200000).toISOString(),
      };

      const countdown = {
        days: 0,
        hours: 2,
        minutes: 0,
        seconds: 0,
      };

      render(
        <SaleStatus
          saleStatus={saleStatus}
          countdown={countdown}
          loading={false}
          error={null}
        />
      );

      expect(screen.getByText("Sale Starting Soon")).toBeInTheDocument();
      expect(
        screen.getByText("Get ready! The flash sale will begin shortly.")
      ).toBeInTheDocument();
      expect(screen.getByText("100")).toBeInTheDocument();
      expect(screen.getByText("UPCOMING")).toBeInTheDocument();
    });

    it("should render ended sale status", () => {
      const saleStatus: SaleStatusType = {
        status: "ended",
        itemsRemaining: 0,
        startTime: new Date(Date.now() - 7200000).toISOString(),
        endTime: new Date(Date.now() - 3600000).toISOString(),
      };

      render(
        <SaleStatus
          saleStatus={saleStatus}
          countdown={null}
          loading={false}
          error={null}
        />
      );

      expect(screen.getByText("Sale Ended")).toBeInTheDocument();
      // Use a partial match for the thank you message
      expect(
        screen.getByText(/Thank you for participating/, { exact: false })
      ).toBeInTheDocument();
      expect(screen.getByText("0")).toBeInTheDocument();
      expect(screen.getByText("ENDED")).toBeInTheDocument();
    });
  });

  describe("UserForm", () => {
    it("should render create account form by default", () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();

      render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={false}
          error={null}
        />
      );

      // There are two 'Create Account' buttons (toggle + submit); ensure both exist
      const createButtons = screen.getAllByRole("button", {
        name: /Create Account/i,
      });
      expect(createButtons.length).toBeGreaterThanOrEqual(2);
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    });

    it("should toggle to find account form", () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();

      render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={false}
          error={null}
        />
      );

      fireEvent.click(screen.getByText("Find Account"));

      expect(screen.getByText("Find Account")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Already have an account? Enter your email to continue"
        )
      ).toBeInTheDocument();
      expect(screen.queryByLabelText(/username/i)).not.toBeInTheDocument();
    });

    it("should validate email format", async () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();

      const { container } = render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={false}
          error={null}
        />
      );

      const emailInput = screen.getByLabelText(/email address/i);
      // Select the actual submit button inside the form to avoid ambiguity
      const submitButton = container.querySelector(
        "form button[type='submit']"
      ) as HTMLButtonElement;
      if (!submitButton)
        throw new Error("Submit button not found in UserForm test");

      fireEvent.change(emailInput, { target: { value: "invalid-email" } });
      // Submit the form directly to avoid any button ambiguity
      const form = container.querySelector("form") as HTMLFormElement;
      if (!form) throw new Error("Form element not found in UserForm test");
      fireEvent.submit(form);

      // Let the microtask queue drain so state updates render
      await new Promise((r) => setTimeout(r, 0));

      // Wait for the inline validation error to appear
      const validation = await screen.findByText(
        /please enter a valid email address/i
      );
      expect(validation).toBeInTheDocument();
    });

    it("should validate username length", async () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();

      render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={false}
          error={null}
        />
      );

      const usernameInput = screen.getByLabelText(/username/i);
      const submitButtons2 = screen.getAllByRole("button", {
        name: /Create Account/i,
      });
      const submitButton2 =
        submitButtons2.find((b) => b.getAttribute("type") === "submit") ||
        submitButtons2[submitButtons2.length - 1];

      fireEvent.change(usernameInput, { target: { value: "ab" } });
      fireEvent.click(submitButton2);

      await waitFor(() => {
        expect(
          screen.getByText("Username must be at least 3 characters long")
        ).toBeInTheDocument();
      });
    });

    it("should display error message", () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();
      const errorMessage = "Email already exists";

      render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={false}
          error={errorMessage}
        />
      );

      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it("should show loading state", () => {
      const mockOnUserCreated = vi.fn();
      const mockOnUserFound = vi.fn();

      render(
        <UserForm
          onUserCreated={mockOnUserCreated}
          onUserFound={mockOnUserFound}
          loading={true}
          error={null}
        />
      );

      expect(screen.getByText("Creating Account...")).toBeInTheDocument();
    });
  });

  describe("PurchaseButton", () => {
    const mockUser: User = {
      id: "user-1",
      email: "test@example.com",
      username: "testuser",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const mockSaleStatus: SaleStatusType = {
      status: "active",
      timeRemaining: 3600000,
      itemsRemaining: 50,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
    };

    it("should render buy now button for active sale", () => {
      const mockOnPurchase = vi.fn();

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={mockSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={null}
          error={null}
        />
      );

      expect(screen.getByText("Buy Now")).toBeInTheDocument();
      expect(screen.getByText("testuser")).toBeInTheDocument();
      expect(screen.getByText("test@example.com")).toBeInTheDocument();
    });

    it("should show sold out when no items remaining", () => {
      const mockOnPurchase = vi.fn();
      const soldOutSaleStatus = {
        ...mockSaleStatus,
        itemsRemaining: 0,
      };

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={soldOutSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={null}
          error={null}
        />
      );

      expect(screen.getByText("Sold Out")).toBeInTheDocument();
    });

    it("should show sale ended when status is ended", () => {
      const mockOnPurchase = vi.fn();
      const endedSaleStatus = {
        ...mockSaleStatus,
        status: "ended" as const,
      };

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={endedSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={null}
          error={null}
        />
      );

      expect(screen.getByText("Sale Ended")).toBeInTheDocument();
    });

    it("should show loading state", () => {
      const mockOnPurchase = vi.fn();

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={mockSaleStatus}
          onPurchase={mockOnPurchase}
          loading={true}
          purchaseResult={null}
          error={null}
        />
      );

      expect(screen.getByText("Processing...")).toBeInTheDocument();
    });

    it("should show successful purchase result", () => {
      const mockOnPurchase = vi.fn();
      const purchaseResult: PurchaseResult = {
        success: true,
        message: "Purchase successful!",
        purchaseId: "purchase-1",
      };

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={mockSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={purchaseResult}
          error={null}
        />
      );

      // There may be multiple elements with this text, so check count > 0
      expect(
        screen.getAllByText("Purchase Successful!").length
      ).toBeGreaterThan(0);
      // Use a partial match for the message text
      expect(
        screen.getByText(/Purchase successful!/, { exact: false })
      ).toBeInTheDocument();
      // Use a partial match for the purchase ID
      expect(
        screen.getByText(/purchase-1/, { exact: false })
      ).toBeInTheDocument();
    });

    it("should show failed purchase result", () => {
      const mockOnPurchase = vi.fn();
      const purchaseResult: PurchaseResult = {
        success: false,
        message: "You have already purchased an item in this sale",
        reason: "already_purchased",
      };

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={mockSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={purchaseResult}
          error={null}
        />
      );

      expect(screen.getByText("Already Purchased")).toBeInTheDocument();
      // Use a partial match for the error message
      expect(
        screen.getByText(/You have already purchased an item in this sale/, {
          exact: false,
        })
      ).toBeInTheDocument();
    });

    it("should call onPurchase when button is clicked", () => {
      const mockOnPurchase = vi.fn();

      render(
        <PurchaseButton
          user={mockUser}
          saleStatus={mockSaleStatus}
          onPurchase={mockOnPurchase}
          loading={false}
          purchaseResult={null}
          error={null}
        />
      );

      fireEvent.click(screen.getByText("Buy Now"));

      expect(mockOnPurchase).toHaveBeenCalledTimes(1);
    });
  });
});
