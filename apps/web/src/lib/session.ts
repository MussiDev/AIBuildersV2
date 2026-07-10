"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, tokenStore } from "./api-client";

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export async function login(email: string, password: string): Promise<void> {
  const res = await apiRequest<AuthTokens>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  tokenStore.set(res.accessToken, res.refreshToken);
}

export async function register(
  email: string,
  password: string,
  defaultCurrency: string,
): Promise<void> {
  const res = await apiRequest<AuthTokens>("/auth/register", {
    method: "POST",
    body: { email, password, defaultCurrency },
    auth: false,
  });
  tokenStore.set(res.accessToken, res.refreshToken);
}

export async function logout(): Promise<void> {
  const refreshToken = tokenStore.refresh;
  try {
    await apiRequest("/auth/logout", { method: "POST", body: { refreshToken } });
  } finally {
    tokenStore.clear();
  }
}

/** Redirects to /login when there is no session. Returns readiness. */
export function useRequireAuth(): boolean {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!tokenStore.access) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [router]);
  return ready;
}
