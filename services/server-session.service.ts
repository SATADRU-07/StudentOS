import "server-only";

import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  fetchUserWorkspaceData,
  type LiveWorkspacePayload,
} from "@/services/supabase-workspace.service";

export interface ServerWorkspaceBootstrap {
  mode: "supabase" | "unconfigured";
  authenticated: boolean;
  data: LiveWorkspacePayload | null;
}

export async function loadServerWorkspaceBootstrap(): Promise<ServerWorkspaceBootstrap> {
  await connection();
  if (!isSupabaseConfigured()) {
    return {
      mode: "unconfigured",
      authenticated: false,
      data: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      mode: "unconfigured",
      authenticated: false,
      data: null,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      mode: "supabase",
      authenticated: false,
      data: null,
    };
  }

  const data = await fetchUserWorkspaceData(supabase, user.id, user.email ?? "");
  return {
    mode: "supabase",
    authenticated: true,
    data,
  };
}
