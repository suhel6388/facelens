"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AuthMeDto, WorkspaceDto } from "@app/types";
import { authApi } from "@/lib/api-client";

export interface UseWorkspaceSessionResult {
  me: AuthMeDto | null;
  workspace: WorkspaceDto | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useWorkspaceSession(): UseWorkspaceSessionResult {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = React.useState<AuthMeDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const data = await authApi.me();
      if (!data?.user) {
        setMe(null);
        router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
        return;
      }
      setMe(data);
    } catch {
      setMe(null);
      router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return {
    me,
    workspace: me?.workspaces[0] ?? null,
    loading,
    refresh: load,
  };
}
