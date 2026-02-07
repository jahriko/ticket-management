"use client";

import { SignIn, useSignIn } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function SignInPage() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const handleDemoLogin = async () => {
    if (!isLoaded || !signIn) return;

    setIsDemoLoading(true);
    try {
      const result = await signIn.create({
        identifier: process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "demo@issuetracker.dev",
        password: process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "demo1234",
      });

      if (result.status === "complete" && setActive) {
        await setActive({ session: result.createdSessionId });
      }
    } catch (error) {
      console.error("Demo login failed:", error);
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        forceRedirectUrl="/workspace"
      />
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm text-muted-foreground">
          Want to try it out first?
        </p>
        <Button
          variant="outline"
          onClick={handleDemoLogin}
          disabled={isDemoLoading || !isLoaded}
          className="min-w-[200px]"
        >
          {isDemoLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            "Try Demo Account"
          )}
        </Button>
      </div>
    </div>
  );
}
