import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Loader2, Shield, AlertCircle, ChevronDown, CheckCircle2, Copy } from "lucide-react";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Setup panel state
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirm, setSetupConfirm] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);

  // Check if already logged in as admin
  useEffect(() => {
    const checkExistingSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Verify admin status
        const isAdmin = await checkAdminStatus(session.access_token);
        if (isAdmin) {
          navigate("/admin/dashboard", { replace: true });
          return;
        } else {
          // Logged in but not admin - sign out
          await supabase.auth.signOut();
        }
      }
      
      setCheckingAuth(false);
    };

    checkExistingSession();
  }, [navigate]);

  const checkAdminStatus = async (token: string): Promise<boolean> => {
    try {
      const response = await supabase.functions.invoke("admin-check", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.error) {
        return false;
      }

      return response.data?.is_admin === true;
    } catch {
      return false;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      if (!data.session) {
        setError("No session returned after login");
        setLoading(false);
        return;
      }

      const isAdmin = await checkAdminStatus(data.session.access_token);

      if (isAdmin) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        await supabase.auth.signOut();
        setError("Not authorized. Admin access required.");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setCreatedUserId(null);

    // Validation
    if (!setupEmail || !setupPassword || !setupConfirm) {
      setSetupError("All fields are required.");
      return;
    }

    if (setupPassword.length < 6) {
      setSetupError("Password must be at least 6 characters.");
      return;
    }

    if (setupPassword !== setupConfirm) {
      setSetupError("Passwords do not match.");
      return;
    }

    setSetupLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: setupEmail,
        password: setupPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      });

      if (signUpError) {
        if (signUpError.message.includes("already registered")) {
          setSetupError("This email is already registered. Use login instead.");
        } else {
          setSetupError(signUpError.message);
        }
        return;
      }

      if (data.user) {
        setCreatedUserId(data.user.id);
        // Clear sensitive fields immediately
        setSetupPassword("");
        setSetupConfirm("");
        // Sign out the newly created user (they need to verify email first anyway)
        await supabase.auth.signOut();
      } else {
        setSetupError("User creation succeeded but no user ID returned.");
      }
    } catch {
      setSetupError("Setup failed. Please try again.");
    } finally {
      setSetupLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const sqlCommand = createdUserId
    ? `INSERT INTO public.admin_users (user_id)\nVALUES ('${createdUserId}');`
    : "";

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Login Card */}
        <Card className="border-border">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl">Admin Login</CardTitle>
            <CardDescription>
              Enter your credentials to access the admin dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="bg-secondary"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="bg-secondary"
                />
              </div>
              
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Temporary Setup Panel */}
        <Collapsible open={setupOpen} onOpenChange={setSetupOpen}>
          <Card className="border-border border-dashed">
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-secondary/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">First-time Setup</CardTitle>
                    <CardDescription className="text-xs">
                      Create your admin account (remove after setup)
                    </CardDescription>
                  </div>
                  <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${setupOpen ? 'rotate-180' : ''}`} />
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0">
                {!createdUserId ? (
                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    {setupError && (
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{setupError}</AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="setup-email">Email</Label>
                      <Input
                        id="setup-email"
                        type="email"
                        placeholder="your@email.com"
                        value={setupEmail}
                        onChange={(e) => setSetupEmail(e.target.value)}
                        disabled={setupLoading}
                        className="bg-secondary"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="setup-password">Password</Label>
                      <Input
                        id="setup-password"
                        type="password"
                        placeholder="Min 6 characters"
                        value={setupPassword}
                        onChange={(e) => setSetupPassword(e.target.value)}
                        disabled={setupLoading}
                        className="bg-secondary"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="setup-confirm">Confirm Password</Label>
                      <Input
                        id="setup-confirm"
                        type="password"
                        placeholder="Confirm password"
                        value={setupConfirm}
                        onChange={(e) => setSetupConfirm(e.target.value)}
                        disabled={setupLoading}
                        className="bg-secondary"
                      />
                    </div>

                    <Button type="submit" variant="secondary" className="w-full" disabled={setupLoading}>
                      {setupLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Admin User"
                      )}
                    </Button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <Alert className="border-primary/50 bg-primary/10">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      <AlertDescription className="text-primary">
                        User created successfully!
                      </AlertDescription>
                    </Alert>

                    <div className="space-y-2">
                      <Label>Your User ID</Label>
                      <div className="flex gap-2">
                        <Input
                          readOnly
                          value={createdUserId}
                          className="bg-secondary font-mono text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(createdUserId)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Run this SQL in Cloud View</Label>
                      <div className="relative">
                        <pre className="bg-secondary p-3 rounded-md text-xs font-mono overflow-x-auto">
                          {sqlCommand}
                        </pre>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() => copyToClipboard(sqlCommand)}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground space-y-1">
                      <p><strong>Next steps:</strong></p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Copy the SQL above</li>
                        <li>Open Cloud View → Run SQL</li>
                        <li>Paste and execute</li>
                        <li>Return here and sign in</li>
                      </ol>
                    </div>
                  </div>
                )}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      </div>
    </div>
  );
}