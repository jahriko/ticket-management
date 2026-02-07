"use client";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef } from "react";

export const useEnsureUser = () => {
  const { isSignedIn } = useAuth();
  const ensureUser = useMutation(api.init.ensureUser);
  const hasRun = useRef(false);

  useEffect(() => {
    if (isSignedIn && !hasRun.current) {
      hasRun.current = true;
      ensureUser().catch(console.error);
    }
  }, [isSignedIn, ensureUser]);
};
