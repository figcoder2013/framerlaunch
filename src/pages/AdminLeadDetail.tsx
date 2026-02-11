import { useState, useEffect, useCallback, useMemo } from "react";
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
  Layers,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { LeadDetailResponse } from "@/types/admin";
import { DeleteLeadDialog } from "@/components/admin/DeleteLeadDialog";
import { RestoreLeadDialog } from "@/components/admin/RestoreLeadDialog";

function safeStageLabel(stage?: string | null) {
  if (!stage) return "unknown";
  return stage.replace(/_/g, " ");
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortCaseId(id: string) {
  return id?.slice(-6) || "------";
}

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
      const {
        data: { session },
      } = await supabase.auth.getSession();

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

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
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

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin");
      return;
    }

    const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-lead-detail?lead=${id}`;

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

  // --- OUTPUT mapping rules (to remove “preview vs full” confusion)
  // Output 1 = plan.preview_output (from generate-preview / get-preview-v2)
  // Refinement = latest refinement.user_input (if exists)
  // Output 2 = plan.full_output (refined plan)
  // Optional: final_output as “Final Output (optional)” if present
  const output1 = useMemo(() => data?.plan?.preview_output || "", [data]);
  const output2 = useMemo(() => data?.plan?.full_output || "", [data]);
  const finalOutput = useMemo(() => data?.plan?.final_output || "", [data]);

  const latestRefinement = useMemo(() => {
    const refinements = data?.refinements || [];
    if (!refinements.length) return null;
    // assumes backend returns newest first OR we pick max created_at safely:
    return refinements.reduce((latest, r) => {
      if (!latest) return r;
      return new Date(r.created_at).getTime() > new Date(latest.created_at).getTime() ? r : latest;
    }, refinements[0]);
  }, [data]);

  // Website cases list (requires backend support; safe fallback if missing)
  const emailCases = useMemo(() => {
    const anyData = data as any;
    const list = anyData?.email_cases;
    if (Array.isArray(list)) return list;
    return [];
  }, [data]);

  const currentEmail = data?.lead?.email || "";
  const isDeleted = !!data?.lead?.deleted_at;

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
          <span className="text-xl font-semibold">Website Case Details</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Back Button + Action Buttons */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate("/admin/dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Cases
          </Button>

          {data &&
            (data.lead.deleted_at ? (
              <Button variant="default" size="sm" onClick={() => setRestoreDialogOpen(true)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore Case
              </Button>
            ) : (
              <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Case
              </Button>
            ))}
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
                  <Button onClick={fetchLeadDetail}>Retry</Button>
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
                    This case was deleted on {formatDate(data.lead.deleted_at)}. Public access to the plan is blocked.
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
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs w-fit">
                          Case #{shortCaseId(data.lead.id)}
                        </Badge>
                        {data.lead.deleted_at && <Badge variant="destructive">Deleted</Badge>}
                      </div>
                      <h1 className="text-2xl font-bold">{data.lead.email || "—"}</h1>
                    </div>

                    {data.lead.email && (
                      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(data.lead.email, "Email")}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {/* ID */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="font-mono">ID: {data.lead.id}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyToClipboard(data.lead.id, "Case ID")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={data.lead.verified ? "default" : "secondary"}>
                      Verified: {data.lead.verified ? "Yes" : "No"}
                    </Badge>
                    <Badge variant="outline">Stage: {safeStageLabel(data.lead.stage)}</Badge>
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
            <Tabs defaultValue="case" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="case" className="gap-2">
                  <Layers className="h-4 w-4" />
                  <span className="hidden sm:inline">Cases</span>
                </TabsTrigger>

                <TabsTrigger value="submission" className="gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">Submission</span>
                </TabsTrigger>

                <TabsTrigger value="outputs" className="gap-2">
                  <Sparkles className="h-4 w-4" />
                  <span className="hidden sm:inline">Outputs</span>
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

              {/* CASES TAB */}
              <TabsContent value="case" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Layers className="h-5 w-5" />
                      Website Cases for this Email
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Shows all cases (leads) tied to the same email. Click any case to open it.
                    </p>
                  </CardHeader>
                  <CardContent>
                    {!currentEmail ? (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <Mail className="h-12 w-12 opacity-50" />
                        <p>No email on this case yet</p>
                      </div>
                    ) : emailCases.length === 0 ? (
                      <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                        <Layers className="h-12 w-12 opacity-50" />
                        <p>No other cases found</p>
                        <p className="text-xs text-muted-foreground">
                          If you expect multiple cases here, backend must return{" "}
                          <span className="font-mono">email_cases</span>.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {emailCases.map((c: any) => (
                          <button
                            key={c.id}
                            className="w-full text-left rounded-md border p-3 hover:bg-muted transition"
                            onClick={() => navigate(`/admin/lead/${c.id}`)}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  Case #{shortCaseId(c.id)}
                                </Badge>
                                {c.deleted_at && (
                                  <Badge variant="destructive" className="text-xs">
                                    Deleted
                                  </Badge>
                                )}
                                <Badge variant={c.verified ? "default" : "secondary"} className="text-xs">
                                  {c.verified ? "Verified" : "Not verified"}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  {safeStageLabel(c.stage)}
                                </Badge>
                              </div>
                              <div className="text-xs text-muted-foreground whitespace-nowrap">
                                {c.created_at ? formatDate(c.created_at) : ""}
                              </div>
                            </div>
                            <div className="mt-2 text-xs text-muted-foreground font-mono">{c.id}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* SUBMISSION TAB */}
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

              {/* OUTPUTS TAB (NEW) */}
              <TabsContent value="outputs" className="mt-6">
                <div className="space-y-6">
                  {!data.plan ? (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-center gap-4 py-12 text-muted-foreground">
                          <FileOutput className="h-12 w-12 opacity-50" />
                          <p>No plan generated yet</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <>
                      {/* OUTPUT 1 */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Badge variant="outline">Output 1</Badge>
                            <span>Preview Output</span>
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">Generated: {formatDate(data.plan.created_at)}</p>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[320px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">{output1 || "No output 1 found"}</div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {/* REFINEMENT (LATEST) */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Badge variant="secondary">Refinement</Badge>
                            <span>Latest user input</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {latestRefinement ? (
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <User className="h-4 w-4" />
                                <span>{formatDate(latestRefinement.created_at)}</span>
                              </div>
                              <div className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap">
                                {latestRefinement.user_input}
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-muted-foreground">
                              No refinement yet (user didn’t submit changes).
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* OUTPUT 2 */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Badge variant="outline">Output 2</Badge>
                            <span>Full Output</span>
                          </CardTitle>
                          {data.plan.updated_at !== data.plan.created_at && (
                            <p className="text-sm text-muted-foreground">Updated: {formatDate(data.plan.updated_at)}</p>
                          )}
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[420px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">{output2 || "No output 2 found"}</div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {/* FINAL OUTPUT (OPTIONAL) */}
                      {finalOutput && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Badge variant="outline">Final</Badge>
                              <span>Final Output (optional)</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ScrollArea className="h-[420px] w-full rounded-md border p-4">
                              <div className="whitespace-pre-wrap text-sm">{finalOutput}</div>
                            </ScrollArea>
                          </CardContent>
                        </Card>
                      )}

                      {isDeleted && (
                        <Alert variant="destructive">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            This case is deleted. Public plan access is blocked until restored.
                          </AlertDescription>
                        </Alert>
                      )}
                    </>
                  )}
                </div>
              </TabsContent>

              {/* REFINEMENTS TAB (FULL HISTORY) */}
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
                                <div className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap">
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

              {/* CONTACTS TAB */}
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
