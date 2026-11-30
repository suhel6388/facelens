"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LocalCollectionWorkspace } from "@/components/local-collection/local-collection-workspace";

export default function LocalCollectionPage() {
  return (
    <AppShell title="Local Vault" workspaceName="Browser IndexedDB">
      <LocalCollectionWorkspace />
    </AppShell>
  );
}
