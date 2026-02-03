import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  Shield,
  ArrowLeft,
  Copy,
  ExternalLink,
  FileText,
  FileOutput,
  MessageSquare,
  Mail,
  User,
  Bot,
  AlertCircle,
  Trash2,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { LeadDetailResponse } from "@/types/admin";
import { DeleteLeadDialog } from "@/components/admin/DeleteLeadDialog";
import { RestoreLeadDialog } from "@/components/admin/RestoreLeadDialog";

export default function AdminLeadDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Auth state
  const [authLoading, setAuthLoading] = useState(true);

  // Data state
  const [data, setData] = useState<LeadDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Restore dialog state
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);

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

  // Fetch lead detail
  const fetchLeadDetail = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError(null);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin");
      return;
    }

    const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-lead-detail?lead=${id}`;

    try {
      const response = await fetch(functionUrl, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401 || response.status === 403) {
        await supabase.auth.signOut();
        navigate("/admin");
        return;
      }

      if (response.status === 404) {
        setError("Lead not found");
        setLoading(false);
        return;
      }

      if (response.status === 400) {
        setError("Invalid lead ID format");
        setLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to load lead details");
      }

      const result: LeadDetailResponse = await response.json();
      setData(result);
    } catch (err) {
      console.error("Failed to fetch lead details:", err);
      setError("Failed to load lead details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!authLoading && id) {
      fetchLeadDetail();
    }
  }, [authLoading, id, fetchLeadDetail]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: `${label} copied to clipboard` });
  };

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
          <span className="text-xl font-semibold">Lead Details</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Back Button + Action Buttons */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/admin/dashboard")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Leads
          </Button>
          
          {data && (
            data.lead.deleted_at ? (
              <Button
                variant="default"
                size="sm"
                onClick={() => setRestoreDialogOpen(true)}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore Lead
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Lead
              </Button>
            )
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <Skeleton className="h-8 w-64" />
                  <Skeleton className="h-4 w-48" />
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-6 w-28" />
                  </div>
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
                  <Button variant="outline" onClick={() => navigate("/admin/dashboard")}>
                    Back to Dashboard
                  </Button>
                  <Button onClick={fetchLeadDetail}>
                    Retry
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Lead Data */}
        {data && !loading && (
          <div className="space-y-6">
            {/* Deleted Banner */}
            {data.lead.deleted_at && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>
                    This lead was deleted on {formatDate(data.lead.deleted_at)}.
                    Public access to their plan is blocked.
                  </span>
                  <Badge variant="destructive">Deleted</Badge>
                </AlertDescription>
              </Alert>
            )}

            {/* Lead Header Card */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Email & Copy */}
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold">{data.lead.email}</h1>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(data.lead.email, "Email")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    {data.lead.deleted_at && (
                      <Badge variant="destructive">Deleted</Badge>
                    )}
                  </div>

                  {/* ID */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="font-mono">ID: {data.lead.id}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyToClipboard(data.lead.id, "Lead ID")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={data.lead.verified ? "default" : "secondary"}>
                      Verified: {data.lead.verified ? "Yes" : "No"}
                    </Badge>
                    <Badge variant="outline">
                      Stage: {data.lead.stage.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  {/* Timestamps */}
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Created: {formatDate(data.lead.created_at)}</p>
                    <p>Updated: {formatDate(data.lead.updated_at)}</p>
                  </div>

                  {/* UTM / Source Info */}
                  {(data.lead.source || data.lead.utm_source || data.lead.referrer) && (
                    <div className="text-sm text-muted-foreground border-t pt-4 mt-4 space-y-1">
                      {data.lead.source && <p>Source: {data.lead.source}</p>}
                      {data.lead.referrer && <p>Referrer: {data.lead.referrer}</p>}
                      {data.lead.utm_source && <p>UTM Source: {data.lead.utm_source}</p>}
                      {data.lead.utm_medium && <p>UTM Medium: {data.lead.utm_medium}</p>}
                      {data.lead.utm_campaign && <p>UTM Campaign: {data.lead.utm_campaign}</p>}
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`/admin/plan/${data.lead.id}`, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Plan (Admin)
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`/preview?lead=${data.lead.id}`, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Preview
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs Content */}
            <Tabs defaultValue="submission" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="submission" className="gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">Submission</span>
                </TabsTrigger>
                <TabsTrigger value="plan" className="gap-2">
                  <FileOutput className="h-4 w-4" />
                  <span className="hidden sm:inline">Plan</span>
                </TabsTrigger>
                <TabsTrigger value="refinements" className="gap-2">
                  <MessageSquare className="h-4 w-4" />
                  <span className="hidden sm:inline">Refinements</span>
                  {data.refinements.length > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      {data.refinements.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="contacts" className="gap-2">
                  <Mail className="h-4 w-4" />
                  <span className="hidden sm:inline">Contacts</span>
                  {data.contacts.length > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      {data.contacts.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Submission Tab */}
              <TabsContent value="submission" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Wizard Submission
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.submission ? (
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Submitted: {formatDate(data.submission.created_at)}
                        </p>
                        <ScrollArea className="h-[400px] w-full rounded-md border">
                          <pre className="bg-muted p-4 text-sm font-mono overflow-x-auto">
                            {JSON.stringify(data.submission.wizard_data, null, 2)}
                          </pre>
                        </ScrollArea>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <FileText className="h-12 w-12 opacity-50" />
                        <p>No submission yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Plan Tab */}
              <TabsContent value="plan" className="mt-6">
                <div className="space-y-6">
                  {data.plan ? (
                    <>
                      <Card>
                        <CardHeader>
                          <CardTitle>Preview Output</CardTitle>
                          <p className="text-sm text-muted-foreground">
                            Generated: {formatDate(data.plan.created_at)}
                          </p>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[300px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">
                              {data.plan.preview_output || "No preview output"}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Full Output</CardTitle>
                          {data.plan.updated_at !== data.plan.created_at && (
                            <p className="text-sm text-muted-foreground">
                              Updated: {formatDate(data.plan.updated_at)}
                            </p>
                          )}
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">
                              {data.plan.full_output || "No full output"}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {data.plan.final_output && (
                        <Card>
                          <CardHeader>
                            <CardTitle>Final Output</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                              <div className="whitespace-pre-wrap text-sm">
                                {data.plan.final_output}
                              </div>
                            </ScrollArea>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  ) : (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                          <FileOutput className="h-12 w-12 opacity-50" />
                          <p>No plan generated yet</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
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
                      <div className="space-y-4">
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
                    ) : (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <MessageSquare className="h-12 w-12 opacity-50" />
                        <p>No refinements yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Contacts Tab */}
              <TabsContent value="contacts" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="h-5 w-5" />
                      Contact Submissions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.contacts.length > 0 ? (
                      <div className="space-y-4">
                        {data.contacts.map((contact) => (
                          <Card key={contact.id}>
                            <CardContent className="pt-4">
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium">{contact.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(contact.created_at)}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground">{contact.email}</p>
                                <p className="text-sm border-t pt-2 mt-2">{contact.message}</p>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <Mail className="h-12 w-12 opacity-50" />
                        <p>No contact submissions yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Delete Lead Dialog */}
      {data && (
        <DeleteLeadDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          leadId={data.lead.id}
          leadEmail={data.lead.email}
          onSuccess={() => {
            fetchLeadDetail();
          }}
        />
      )}

      {/* Restore Lead Dialog */}
      {data && (
        <RestoreLeadDialog
          open={restoreDialogOpen}
          onOpenChange={setRestoreDialogOpen}
          leadId={data.lead.id}
          leadEmail={data.lead.email}
          onSuccess={() => {
            fetchLeadDetail();
          }}
        />
      )}
    </div>
  );
}
