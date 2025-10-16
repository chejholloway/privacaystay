"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { InviteCode } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Copy, Plus, Trash2 } from "lucide-react";

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [inviteCodes, setInviteCodes] = useState<InviteCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newCode, setNewCode] = useState({
    code: "",
    max_uses: 1,
    expires_at: "",
  });

  useEffect(() => {
    if (user && !user.is_admin) {
      router.push("/");
    } else if (user) {
      loadInviteCodes();
    }
  }, [user, router]);

  async function loadInviteCodes() {
    try {
      const { data, error } = await supabase
        .from("invite_codes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }
      setInviteCodes(data as InviteCode[]);
    } catch (error) {
      console.error("Error loading invite codes:", error);
    } finally {
      setLoading(false);
    }
  }

  async function createInviteCode() {
    try {
      const codeValue = newCode.code || generateRandomCode();
      const expiresValue = newCode.expires_at || null;

      const { error } = await supabase.from("invite_codes").insert({
        code: codeValue,
        max_uses: newCode.max_uses,
        expires_at: expiresValue,
        created_by: user!.id,
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Invite code created successfully",
      });

      setShowCreateDialog(false);
      setNewCode({ code: "", max_uses: 1, expires_at: "" });
      loadInviteCodes();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to create invite code",
      });
    }
  }

  async function deleteInviteCode(id: string) {
    try {
      const { error } = await supabase
        .from("invite_codes")
        .delete()
        .eq("id", id);

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Invite code deleted",
      });

      loadInviteCodes();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to delete invite code",
      });
    }
  }

  async function toggleCodeStatus(id: string, currentStatus: boolean) {
    try {
      const { error } = await supabase
        .from("invite_codes")
        .update({ is_active: !currentStatus })
        .eq("id", id);

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: `Invite code ${!currentStatus ? "activated" : "deactivated"}`,
      });

      loadInviteCodes();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update invite code",
      });
    }
  }

  function generateRandomCode() {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  function copyToClipboard(code: string) {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied",
      description: "Invite code copied to clipboard",
    });
  }

  if (!user?.is_admin) {
    return null;
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-bold">Admin Dashboard</h1>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Invite Code
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Invite Code</DialogTitle>
                  <DialogDescription>
                    Generate a new invite code for new members
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">Code (optional)</Label>
                    <Input
                      id="code"
                      placeholder="Leave empty to auto-generate"
                      value={newCode.code}
                      onChange={(e) =>
                        setNewCode({
                          ...newCode,
                          code: e.target.value.toUpperCase(),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="max_uses">Maximum Uses</Label>
                    <Input
                      id="max_uses"
                      type="number"
                      min={1}
                      value={newCode.max_uses}
                      onChange={(e) =>
                        setNewCode({
                          ...newCode,
                          max_uses: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expires_at">
                      Expiration Date (optional)
                    </Label>
                    <Input
                      id="expires_at"
                      type="datetime-local"
                      value={newCode.expires_at}
                      onChange={(e) =>
                        setNewCode({ ...newCode, expires_at: e.target.value })
                      }
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={createInviteCode}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Invite Codes</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="animate-pulse flex items-center justify-between p-4 border rounded"
                    >
                      <div className="h-6 bg-slate-200 rounded w-1/4"></div>
                      <div className="h-6 bg-slate-200 rounded w-1/6"></div>
                    </div>
                  ))}
                </div>
              ) : inviteCodes.length === 0 ? (
                <p className="text-center text-slate-500 py-8">
                  No invite codes yet
                </p>
              ) : (
                <div className="space-y-4">
                  {inviteCodes.map((code) => (
                    <div
                      key={code.id}
                      className="flex items-center justify-between p-4 border rounded hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <code className="text-lg font-mono font-bold">
                            {code.code}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => copyToClipboard(code.code)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Badge
                            variant={code.is_active ? "default" : "secondary"}
                          >
                            {code.is_active ? "Active" : "Inactive"}
                          </Badge>
                          {code.current_uses >= code.max_uses && (
                            <Badge variant="destructive">Exhausted</Badge>
                          )}
                        </div>
                        <div className="text-sm text-slate-600 space-x-4">
                          <span>
                            Used: {code.current_uses}/{code.max_uses}
                          </span>
                          {code.expires_at && (
                            <span>
                              Expires:{" "}
                              {new Date(code.expires_at).toLocaleDateString()}
                            </span>
                          )}
                          <span>
                            Created:{" "}
                            {new Date(code.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            toggleCodeStatus(code.id, code.is_active)
                          }
                        >
                          {code.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteInviteCode(code.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
}
