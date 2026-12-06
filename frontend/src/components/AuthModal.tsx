import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { authApi, isLocalDemoMode } from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";

const AuthModal = () => {
  const { authModalOpen, closeAuthModal, refreshSession, authUnavailable } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isLocalDemoMode && mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        await authApi.signIn(email, isLocalDemoMode ? undefined : password);
      } else {
        await authApi.signUp(
          email,
          isLocalDemoMode ? undefined : password,
          fullName.trim() || undefined,
        );
      }
      await refreshSession();
      closeAuthModal();
      setEmail("");
      setFullName("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={authModalOpen} onOpenChange={(open) => (!open ? closeAuthModal() : void 0)}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="sr-only">PetOWK authentication</DialogTitle>
        <DialogDescription className="sr-only">
          Sign in or create a PetOWK account to access personalized pet care tools.
        </DialogDescription>
        {isLocalDemoMode && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Local Demo Mode (No Backend Configured)</p>
            <p className="mt-1">
              Profiles are stored locally in your browser for previewing the UI. No passwords are stored or
              verified in demo mode.
            </p>
          </div>
        )}
        {authUnavailable ? (
          <div className="space-y-2 text-center">
            <h2 className="text-xl font-semibold text-foreground">Auth server not configured</h2>
            <p className="text-sm text-muted-foreground">
              Set VITE_API_BASE_URL to enable sign up and sign in with your backend.
            </p>
          </div>
        ) : (
          <Tabs defaultValue="signin" value={mode} onValueChange={(value) => setMode(value as typeof mode)}>
            <TabsList className="grid grid-cols-2">
              <TabsTrigger value="signin">{isLocalDemoMode ? "Demo Sign in" : "Sign in"}</TabsTrigger>
              <TabsTrigger value="signup">{isLocalDemoMode ? "Demo Profile" : "Create account"}</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="demo@example.com"
                  />
                </div>
                {!isLocalDemoMode && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">Password</Label>
                      <Input
                        id="signin-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    <div className="text-right text-xs">
                      <Link to="/reset-password" className="text-primary hover:underline" onClick={closeAuthModal}>
                        {INTEGRATIONS.passwordReset ? "Forgot password?" : "Password recovery info"}
                      </Link>
                    </div>
                  </>
                )}
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in..." : isLocalDemoMode ? "Continue in Demo Mode" : "Sign in"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="demo@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Display name (optional)</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex"
                  />
                </div>
                {!isLocalDemoMode && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-confirm">Confirm password</Label>
                      <Input
                        id="signup-confirm"
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </>
                )}
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? "Creating account..."
                    : isLocalDemoMode
                    ? "Create Local Demo Profile"
                    : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
