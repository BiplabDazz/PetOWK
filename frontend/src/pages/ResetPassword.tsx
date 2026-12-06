import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { authApi, isApiConfigured } from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";
import { useAuth } from "@/context/AuthContext";

const ResetPassword = () => {
  const { openAuthModal } = useAuth();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get("token") ?? "";
  const emailParam = searchParams.get("email") ?? "";

  const [mode, setMode] = useState<"request" | "reset">(tokenParam ? "reset" : "request");
  const [email, setEmail] = useState(emailParam);
  const [token, setToken] = useState(tokenParam);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const formTitle = useMemo(
    () => (mode === "reset" ? "Set a new password" : "Reset your password"),
    [mode],
  );

  const handleRequest = async () => {
    if (!email) {
      setError("Enter your account email.");
      return;
    }
    await authApi.requestPasswordReset(email);
    setSuccess("If this email exists, a reset link has been sent.");
  };

  const handleReset = async () => {
    if (!token) {
      setError("Enter the reset token from your email.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    await authApi.resetPassword(token, password);
    setSuccess("Password updated. Please sign in.");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!isApiConfigured) {
      setError("Auth server is not configured. Set VITE_API_BASE_URL.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "reset") {
        await handleReset();
      } else {
        await handleRequest();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/40 to-background px-4">
      <Card className="w-full max-w-md space-y-6 p-8">
        <div className="space-y-2 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">PetOWK account</p>
          <h1 className="text-2xl font-bold text-foreground">{formTitle}</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "reset"
              ? "Enter the token from your email and set a new password."
              : "We will email you a secure password reset link."}
          </p>
        </div>

        {(!isApiConfigured || !INTEGRATIONS.passwordReset) && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Self-service password recovery is not enabled in this open-source build. Please contact an administrator to
            issue a password reset.
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === "request" ? (
            <div className="space-y-2">
              <Label htmlFor="reset-email">Account email</Label>
              <Input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@domain.com"
              />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="reset-token">Reset token</Label>
                <Input
                  id="reset-token"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="Paste the token from your email"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-password">New password</Label>
                <Input
                  id="reset-password"
                  type="password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirm">Confirm password</Label>
                <Input
                  id="reset-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>
            </>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-emerald-600">{success}</p>}

          <Button type="submit" className="w-full" disabled={loading || !isApiConfigured || !INTEGRATIONS.passwordReset}>
            {loading
              ? mode === "reset"
                ? "Updating..."
                : "Sending..."
              : mode === "reset"
                ? "Update password"
                : "Send reset link"}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {mode === "reset" ? (
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={() => {
                setMode("request");
                setSuccess(null);
                setError(null);
              }}
            >
              Need a new reset link?
            </button>
          ) : (
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={() => {
                setMode("reset");
                setSuccess(null);
                setError(null);
              }}
            >
              Already have a token?
            </button>
          )}
          <button type="button" className="text-primary hover:underline" onClick={openAuthModal}>
            Back to sign in
          </button>
        </div>
      </Card>
    </div>
  );
};

export default ResetPassword;
