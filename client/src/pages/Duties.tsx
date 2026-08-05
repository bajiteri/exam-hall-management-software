import { useExamPeriods, useCreateExamPeriod, useDeleteExamPeriod, useExamDays, useCreateExamDay, useDeleteExamDay, useDutyAssignments, useGenerateDuties, useClearDuties } from "@/hooks/use-duties";
import { useTeachers } from "@/hooks/use-teachers";
import { useRooms } from "@/hooks/use-rooms";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, Trash2, Printer, Plus, Calendar, X } from "lucide-react";
import { useCallback, useEffect } from "react";
import { useState } from "react";
import type { ExamPeriod, ExamDay, DutyAssignmentWithDetails } from "@shared/schema";
import spsLogo from "@assets/sps_logo_1771071339201.jpeg";

function sortByHallNumber(a: DutyAssignmentWithDetails, b: DutyAssignmentWithDetails) {
  const numA = parseInt(a.room.name.replace(/\D/g, '') || '0');
  const numB = parseInt(b.room.name.replace(/\D/g, '') || '0');
  return numA - numB;
}

export default function DutiesPage() {
  const { data: examPeriods = [], isLoading: loadingPeriods } = useExamPeriods();
  const { data: examDays = [], isLoading: loadingDays } = useExamDays();
  const { data: duties = [], isLoading: loadingDuties } = useDutyAssignments();
  const { data: teachers = [] } = useTeachers();
  const { data: rooms = [] } = useRooms();
  const createPeriod = useCreateExamPeriod();
  const deletePeriod = useDeleteExamPeriod();
  const createDay = useCreateExamDay();
  const deleteDay = useDeleteExamDay();
  const generateDuties = useGenerateDuties();
  const clearDuties = useClearDuties();
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [newPeriodName, setNewPeriodName] = useState("");
  const [newPeriodType, setNewPeriodType] = useState("Monthly");
  const [newDayDate, setNewDayDate] = useState("");
  const [newDayLabel, setNewDayLabel] = useState("");
  const [printPeriodId, setPrintPeriodId] = useState<number | null>(null);

  const handlePrintLandscape = useCallback(() => {
    const style = document.createElement('style');
    style.id = 'duty-landscape-print';
    style.textContent = '@page { size: A4 landscape; margin: 0.4cm; }';
    document.head.appendChild(style);
    window.print();
    document.head.removeChild(style);
  }, []);

  const handleAddPeriod = () => {
    if (!newPeriodName.trim()) return;
    createPeriod.mutate({ name: newPeriodName.trim(), type: newPeriodType }, {
      onSuccess: () => {
        setNewPeriodName("");
        toast({ title: "Exam Period Created" });
      },
    });
  };

  const handleAddDay = () => {
    if (!newDayDate || !selectedPeriodId) return;
    createDay.mutate({ examPeriodId: selectedPeriodId, date: newDayDate, label: newDayLabel || null }, {
      onSuccess: () => {
        setNewDayDate("");
        setNewDayLabel("");
        toast({ title: "Exam Day Added" });
      },
    });
  };

  const handleGenerate = () => {
    if (!selectedPeriodId) return;
    generateDuties.mutate({ examPeriodId: selectedPeriodId }, {
      onSuccess: (data: any) => {
        toast({ title: "Duties Assigned", description: data.message });
        setPrintPeriodId(selectedPeriodId);
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      },
    });
  };

  if (loadingPeriods || loadingDays || loadingDuties) return <LoadingScreen />;

  const selectedPeriod = (examPeriods as ExamPeriod[]).find(p => p.id === selectedPeriodId);
  const periodDays = (examDays as ExamDay[]).filter(d => d.examPeriodId === selectedPeriodId).sort((a, b) => a.date.localeCompare(b.date));
  const periodDuties = (duties as DutyAssignmentWithDetails[]).filter(d => periodDays.some(pd => pd.id === d.examDayId));

  const activePrintPeriod = (examPeriods as ExamPeriod[]).find(p => p.id === printPeriodId);
  const printDays = (examDays as ExamDay[]).filter(d => d.examPeriodId === printPeriodId).sort((a, b) => a.date.localeCompare(b.date));
  const printDuties = (duties as DutyAssignmentWithDetails[]).filter(d => printDays.some(pd => pd.id === d.examDayId));

  const teacherDutySummary = new Map<string, number>();
  periodDuties.forEach(d => {
    teacherDutySummary.set(d.teacher.name, (teacherDutySummary.get(d.teacher.name) || 0) + 1);
  });

  return (
    <div className="max-w-6xl mx-auto print-container p-6">
      <div className="no-print mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-3xl font-display font-bold" data-testid="text-duties-title">Duty Management</h1>
          <p className="text-muted-foreground mt-1">Assign teacher duties for examinations</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <Button variant="outline" onClick={() => clearDuties.mutate(undefined)} disabled={duties.length === 0} data-testid="button-clear-duties">
              <Trash2 className="w-4 h-4 mr-2" /> Clear Duties
            </Button>
          )}
          <Button className="bg-slate-900" onClick={handlePrintLandscape} disabled={printDuties.length === 0} data-testid="button-print-duties">
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="text-lg font-bold mb-4">Exam Periods</h2>
          {isAdmin && (
            <div className="flex gap-2 mb-4">
              <Input
                placeholder="e.g. 1st Monthly Exam"
                value={newPeriodName}
                onChange={e => setNewPeriodName(e.target.value)}
                data-testid="input-period-name"
              />
              <select
                className="border rounded-lg px-3 py-2 text-sm bg-white min-w-[120px]"
                value={newPeriodType}
                onChange={e => setNewPeriodType(e.target.value)}
                data-testid="select-period-type"
              >
                <option value="Monthly">Monthly</option>
                <option value="Term">Term</option>
              </select>
              <Button onClick={handleAddPeriod} disabled={!newPeriodName.trim()} data-testid="button-add-period">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          )}

          <div className="space-y-2">
            {(examPeriods as ExamPeriod[]).map(p => (
              <div
                key={p.id}
                onClick={() => { setSelectedPeriodId(p.id); setPrintPeriodId(p.id); }}
                className={`flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all ${selectedPeriodId === p.id ? "bg-primary text-white" : "bg-slate-50 hover:bg-slate-100"}`}
                data-testid={`period-item-${p.id}`}
              >
                <div>
                  <span className="font-medium">{p.name}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${selectedPeriodId === p.id ? "bg-white/20" : "bg-slate-200"}`}>{p.type}</span>
                </div>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={e => { e.stopPropagation(); deletePeriod.mutate(p.id); }}
                    className={selectedPeriodId === p.id ? "text-white hover:text-white hover:bg-white/20" : ""}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            {examPeriods.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No exam periods created yet.</p>}
          </div>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="text-lg font-bold mb-4">
            Exam Days {selectedPeriod && <span className="text-muted-foreground font-normal text-sm">for {selectedPeriod.name}</span>}
          </h2>

          {selectedPeriodId ? (
            <>
              {isAdmin && (
                <div className="flex gap-2 mb-4">
                  <Input
                    type="date"
                    value={newDayDate}
                    onChange={e => setNewDayDate(e.target.value)}
                    data-testid="input-day-date"
                  />
                  <Input
                    placeholder="Label (optional)"
                    value={newDayLabel}
                    onChange={e => setNewDayLabel(e.target.value)}
                    data-testid="input-day-label"
                  />
                  <Button onClick={handleAddDay} disabled={!newDayDate} data-testid="button-add-day">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              )}

              <div className="space-y-2 mb-6">
                {periodDays.map(d => (
                  <div key={d.id} className="flex items-center justify-between px-4 py-2 bg-slate-50 rounded-lg" data-testid={`day-item-${d.id}`}>
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium">{new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      {d.label && <span className="text-xs text-muted-foreground">({d.label})</span>}
                    </div>
                    {isAdmin && (
                      <Button size="sm" variant="ghost" onClick={() => deleteDay.mutate(d.id)}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {periodDays.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Add exam days for this period.</p>}
              </div>

              {isAdmin && (
                <Button onClick={handleGenerate} disabled={periodDays.length === 0 || generateDuties.isPending} className="w-full" data-testid="button-generate-duties">
                  <RefreshCw className={`w-4 h-4 mr-2 ${generateDuties.isPending ? 'animate-spin' : ''}`} />
                  Generate Duties for {selectedPeriod?.name}
                </Button>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Select an exam period to manage days and duties.</p>
          )}
        </div>
      </div>

      {periodDuties.length > 0 && selectedPeriod && (
        <div className="no-print bg-white rounded-2xl border shadow-sm p-6 mb-8">
          <h2 className="text-lg font-bold mb-4">Teacher Duty Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[...teacherDutySummary.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => (
              <div key={name} className="bg-slate-50 rounded-lg px-4 py-3 flex justify-between items-center">
                <span className="font-medium text-sm">{name}</span>
                <span className="bg-primary text-white text-xs px-2 py-1 rounded-full">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activePrintPeriod && printDuties.length > 0 && (
        <div className="duty-print-section">
          {printDays.map(day => {
            const dayDuties = printDuties.filter(d => d.examDayId === day.id);
            const boysDuties = [...dayDuties].filter(d => d.room.block === 'Boys').sort(sortByHallNumber);
            const girlsDuties = [...dayDuties].filter(d => d.room.block === 'Girls').sort(sortByHallNumber);
            const assignedIds = new Set(dayDuties.map(d => d.teacherId));
            const dayFreeTeachers = teachers.filter(t => !assignedIds.has(t.id));

            const WingDutyTable = ({ duties, wingLabel }: { duties: DutyAssignmentWithDetails[], wingLabel: string }) => (
              <div>
                <div className={`text-center text-xs font-bold py-0.5 ${wingLabel === 'Boys Wing' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'}`}>
                  {wingLabel}
                </div>
                <table className="w-full text-xs border-collapse duty-print-table">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-1 py-1 text-center font-semibold border border-slate-300 w-8">Sr.</th>
                      <th className="px-1 py-1 text-left font-semibold border border-slate-300">Hall</th>
                      <th className="px-1 py-1 text-left font-semibold border border-slate-300">Teacher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {duties.map((duty, idx) => (
                      <tr key={duty.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-1 py-0.5 border border-slate-300 font-mono text-center">{idx + 1}</td>
                        <td className="px-1 py-0.5 border border-slate-300 font-medium">{duty.room.name}</td>
                        <td className="px-1 py-0.5 border border-slate-300">{duty.teacher.name}</td>
                      </tr>
                    ))}
                    {duties.length === 0 && (
                      <tr><td colSpan={3} className="px-1 py-1 border border-slate-300 text-center text-slate-400">No halls</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            );

            return (
              <div key={day.id} className="mb-6 page-break" data-testid={`duty-day-${day.id}`}>
                <div className="text-center mb-3 border-b-2 border-slate-900 pb-2">
                  <img src={spsLogo} alt="SPS Logo" className="h-14 w-auto object-contain print:h-12 mx-auto mb-1" />
                  <h2 className="text-base font-semibold">{activePrintPeriod.name}</h2>
                  <p className="text-xs text-muted-foreground">{activePrintPeriod.type} Examination</p>
                  <p className="text-xs font-medium mt-0.5">Teacher Duty Schedule</p>
                </div>
                <div className="bg-slate-900 text-white px-4 py-2 rounded-t-lg flex justify-between items-center">
                  <span className="font-bold text-sm">
                    Date: {new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                  {day.label && <span className="text-xs opacity-80">{day.label}</span>}
                </div>

                <div className="flex gap-2 p-1">
                  <div className="flex-1 min-w-0">
                    <WingDutyTable duties={boysDuties} wingLabel="Boys Wing" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <WingDutyTable duties={girlsDuties} wingLabel="Girls Wing" />
                  </div>
                </div>

                <div className="px-2 py-1 border-t border-slate-300">
                  <p className="text-xs font-semibold mb-1">Free Teachers ({dayFreeTeachers.length})</p>
                  {dayFreeTeachers.length > 0 ? (
                    <table className="w-full text-xs border-collapse duty-print-table">
                      <thead>
                        <tr className="bg-green-50">
                          <th className="px-1 py-0.5 text-center font-semibold border border-slate-300 w-8">Sr.</th>
                          <th className="px-1 py-0.5 text-left font-semibold border border-slate-300">Teacher Name</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayFreeTeachers.map((t, idx) => (
                          <tr key={t.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                            <td className="px-1 py-0.5 border border-slate-300 font-mono text-center">{idx + 1}</td>
                            <td className="px-1 py-0.5 border border-slate-300 font-medium">{t.name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-xs text-slate-500">All teachers have duties on this day.</p>
                  )}
                </div>
              </div>
            );
          })}

          <div className="page-break">
            <h3 className="text-base font-bold mb-3 border-b-2 border-slate-900 pb-2">Teacher Duty Count Summary</h3>
            {(() => {
              const summaryEntries = [...teacherDutySummary.entries()].sort((a, b) => a[0].localeCompare(b[0]));
              const summaryHalf = Math.ceil(summaryEntries.length / 2);
              const summaryLeft = summaryEntries.slice(0, summaryHalf);
              const summaryRight = summaryEntries.slice(summaryHalf);

              const SummaryTable = ({ entries, startIdx }: { entries: [string, number][], startIdx: number }) => (
                <table className="w-full text-xs border-collapse duty-print-table">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-1 py-1 text-center font-semibold border border-slate-300 w-8">Sr.</th>
                      <th className="px-1 py-1 text-left font-semibold border border-slate-300">Teacher Name</th>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-300 w-14">Duties</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(([name, count], idx) => (
                      <tr key={name} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-1 py-0.5 border border-slate-300 font-mono text-center">{startIdx + idx + 1}</td>
                        <td className="px-1 py-0.5 border border-slate-300 font-medium">{name}</td>
                        <td className="px-1 py-0.5 border border-slate-300 text-center font-bold">{count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );

              return (
                <div className="flex gap-2">
                  <div className="flex-1 min-w-0">
                    <SummaryTable entries={summaryLeft} startIdx={0} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <SummaryTable entries={summaryRight} startIdx={summaryHalf} />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {periodDuties.length > 0 && selectedPeriod && (
        <div className="no-print space-y-8">
          <h2 className="text-xl font-bold">Day-wise Duty Assignments</h2>
          {periodDays.map(day => {
            const dayDuties = periodDuties.filter(d => d.examDayId === day.id).sort(sortByHallNumber);
            const assignedTeacherIds = new Set(dayDuties.map(d => d.teacherId));
            const freeTeachers = teachers.filter(t => !assignedTeacherIds.has(t.id));
            return (
              <div key={day.id} className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center">
                  <span className="font-bold">
                    {new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                  {day.label && <span className="text-sm opacity-80">{day.label}</span>}
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-4 py-2 text-left font-semibold">Hall</th>
                      <th className="px-4 py-2 text-center font-semibold">Wing</th>
                      <th className="px-4 py-2 text-left font-semibold">Assigned Teacher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayDuties.map((duty, idx) => (
                      <tr key={duty.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-4 py-2 font-medium">{duty.room.name}</td>
                        <td className="px-4 py-2 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${duty.room.block === 'Boys' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                            {duty.room.block}
                          </span>
                        </td>
                        <td className="px-4 py-2">{duty.teacher.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="px-4 py-3 border-t bg-green-50" data-testid={`free-teachers-day-${day.id}`}>
                  <p className="text-sm font-semibold text-green-800 mb-2">Free Teachers ({freeTeachers.length})</p>
                  {freeTeachers.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-green-100">
                          <th className="px-3 py-1.5 text-center font-semibold text-green-800 w-12">Sr.</th>
                          <th className="px-3 py-1.5 text-left font-semibold text-green-800">Teacher Name</th>
                        </tr>
                      </thead>
                      <tbody>
                        {freeTeachers.map((t, idx) => (
                          <tr key={t.id} className={idx % 2 === 0 ? "bg-green-50" : "bg-white"} data-testid={`free-teacher-${t.id}`}>
                            <td className="px-3 py-1 text-center font-mono text-green-700">{idx + 1}</td>
                            <td className="px-3 py-1 font-medium text-green-700">{t.name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-sm text-green-600">All teachers have duties on this day.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
