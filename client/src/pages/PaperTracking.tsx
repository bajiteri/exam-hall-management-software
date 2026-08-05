import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileCheck, Plus, Trash2, Upload, Loader2, Printer, CheckCircle2, Download, BarChart3
} from "lucide-react";
import type { ExamPeriod, ExamDay, PaperChecker, PaperTracking as PaperTrackingType, PaperTrackingWithDetails } from "@shared/schema";
import * as XLSX from "xlsx";

type TabType = "tracking" | "checkers" | "reports";

type ClassSection = { classLevel: number; section: string | null };

const CLASS_NAMES: Record<number, string> = {
  1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five",
  6: "Six", 7: "Seven", 8: "Eight", 9: "Nine", 10: "Ten",
};

function getClassName(classLevel: number, section: string | null): string {
  const base = CLASS_NAMES[classLevel] || `Class ${classLevel}`;
  return section ? `${base} ${section}` : base;
}

function fmtDate(dateStr: string): string {
  try {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return dateStr;
  }
}

export default function PaperTrackingPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>("tracking");
  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<number | null>(null);

  const { data: examPeriods = [], isLoading: loadingPeriods } = useQuery<ExamPeriod[]>({
    queryKey: ["/api/exam-periods"],
  });
  const { data: examDays = [] } = useQuery<ExamDay[]>({
    queryKey: ["/api/exam-days"],
  });
  const { data: classSections = [] } = useQuery<ClassSection[]>({
    queryKey: ["/api/class-sections"],
  });
  const { data: checkers = [] } = useQuery<PaperChecker[]>({
    queryKey: ["/api/paper-checkers", selectedPeriodId],
    enabled: !!selectedPeriodId,
  });
  const { data: dayTracking = [] } = useQuery<PaperTrackingType[]>({
    queryKey: ["/api/paper-tracking-by-day", selectedDayId],
    enabled: !!selectedDayId,
  });
  const { data: allTracking = [] } = useQuery<PaperTrackingWithDetails[]>({
    queryKey: ["/api/paper-tracking", selectedPeriodId],
    enabled: !!selectedPeriodId && activeTab === "reports",
  });

  const periodDays = examDays
    .filter(d => d.examPeriodId === selectedPeriodId)
    .sort((a, b) => a.date.localeCompare(b.date));

  const selectedDay = examDays.find(d => d.id === selectedDayId);

  if (loadingPeriods) return <LoadingScreen />;

  return (
    <div className="max-w-[1400px] mx-auto print-container p-4">
      <div className="no-print mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-display font-bold" data-testid="text-paper-tracking-title">Paper Tracking</h1>
          <p className="text-muted-foreground text-sm mt-1">Track paper checking and rechecking</p>
        </div>
        <div className="flex gap-3 items-center flex-wrap">
          <Select
            value={selectedPeriodId?.toString() || ""}
            onValueChange={(v) => {
              setSelectedPeriodId(Number(v));
              setSelectedDayId(null);
            }}
          >
            <SelectTrigger className="w-[180px]" data-testid="select-exam-period">
              <SelectValue placeholder="Select Exam" />
            </SelectTrigger>
            <SelectContent>
              {examPeriods.map(p => (
                <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button className="bg-slate-900" onClick={() => window.print()} data-testid="button-print">
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      {selectedPeriodId && (
        <div className="no-print flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab("tracking")}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              activeTab === "tracking" ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:bg-slate-100 border"
            }`}
            data-testid="tab-tracking"
          >
            Paper Tracking
          </button>
          <button
            onClick={() => setActiveTab("checkers")}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              activeTab === "checkers" ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:bg-slate-100 border"
            }`}
            data-testid="tab-checkers"
          >
            Checker Setup
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              activeTab === "reports" ? "bg-primary text-white shadow" : "bg-white text-slate-600 hover:bg-slate-100 border"
            }`}
            data-testid="tab-reports"
          >
            <span className="flex items-center gap-1.5"><BarChart3 className="w-4 h-4" /> Reports</span>
          </button>
        </div>
      )}

      {!selectedPeriodId ? (
        <div className="text-center py-16 text-muted-foreground">
          <FileCheck className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Select an exam period to begin</p>
        </div>
      ) : activeTab === "checkers" ? (
        <CheckerSetup
          examPeriodId={selectedPeriodId}
          checkers={checkers}
          isAdmin={isAdmin}
        />
      ) : activeTab === "reports" ? (
        <ReportsSection
          allTracking={allTracking}
          checkers={checkers}
          periodDays={periodDays}
        />
      ) : (
        <>
          <div className="no-print mb-4">
            <div className="bg-white rounded-xl border p-4 flex items-center gap-4">
              <Label className="font-semibold whitespace-nowrap">Exam Date:</Label>
              <Select
                value={selectedDayId?.toString() || ""}
                onValueChange={(v) => setSelectedDayId(Number(v))}
              >
                <SelectTrigger className="w-[280px]" data-testid="select-exam-day">
                  <SelectValue placeholder="Select exam date" />
                </SelectTrigger>
                <SelectContent>
                  {periodDays.map(d => (
                    <SelectItem key={d.id} value={d.id.toString()}>
                      {new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
                      {d.label ? ` — ${d.label}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedDayId && selectedDay ? (
            <TrackingTable
              examDayId={selectedDayId}
              examDay={selectedDay}
              classSections={classSections}
              checkers={checkers}
              dayTracking={dayTracking}
              isAdmin={isAdmin}
            />
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <FileCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Select an exam date to view paper tracking</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TrackingTable({ examDayId, examDay, classSections, checkers, dayTracking, isAdmin }: {
  examDayId: number;
  examDay: ExamDay;
  classSections: ClassSection[];
  checkers: PaperChecker[];
  dayTracking: PaperTrackingType[];
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const todayStr = new Date().toISOString().split("T")[0];

  const createTracking = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/paper-tracking", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-tracking-by-day", examDayId] });
    },
  });

  const updateTracking = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; [key: string]: any }) => {
      const res = await apiRequest("PATCH", `/api/paper-tracking/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-tracking-by-day", examDayId] });
    },
  });

  const subjectsForClass = useCallback((classLevel: number) => {
    return [...new Set(checkers.filter(c => c.classLevel === classLevel).map(c => c.subject))].sort();
  }, [checkers]);

  const getCheckerForSubjectClass = useCallback((subject: string, classLevel: number) => {
    return checkers.find(c => c.subject === subject && c.classLevel === classLevel);
  }, [checkers]);

  const getRecord = useCallback((classLevel: number, section: string | null) => {
    return dayTracking.find(t =>
      t.classLevel === classLevel &&
      (t.section || null) === (section || null)
    );
  }, [dayTracking]);

  const handleSubjectChange = (cs: ClassSection, subject: string) => {
    const record = getRecord(cs.classLevel, cs.section);
    const checker = getCheckerForSubjectClass(subject, cs.classLevel);

    if (record) {
      updateTracking.mutate({
        id: record.id,
        subject,
        checkerName: checker?.checkerName || null,
        recheckerName: checker?.recheckerName || null,
      });
    } else {
      createTracking.mutate({
        examDayId,
        classLevel: cs.classLevel,
        section: cs.section || null,
        subject,
        totalPapers: 0,
        checkerName: checker?.checkerName || null,
        recheckerName: checker?.recheckerName || null,
      });
    }
  };

  const handlePapersChange = (cs: ClassSection, value: string) => {
    const record = getRecord(cs.classLevel, cs.section);
    if (record) {
      updateTracking.mutate({ id: record.id, totalPapers: Number(value) || 0 });
    }
  };

  const handleCheckbox = (
    cs: ClassSection,
    field: "issuedToChecker" | "returnedFromChecker" | "issuedToRechecker" | "returnedFromRechecker",
    dateField: "issuedDate" | "returnedDate" | "reissuedDate" | "returnedAfterRecheckDate"
  ) => {
    const record = getRecord(cs.classLevel, cs.section);
    if (!record) return;

    const newVal = !(record as any)[field];
    const updates: any = { [field]: newVal };
    updates[dateField] = newVal ? todayStr : null;

    updateTracking.mutate({ id: record.id, ...updates });
  };

  const handleMarkComplete = (cs: ClassSection) => {
    const record = getRecord(cs.classLevel, cs.section);
    if (!record) return;

    updateTracking.mutate({
      id: record.id,
      issuedToChecker: true,
      issuedDate: record.issuedDate || todayStr,
      returnedFromChecker: true,
      returnedDate: record.returnedDate || todayStr,
      issuedToRechecker: true,
      reissuedDate: record.reissuedDate || todayStr,
      returnedFromRechecker: true,
      returnedAfterRecheckDate: record.returnedAfterRecheckDate || todayStr,
    });
    toast({ title: "Marked complete", description: getClassName(cs.classLevel, cs.section) });
  };

  const dateStr = new Date(examDay.date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
      <div className="text-center py-3 border-b bg-slate-50">
        <h2 className="text-lg font-bold" data-testid="text-exam-date-heading">
          Exam Date: {dateStr}
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse" data-testid="paper-tracking-table">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th rowSpan={2} className="px-2 py-2 text-left border border-slate-500 whitespace-nowrap">Class Name</th>
              <th rowSpan={2} className="px-2 py-2 text-left border border-slate-500">Subject</th>
              <th colSpan={4} className="px-2 py-1 text-center border border-slate-500 bg-blue-900">Checking</th>
              <th colSpan={3} className="px-2 py-1 text-center border border-slate-500 bg-purple-900">Rechecking</th>
              <th rowSpan={2} className="px-2 py-2 text-center border border-slate-500 whitespace-nowrap no-print">Done</th>
            </tr>
            <tr className="bg-slate-700 text-white text-[10px]">
              <th className="px-2 py-1.5 text-left border border-slate-500 whitespace-nowrap">Checker</th>
              <th className="px-2 py-1.5 text-center border border-slate-500">Issued</th>
              <th className="px-2 py-1.5 text-center border border-slate-500">Returned</th>
              <th className="px-2 py-1.5 text-center border border-slate-500 whitespace-nowrap">Papers</th>
              <th className="px-2 py-1.5 text-left border border-slate-500 whitespace-nowrap">Rechecker</th>
              <th className="px-2 py-1.5 text-center border border-slate-500">Issued</th>
              <th className="px-2 py-1.5 text-center border border-slate-500">Returned</th>
            </tr>
          </thead>
          <tbody>
            {classSections.map((cs, idx) => {
              const record = getRecord(cs.classLevel, cs.section);
              const subjects = subjectsForClass(cs.classLevel);
              const selectedSubject = record?.subject || "";
              const checker = selectedSubject
                ? getCheckerForSubjectClass(selectedSubject, cs.classLevel)
                : undefined;
              const isComplete = !!record?.returnedFromRechecker;
              const className = getClassName(cs.classLevel, cs.section);
              const checkerDone = !!record?.issuedToChecker && !!record?.returnedFromChecker;

              return (
                <tr
                  key={`${cs.classLevel}-${cs.section}`}
                  className={`${isComplete ? "bg-green-50" : idx % 2 === 0 ? "bg-white" : "bg-slate-50"} hover:bg-slate-100 transition-colors`}
                  data-testid={`tracking-row-${cs.classLevel}-${cs.section || "none"}`}
                >
                  <td className="px-2 py-2 border border-slate-300 font-semibold whitespace-nowrap">
                    {className}
                  </td>
                  <td className="px-2 py-2 border border-slate-300">
                    {isAdmin && subjects.length > 0 ? (
                      <select
                        className="w-full text-xs border rounded px-1 py-1 bg-transparent min-w-[100px]"
                        value={selectedSubject}
                        onChange={(e) => handleSubjectChange(cs, e.target.value)}
                        data-testid={`select-subject-${cs.classLevel}-${cs.section || "none"}`}
                      >
                        <option value="">Select</option>
                        {subjects.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <span className={selectedSubject ? "font-medium" : "text-slate-400 italic"}>
                        {selectedSubject || (subjects.length === 0 ? "No subjects" : "—")}
                      </span>
                    )}
                  </td>
                  {/* Checking section */}
                  <td className="px-2 py-2 border border-slate-300 whitespace-nowrap text-xs">
                    {record?.checkerName || checker?.checkerName || ""}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center">
                    {record && (
                      <div className="flex flex-col items-center gap-0.5">
                        <Checkbox
                          checked={!!record.issuedToChecker}
                          onCheckedChange={() => handleCheckbox(cs, "issuedToChecker", "issuedDate")}
                          disabled={!isAdmin}
                          data-testid={`check-issued-${cs.classLevel}-${cs.section || "none"}`}
                        />
                        <span className="text-[9px] text-muted-foreground">{record.issuedDate ? fmtDate(record.issuedDate) : ""}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center">
                    {record && (
                      <div className="flex flex-col items-center gap-0.5">
                        <Checkbox
                          checked={!!record.returnedFromChecker}
                          onCheckedChange={() => handleCheckbox(cs, "returnedFromChecker", "returnedDate")}
                          disabled={!isAdmin || !record.issuedToChecker}
                          data-testid={`check-returned-${cs.classLevel}-${cs.section || "none"}`}
                        />
                        <span className="text-[9px] text-muted-foreground">{record.returnedDate ? fmtDate(record.returnedDate) : ""}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center">
                    {isAdmin && record ? (
                      <input
                        type="number"
                        className="w-12 text-xs border rounded px-1 py-0.5 text-center bg-transparent"
                        value={record.totalPapers || ""}
                        onChange={(e) => handlePapersChange(cs, e.target.value)}
                        placeholder="0"
                        data-testid={`input-papers-${cs.classLevel}-${cs.section || "none"}`}
                      />
                    ) : (
                      record?.totalPapers || ""
                    )}
                  </td>
                  {/* Rechecking section */}
                  <td className="px-2 py-2 border border-slate-300 whitespace-nowrap text-xs">
                    {record?.recheckerName || checker?.recheckerName || ""}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center">
                    {record && (
                      <div className="flex flex-col items-center gap-0.5">
                        <Checkbox
                          checked={!!record.issuedToRechecker}
                          onCheckedChange={() => handleCheckbox(cs, "issuedToRechecker", "reissuedDate")}
                          disabled={!isAdmin || !checkerDone}
                          data-testid={`check-reissued-${cs.classLevel}-${cs.section || "none"}`}
                        />
                        <span className="text-[9px] text-muted-foreground">{record.reissuedDate ? fmtDate(record.reissuedDate) : ""}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center">
                    {record && (
                      <div className="flex flex-col items-center gap-0.5">
                        <Checkbox
                          checked={!!record.returnedFromRechecker}
                          onCheckedChange={() => handleCheckbox(cs, "returnedFromRechecker", "returnedAfterRecheckDate")}
                          disabled={!isAdmin || !record.issuedToRechecker}
                          data-testid={`check-recheck-returned-${cs.classLevel}-${cs.section || "none"}`}
                        />
                        <span className="text-[9px] text-muted-foreground">{record.returnedAfterRecheckDate ? fmtDate(record.returnedAfterRecheckDate) : ""}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 border border-slate-300 text-center no-print">
                    {isAdmin && record && !isComplete ? (
                      <Checkbox
                        checked={false}
                        onCheckedChange={() => handleMarkComplete(cs)}
                        data-testid={`check-complete-${cs.classLevel}-${cs.section || "none"}`}
                      />
                    ) : isComplete ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600 mx-auto" />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type ReportType = "checking-pending" | "checker" | "rechecker" | "class" | "subject" | "date";

function ReportsSection({ allTracking, checkers, periodDays }: {
  allTracking: PaperTrackingWithDetails[];
  checkers: PaperChecker[];
  periodDays: ExamDay[];
}) {
  const [reportType, setReportType] = useState<ReportType>("checking-pending");

  const reportButtons: { type: ReportType; label: string }[] = [
    { type: "checking-pending", label: "Checking Pending" },
    { type: "checker", label: "Checker Wise" },
    { type: "rechecker", label: "Rechecker Wise" },
    { type: "class", label: "Class Wise" },
    { type: "subject", label: "Subject Wise" },
    { type: "date", label: "Date Wise" },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex gap-2 flex-wrap">
        {reportButtons.map(rb => (
          <button
            key={rb.type}
            onClick={() => setReportType(rb.type)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              reportType === rb.type ? "bg-slate-800 text-white shadow" : "bg-white text-slate-600 hover:bg-slate-100 border"
            }`}
            data-testid={`report-btn-${rb.type}`}
          >
            {rb.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="text-center py-3 border-b bg-slate-50">
          <h2 className="text-lg font-bold" data-testid="text-report-heading">
            {reportButtons.find(r => r.type === reportType)?.label} Report
          </h2>
        </div>

        <div className="overflow-x-auto">
          {reportType === "checking-pending" && <CheckingPendingReport data={allTracking} />}
          {reportType === "checker" && <CheckerWiseReport data={allTracking} />}
          {reportType === "rechecker" && <RecheckerWiseReport data={allTracking} />}
          {reportType === "class" && <ClassWiseReport data={allTracking} />}
          {reportType === "subject" && <SubjectWiseReport data={allTracking} />}
          {reportType === "date" && <DateWiseReport data={allTracking} periodDays={periodDays} />}
        </div>
      </div>
    </div>
  );
}

function CheckingPendingReport({ data }: { data: PaperTrackingWithDetails[] }) {
  const todayStr = new Date().toISOString().split("T")[0];

  const pending = data.filter(t => {
    if (!t.examDay || !t.checkerName) return false;
    if (t.examDay.date >= todayStr) return false;
    return !t.returnedFromChecker;
  }).sort((a, b) => a.examDay.date.localeCompare(b.examDay.date));

  if (pending.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-green-500 opacity-60" />
        <p className="font-medium">No pending checking found</p>
        <p className="text-xs mt-1">All papers from past exam dates have been checked and returned</p>
      </div>
    );
  }

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-checking-pending">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-center border border-slate-500">#</th>
          <th className="px-3 py-2 text-left border border-slate-500">Exam Date</th>
          <th className="px-3 py-2 text-left border border-slate-500">Subject</th>
          <th className="px-3 py-2 text-left border border-slate-500">Class</th>
          <th className="px-3 py-2 text-left border border-slate-500">Section</th>
          <th className="px-3 py-2 text-left border border-slate-500">Checker Name</th>
          <th className="px-3 py-2 text-center border border-slate-500">Papers</th>
          <th className="px-3 py-2 text-center border border-slate-500">Status</th>
        </tr>
      </thead>
      <tbody>
        {pending.map((t, idx) => {
          const isIssued = !!t.issuedToChecker;
          return (
            <tr key={t.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 text-center text-muted-foreground">{idx + 1}</td>
              <td className="px-3 py-2 border border-slate-300 font-medium whitespace-nowrap">{fmtDate(t.examDay.date)}</td>
              <td className="px-3 py-2 border border-slate-300">{t.subject || "—"}</td>
              <td className="px-3 py-2 border border-slate-300 font-medium">{CLASS_NAMES[t.classLevel] || `Class ${t.classLevel}`}</td>
              <td className="px-3 py-2 border border-slate-300">{t.section || "—"}</td>
              <td className="px-3 py-2 border border-slate-300 font-medium">{t.checkerName}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{t.totalPapers || "—"}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">
                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  isIssued ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800"
                }`}>
                  {isIssued ? "Not Returned" : "Not Issued"}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr className="bg-slate-100 font-semibold">
          <td colSpan={6} className="px-3 py-2 border border-slate-300 text-right">Total Pending:</td>
          <td className="px-3 py-2 border border-slate-300 text-center">{pending.reduce((s, t) => s + (t.totalPapers || 0), 0)}</td>
          <td className="px-3 py-2 border border-slate-300 text-center text-red-600">{pending.length} sets</td>
        </tr>
      </tfoot>
    </table>
  );
}

function CheckerWiseReport({ data }: { data: PaperTrackingWithDetails[] }) {
  const grouped = new Map<string, PaperTrackingWithDetails[]>();
  data.forEach(t => {
    if (!t.checkerName) return;
    const arr = grouped.get(t.checkerName) || [];
    arr.push(t);
    grouped.set(t.checkerName, arr);
  });

  if (grouped.size === 0) return <EmptyReport />;

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-checker">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-left border border-slate-500">Checker Name</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Sets</th>
          <th className="px-3 py-2 text-center border border-slate-500">Issued</th>
          <th className="px-3 py-2 text-center border border-slate-500">Returned</th>
          <th className="px-3 py-2 text-center border border-slate-500">Pending</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Papers</th>
        </tr>
      </thead>
      <tbody>
        {[...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, records], idx) => {
          const total = records.length;
          const issued = records.filter(r => r.issuedToChecker).length;
          const returned = records.filter(r => r.returnedFromChecker).length;
          const pending = issued - returned;
          const totalPapers = records.reduce((s, r) => s + (r.totalPapers || 0), 0);
          return (
            <tr key={name} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 font-medium">{name}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{total}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{issued}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{returned}</td>
              <td className="px-3 py-2 border border-slate-300 text-center font-semibold">
                <span className={pending > 0 ? "text-red-600" : "text-green-600"}>{pending}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">{totalPapers}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RecheckerWiseReport({ data }: { data: PaperTrackingWithDetails[] }) {
  const grouped = new Map<string, PaperTrackingWithDetails[]>();
  data.forEach(t => {
    if (!t.recheckerName) return;
    const arr = grouped.get(t.recheckerName) || [];
    arr.push(t);
    grouped.set(t.recheckerName, arr);
  });

  if (grouped.size === 0) return <EmptyReport />;

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-rechecker">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-left border border-slate-500">Rechecker Name</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Sets</th>
          <th className="px-3 py-2 text-center border border-slate-500">Issued</th>
          <th className="px-3 py-2 text-center border border-slate-500">Returned</th>
          <th className="px-3 py-2 text-center border border-slate-500">Pending</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Papers</th>
        </tr>
      </thead>
      <tbody>
        {[...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, records], idx) => {
          const total = records.length;
          const issued = records.filter(r => r.issuedToRechecker).length;
          const returned = records.filter(r => r.returnedFromRechecker).length;
          const pending = issued - returned;
          const totalPapers = records.reduce((s, r) => s + (r.totalPapers || 0), 0);
          return (
            <tr key={name} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 font-medium">{name}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{total}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{issued}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{returned}</td>
              <td className="px-3 py-2 border border-slate-300 text-center font-semibold">
                <span className={pending > 0 ? "text-red-600" : "text-green-600"}>{pending}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">{totalPapers}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ClassWiseReport({ data }: { data: PaperTrackingWithDetails[] }) {
  const grouped = new Map<string, PaperTrackingWithDetails[]>();
  data.forEach(t => {
    const key = getClassName(t.classLevel, t.section || null);
    const arr = grouped.get(key) || [];
    arr.push(t);
    grouped.set(key, arr);
  });

  if (grouped.size === 0) return <EmptyReport />;

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-class">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-left border border-slate-500">Class</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Exams</th>
          <th className="px-3 py-2 text-center border border-slate-500">Checking Done</th>
          <th className="px-3 py-2 text-center border border-slate-500">Rechecking Done</th>
          <th className="px-3 py-2 text-center border border-slate-500">Fully Complete</th>
          <th className="px-3 py-2 text-center border border-slate-500">Pending</th>
        </tr>
      </thead>
      <tbody>
        {[...grouped.entries()].sort().map(([name, records], idx) => {
          const total = records.length;
          const checkingDone = records.filter(r => r.returnedFromChecker).length;
          const recheckingDone = records.filter(r => r.returnedFromRechecker).length;
          const pending = total - recheckingDone;
          return (
            <tr key={name} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 font-medium">{name}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{total}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{checkingDone}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{recheckingDone}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">
                <span className={recheckingDone === total ? "text-green-600 font-semibold" : ""}>{recheckingDone}/{total}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center font-semibold">
                <span className={pending > 0 ? "text-red-600" : "text-green-600"}>{pending}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function SubjectWiseReport({ data }: { data: PaperTrackingWithDetails[] }) {
  const grouped = new Map<string, PaperTrackingWithDetails[]>();
  data.forEach(t => {
    if (!t.subject) return;
    const arr = grouped.get(t.subject) || [];
    arr.push(t);
    grouped.set(t.subject, arr);
  });

  if (grouped.size === 0) return <EmptyReport />;

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-subject">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-left border border-slate-500">Subject</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Sets</th>
          <th className="px-3 py-2 text-center border border-slate-500">Checked</th>
          <th className="px-3 py-2 text-center border border-slate-500">Rechecked</th>
          <th className="px-3 py-2 text-center border border-slate-500">Checking Pending</th>
          <th className="px-3 py-2 text-center border border-slate-500">Rechecking Pending</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Papers</th>
        </tr>
      </thead>
      <tbody>
        {[...grouped.entries()].sort().map(([subject, records], idx) => {
          const total = records.length;
          const checked = records.filter(r => r.returnedFromChecker).length;
          const rechecked = records.filter(r => r.returnedFromRechecker).length;
          const checkPending = total - checked;
          const recheckPending = checked - rechecked;
          const totalPapers = records.reduce((s, r) => s + (r.totalPapers || 0), 0);
          return (
            <tr key={subject} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 font-medium">{subject}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{total}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{checked}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{rechecked}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">
                <span className={checkPending > 0 ? "text-red-600 font-semibold" : "text-green-600"}>{checkPending}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">
                <span className={recheckPending > 0 ? "text-orange-600 font-semibold" : "text-green-600"}>{recheckPending}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">{totalPapers}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DateWiseReport({ data, periodDays }: { data: PaperTrackingWithDetails[]; periodDays: ExamDay[] }) {
  if (data.length === 0) return <EmptyReport />;

  const byDay = new Map<number, PaperTrackingWithDetails[]>();
  data.forEach(t => {
    const arr = byDay.get(t.examDayId) || [];
    arr.push(t);
    byDay.set(t.examDayId, arr);
  });

  return (
    <table className="w-full text-xs border-collapse" data-testid="report-table-date">
      <thead>
        <tr className="bg-slate-800 text-white">
          <th className="px-3 py-2 text-left border border-slate-500">Date</th>
          <th className="px-3 py-2 text-left border border-slate-500">Subject</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Sets</th>
          <th className="px-3 py-2 text-center border border-slate-500">Checking Done</th>
          <th className="px-3 py-2 text-center border border-slate-500">Rechecking Done</th>
          <th className="px-3 py-2 text-center border border-slate-500">Pending</th>
          <th className="px-3 py-2 text-center border border-slate-500">Total Papers</th>
        </tr>
      </thead>
      <tbody>
        {periodDays.map((day, dIdx) => {
          const dayRecords = byDay.get(day.id) || [];
          if (dayRecords.length === 0) return null;
          const total = dayRecords.length;
          const checkingDone = dayRecords.filter(r => r.returnedFromChecker).length;
          const recheckingDone = dayRecords.filter(r => r.returnedFromRechecker).length;
          const pending = total - recheckingDone;
          const totalPapers = dayRecords.reduce((s, r) => s + (r.totalPapers || 0), 0);
          const subjects = [...new Set(dayRecords.map(r => r.subject).filter(Boolean))].join(", ");
          return (
            <tr key={day.id} className={dIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-3 py-2 border border-slate-300 font-medium whitespace-nowrap">
                {fmtDate(day.date)}
              </td>
              <td className="px-3 py-2 border border-slate-300 text-xs">
                {subjects || "—"}
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">{total}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{checkingDone}</td>
              <td className="px-3 py-2 border border-slate-300 text-center">{recheckingDone}</td>
              <td className="px-3 py-2 border border-slate-300 text-center font-semibold">
                <span className={pending > 0 ? "text-red-600" : "text-green-600"}>{pending}</span>
              </td>
              <td className="px-3 py-2 border border-slate-300 text-center">{totalPapers}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function EmptyReport() {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
      <p>No tracking data available for this report</p>
    </div>
  );
}


function CheckerSetup({ examPeriodId, checkers, isAdmin }: {
  examPeriodId: number;
  checkers: PaperChecker[];
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const [subject, setSubject] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [checkerName, setCheckerName] = useState("");
  const [recheckerName, setRecheckerName] = useState("");

  const createChecker = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/paper-checkers", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-checkers", examPeriodId] });
      setSubject("");
      setClassLevel("");
      setCheckerName("");
      setRecheckerName("");
      toast({ title: "Checker added" });
    },
  });

  const deleteChecker = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/paper-checkers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-checkers", examPeriodId] });
    },
  });

  const bulkImport = useMutation({
    mutationFn: async (data: any[]) => {
      const res = await apiRequest("POST", "/api/paper-checkers/bulk", data);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/paper-checkers", examPeriodId] });
      toast({ title: "Imported", description: `${data.count} checkers imported` });
    },
    onError: (err: any) => {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    },
  });

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<any>(sheet);

      const parsed = rows.map((row: any) => ({
        examPeriodId,
        subject: String(row["Subject"] || row["subject"] || "").trim(),
        classLevel: Number(row["Class"] || row["class"] || row["ClassLevel"] || 0),
        checkerName: String(row["Checker"] || row["checker"] || row["Checker Name"] || "").trim(),
        recheckerName: String(row["Rechecker"] || row["rechecker"] || row["Rechecker Name"] || "").trim(),
      })).filter((r: any) => r.subject && r.classLevel && r.checkerName && r.recheckerName);

      if (parsed.length === 0) {
        toast({ title: "No valid data", description: "Excel must have columns: Subject, Class, Checker, Rechecker", variant: "destructive" });
        return;
      }
      bulkImport.mutate(parsed);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  }, [examPeriodId, bulkImport, toast]);

  const handleDownloadSample = () => {
    const sampleData = [
      { Subject: "English", Class: 1, Checker: "Teacher A", Rechecker: "Teacher B" },
      { Subject: "Urdu", Class: 1, Checker: "Teacher C", Rechecker: "Teacher D" },
      { Subject: "Math", Class: 1, Checker: "Teacher E", Rechecker: "Teacher F" },
      { Subject: "English", Class: 2, Checker: "Teacher G", Rechecker: "Teacher H" },
      { Subject: "Urdu", Class: 2, Checker: "Teacher A", Rechecker: "Teacher C" },
      { Subject: "Science", Class: 3, Checker: "Teacher B", Rechecker: "Teacher D" },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    ws["!cols"] = [{ wch: 15 }, { wch: 8 }, { wch: 20 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Checker Setup");
    XLSX.writeFile(wb, "checker_setup_sample.xlsx");
  };

  const handleAdd = () => {
    if (!subject || !classLevel || !checkerName || !recheckerName) return;
    createChecker.mutate({
      examPeriodId,
      subject: subject.trim(),
      classLevel: Number(classLevel),
      checkerName: checkerName.trim(),
      recheckerName: recheckerName.trim(),
    });
  };

  const subjects = [...new Set(checkers.map(c => c.subject))].sort();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">How to Setup Checkers</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Assign checker and rechecker teachers for each subject and class level. This data determines who receives papers for checking in the Paper Tracking tab.</p>
          <p className="font-medium text-slate-700">You can either:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Add entries one by one using the form below</li>
            <li>Import from Excel file with columns: <strong>Subject, Class, Checker, Rechecker</strong></li>
          </ul>
          <div className="pt-2">
            <Button variant="outline" size="sm" onClick={handleDownloadSample} data-testid="button-download-sample">
              <Download className="w-4 h-4 mr-2" /> Download Sample Excel
            </Button>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Add Checker Assignment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
              <div>
                <Label className="text-xs">Subject</Label>
                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. English" data-testid="input-checker-subject" />
              </div>
              <div>
                <Label className="text-xs">Class (number)</Label>
                <Input type="number" value={classLevel} onChange={e => setClassLevel(e.target.value)} placeholder="e.g. 1" data-testid="input-checker-class" />
              </div>
              <div>
                <Label className="text-xs">Checker Name</Label>
                <Input value={checkerName} onChange={e => setCheckerName(e.target.value)} placeholder="Teacher name" data-testid="input-checker-name" />
              </div>
              <div>
                <Label className="text-xs">Rechecker Name</Label>
                <Input value={recheckerName} onChange={e => setRecheckerName(e.target.value)} placeholder="Teacher name" data-testid="input-rechecker-name" />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAdd} disabled={createChecker.isPending} data-testid="button-add-checker">
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
            </div>
            <div className="flex gap-3 items-center flex-wrap">
              <label className="cursor-pointer">
                <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileUpload} data-testid="input-upload-checkers" />
                <span className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm hover:bg-slate-50 transition-colors">
                  <Upload className="w-4 h-4" /> Import Excel
                </span>
              </label>
              {bulkImport.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            </div>
          </CardContent>
        </Card>
      )}

      {subjects.length > 0 ? (
        subjects.map(subj => {
          const subjectCheckers = checkers.filter(c => c.subject === subj).sort((a, b) => a.classLevel - b.classLevel);
          return (
            <Card key={subj}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{subj}</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-3 py-1.5 text-left border text-xs">Class</th>
                      <th className="px-3 py-1.5 text-left border text-xs">Checker</th>
                      <th className="px-3 py-1.5 text-left border text-xs">Rechecker</th>
                      {isAdmin && <th className="px-3 py-1.5 text-center border w-12"></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {subjectCheckers.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 border text-xs font-medium">Class {c.classLevel}</td>
                        <td className="px-3 py-1.5 border text-xs">{c.checkerName}</td>
                        <td className="px-3 py-1.5 border text-xs">{c.recheckerName}</td>
                        {isAdmin && (
                          <td className="px-3 py-1.5 border text-center">
                            <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700 h-6 w-6 p-0" onClick={() => deleteChecker.mutate(c.id)} data-testid={`button-delete-checker-${c.id}`}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          );
        })
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          <FileCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No checkers configured. Add them above or import from Excel.</p>
        </div>
      )}
    </div>
  );
}
