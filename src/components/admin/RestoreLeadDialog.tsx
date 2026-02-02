import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RestoreLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
  leadEmail: string;
  onSuccess: () => void;
}

export function RestoreLeadDialog({
  open,
  onOpenChange,
  leadId,
  leadEmail,
  onSuccess,
}: RestoreLeadDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);
  const { toast } = useToast();

  const handleRestore = async () => {
    setIsRestoring(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Session expired",
          description: "Please log in again",
          variant: "destructive",
        });
        setIsRestoring(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-restore-lead`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ lead_id: leadId }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        toast({
          title: "Restore failed",
          description: data.error || "Please try again",
          variant: "destructive",
        });
        setIsRestoring(false);
        return;
      }

      toast({
        title: "Lead restored",
        description: "The lead has been restored successfully",
      });
      setConfirmText("");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Restore error:", error);
      toast({
        title: "Restore failed",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const isConfirmValid = confirmText === "RESTORE" || confirmText === leadEmail;

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setConfirmText("");
    }
    onOpenChange(newOpen);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore lead?</AlertDialogTitle>
          <AlertDialogDescription>
            This will restore the lead and make it visible again in the default
            leads list. The lead will also regain public access to their plan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-4">
          <p className="text-sm mb-2">
            Type <strong>RESTORE</strong> or the lead email to confirm:
          </p>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="RESTORE"
            disabled={isRestoring}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRestoring}>Cancel</AlertDialogCancel>
          <Button
            onClick={handleRestore}
            disabled={!isConfirmValid || isRestoring}
          >
            {isRestoring && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Restore Lead
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
