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
  FileText,
  FileOutput,
  Mail,
  Layers,
  User,
  Bot,
  AlertCircle,
  Trash2,
  RotateCcw,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { LeadDetailResponse } from "@/types/admin";
import { DeleteLeadDialog } from "@/components/admin/DeleteLeadDialog";
import { RestoreLeadDialog } from "@/components/admin/RestoreLeadDialog";

export default function AdminLeadDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Auth
  const [authLoading, setAuthLoading] = useState(true);

  // Data
  const [data, setData] = useState<LeadDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialogs
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (response.error || !response.data?.is_admin) {
          await supabase.auth.signOut();
          navigate("/admin", { replace: true });
          return;
        }

        setAuthLoading(false);
      } catch {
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

      if (!response.ok) throw new Error("Failed");

      const result: LeadDetailResponse = await response.json();
      setData(result);
    } catch {
      setError("Failed to load lead details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!authLoading && id) fetchLeadDetail();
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

  // Pick latest refinement (if any)
  const latestRefinement = useMemo(() => {
    const arr: any[] = (data as any)?.refinements || [];
    if (!arr.length) return null;
    return arr[arr.length - 1];
  }, [data]);

  // Email cases (optional field from backend)
  const emailCases = useMemo(() => {
    const v: any = data as any;
    return v?.email_cases || [];
  }, [data]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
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

      <main className="container mx-auto px-4 py-8">
        {/* Back + Action */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate("/admin/dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          {data &&
            (data.lead.deleted_at ? (
              <Button size="sm" onClick={() => setRestoreDialogOpen(true)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore
              </Button>
            ) : (
              <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            ))}
        </div>

        {/* Loading */}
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

        {/* Error */}
        {error && !loading && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center gap-4 py-8">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <h2 className="text-xl font-semibold">{error}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => navigate("/admin/dashboard")}>
                    Back
                  </Button>
                  <Button onClick={fetchLeadDetail}>Retry</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Data */}
        {data && !loading && (
          <div className="space-y-6">
            {/* Deleted Banner */}
            {data.lead.deleted_at && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <span>
                    This lead was deleted on {formatDate(data.lead.deleted_at)}. Public access to their plan is blocked.
                  </span>
                  <Badge variant="destructive">Deleted</Badge>
                </AlertDescription>
              </Alert>
            )}

            {/* Lead Header */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold">{data.lead.email}</h1>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(data.lead.email, "Email")}
                      title="Copy email"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    {data.lead.deleted_at && <Badge variant="destructive">Deleted</Badge>}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="font-mono">ID: {data.lead.id}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyToClipboard(data.lead.id, "Lead ID")}
                      title="Copy lead id"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant={data.lead.verified ? "default" : "secondary"}>
                      Verified: {data.lead.verified ? "Yes" : "No"}
                    </Badge>
                    <Badge variant="outline">Stage: {data.lead.stage.replace(/_/g, " ")}</Badge>
                  </div>

                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Created: {formatDate(data.lead.created_at)}</p>
                    <p>Updated: {formatDate(data.lead.updated_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="cases" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="cases" className="gap-2">
                  <Layers className="h-4 w-4" />
                  <span className="hidden sm:inline">Cases</span>
                </TabsTrigger>

                <TabsTrigger value="submission" className="gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">Submission</span>
                </TabsTrigger>

                <TabsTrigger value="outputs" className="gap-2">
                  <FileOutput className="h-4 w-4" />
                  <span className="hidden sm:inline">Outputs</span>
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

              {/* Cases Tab */}
              <TabsContent value="cases" className="mt-6">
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
                    {emailCases?.length > 0 ? (
                      <div className="space-y-2">
                        {emailCases.map((c: any) => (
                          <button
                            key={c.id}
                            onClick={() => navigate(`/admin/lead/${c.id}`)}
                            className="w-full text-left rounded-md border border-border hover:bg-muted/40 transition px-4 py-3 flex items-center justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="font-mono">
                                  {String(c.id).slice(0, 8)}
                                </Badge>
                                {c.verified ? <Badge>Verified</Badge> : <Badge variant="secondary">Not verified</Badge>}
                                {c.deleted_at && <Badge variant="destructive">Deleted</Badge>}
                              </div>

                              <div className="text-xs text-muted-foreground">
                                Stage: {String(c.stage || "").replace(/_/g, " ")} • Created:{" "}
                                {c.created_at ? formatDate(c.created_at) : "—"}
                              </div>
                            </div>

                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <div className="flex flex-col items-center gap-3">
                          <Layers className="h-10 w-10 opacity-50" />
                          <p>No other cases found</p>
                          <p className="text-sm">
                            If you expect multiple cases here, backend must return{" "}
                            <span className="font-mono">email_cases</span>.
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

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

              {/* Outputs Tab */}
              <TabsContent value="outputs" className="mt-6">
                <div className="space-y-6">
                  {data.plan ? (
                    <>
                      {/* Output 1 */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Output 1 – Preview</CardTitle>
                          <p className="text-sm text-muted-foreground">Generated: {formatDate(data.plan.created_at)}</p>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[300px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">
                              {data.plan.preview_output || "No preview output"}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {/* Refinement (latest) */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            Refinement
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">Latest user input</p>
                        </CardHeader>

                        <CardContent>
                          {latestRefinement ? (
                            <div className="space-y-4">
                              <div className="rounded-md bg-muted p-3 text-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-medium">User</span>
                                  <span className="text-xs text-muted-foreground">
                                    {latestRefinement.created_at ? formatDate(latestRefinement.created_at) : ""}
                                  </span>
                                </div>
                                <div className="whitespace-pre-wrap">{latestRefinement.user_input || "—"}</div>
                              </div>

                              <div className="rounded-md border p-3 text-sm">
                                <div className="flex items-center gap-2 mb-2">
                                  <Bot className="h-4 w-4" />
                                  <span className="font-medium">AI</span>
                                </div>
                                <div className="whitespace-pre-wrap">{latestRefinement.ai_output || "—"}</div>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-muted-foreground">
                              No refinement yet (user didn’t submit changes).
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Output 2 */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Output 2 – Full</CardTitle>
                          <p className="text-sm text-muted-foreground">Updated: {formatDate(data.plan.updated_at)}</p>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                            <div className="whitespace-pre-wrap text-sm">
                              {data.plan.full_output || "No full output"}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {/* Optional final_output */}
                      {(data.plan as any).final_output && (
                        <Card>
                          <CardHeader>
                            <CardTitle>Final Output</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                              <div className="whitespace-pre-wrap text-sm">{(data.plan as any).final_output}</div>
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
                          <p>No outputs yet</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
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
                        {data.contacts.map((contact: any) => (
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
          onSuccess={() => fetchLeadDetail()}
        />
      )}

      {/* Restore Lead Dialog */}
      {data && (
        <RestoreLeadDialog
          open={restoreDialogOpen}
          onOpenChange={setRestoreDialogOpen}
          leadId={data.lead.id}
          leadEmail={data.lead.email}
          onSuccess={() => fetchLeadDetail()}
        />
      )}
    </div>
  );
}
