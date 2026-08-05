import { useTeachers, useCreateTeacher, useBulkCreateTeachers, useDeleteTeacher, useDeleteAllTeachers } from "@/hooks/use-teachers";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, Plus, Trash2, Users, X } from "lucide-react";
import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import type { Teacher } from "@shared/schema";

export default function TeachersPage() {
  const { data: teachers = [], isLoading } = useTeachers();
  const createTeacher = useCreateTeacher();
  const bulkCreate = useBulkCreateTeachers();
  const deleteOne = useDeleteTeacher();
  const deleteAll = useDeleteAllTeachers();
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [newName, setNewName] = useState("");

  const handleAdd = () => {
    if (!newName.trim()) return;
    createTeacher.mutate({ name: newName.trim() }, {
      onSuccess: () => {
        setNewName("");
        toast({ title: "Teacher Added" });
      },
    });
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      const workbook = XLSX.read(data, { type: "binary" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      const teacherData = rows
        .map(row => {
          const name = row["Name"] || row["name"] || row["Teacher Name"] || row["teacher_name"] || Object.values(row)[0];
          return name ? { name: String(name).trim() } : null;
        })
        .filter(Boolean) as { name: string }[];

      if (teacherData.length === 0) {
        toast({ title: "No Data", description: "No teacher names found in the file.", variant: "destructive" });
        return;
      }

      bulkCreate.mutate(teacherData, {
        onSuccess: (data: any) => {
          toast({ title: "Upload Complete", description: `${data.count} teachers imported.` });
        },
      });
    };
    reader.readAsBinaryString(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-3xl font-display font-bold" data-testid="text-teachers-title">Teachers</h1>
          <p className="text-muted-foreground mt-1">{teachers.length} teachers registered</p>
        </div>
        {isAdmin && (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => deleteAll.mutate(undefined)} disabled={teachers.length === 0} data-testid="button-delete-all-teachers">
              <Trash2 className="w-4 h-4 mr-2" /> Clear All
            </Button>
            <Button onClick={() => fileRef.current?.click()} data-testid="button-upload-teachers">
              <Upload className="w-4 h-4 mr-2" /> Upload Excel
            </Button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleUpload} />
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="bg-white rounded-2xl border shadow-sm p-6 mb-6">
          <div className="flex gap-3">
            <Input
              placeholder="Enter teacher name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              data-testid="input-teacher-name"
            />
            <Button onClick={handleAdd} disabled={!newName.trim()} data-testid="button-add-teacher">
              <Plus className="w-4 h-4 mr-2" /> Add
            </Button>
          </div>
        </div>
      )}

      {teachers.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No teachers yet</p>
          <p className="text-sm">Add teachers manually or upload an Excel file.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 border-b">
                <th className="px-4 py-3 text-left font-semibold w-16">#</th>
                <th className="px-4 py-3 text-left font-semibold">Name</th>
                {isAdmin && <th className="px-4 py-3 text-right font-semibold w-20">Action</th>}
              </tr>
            </thead>
            <tbody>
              {(teachers as Teacher[]).map((t, idx) => (
                <tr key={t.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"} data-testid={`row-teacher-${t.id}`}>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{idx + 1}</td>
                  <td className="px-4 py-3 font-medium">{t.name}</td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => deleteOne.mutate(t.id)} data-testid={`button-delete-teacher-${t.id}`}>
                        <X className="w-4 h-4 text-red-500" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
