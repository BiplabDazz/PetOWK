import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { authApi, isApiConfigured } from "@/lib/api";
import { requestAdminAccess } from "@/lib/adminApi";
import { INTEGRATIONS, SITE_CONFIG } from "@/lib/siteConfig";

const AdminLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [requestStatus, setRequestStatus] = useState<string | null>(null);
  const [requestLoading, setRequestLoading] = useState(false);

  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const canRequestAdminAccess = Boolean(
    INTEGRATIONS.adminAccessRequests &&
      SITE_CONFIG.adminRequestDomain &&
      domain === SITE_CONFIG.adminRequestDomain,
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isApiConfigured) {
      setError("Admin API is not configured. Set VITE_API_BASE_URL.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authApi.signIn(email, password);
      const session = await authApi.getSession();
      if (session?.role !== "admin") {
        setError("This account is not authorized for admin access.");
        return;
      }
      navigate("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/40 to-background px-4">
      <Card className="w-full max-w-md space-y-6 p-8">
        <div className="space-y-2 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">PetOWK admin portal</p>
          <h1 className="text-2xl font-bold text-foreground">Secure login</h1>
          <p className="text-sm text-muted-foreground">Only trusted team members should access this console.</p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="********"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {requestStatus && <p className="text-sm text-muted-foreground">{requestStatus}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>
          <div className="text-center text-xs">
            <Link to="/reset-password" className="text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
        </form>
        {canRequestAdminAccess && (
          <Button
            variant="outline"
            onClick={async () => {
              if (!isApiConfigured) {
                setError("Admin API is not configured. Set VITE_API_BASE_URL.");
                return;
              }
              if (!email || !password) {
                setError("Enter your email and password to request admin access.");
                return;
              }
              setError(null);
              setRequestStatus(null);
              setRequestLoading(true);
              try {
                await authApi.signIn(email, password);
                const result = await requestAdminAccess();
                if (result.status === "approved") {
                  setRequestStatus("Admin access already approved. Please sign in again.");
                } else {
                  setRequestStatus("Request submitted. Awaiting approval from the primary admin.");
                }
              } catch (err) {
                setRequestStatus(err instanceof Error ? err.message : "Unable to submit request.");
              } finally {
                setRequestLoading(false);
              }
            }}
            className="w-full"
            disabled={loading || requestLoading}
          >
            {requestLoading ? "Submitting request..." : "Request admin access"}
          </Button>
        )}
      </Card>
    </div>
  );
};

export default AdminLogin;
