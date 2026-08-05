import { useAllocations } from "@/hooks/use-allocations";
import { useRooms } from "@/hooks/use-rooms";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Button } from "@/components/ui/button";
import { Printer, FileText, ClipboardList, Package, FileCheck } from "lucide-react";
import { useState } from "react";
import type { Room, AllocationWithDetails } from "@shared/schema";
import spsLogo from "@assets/sps_logo_1771071339201.jpeg";

type ReportView = "strength" | "attendance" | "enveloping" | "paper_receiving";

export default function Reports() {
  const { data: allocations = [], isLoading: loadingAlloc } = useAllocations();
  const { data: rooms = [], isLoading: loadingRooms } = useRooms();
  const [activeReport, setActiveReport] = useState<ReportView>("strength");
  const [selectedRoomId, setSelectedRoomId] = useState<number | "all">("all");

  if (loadingAlloc || loadingRooms) return <LoadingScreen />;

  const roomsWithAllocations = rooms
    .filter(r => allocations.some(a => a.roomId === r.id))
    .map(room => ({
      ...room,
      allocs: allocations.filter(a => a.roomId === room.id),
    }));

  return (
    <div className="max-w-none mx-auto print-container p-6">
      <div className="no-print mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-3xl font-display font-bold" data-testid="text-reports-title">Reports</h1>
          <p className="text-muted-foreground mt-1">View hall-wise strength and attendance sheets</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button
            variant={activeReport === "strength" ? "default" : "outline"}
            onClick={() => setActiveReport("strength")}
            data-testid="button-strength-report"
          >
            <FileText className="w-4 h-4 mr-2" /> Strength Report
          </Button>
          <Button
            variant={activeReport === "attendance" ? "default" : "outline"}
            onClick={() => setActiveReport("attendance")}
            data-testid="button-attendance-report"
          >
            <ClipboardList className="w-4 h-4 mr-2" /> Attendance Sheet
          </Button>
          <Button
            variant={activeReport === "enveloping" ? "default" : "outline"}
            onClick={() => setActiveReport("enveloping")}
            data-testid="button-enveloping-report"
          >
            <Package className="w-4 h-4 mr-2" /> Enveloping Details
          </Button>
          <Button
            variant={activeReport === "paper_receiving" ? "default" : "outline"}
            onClick={() => setActiveReport("paper_receiving")}
            data-testid="button-paper-receiving-report"
          >
            <FileCheck className="w-4 h-4 mr-2" /> Paper Receiving
          </Button>
          <Button className="bg-slate-900" onClick={() => window.print()} data-testid="button-print-report">
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      {activeReport === "attendance" && (
        <div className="no-print mb-6">
          <label className="text-sm font-medium text-slate-600 mr-3">Select Hall:</label>
          <select
            className="border rounded-lg px-4 py-2 text-sm bg-white"
            value={selectedRoomId}
            onChange={e => setSelectedRoomId(e.target.value === "all" ? "all" : Number(e.target.value))}
            data-testid="select-hall-attendance"
          >
            <option value="all">All Halls</option>
            {roomsWithAllocations.map(r => (
              <option key={r.id} value={r.id}>{r.name} ({r.block})</option>
            ))}
          </select>
        </div>
      )}

      {activeReport === "strength" ? (
        <StrengthReport rooms={roomsWithAllocations} />
      ) : activeReport === "attendance" ? (
        <AttendanceSheets
          rooms={selectedRoomId === "all"
            ? roomsWithAllocations
            : roomsWithAllocations.filter(r => r.id === selectedRoomId)
          }
        />
      ) : activeReport === "enveloping" ? (
        <EnvelopingDetails rooms={roomsWithAllocations} />
      ) : (
        <PaperReceivingPerforma rooms={roomsWithAllocations} />
      )}
    </div>
  );
}

function getClassSectionKeys(allocs: AllocationWithDetails[]) {
  const keySet = new Set<string>();
  allocs.forEach(a => {
    const sec = a.student.section ? a.student.section.trim() : '';
    keySet.add(sec ? `${a.student.classLevel}|${sec}` : `${a.student.classLevel}|`);
  });
  return [...keySet].sort((a, b) => {
    const [clsA, secA] = a.split('|');
    const [clsB, secB] = b.split('|');
    if (Number(clsA) !== Number(clsB)) return Number(clsA) - Number(clsB);
    return (secA || '').localeCompare(secB || '');
  });
}

function classSectionLabel(key: string) {
  const [cls, sec] = key.split('|');
  return sec ? `${cls}(${sec})` : `Class ${cls}`;
}

function countByKey(allocs: AllocationWithDetails[], key: string) {
  const [cls, sec] = key.split('|');
  return allocs.filter(a => {
    if (a.student.classLevel !== Number(cls)) return false;
    const aSec = a.student.section ? a.student.section.trim() : '';
    return sec ? aSec === sec : aSec === '';
  }).length;
}

function StrengthReport({ rooms }: { rooms: Array<Room & { allocs: AllocationWithDetails[] }> }) {
  const allAllocs = rooms.flatMap(r => r.allocs);
  const allKeys = getClassSectionKeys(allAllocs);

  if (rooms.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No allocations found</p>
        <p className="text-sm">Generate a seating plan first to view reports.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center mb-6 print-only hidden print:block">
        <img src={spsLogo} alt="SPS Logo" className="h-14 w-auto object-contain mx-auto mb-2" />
        <h2 className="text-lg font-bold">Hall Wise Student Strength Report</h2>
        <p className="text-sm text-muted-foreground">Examination Seating Arrangement</p>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full text-sm" data-testid="table-strength-report">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Hall Name</th>
              <th className="px-3 py-3 text-left font-semibold">Wing</th>
              <th className="px-2 py-3 text-center font-semibold">Cap.</th>
              {allKeys.map(key => (
                <th key={key} className="px-2 py-3 text-center font-semibold whitespace-nowrap text-xs">{classSectionLabel(key)}</th>
              ))}
              <th className="px-3 py-3 text-center font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room, idx) => (
              <tr key={room.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"} data-testid={`row-strength-${room.id}`}>
                <td className="px-3 py-3 font-medium whitespace-nowrap">{room.name}</td>
                <td className="px-3 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${room.block === 'Boys' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                    {room.block}
                  </span>
                </td>
                <td className="px-2 py-3 text-center">{room.capacity}</td>
                {allKeys.map(key => {
                  const count = countByKey(room.allocs, key);
                  return (
                    <td key={key} className="px-2 py-3 text-center">
                      {count || <span className="text-slate-300">-</span>}
                    </td>
                  );
                })}
                <td className="px-3 py-3 text-center font-bold">{room.allocs.length}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
              <td className="px-3 py-3" colSpan={2}>Grand Total</td>
              <td className="px-2 py-3 text-center">
                {rooms.reduce((sum, r) => sum + r.capacity, 0)}
              </td>
              {allKeys.map(key => (
                <td key={key} className="px-2 py-3 text-center">
                  {countByKey(allAllocs, key)}
                </td>
              ))}
              <td className="px-3 py-3 text-center">
                {rooms.reduce((sum, r) => sum + r.allocs.length, 0)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {["Boys", "Girls"].map(block => {
        const blockRooms = rooms.filter(r => r.block === block);
        if (blockRooms.length === 0) return null;
        const blockAllocs = blockRooms.flatMap(r => r.allocs);
        const blockKeys = getClassSectionKeys(blockAllocs);

        return (
          <div key={block} className="bg-white rounded-2xl border shadow-sm overflow-hidden overflow-x-auto page-break">
            <div className="px-4 py-3 border-b bg-slate-50">
              <h3 className="font-bold text-lg" data-testid={`text-block-title-${block}`}>
                {block} Wing Summary
              </h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className={block === "Boys" ? "bg-blue-900 text-white" : "bg-pink-900 text-white"}>
                  <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Hall Name</th>
                  <th className="px-2 py-3 text-center font-semibold">Cap.</th>
                  {blockKeys.map(key => (
                    <th key={key} className="px-2 py-3 text-center font-semibold whitespace-nowrap text-xs">{classSectionLabel(key)}</th>
                  ))}
                  <th className="px-3 py-3 text-center font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {blockRooms.map((room, idx) => (
                  <tr key={room.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">{room.name}</td>
                    <td className="px-2 py-3 text-center">{room.capacity}</td>
                    {blockKeys.map(key => {
                      const count = countByKey(room.allocs, key);
                      return (
                        <td key={key} className="px-2 py-3 text-center">
                          {count || <span className="text-slate-300">-</span>}
                        </td>
                      );
                    })}
                    <td className="px-3 py-3 text-center font-bold">{room.allocs.length}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
                  <td className="px-3 py-3">Total</td>
                  <td className="px-2 py-3 text-center">
                    {blockRooms.reduce((sum, r) => sum + r.capacity, 0)}
                  </td>
                  {blockKeys.map(key => (
                    <td key={key} className="px-2 py-3 text-center">
                      {countByKey(blockAllocs, key)}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-center">
                    {blockRooms.reduce((sum, r) => sum + r.allocs.length, 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        );
      })}
    </div>
  );
}

function EnvelopingDetails({ rooms }: { rooms: Array<Room & { allocs: AllocationWithDetails[] }> }) {
  if (rooms.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No allocations found</p>
        <p className="text-sm">Generate a seating plan first to view enveloping details.</p>
      </div>
    );
  }

  const minRows = 5;

  return (
    <div className="enveloping-container">
      <style>{`
        @media print {
          .enveloping-container .enveloping-card {
            break-inside: avoid;
            page-break-inside: avoid;
            max-height: 32vh;
          }
          .enveloping-container .enveloping-grid {
            gap: 4px !important;
          }
        }
      `}</style>
      <div className="enveloping-grid grid grid-cols-1 gap-3 print:gap-1">
      {rooms.map(room => {
        const classSectionCounts: Record<string, number> = {};
        room.allocs.forEach(a => {
          const sec = a.student.section ? a.student.section.trim() : '';
          const key = sec ? `${a.student.classLevel}|${sec}` : `${a.student.classLevel}|`;
          classSectionCounts[key] = (classSectionCounts[key] || 0) + 1;
        });
        const classSectionKeys = Object.keys(classSectionCounts).sort((a, b) => {
          const [clsA, secA] = a.split('|');
          const [clsB, secB] = b.split('|');
          if (Number(clsA) !== Number(clsB)) return Number(clsA) - Number(clsB);
          return (secA || '').localeCompare(secB || '');
        });
        const classesLabel = classSectionKeys.map(k => {
          const [cls, sec] = k.split('|');
          return sec ? `${cls}(${sec})` : `Class ${cls}`;
        }).join(', ');
        const blockLabel = room.block === 'Girls' ? 'Girls Block' : 'Boys Block';
        const extraBlankRows = Math.max(0, minRows - classSectionKeys.length);

        return (
          <div key={room.id} className="enveloping-card" data-testid={`enveloping-${room.id}`}>
            <div className="bg-white border-2 border-slate-900 overflow-hidden" style={{ maxWidth: '100%', margin: '0 auto' }}>
              <div className="text-center px-3 pt-1.5 pb-0.5">
                <img src={spsLogo} alt="SPS Logo" className="h-8 w-auto object-contain print:h-7 mx-auto" />
              </div>
              <div className="px-3 pb-1">
                <h3 className="text-[11px] font-bold text-center uppercase leading-tight">Envelop Contains Question Papers of Final Term Examination</h3>
                <div className="flex justify-between items-center mt-1">
                  <p className="text-[11px] font-semibold">HALL / CLASS: <span className="font-normal border-b border-slate-400 inline-block min-w-[120px] px-1">{room.name} ({blockLabel}) — {classesLabel}</span></p>
                </div>
                <p className="text-[10px] font-bold mt-0.5 text-red-700">NOT TO BE OPENED 15 MINUTES BEFORE TIME</p>
              </div>

              <div className="px-3 pb-1">
                <table className="w-full text-[10px] border-collapse" data-testid={`enveloping-table-${room.id}`}>
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400 w-8">SR #</th>
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400">DATE</th>
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400">CLASSES</th>
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400">OBJECTIVE</th>
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400">SUBJECTIVE</th>
                      <th className="px-1 py-0.5 text-center font-bold border border-slate-400">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classSectionKeys.map((key, idx) => {
                      const [cls, sec] = key.split('|');
                      const label = sec ? `Class ${cls} (${sec})` : `Class ${cls}`;
                      return (
                        <tr key={key}>
                          <td className="px-1 py-0.5 text-center border border-slate-400 font-mono">{idx + 1}</td>
                          <td className="px-1 py-0.5 border border-slate-400"></td>
                          <td className="px-1 py-0.5 border border-slate-400 text-center font-medium">{label}</td>
                          <td className="px-1 py-0.5 border border-slate-400"></td>
                          <td className="px-1 py-0.5 border border-slate-400"></td>
                          <td className="px-1 py-0.5 border border-slate-400 text-center font-semibold">{classSectionCounts[key]}</td>
                        </tr>
                      );
                    })}
                    {Array.from({ length: extraBlankRows }).map((_, idx) => (
                      <tr key={`blank-${idx}`}>
                        <td className="px-1 py-0.5 text-center border border-slate-400 font-mono">{classSectionKeys.length + idx + 1}</td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold">
                      <td className="px-1 py-0.5 border border-slate-400" colSpan={5} style={{ textAlign: 'right' }}>GRAND TOTAL</td>
                      <td className="px-1 py-0.5 border border-slate-400 text-center">{room.allocs.length}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="px-3 pb-2 space-y-0.5 text-[10px] leading-tight">
                <div className="flex justify-between">
                  <p>1. Envelope receiving time:__________ am.</p>
                  <p>Sign Receiver:____________</p>
                </div>
                <p>2. Opening Time: __________ am</p>
                <div className="flex gap-4">
                  <p>3. Q. papers received ________</p>
                  <p>Utilized________</p>
                  <p>Unutilized________</p>
                </div>
                <div className="flex justify-between">
                  <p>4. Invigilator (Name) ________________</p>
                  <p>Sign:____________</p>
                </div>
                <div className="flex gap-4">
                  <p>5. I/C Exam ____________</p>
                  <p>Date:____________</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

function AttendanceSheets({ rooms }: { rooms: Array<Room & { allocs: AllocationWithDetails[] }> }) {
  if (rooms.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No allocations found</p>
        <p className="text-sm">Generate a seating plan first to view attendance sheets.</p>
      </div>
    );
  }

  return (
    <div>
      <style>{`
        @media print {
          .attendance-page {
            page-break-after: always;
            page-break-inside: avoid;
          }
          .attendance-page:last-child {
            page-break-after: auto;
          }
          @page {
            size: A4 portrait;
            margin: 0.5cm;
          }
        }
      `}</style>
      {rooms.map(room => {
        const sortedAllocs = [...room.allocs].sort((a, b) => {
          if (a.student.classLevel !== b.student.classLevel) return a.student.classLevel - b.student.classLevel;
          return a.student.name.localeCompare(b.student.name);
        });

        const classSectionCounts: Record<string, number> = {};
        sortedAllocs.forEach(a => {
          const sec = a.student.section ? a.student.section.trim() : '';
          const key = sec ? `${a.student.classLevel}|${sec}` : `${a.student.classLevel}|`;
          classSectionCounts[key] = (classSectionCounts[key] || 0) + 1;
        });
        const classSectionKeys = Object.keys(classSectionCounts).sort((a, b) => {
          const [clsA, secA] = a.split('|');
          const [clsB, secB] = b.split('|');
          if (Number(clsA) !== Number(clsB)) return Number(clsA) - Number(clsB);
          return (secA || '').localeCompare(secB || '');
        });

        const blockLabel = room.block === 'Girls' ? 'Girls Block' : 'Boys Block';

        return (
          <div key={room.id} className="attendance-page mb-8" data-testid={`attendance-sheet-${room.id}`}>
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
              <div className="text-center px-4 py-1 border-b border-slate-200">
                <img src={spsLogo} alt="SPS Logo" className="h-10 w-auto object-contain print:h-8 mx-auto" />
              </div>
              <div className="px-4 py-1.5 border-b-2 border-slate-900 flex justify-between items-center">
                <div>
                  <h2 className="text-base font-bold font-display print:text-sm">{room.name} — {blockLabel}</h2>
                  <p className="text-[10px] text-muted-foreground">Capacity: {room.capacity} | Total Students: {sortedAllocs.length}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold print:text-xs">Attendance Sheet</p>
                  <p className="text-[10px] text-muted-foreground">Date: _______________</p>
                </div>
              </div>

              <div className="p-1.5" data-testid={`table-attendance-${room.id}`}>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-1 py-0.5 text-center font-semibold border border-slate-300 w-7">Sr.</th>
                      <th className="px-1 py-0.5 text-left font-semibold border border-slate-300">Student Name</th>
                      <th className="px-1 py-0.5 text-center font-semibold border border-slate-300 w-16">Class (Sec)</th>
                      <th className="px-1 py-0.5 text-center font-semibold border border-slate-300 w-12">Roll No</th>
                      <th className="px-1 py-0.5 text-center font-semibold border border-slate-300 w-16">Signature</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAllocs.map((alloc, idx) => (
                      <tr key={alloc.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-1 py-[2px] text-center border border-slate-300 font-mono">{idx + 1}</td>
                        <td className="px-1 py-[2px] border border-slate-300 font-medium">{alloc.student.name}</td>
                        <td className="px-1 py-[2px] text-center border border-slate-300">{alloc.student.classLevel}{alloc.student.section ? ` (${alloc.student.section})` : ''}</td>
                        <td className="px-1 py-[2px] text-center border border-slate-300 font-mono text-[9px]">{alloc.student.rollNumber}</td>
                        <td className="px-1 py-[2px] border border-slate-300"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-3 py-1 border-t-2 border-slate-900">
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-2 py-0.5 text-center font-semibold border border-slate-300">Class (Section)</th>
                      <th className="px-2 py-0.5 text-center font-semibold border border-slate-300">Count</th>
                      <th className="px-2 py-1 text-center font-semibold border border-slate-300">Present</th>
                      <th className="px-2 py-1 text-center font-semibold border border-slate-300">Absent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classSectionKeys.map(key => {
                      const [cls, sec] = key.split('|');
                      const label = sec ? `Class ${cls} (${sec})` : `Class ${cls}`;
                      return (
                        <tr key={key}>
                          <td className="px-2 py-0.5 text-center border border-slate-300 font-medium">{label}</td>
                          <td className="px-2 py-0.5 text-center border border-slate-300">{classSectionCounts[key]}</td>
                          <td className="px-2 py-0.5 text-center border border-slate-300"></td>
                          <td className="px-2 py-0.5 text-center border border-slate-300"></td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold">
                      <td className="px-2 py-0.5 text-center border border-slate-300">Total</td>
                      <td className="px-2 py-0.5 text-center border border-slate-300">{sortedAllocs.length}</td>
                      <td className="px-2 py-0.5 text-center border border-slate-300"></td>
                      <td className="px-2 py-0.5 text-center border border-slate-300"></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-2 border-t flex justify-between print:px-2 print:py-1">
                <p className="text-xs text-muted-foreground">Invigilator: ______________________</p>
                <p className="text-xs text-muted-foreground">Signature: ______________________</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PaperReceivingPerforma({ rooms }: { rooms: Array<Room & { allocs: AllocationWithDetails[] }> }) {
  if (rooms.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <FileCheck className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No allocations found</p>
        <p className="text-sm">Generate a seating plan first to view paper receiving performa.</p>
      </div>
    );
  }

  const blocks = ["Girls", "Boys"] as const;

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          .paper-receiving-block {
            page-break-after: always;
          }
          .paper-receiving-block:last-child {
            page-break-after: auto;
          }
        }
      `}</style>
      {blocks.map(block => {
        const blockRooms = rooms.filter(r => r.block === block);
        if (blockRooms.length === 0) return null;

        const blockLabel = block === 'Girls' ? 'Girls Block' : 'Boys Block';
        const blockAllocs = blockRooms.flatMap(r => r.allocs);
        const allBlockKeys = getClassSectionKeys(blockAllocs);

        return (
          <div key={block} className="paper-receiving-block" data-testid={`paper-receiving-${block}`}>
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
              <div className="text-center px-2 pt-2 pb-0.5">
                <img src={spsLogo} alt="SPS Logo" className="h-10 w-auto object-contain print:h-8 mx-auto" />
                <h2 className="text-[11px] font-bold uppercase leading-tight">Paper Receiving Performa</h2>
                <p className="text-[9px] text-muted-foreground leading-tight">Examination — {blockLabel}</p>
                <p className="text-[9px] mt-0.5 leading-tight">Date: _______________&nbsp;&nbsp;&nbsp;Subject: _______________</p>
              </div>

              <div className="px-1.5 py-1">
                <table className="w-full border-collapse" style={{ fontSize: '8px' }} data-testid={`paper-receiving-table-${block}`}>
                  <thead>
                    <tr className={block === "Boys" ? "bg-blue-900 text-white" : "bg-pink-900 text-white"}>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-400" style={{ width: '18px' }}>Sr</th>
                      <th className="px-1 py-1 text-left font-semibold border border-slate-400" style={{ minWidth: '50px' }}>Hall</th>
                      {allBlockKeys.map(key => (
                        <th key={key} className="px-0.5 py-1 text-center font-semibold border border-slate-400 whitespace-nowrap" style={{ fontSize: '7px' }}>
                          {classSectionLabel(key)}
                        </th>
                      ))}
                      <th className="px-1 py-1 text-center font-bold border border-slate-400">Total</th>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-400">Recd</th>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-400">Short</th>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-400" style={{ minWidth: '45px' }}>Inv. Sign</th>
                      <th className="px-1 py-1 text-center font-semibold border border-slate-400" style={{ minWidth: '45px' }}>Recv. Sign</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blockRooms.map((room, idx) => (
                      <tr key={room.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-1 py-0.5 text-center border border-slate-400 font-mono">{idx + 1}</td>
                        <td className="px-1 py-0.5 border border-slate-400 font-medium whitespace-nowrap">{room.name}</td>
                        {allBlockKeys.map(key => {
                          const count = countByKey(room.allocs, key);
                          return (
                            <td key={key} className="px-0.5 py-0.5 text-center border border-slate-400">
                              {count || <span className="text-slate-300">-</span>}
                            </td>
                          );
                        })}
                        <td className="px-1 py-0.5 text-center border border-slate-400 font-bold">{room.allocs.length}</td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                        <td className="px-1 py-0.5 border border-slate-400"></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold">
                      <td className="px-1 py-0.5 border border-slate-400" colSpan={2} style={{ textAlign: 'right' }}>Total</td>
                      {allBlockKeys.map(key => (
                        <td key={key} className="px-0.5 py-0.5 text-center border border-slate-400">
                          {countByKey(blockAllocs, key)}
                        </td>
                      ))}
                      <td className="px-1 py-0.5 text-center border border-slate-400">{blockRooms.reduce((sum, r) => sum + r.allocs.length, 0)}</td>
                      <td className="px-1 py-0.5 border border-slate-400"></td>
                      <td className="px-1 py-0.5 border border-slate-400"></td>
                      <td className="px-1 py-0.5 border border-slate-400" colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="px-3 pb-1.5 space-y-0.5" style={{ fontSize: '9px' }}>
                <div className="flex justify-between border-t pt-1">
                  <p>Block Incharge: ______________________</p>
                  <p>Sign: ______________________</p>
                </div>
                <div className="flex justify-between">
                  <p>Total Papers Received: __________</p>
                  <p>Total Short: __________</p>
                  <p>Time: __________</p>
                </div>
                <div className="flex justify-between">
                  <p>I/C Examination: ______________________</p>
                  <p>Date: ______________________</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
