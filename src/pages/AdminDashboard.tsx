import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Loader2,
  Shield,
  LogOut,
  Search,
  Copy,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Users,
  Eye,
  Trash2,
  Download,
  RotateCcw,
  Layers,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import type { Lead, LeadsResponse } from "@/types/admin";
import { DeleteLeadDialog } from "@/components/admin/DeleteLeadDialog";
import { RestoreLeadDialog } from "@/components/admin/RestoreLeadDialog";
import { BulkDeleteDialog } from "@/components/admin/BulkDeleteDialog";

function safeStageLabel(stage?: string | null) {
  if (!stage) return "unknown";
  return stage.replace(/_/g, " ");
}

function shortCaseId(id: string) {
  // prikaz za UX: zadnjih 6
  return id?.slice(-6) || "------";
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Auth state
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // Data state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Filters
  const [search, setSearch] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState<"all" | "true" | "false">("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [showDeleted, setShowDeleted] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<{ id: string; email: string } | null>(null);

  // Restore dialog state
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [leadToRestore, setLeadToRestore] = useState<{ id: string; email: string } | null>(null);

  // Bulk selection state
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState({ current: 0, total: 0, failed: 0 });
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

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

  // Fetch leads
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin");
      return;
    }

    const params = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString(),
      sort: "created_at",
      order: "desc",
    });

    if (debouncedSearch) params.set("search", debouncedSearch);
    if (verifiedFilter !== "all") params.set("verified", verifiedFilter);
    if (stageFilter !== "all") params.set("stage", stageFilter);
    if (showDeleted) params.set("include_deleted", "true");

    const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-leads?${params.toString()}`;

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

      if (!response.ok) {
        throw new Error("Failed to fetch leads");
      }

      const data: LeadsResponse = await response.json();
      setLeads(data.leads);
      setTotal(data.total);
    } catch (err) {
      console.error("Failed to fetch leads:", err);
      setError("Failed to load leads. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, verifiedFilter, stageFilter, showDeleted, navigate]);

  useEffect(() => {
    if (!authLoading) {
      fetchLeads();
    }
  }, [authLoading, fetchLeads]);

  // Reset page and selection when filters change
  useEffect(() => {
    setPage(1);
    setSelectedLeads(new Set());
  }, [debouncedSearch, verifiedFilter, stageFilter, showDeleted]);

  // Clear selection when page changes
  useEffect(() => {
    setSelectedLeads(new Set());
  }, [page]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    navigate("/admin", { replace: true });
  };

  const copyLeadId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast({ title: "Copied!", description: "Lead (case) ID copied to clipboard" });
  };

  const openPlan = (leadId: string) => {
    window.open(`/admin/plan/${leadId}`, "_blank");
  };

  const openPreview = (leadId: string) => {
    window.open(`/preview?lead=${leadId}`, "_blank");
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

  // Helpers: show all cases for the same email (backend search)
  const openCasesForEmail = (email: string | null) => {
    if (!email) {
      toast({
        title: "No email on this case",
        description: "This lead has no email saved yet.",
        variant: "destructive",
      });
      return;
    }
    setSearch(email);
    setPage(1);
    toast({
      title: "Showing cases for email",
      description: email,
    });
  };

  const clearEmailSearchIfExact = () => {
    // UX: quick exit from email-only view
    setSearch("");
    setPage(1);
  };

  const isEmailSearch = useMemo(() => {
    const s = debouncedSearch.trim();
    // “email-like” check
    return s.includes("@") && s.includes(".");
  }, [debouncedSearch]);

  // CSV Export (safe for null email)
  const handleExportCsv = () => {
    const headers = [
      "lead_id",
      "email",
      "verified",
      "stage",
      "created_at",
      "updated_at",
      "deleted_at",
      "submissions_count",
      "contacts_count",
      "refinements_count",
      "has_plan",
    ];

    const rows = leads.map((lead) => [
      lead.id,
      `"${(lead.email || "").replace(/"/g, '""')}"`,
      lead.verified ? "true" : "false",
      lead.stage || "",
      lead.created_at,
      lead.updated_at,
      lead.deleted_at || "",
      (lead.submissions_count ?? 0).toString(),
      (lead.contacts_count ?? 0).toString(),
      (lead.refinements_count ?? 0).toString(),
      lead.has_plan ? "true" : "false",
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `leads-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({ title: "Export complete", description: `Exported ${leads.length} rows from current page` });
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    const leadsToDelete = Array.from(selectedLeads);
    setBulkDeleteProgress({ current: 0, total: leadsToDelete.length, failed: 0 });

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      toast({ title: "Session expired", variant: "destructive" });
      setIsBulkDeleting(false);
      setBulkDeleteOpen(false);
      await supabase.auth.signOut();
      navigate("/admin", { replace: true });
      return;
    }

    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < leadsToDelete.length; i++) {
      const leadId = leadsToDelete[i];
      setBulkDeleteProgress((prev) => ({ ...prev, current: i + 1 }));

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-delete-lead?lead=${leadId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (response.status === 401 || response.status === 403) {
          toast({
            title: "Session expired or not authorized",
            description: "You have been logged out.",
            variant: "destructive",
          });
          setIsBulkDeleting(false);
          setBulkDeleteOpen(false);
          await supabase.auth.signOut();
          navigate("/admin", { replace: true });
          return;
        }

        if (response.ok) {
          successCount++;
        } else {
          failedCount++;
          setBulkDeleteProgress((prev) => ({ ...prev, failed: prev.failed + 1 }));
        }
      } catch {
        failedCount++;
        setBulkDeleteProgress((prev) => ({ ...prev, failed: prev.failed + 1 }));
      }
    }

    setIsBulkDeleting(false);
    setBulkDeleteOpen(false);
    setSelectedLeads(new Set());

    toast({
      title: "Bulk delete complete",
      description: `Deleted ${successCount} leads${failedCount > 0 ? `, ${failedCount} failed` : ""}`,
      variant: failedCount > 0 ? "destructive" : "default",
    });

    fetchLeads();
  };

  // Checkbox calculations
  const allSelected = leads.length > 0 && selectedLeads.size === leads.length;
  const someSelected = selectedLeads.size > 0 && selectedLeads.size < leads.length;

  const totalPages = Math.ceil(total / pageSize);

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
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <span className="text-xl font-semibold">Admin Dashboard</span>
          </div>
          <Button variant="outline" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Page Title & Stats */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Website Cases</h1>
              <p className="text-sm text-muted-foreground">
                Each row is a single website case (lead). Same email can have multiple cases.
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{total} total cases</span>
            </div>
          </div>

          {/* Filters & Actions */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <Select
                  value={verifiedFilter}
                  onValueChange={(value: "all" | "true" | "false") => setVerifiedFilter(value)}
                >
                  <SelectTrigger className="w-full md:w-[160px]">
                    <SelectValue placeholder="Verified" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="true">Verified</SelectItem>
                    <SelectItem value="false">Not Verified</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={stageFilter} onValueChange={setStageFilter}>
                  <SelectTrigger className="w-full md:w-[200px]">
                    <SelectValue placeholder="Stage" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stages</SelectItem>
                    <SelectItem value="email_submitted">Email Submitted</SelectItem>
                    <SelectItem value="verification_sent">Verification Sent</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="wizard_started">Wizard Started</SelectItem>
                    <SelectItem value="wizard_completed">Wizard Completed</SelectItem>
                    <SelectItem value="plan_generated">Plan Generated</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-2">
                  <Switch id="show-deleted" checked={showDeleted} onCheckedChange={setShowDeleted} />
                  <Label htmlFor="show-deleted" className="text-sm whitespace-nowrap">
                    Show deleted
                  </Label>
                </div>

                <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={loading || leads.length === 0}>
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </div>

              {/* Email search helper */}
              {isEmailSearch && (
                <div className="mt-4 pt-4 border-t border-border flex items-center justify-between gap-3">
                  <div className="text-sm text-muted-foreground">
                    Showing cases for: <span className="font-medium text-foreground">{debouncedSearch}</span>
                  </div>
                  <Button variant="outline" size="sm" onClick={clearEmailSearchIfExact}>
                    Clear filter
                  </Button>
                </div>
              )}

              {/* Bulk Actions */}
              {selectedLeads.size > 0 && (
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
                  <span className="text-sm text-muted-foreground">{selectedLeads.size} selected</span>
                  <Button variant="destructive" size="sm" onClick={() => setBulkDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete selected
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Error State */}
          {error && (
            <Card className="border-destructive">
              <CardContent className="pt-6 text-center text-destructive">
                {error}
                <Button variant="outline" className="ml-4" onClick={fetchLeads}>
                  Retry
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Leads Table */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40px]">
                        <Checkbox
                          checked={allSelected ? true : someSelected ? "indeterminate" : false}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedLeads(new Set(leads.map((l) => l.id)));
                            } else {
                              setSelectedLeads(new Set());
                            }
                          }}
                          disabled={loading || leads.length === 0}
                        />
                      </TableHead>

                      <TableHead className="w-[110px]">Case</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Verified</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="text-center">Submissions</TableHead>
                      <TableHead className="text-center">Plan</TableHead>
                      <TableHead className="text-center">Refinements</TableHead>
                      <TableHead className="text-center">Contacts</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            <Skeleton className="h-4 w-4" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-5 w-20" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-4 w-40" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-5 w-16" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-5 w-24" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-4 w-28" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-4 w-28" />
                          </TableCell>
                          <TableCell className="text-center">
                            <Skeleton className="h-5 w-6 mx-auto" />
                          </TableCell>
                          <TableCell className="text-center">
                            <Skeleton className="h-5 w-10 mx-auto" />
                          </TableCell>
                          <TableCell className="text-center">
                            <Skeleton className="h-5 w-6 mx-auto" />
                          </TableCell>
                          <TableCell className="text-center">
                            <Skeleton className="h-5 w-6 mx-auto" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-8 w-24 ml-auto" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : leads.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={12} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Users className="h-8 w-8 opacity-50" />
                            <p>No cases found</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      leads.map((lead) => (
                        <TableRow key={lead.id} className={lead.deleted_at ? "opacity-50" : ""}>
                          <TableCell>
                            <Checkbox
                              checked={selectedLeads.has(lead.id)}
                              onCheckedChange={(checked) => {
                                const newSelected = new Set(selectedLeads);
                                if (checked) newSelected.add(lead.id);
                                else newSelected.delete(lead.id);
                                setSelectedLeads(newSelected);
                              }}
                            />
                          </TableCell>

                          {/* Case column */}
                          <TableCell className="whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                #{shortCaseId(lead.id)}
                              </Badge>
                              {lead.deleted_at && (
                                <Badge variant="destructive" className="text-xs">
                                  Deleted
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="font-medium max-w-[220px] truncate">
                            <div className="flex items-center gap-2">
                              <span className="truncate">{lead.email || "—"}</span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <Badge variant={lead.verified ? "default" : "secondary"}>
                              {lead.verified ? "Yes" : "No"}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {safeStageLabel(lead.stage)}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatDate(lead.created_at)}
                          </TableCell>

                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatDate(lead.updated_at)}
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant="secondary">{lead.submissions_count ?? 0}</Badge>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant={lead.has_plan ? "default" : "secondary"}>
                              {lead.has_plan ? "Yes" : "No"}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant="secondary">{lead.refinements_count ?? 0}</Badge>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant="secondary">{lead.contacts_count ?? 0}</Badge>
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              {/* View Lead Details */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => navigate(`/admin/lead/${lead.id}`)}
                                title="Open case details"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>

                              {/* Show cases for same email */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openCasesForEmail(lead.email)}
                                title="Show all cases for this email"
                                disabled={!lead.email}
                              >
                                <Layers className="h-4 w-4" />
                              </Button>

                              {/* Copy Lead/Case ID */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => copyLeadId(lead.id)}
                                title="Copy case ID"
                              >
                                <Copy className="h-4 w-4" />
                              </Button>

                              {/* Open Plan (Admin) */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openPlan(lead.id)}
                                title="Open plan (admin view)"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>

                              {/* Open Preview */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openPreview(lead.id)}
                                title="Open preview (public)"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>

                              {lead.deleted_at ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setLeadToRestore({ id: lead.id, email: lead.email || "" });
                                    setRestoreDialogOpen(true);
                                  }}
                                  title="Restore case"
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setLeadToDelete({ id: lead.id, email: lead.email || "" });
                                    setDeleteDialogOpen(true);
                                  }}
                                  title="Delete case"
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Pagination */}
          {!loading && leads.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} cases
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Delete Lead Dialog */}
      {leadToDelete && (
        <DeleteLeadDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          leadId={leadToDelete.id}
          leadEmail={leadToDelete.email}
          onSuccess={() => {
            setLeadToDelete(null);
            fetchLeads();
          }}
        />
      )}

      {/* Restore Lead Dialog */}
      {leadToRestore && (
        <RestoreLeadDialog
          open={restoreDialogOpen}
          onOpenChange={setRestoreDialogOpen}
          leadId={leadToRestore.id}
          leadEmail={leadToRestore.email}
          onSuccess={() => {
            setLeadToRestore(null);
            fetchLeads();
          }}
        />
      )}

      {/* Bulk Delete Dialog */}
      <BulkDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        selectedCount={selectedLeads.size}
        onConfirm={handleBulkDelete}
        isDeleting={isBulkDeleting}
        progress={bulkDeleteProgress}
      />
    </div>
  );
}
