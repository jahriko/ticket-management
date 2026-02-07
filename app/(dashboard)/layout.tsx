"use client";

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { redirect } from "next/navigation";
import { useEnsureUser } from "@/hooks/use-ensure-user";

const EnsureUserWrapper = ({ children }: { children: React.ReactNode }) => {
  useEnsureUser();
  return <>{children}</>;
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthLoading>
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      </AuthLoading>
      <Unauthenticated>
        <RedirectToSignIn />
      </Unauthenticated>
      <Authenticated>
        <EnsureUserWrapper>{children}</EnsureUserWrapper>
      </Authenticated>
    </>
  );
}

const RedirectToSignIn = () => {
  redirect("/sign-in");
};
