import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HomePage from "./page";

afterEach(() => {
  cleanup();
});

describe("HomePage", () => {
  it("renders FaceLens monochrome editorial hero, manifesto, features, and privacy sections", () => {
    render(<HomePage />);

    expect(screen.getAllByText("FACELENS").length).toBeGreaterThan(0);
    expect(screen.getByText("VISUAL INTELLIGENCE PLATFORM")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /SEE BEYOND THE IMAGE/i })).toBeInTheDocument();
    expect(
      screen.getByText(/FaceLens transforms scattered image collections into searchable visual datasets/i),
    ).toBeInTheDocument();

    expect(screen.getByText("Bulk Image Collections")).toBeInTheDocument();
    expect(screen.getByText("Visual Similarity Search")).toBeInTheDocument();
    expect(screen.getByText("Match Analysis")).toBeInTheDocument();
    expect(screen.getByText("Privacy-First Storage")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /HOW IT WORKS/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Your collections\./i })).toBeInTheDocument();
    expect(screen.getByText("Browser-Based Collection Storage")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /LOOK CLOSER\./i })).toBeInTheDocument();
  });

  it("toggles between sample matches and empty state in the interactive product preview", () => {
    render(<HomePage />);

    expect(screen.getByText("IMG_0412.JPG")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Sample: Empty State/i }));
    expect(screen.getByText("No matching image found in your collection")).toBeInTheDocument();
  });
});
