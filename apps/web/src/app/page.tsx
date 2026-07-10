"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { tokenStore } from "@/lib/api-client";
import { LoadingState } from "@/components/feedback/states";

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(tokenStore.access ? "/movements" : "/login");
  }, [router]);
  return <LoadingState />;
}
