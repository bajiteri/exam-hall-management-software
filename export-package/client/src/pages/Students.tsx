import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { useStudents, useCreateStudent, useBulkCreateStudents, useDeleteAllStudents, useDeleteStudent, useUpdateStudent } from "@/hooks/use-students";
import { useRooms } from "@/hooks/use-rooms";
import { useAllocations, useAssignStudentToRoom } from "@/hooks/use-allocations";
import { InsertStudent, Student } from "@shared/routes";
import { UploadCloud, Trash2, Search, Users, Edit2, Download, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { motion, AnimatePresence } from "framer-motion";
import { LoadingScreen } from "@/components/LoadingScreen";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Students() {
  const { data: students = [], isLoading } = useStudents();
  const { data: rooms = [] } = useRooms();
  const { data: allocations = [] } = useAllocations();
  const bulkCreate = useBulkCreateStudents();
  const createStudent = useCreateStudent();
  const deleteAll = useDeleteAllStudents();
  const deleteStudent = useDeleteStudent();
  const updateStudent = useUpdateStudent();
  const assignToRoom = useAssignStudentToRoom();
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewData, setPreviewData] = useState<InsertStudent[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string>("none");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newStudent, setNewStudent] = useState<InsertStudent>({ name: "", rollNumber: "", classLevel: 4, gender: "Boy", section: "A" });

  const getStudentRoom = (studentId: number) => {
    const alloc = allocations.find(a => a.studentId === studentId);
    return alloc ? alloc.roomId : null;
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const classes = Array.from(new Set(students.map(s => s.classLevel))).sort((a, b) => a - b);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

      const parsedStudents: InsertStudent[] = jsonData.map((row) => ({
        name: row.Name || row.name || '',
        rollNumber: String(row.RollNumber || row.rollNumber || row['Roll No'] || row['Roll Number'] || ''),
        classLevel: Number(row.Class || row.class || row.ClassLevel || 0),
        section: row.Section || row.section || null,
        gender: row.Gender || row.gender || 'Boy',
      })).filter(s => s.name && s.rollNumber && s.classLevel);

      setPreviewData(parsedStudents);
      toast({
        title: "File Processed",
        description: `Found ${parsedStudents.length} valid student records. Review and confirm.`,
      });
    };
    reader.readAsArrayBuffer(file);
  };

  const confirmImport = () => {
    bulkCreate.mutate(previewData, {
      onSuccess: (data) => {
        toast({ title: "Success", description: `Imported ${data.count} students successfully.` });
        setPreviewData([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    
    updateStudent.mutate({ 
      id: editingStudent.id, 
      data: {
        name: editingStudent.name,
        rollNumber: editingStudent.rollNumber,
        classLevel: editingStudent.classLevel,
        gender: editingStudent.gender,
        section: editingStudent.section
      }
    }, {
      onSuccess: () => {
        // If a room was selected, assign student to that room
        if (selectedRoomId !== "none") {
          assignToRoom.mutate({ studentId: editingStudent.id, roomId: Number(selectedRoomId) }, {
            onSuccess: () => {
              toast({ title: "Updated", description: "Student info saved and assigned to hall." });
              setEditingStudent(null);
              setSelectedRoomId("none");
            },
            onError: (err) => {
              toast({ title: "Warning", description: "Student saved but hall assignment failed: " + err.message, variant: "destructive" });
              setEditingStudent(null);
              setSelectedRoomId("none");
            }
          });
        } else {
          toast({ title: "Updated", description: "Student information saved." });
          setEditingStudent(null);
          setSelectedRoomId("none");
        }
      }
    });
  };

  const openEditDialog = (student: Student) => {
    setEditingStudent(student);
    const currentRoom = getStudentRoom(student.id);
    setSelectedRoomId(currentRoom ? currentRoom.toString() : "none");
  };

  const downloadTemplate = () => {
    const sampleData = [
      { Name: "Ahmed Khan", RollNumber: "B-4A-001", Class: 4, Section: "A", Gender: "Boy" },
      { Name: "Ali Raza", RollNumber: "B-4A-002", Class: 4, Section: "A", Gender: "Boy" },
      { Name: "Usman Tariq", RollNumber: "B-4B-001", Class: 4, Section: "B", Gender: "Boy" },
      { Name: "Hassan Ali", RollNumber: "B-5A-001", Class: 5, Section: "A", Gender: "Boy" },
      { Name: "Bilal Ahmad", RollNumber: "B-5B-001", Class: 5, Section: "B", Gender: "Boy" },
      { Name: "Ayesha Noor", RollNumber: "G-4A-001", Class: 4, Section: "A", Gender: "Girl" },
      { Name: "Fatima Zahra", RollNumber: "G-4A-002", Class: 4, Section: "A", Gender: "Girl" },
      { Name: "Hira Batool", RollNumber: "G-5A-001", Class: 5, Section: "A", Gender: "Girl" },
      { Name: "Sana Malik", RollNumber: "G-6A-001", Class: 6, Section: "A", Gender: "Girl" },
      { Name: "Zainab Fatima", RollNumber: "G-7A-001", Class: 7, Section: "A", Gender: "Girl" },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    ws['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 8 }, { wch: 10 }, { wch: 8 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "Student_Import_Template.xlsx");
    toast({ title: "Template Downloaded", description: "Fill in the template with your student data and upload it." });
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Student Management</h1>
          <p className="text-muted-foreground mt-1">Import and manage student roster</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddDialog(true)}
              className="px-4 py-2 text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors flex items-center gap-2 border border-primary/20"
              data-testid="button-add-student"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </button>
            <button 
              onClick={() => {
                if (confirm("Are you sure you want to delete ALL students?")) {
                  deleteAll.mutate(undefined, { onSuccess: () => toast({ title: "Deleted", description: "All cleared." }) });
                }
              }}
              className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-2 border border-red-200"
              data-testid="button-delete-all-students"
            >
              <Trash2 className="w-4 h-4" />
              Delete All
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isAdmin && previewData.length === 0 ? (
          <div 
            className={`border-2 border-dashed rounded-2xl p-10 text-center ${isDragging ? "border-primary bg-primary/5" : "border-border bg-slate-50/50"}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); const file = e.dataTransfer.files[0]; if (file) processFile(file); }}
            data-testid="dropzone-file-upload"
          >
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx,.xls" className="hidden" data-testid="input-file-upload" />
            <UploadCloud className="w-8 h-8 text-primary mx-auto mb-4" />
            <h3 className="text-lg font-semibold">Upload Student List</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
              Excel file with columns: Name, RollNumber (or Roll No), Class, Gender (Boy/Girl), Section (optional)
            </p>
            <div className="flex gap-3 mt-4 justify-center">
              <button onClick={() => fileInputRef.current?.click()} className="px-6 py-2 bg-white border rounded-xl hover:bg-slate-50 shadow-sm" data-testid="button-select-file">
                Select Excel File
              </button>
              <button onClick={downloadTemplate} className="px-6 py-2 bg-primary text-white border rounded-xl hover:bg-primary/90 shadow-sm flex items-center gap-2" data-testid="button-download-template">
                <Download className="w-4 h-4" /> Download Template
              </button>
            </div>
          </div>
        ) : isAdmin && previewData.length > 0 ? (
          <div className="bg-white rounded-2xl border shadow-lg overflow-hidden p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">Import Preview ({previewData.length} records)</h3>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setPreviewData([])} data-testid="button-cancel-import">Cancel</Button>
                <Button onClick={confirmImport} disabled={bulkCreate.isPending} data-testid="button-confirm-import">Confirm Import</Button>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left">Name</th>
                    <th className="px-4 py-2 text-left">Roll No</th>
                    <th className="px-4 py-2 text-left">Class</th>
                    <th className="px-4 py-2 text-left">Gender</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {previewData.slice(0, 20).map((s, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2">{s.name}</td>
                      <td className="px-4 py-2 font-mono text-xs">{s.rollNumber}</td>
                      <td className="px-4 py-2">{s.classLevel}</td>
                      <td className="px-4 py-2">{s.gender}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {previewData.length > 20 && (
                <p className="text-center text-sm text-muted-foreground py-2">...and {previewData.length - 20} more</p>
              )}
            </div>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden p-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <h2 className="text-lg font-bold flex items-center gap-2"><Users className="w-5 h-5" /> Student Roster ({students.length} total)</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Search students..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" data-testid="input-search-students" />
          </div>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="mb-4 flex-wrap h-auto gap-1">
            <TabsTrigger value="all" data-testid="tab-all-classes">All Classes</TabsTrigger>
            {classes.map(c => <TabsTrigger key={c} value={`class-${c}`} data-testid={`tab-class-${c}`}>Class {c}</TabsTrigger>)}
          </TabsList>
          
          <TabsContent value="all">
            <StudentTable students={filteredStudents} onEdit={openEditDialog} onDelete={deleteStudent} allocations={allocations} rooms={rooms} isAdmin={isAdmin} />
          </TabsContent>
          {classes.map(c => (
            <TabsContent key={c} value={`class-${c}`}>
              <StudentTable students={filteredStudents.filter(s => s.classLevel === c)} onEdit={openEditDialog} onDelete={deleteStudent} allocations={allocations} rooms={rooms} isAdmin={isAdmin} />
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Dialog open={!!editingStudent} onOpenChange={(open) => !open && setEditingStudent(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
          </DialogHeader>
          {editingStudent && (
            <form onSubmit={handleUpdate} className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input id="name" value={editingStudent.name} onChange={e => setEditingStudent({...editingStudent, name: e.target.value})} className="col-span-3" data-testid="input-edit-name" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="roll" className="text-right">Roll No</Label>
                <Input id="roll" value={editingStudent.rollNumber} onChange={e => setEditingStudent({...editingStudent, rollNumber: e.target.value})} className="col-span-3" data-testid="input-edit-roll" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="class" className="text-right">Class</Label>
                <Input id="class" type="number" value={editingStudent.classLevel} onChange={e => setEditingStudent({...editingStudent, classLevel: Number(e.target.value)})} className="col-span-3" data-testid="input-edit-class" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="gender" className="text-right">Gender</Label>
                <Select value={editingStudent.gender} onValueChange={v => setEditingStudent({...editingStudent, gender: v})}>
                  <SelectTrigger className="col-span-3" data-testid="select-edit-gender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Boy">Boy</SelectItem>
                    <SelectItem value="Girl">Girl</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="room" className="text-right">Assign Hall</Label>
                <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                  <SelectTrigger className="col-span-3" data-testid="select-assign-room">
                    <SelectValue placeholder="Select a hall" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Assignment</SelectItem>
                    {rooms.filter(r => r.block === (editingStudent.gender === 'Girl' ? 'Girls' : 'Boys')).map(r => (
                      <SelectItem key={r.id} value={r.id.toString()}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" data-testid="button-save-student">Save Changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Student</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!newStudent.name || !newStudent.rollNumber) {
              toast({ title: "Error", description: "Name and Roll Number are required.", variant: "destructive" });
              return;
            }
            createStudent.mutate(newStudent, {
              onSuccess: () => {
                toast({ title: "Added", description: `${newStudent.name} added successfully.` });
                setShowAddDialog(false);
                setNewStudent({ name: "", rollNumber: "", classLevel: 4, gender: "Boy", section: "A" });
              },
              onError: (err) => {
                toast({ title: "Error", description: err.message, variant: "destructive" });
              }
            });
          }} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-name" className="text-right">Name</Label>
              <Input id="add-name" value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} className="col-span-3" data-testid="input-add-name" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-roll" className="text-right">Roll No</Label>
              <Input id="add-roll" value={newStudent.rollNumber} onChange={e => setNewStudent({...newStudent, rollNumber: e.target.value})} className="col-span-3" data-testid="input-add-roll" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-class" className="text-right">Class</Label>
              <Input id="add-class" type="number" min={2} max={10} value={newStudent.classLevel} onChange={e => setNewStudent({...newStudent, classLevel: Number(e.target.value)})} className="col-span-3" data-testid="input-add-class" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-section" className="text-right">Section</Label>
              <Input id="add-section" value={newStudent.section || ""} onChange={e => setNewStudent({...newStudent, section: e.target.value})} className="col-span-3" data-testid="input-add-section" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-gender" className="text-right">Gender</Label>
              <Select value={newStudent.gender} onValueChange={v => setNewStudent({...newStudent, gender: v})}>
                <SelectTrigger className="col-span-3" data-testid="select-add-gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Boy">Boy</SelectItem>
                  <SelectItem value="Girl">Girl</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createStudent.isPending} data-testid="button-confirm-add-student">Add Student</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StudentTable({ students, onEdit, onDelete, allocations, rooms, isAdmin }: { students: Student[], onEdit: (s: Student) => void, onDelete: any, allocations: any[], rooms: any[], isAdmin: boolean }) {
  const getStudentRoom = (studentId: number) => {
    const alloc = allocations.find((a: any) => a.studentId === studentId);
    if (!alloc) return null;
    const room = rooms.find((r: any) => r.id === alloc.roomId);
    return room ? room.name : null;
  };

  if (students.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p>No students found. Import an Excel file to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-500 font-medium">
          <tr>
            <th className="px-6 py-3">Name</th>
            <th className="px-6 py-3">Roll Number</th>
            <th className="px-6 py-3">Class</th>
            <th className="px-6 py-3">Gender</th>
            <th className="px-6 py-3">Assigned Hall</th>
            {isAdmin && <th className="px-6 py-3 text-right">Action</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student) => {
            const roomName = getStudentRoom(student.id);
            return (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors" data-testid={`row-student-${student.id}`}>
                <td className="px-6 py-3 font-medium text-slate-900">{student.name}</td>
                <td className="px-6 py-3 text-slate-500 font-mono text-xs">{student.rollNumber}</td>
                <td className="px-6 py-3 text-slate-500">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    {student.classLevel}
                  </span>
                </td>
                <td className="px-6 py-3 text-slate-500">{student.gender}</td>
                <td className="px-6 py-3 text-slate-500">
                  {roomName ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                      {roomName}
                    </span>
                  ) : (
                    <span className="text-slate-400">Not assigned</span>
                  )}
                </td>
                {isAdmin && (
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(student)} data-testid={`button-edit-student-${student.id}`}>
                      <Edit2 className="w-4 h-4 mr-2" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => {
                      if (confirm(`Delete ${student.name}?`)) {
                        onDelete.mutate(student.id);
                      }
                    }} data-testid={`button-delete-student-${student.id}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
