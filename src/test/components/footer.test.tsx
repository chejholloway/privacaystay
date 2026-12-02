import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Footer } from "@/components/footer";

describe("Footer Component", () => {
  it("renders default footer with all sections", () => {
    render(<Footer />);

    // Brand
    expect(screen.getByText("Private Stays")).toBeInTheDocument();

    // Company description
    expect(
      screen.getByText(/exclusive invite-only vacation rental marketplace/i)
    ).toBeInTheDocument();

    // Contact email
    expect(screen.getByText("hello@privatestays.com")).toBeInTheDocument();

    // Section headers
    expect(screen.getByText("Quick Links")).toBeInTheDocument();
    expect(screen.getByText("For Hosts")).toBeInTheDocument();
    expect(screen.getByText("Support & Legal")).toBeInTheDocument();

    // Copyright
    expect(
      screen.getByText("© 2025 Private Stays. All rights reserved.")
    ).toBeInTheDocument();
  });

  it("renders minimal footer variant", () => {
    render(<Footer variant="minimal" />);

    // Should have brand and copyright only
    expect(screen.getByText("Private Stays")).toBeInTheDocument();
    expect(
      screen.getByText("© 2025 Private Stays. All rights reserved.")
    ).toBeInTheDocument();

    // Should not have detailed sections
    expect(screen.queryByText("Quick Links")).not.toBeInTheDocument();
    expect(screen.queryByText("For Hosts")).not.toBeInTheDocument();
    expect(screen.queryByText("Support & Legal")).not.toBeInTheDocument();
  });

  it("renders all quick links", () => {
    render(<Footer />);

    expect(
      screen.getByRole("link", { name: "Browse Properties" })
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "My Trips" })).toHaveAttribute(
      "href",
      "/bookings"
    );
    expect(screen.getByRole("link", { name: "Messages" })).toHaveAttribute(
      "href",
      "/messages"
    );
    expect(screen.getByRole("link", { name: "Wishlist" })).toHaveAttribute(
      "href",
      "/favorites"
    );
  });

  it("renders all host resource links", () => {
    render(<Footer />);

    expect(
      screen.getByRole("link", { name: "Manage Listings" })
    ).toHaveAttribute("href", "/host/properties");
    expect(screen.getByRole("link", { name: "Add Property" })).toHaveAttribute(
      "href",
      "/host/properties/new"
    );
    expect(screen.getByRole("link", { name: "Calendar" })).toHaveAttribute(
      "href",
      "/host/calendar"
    );
    expect(screen.getByRole("link", { name: "Earnings" })).toHaveAttribute(
      "href",
      "/host/earnings"
    );
    expect(screen.getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/host/resources"
    );
  });

  it("renders all support and legal links", () => {
    render(<Footer />);

    expect(screen.getByRole("link", { name: "Help Center" })).toHaveAttribute(
      "href",
      "/help"
    );
    expect(screen.getByRole("link", { name: "Contact Us" })).toHaveAttribute(
      "href",
      "/contact"
    );
    expect(
      screen.getByRole("link", { name: "Privacy Policy" })
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getByRole("link", { name: "Terms of Service" })
    ).toHaveAttribute("href", "/terms");
  });

  it("renders bottom bar legal links", () => {
    render(<Footer />);

    // Check that Privacy Policy and Terms of Service exist in main section
    expect(
      screen.getByRole("link", { name: "Privacy Policy" })
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getByRole("link", { name: "Terms of Service" })
    ).toHaveAttribute("href", "/terms");

    // Check bottom bar links
    const bottomPrivacyLinks = screen.getAllByRole("link", { name: "Privacy" });
    const bottomTermsLinks = screen.getAllByRole("link", { name: "Terms" });

    expect(bottomPrivacyLinks.length).toBeGreaterThanOrEqual(1);
    expect(bottomTermsLinks.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Cookies" })).toHaveAttribute(
      "href",
      "/cookies"
    );
  });

  it("has proper responsive classes", () => {
    const { container } = render(<Footer />);

    // Check for responsive grid classes
    const gridContainer = container.querySelector(".grid");
    expect(gridContainer).toHaveClass("grid-cols-1", "md:grid-cols-4", "gap-8");

    // Check for responsive flex classes in bottom bar
    const bottomBar = container.querySelector(".border-t.mt-8.pt-8");
    expect(bottomBar?.firstElementChild).toHaveClass("flex-col", "md:flex-row");
  });

  it("renders with proper styling classes", () => {
    const { container } = render(<Footer />);

    // Main footer should have proper background and border
    const footer = container.querySelector("footer");
    expect(footer).toHaveClass("border-t", "bg-slate-50");
  });
});
