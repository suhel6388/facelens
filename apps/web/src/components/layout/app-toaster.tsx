"use client";

import { Toaster as SonnerToaster } from "sonner";

/**
 * Global toast notification container styled for the FaceLens dark theme.
 */
export function AppToaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#0B0B0B",
          border: "1px solid rgba(255,255,255,0.12)",
          color: "#F4F4F4",
        },
      }}
    />
  );
}
