import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  Shield,
  ArrowLeft,
  FileOutput,
  MessageSquare,
  User,
  Bot,
  AlertCircle,
  FileCheck,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Plan, Refinement } from "@/types/admin";

interface AdminPlanResponse {
  plan: Plan;
  refinements: Refinement[];
  lead: {
    id: string;
    email: string;
    deleted_at: string | null;
    deleted_by: string | null;
    delete_reason: string | null;
  };
}

export default function AdminPlanView() {
  const { leadId } = useParams<{ leadId: string }>();
  const navigate = useNavigate();

  // Auth state
  const [authLoading, setAuthLoading] = useState(true);

  // Data state
  const [data, setData] = useState<AdminPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Verify admin on mount
  useEffect(() => {
    const verifyAdmin = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigate("/admin", { replace: true });
        return;
      }

      try {
        const response = await supabase.functions.invoke("admin-check", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.error || !response.data?.is_admin) {
          await supabase.auth.signOut();
          navigate("/admin", { replace: true });
          return;
        }

        setAuthLoading(false);
      } catch (err) {
        console.error("Admin verification failed:", err);
        await supabase.auth.signOut();
        navigate("/admin", { replace: true });
      }
    };

    verifyAdmin();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        navigate("/admin", { replace: true });
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Fetch plan data
  const fetchPlanData = useCallback(async () => {
    if (!leadId) return;

    setLoading(true);
    setError(null);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin");
      return;
    }

    const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-plan?lead=${leadId}`;

    try {
      const response = await fetch(functionUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401 || response.status === 403) {
        await supabase.auth.signOut();
        navigate("/admin");
        return;
      }

      if (response.status === 404) {
        const result = await response.json();
        setError(result.error || "Plan not found");
        setLoading(false);
        return;
      }

      if (response.status === 400) {
        setError("Invalid lead ID format");
        setLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to load plan data");
      }

      const result: AdminPlanResponse = await response.json();
      setData(result);
    } catch (err) {
      console.error("Failed to fetch plan data:", err);
      setError("Failed to load plan data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [leadId, navigate]);

  useEffect(() => {
    if (!authLoading && leadId) {
      fetchPlanData();
    }
  }, [authLoading, leadId, fetchPlanData]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xl font-semibold">Plan View</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/admin/lead/${leadId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Lead
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <Skeleton className="h-8 w-64" />
                  <Skeleton className="h-4 w-48" />
                </div>
              </CardContent>
            </Card>
            <Skeleton className="h-[400px] w-full" />
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center gap-4 py-8">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <h2 className="text-xl font-semibold">{error}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => navigate(`/admin/lead/${leadId}`)}>
                    Back to Lead
                  </Button>
                  <Button onClick={fetchPlanData}>
                    Retry
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Plan Data */}
        {data && !loading && (
          <div className="space-y-6">
            {/* Deleted Banner */}
            {data.lead.deleted_at && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>
                    This lead was deleted on {formatDate(data.lead.deleted_at)}.
                    Public access to this plan is blocked.
                  </span>
                  <Badge variant="destructive">Deleted</Badge>
                </AlertDescription>
              </Alert>
            )}

            {/* Plan Header Card */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Lead Email */}
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold">{data.lead.email}</h1>
                    {data.lead.deleted_at && (
                      <Badge variant="destructive">Deleted</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground font-mono">
                    Plan ID: {data.plan.id}
                  </p>

                  {/* Metadata */}
                  <div className="flex flex-wrap gap-2">
                    {data.plan.model && (
                      <Badge variant="outline">Model: {data.plan.model}</Badge>
                    )}
                    <Badge variant="outline">Version: {data.plan.prompt_version}</Badge>
                  </div>

                  {/* Timestamps */}
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Created: {formatDate(data.plan.created_at)}</p>
                    {data.plan.updated_at !== data.plan.created_at && (
                      <p>Updated: {formatDate(data.plan.updated_at)}</p>
                    )}
                  </div>

                  {/* Public Access Info */}
                  {data.lead.deleted_at ? (
                    <p className="text-sm text-destructive">
                      Public access blocked for deleted leads
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            {/* Tabs Content */}
            <Tabs defaultValue="preview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="preview" className="gap-2">
                  <Eye className="h-4 w-4" />
                  <span className="hidden sm:inline">Preview</span>
                </TabsTrigger>
                <TabsTrigger value="full" className="gap-2">
                  <FileOutput className="h-4 w-4" />
                  <span className="hidden sm:inline">Full</span>
                </TabsTrigger>
                <TabsTrigger value="final" className="gap-2" disabled={!data.plan.final_output}>
                  <FileCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Final</span>
                </TabsTrigger>
                <TabsTrigger value="refinements" className="gap-2">
                  <MessageSquare className="h-4 w-4" />
                  <span className="hidden sm:inline">Chat</span>
                  {data.refinements.length > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      {data.refinements.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Preview Output Tab */}
              <TabsContent value="preview" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Eye className="h-5 w-5" />
                      Preview Output
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[500px] w-full rounded-md border p-4">
                      <div className="whitespace-pre-wrap text-sm">
                        {data.plan.preview_output || "No preview output"}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Full Output Tab */}
              <TabsContent value="full" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileOutput className="h-5 w-5" />
                      Full Output
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[500px] w-full rounded-md border p-4">
                      <div className="whitespace-pre-wrap text-sm">
                        {data.plan.full_output || "No full output"}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Final Output Tab */}
              <TabsContent value="final" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileCheck className="h-5 w-5" />
                      Final Output
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[500px] w-full rounded-md border p-4">
                      <div className="whitespace-pre-wrap text-sm">
                        {data.plan.final_output || "No final output"}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Refinements Tab */}
              <TabsContent value="refinements" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      Refinements History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.refinements.length > 0 ? (
                      <ScrollArea className="h-[500px] w-full">
                        <div className="space-y-4 pr-4">
                          {data.refinements.map((refinement) => (
                            <div key={refinement.id} className="space-y-3">
                              {/* User Message */}
                              <div className="flex gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                                  <User className="h-4 w-4 text-primary" />
                                </div>
                                <div className="flex-1 space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">User</span>
                                    <span className="text-xs text-muted-foreground">
                                      {formatDate(refinement.created_at)}
                                    </span>
                                  </div>
                                  <div className="rounded-md bg-muted p-3 text-sm">
                                    {refinement.user_input}
                                  </div>
                                </div>
                              </div>

                              {/* AI Response */}
                              <div className="flex gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
                                  <Bot className="h-4 w-4" />
                                </div>
                                <div className="flex-1 space-y-1">
                                  <span className="text-sm font-medium">AI</span>
                                  <div className="rounded-md border p-3 text-sm whitespace-pre-wrap">
                                    {refinement.ai_output}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    ) : (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <MessageSquare className="h-12 w-12 opacity-50" />
                        <p>No refinements yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  );
}
