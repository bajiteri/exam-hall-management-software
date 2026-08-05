import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { FEATURES } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, UserPlus, Trash2, Save, Loader2, Users, Key, Edit2, Camera } from "lucide-react";

type UserData = {
  id: number;
  username: string;
  role: string;
  permissions: string[];
  displayName: string | null;
  profilePicture: string | null;
};

const FEATURE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  students: "Students Management",
  rooms: "Rooms Management",
  "seating-plan": "Seating Plan",
  reports: "Reports",
  teachers: "Teachers Management",
  duties: "Duties Management",
  "paper-tracking": "Paper Tracking",
};

export default function AdminPanel() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("user");
  const [newPermissions, setNewPermissions] = useState<string[]>(["seating-plan", "duties"]);

  const { data: users = [], isLoading } = useQuery<UserData[]>({
    queryKey: ["/api/users"],
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { username: string; password: string; role: string; permissions: string[] }) => {
      const res = await apiRequest("POST", "/api/users", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setDialogOpen(false);
      setNewUsername("");
      setNewPassword("");
      setNewRole("user");
      setNewPermissions(["seating-plan", "duties"]);
      toast({ title: "User created successfully" });
    },
    onError: (err: any) => {
      toast({ title: "Failed to create user", description: err.message, variant: "destructive" });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; permissions?: string[]; role?: string }) => {
      const res = await apiRequest("PATCH", `/api/users/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User updated" });
    },
    onError: (err: any) => {
      toast({ title: "Failed to update", description: err.message, variant: "destructive" });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User deleted" });
    },
    onError: (err: any) => {
      toast({ title: "Failed to delete", description: err.message, variant: "destructive" });
    },
  });

  const togglePermission = (userId: number, currentPerms: string[], feature: string) => {
    const newPerms = currentPerms.includes(feature)
      ? currentPerms.filter((p) => p !== feature)
      : [...currentPerms, feature];
    updateUserMutation.mutate({ id: userId, permissions: newPerms });
  };

  const toggleNewPermission = (feature: string) => {
    setNewPermissions((prev) =>
      prev.includes(feature) ? prev.filter((p) => p !== feature) : [...prev, feature]
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-panel">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
            <p className="text-sm text-muted-foreground">Manage users and their feature access</p>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-user">
              <UserPlus className="w-4 h-4 mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-username">Username</Label>
                <Input
                  id="new-username"
                  data-testid="input-new-username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Enter username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  data-testid="input-new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger data-testid="select-new-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin (Full Access)</SelectItem>
                    <SelectItem value="user">User (Limited Access)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newRole === "user" && (
                <div className="space-y-2">
                  <Label>Feature Access</Label>
                  <div className="grid grid-cols-1 gap-2 p-3 border rounded-lg bg-slate-50">
                    {FEATURES.map((feature) => (
                      <label key={feature} className="flex items-center gap-2 cursor-pointer" data-testid={`checkbox-new-${feature}`}>
                        <Checkbox
                          checked={newPermissions.includes(feature)}
                          onCheckedChange={() => toggleNewPermission(feature)}
                        />
                        <span className="text-sm">{FEATURE_LABELS[feature] || feature}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <Button
                className="w-full"
                disabled={createUserMutation.isPending || !newUsername || !newPassword}
                onClick={() =>
                  createUserMutation.mutate({
                    username: newUsername,
                    password: newPassword,
                    role: newRole,
                    permissions: newRole === "admin" ? [...FEATURES] : newPermissions,
                  })
                }
                data-testid="button-create-user"
              >
                {createUserMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Create User
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {users.map((u) => (
          <UserCard
            key={u.id}
            user={u}
            updateUserMutation={updateUserMutation}
            deleteUserMutation={deleteUserMutation}
            togglePermission={togglePermission}
          />
        ))}
      </div>
    </div>
  );
}

function UserCard({ user: u, updateUserMutation, deleteUserMutation, togglePermission }: {
  user: UserData;
  updateUserMutation: any;
  deleteUserMutation: any;
  togglePermission: (userId: number, currentPerms: string[], feature: string) => void;
}) {
  const { toast } = useToast();
  const [editingProfile, setEditingProfile] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(u.displayName || "");
  const [editPassword, setEditPassword] = useState("");
  const [editPicture, setEditPicture] = useState(u.profilePicture || "");

  const handleSaveProfile = () => {
    const updates: any = { id: u.id, displayName: editDisplayName || null, profilePicture: editPicture || null };
    if (editPassword) updates.password = editPassword;
    updateUserMutation.mutate(updates, {
      onSuccess: () => {
        setEditingProfile(false);
        setEditPassword("");
        toast({ title: "User profile updated" });
      },
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      toast({ title: "Image too large", description: "Max 500KB", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => setEditPicture(evt.target?.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <Card data-testid={`user-card-${u.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {u.profilePicture ? (
              <img src={u.profilePicture} alt="" className="w-9 h-9 rounded-lg object-cover" />
            ) : (
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${u.role === "admin" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                <Users className="w-4 h-4" />
              </div>
            )}
            <div>
              <CardTitle className="text-base">{u.displayName || u.username}</CardTitle>
              <p className={`text-xs font-medium uppercase tracking-wide ${u.role === "admin" ? "text-amber-600" : "text-blue-600"}`}>
                {u.username} — {u.role}
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-500 hover:text-primary hover:bg-primary/10"
              onClick={() => { setEditingProfile(!editingProfile); setEditDisplayName(u.displayName || ""); setEditPicture(u.profilePicture || ""); setEditPassword(""); }}
              data-testid={`button-edit-profile-${u.id}`}
            >
              <Edit2 className="w-4 h-4" />
            </Button>
            {u.role !== "admin" && (
              <Button
                variant="ghost"
                size="icon"
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                onClick={() => { if (confirm(`Delete user "${u.username}"?`)) deleteUserMutation.mutate(u.id); }}
                data-testid={`button-delete-user-${u.id}`}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {editingProfile && (
          <div className="p-4 border rounded-xl bg-slate-50 space-y-3">
            <div className="flex items-center gap-4">
              <div className="relative">
                {editPicture ? (
                  <img src={editPicture} alt="" className="w-14 h-14 rounded-lg object-cover" />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-slate-200 flex items-center justify-center text-lg font-bold text-slate-500">
                    {(editDisplayName || u.username).charAt(0).toUpperCase()}
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center cursor-pointer shadow">
                  <Camera className="w-3 h-3" />
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              </div>
              <div className="flex-1 space-y-2">
                <div>
                  <Label className="text-xs">Display Name</Label>
                  <Input value={editDisplayName} onChange={e => setEditDisplayName(e.target.value)} placeholder={u.username} className="h-8 text-sm" data-testid={`input-edit-name-${u.id}`} />
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs flex items-center gap-1"><Key className="w-3 h-3" /> New Password (leave empty to keep current)</Label>
              <Input type="password" value={editPassword} onChange={e => setEditPassword(e.target.value)} placeholder="Enter new password" className="h-8 text-sm" data-testid={`input-edit-password-${u.id}`} />
            </div>
            {editPicture && (
              <button onClick={() => setEditPicture("")} className="text-xs text-red-500 hover:text-red-700">Remove picture</button>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveProfile} disabled={updateUserMutation.isPending} data-testid={`button-save-profile-${u.id}`}>
                <Save className="w-3 h-3 mr-1" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditingProfile(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {u.role !== "admin" && (
          <>
            <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">
              Feature Access
            </Label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {FEATURES.map((feature) => (
                <label
                  key={feature}
                  className="flex items-center gap-2 cursor-pointer p-2 rounded-lg border bg-white hover:bg-slate-50 transition-colors"
                  data-testid={`checkbox-user-${u.id}-${feature}`}
                >
                  <Checkbox
                    checked={u.permissions.includes(feature)}
                    onCheckedChange={() => togglePermission(u.id, u.permissions, feature)}
                  />
                  <span className="text-sm">{FEATURE_LABELS[feature] || feature}</span>
                </label>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
