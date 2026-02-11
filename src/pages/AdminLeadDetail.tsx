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
  FileText,
  FileOutput,
  Mail,
  User,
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

  const [authLoading, setAuthLoading] = useState(true);

  const [data, setData] = useState<LeadDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);

  // Verify admin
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

      if (!response.ok) {
        throw new Error();
      }

      const result: LeadDetailResponse = await response.json();
      setData(result);
    } catch {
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
    toast({ title: "Copied!", description: `${label} copied` });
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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xl font-semibold">Lead Details</span>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Back + Delete/Restore */}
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
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-[400px] w-full" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <Card className="border-destructive">
            <CardContent className="pt-6 text-center space-y-4">
              <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
              <p>{error}</p>

              <div className="flex justify-center gap-2">
                <Button onClick={fetchLeadDetail}>Retry</Button>
                <Button variant="outline" onClick={() => navigate("/admin/dashboard")}>
                  Back
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Data */}
        {data && !loading && (
          <div className="space-y-6">
            {/* Deleted banner */}
            {data.lead.deleted_at && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="flex justify-between items-center">
                  <span>Deleted on {formatDate(data.lead.deleted_at)}</span>
                  <Badge variant="destructive">Deleted</Badge>
                </AlertDescription>
              </Alert>
            )}

            {/* Lead Info */}
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold">{data.lead.email}</h1>

                  <Button variant="ghost" size="icon" onClick={() => copyToClipboard(data.lead.email, "Email")}>
                    <Copy className="h-4 w-4" />
                  </Button>

                  {data.lead.deleted_at && <Badge variant="destructive">Deleted</Badge>}
                </div>

                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="font-mono">{data.lead.id}</span>
                  <Button variant="ghost" size="icon" onClick={() => copyToClipboard(data.lead.id, "Lead ID")}>
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Badge variant={data.lead.verified ? "default" : "secondary"}>
                    Verified: {data.lead.verified ? "Yes" : "No"}
                  </Badge>

                  <Badge variant="outline">Stage: {data.lead.stage.replace(/_/g, " ")}</Badge>
                </div>

                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Created: {formatDate(data.lead.created_at)}</p>
                  <p>Updated: {formatDate(data.lead.updated_at)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="submission" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="submission" className="gap-2">
                  <FileText className="h-4 w-4" />
                  Submission
                </TabsTrigger>

                <TabsTrigger value="plan" className="gap-2">
                  <FileOutput className="h-4 w-4" />
                  Outputs
                </TabsTrigger>

                <TabsTrigger value="contacts" className="gap-2">
                  <Mail className="h-4 w-4" />
                  Contacts
                </TabsTrigger>
              </TabsList>

              {/* Submission */}
              <TabsContent value="submission" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Wizard Submission</CardTitle>
                  </CardHeader>

                  <CardContent>
                    {data.submission ? (
                      <>
                        <p className="text-sm text-muted-foreground mb-2">{formatDate(data.submission.created_at)}</p>

                        <ScrollArea className="h-[400px] border rounded">
                          <pre className="p-4 text-sm font-mono">
                            {JSON.stringify(data.submission.wizard_data, null, 2)}
                          </pre>
                        </ScrollArea>
                      </>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">No submission</div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Outputs */}
              <TabsContent value="plan" className="mt-6">
                <div className="space-y-6">
                  {data.plan ? (
                    <>
                      {/* Output 1 */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Output 1 – Preview</CardTitle>
                          <p className="text-sm text-muted-foreground">{formatDate(data.plan.created_at)}</p>
                        </CardHeader>

                        <CardContent>
                          <ScrollArea className="h-[300px] border rounded p-4">
                            <div className="whitespace-pre-wrap text-sm">{data.plan.preview_output}</div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      {/* Output 2 */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Output 2 – Full</CardTitle>

                          {data.plan.updated_at !== data.plan.created_at && (
                            <p className="text-sm text-muted-foreground">{formatDate(data.plan.updated_at)}</p>
                          )}
                        </CardHeader>

                        <CardContent>
                          <ScrollArea className="h-[400px] border rounded p-4">
                            <div className="whitespace-pre-wrap text-sm">{data.plan.full_output}</div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </>
                  ) : (
                    <Card>
                      <CardContent className="py-12 text-center text-muted-foreground">No outputs yet</CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Contacts */}
              <TabsContent value="contacts" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Contacts</CardTitle>
                  </CardHeader>

                  <CardContent>
                    {data.contacts.length > 0 ? (
                      <div className="space-y-4">
                        {data.contacts.map((contact) => (
                          <Card key={contact.id}>
                            <CardContent className="pt-4 space-y-2">
                              <div className="flex justify-between">
                                <span className="font-medium">{contact.name}</span>

                                <span className="text-xs text-muted-foreground">{formatDate(contact.created_at)}</span>
                              </div>

                              <p className="text-sm text-muted-foreground">{contact.email}</p>

                              <p className="text-sm border-t pt-2">{contact.message}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">No contacts yet</div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Delete Dialog */}
      {data && (
        <DeleteLeadDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          leadId={data.lead.id}
          leadEmail={data.lead.email}
          onSuccess={fetchLeadDetail}
        />
      )}

      {/* Restore Dialog */}
      {data && (
        <RestoreLeadDialog
          open={restoreDialogOpen}
          onOpenChange={setRestoreDialogOpen}
          leadId={data.lead.id}
          leadEmail={data.lead.email}
          onSuccess={fetchLeadDetail}
        />
      )}
    </div>
  );
}
