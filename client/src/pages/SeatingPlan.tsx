import { useAllocations, useGenerateAllocations, useClearAllocations, useSwapAllocation } from "@/hooks/use-allocations";
import { useRooms } from "@/hooks/use-rooms";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { RefreshCw, Trash2, Printer, Move } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function SeatingPlan() {
  const { data: allocations = [], isLoading: loadingAlloc } = useAllocations();
  const { data: rooms = [], isLoading: loadingRooms } = useRooms();
  const generate = useGenerateAllocations();
  const clear = useClearAllocations();
  const swap = useSwapAllocation();
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  const [selectedSeat, setSelectedSeat] = useState<{ allocationId: number, studentName: string } | null>(null);
  const [showMoveHint, setShowMoveHint] = useState(false);

  const handleGenerate = () => {
    generate.mutate({ resetExisting: true }, {
      onSuccess: (data) => toast({ title: "Plan Generated", description: data.message }),
    });
  };

  const handleSwap = (targetRoomId: number, targetRow: number, targetSeat: number) => {
    if (!selectedSeat) return;
    swap.mutate({
      allocationId: selectedSeat.allocationId,
      targetRoomId,
      targetRow,
      targetSeat
    }, {
      onSuccess: () => {
        toast({ title: "Moved", description: `${selectedSeat.studentName} has been moved.` });
        setSelectedSeat(null);
      }
    });
  };

  const roomAllocations = rooms.map(room => ({
    ...room,
    allocations: allocations.filter(a => a.roomId === room.id)
  }));

  const getClassColor = (classLevel: number, isLocked: boolean) => {
    if (isLocked) return "bg-slate-900 text-white border-slate-900";
    const colors = ["bg-red-100 text-red-700", "bg-orange-100 text-orange-700", "bg-amber-100 text-amber-700", "bg-emerald-100 text-emerald-700", "bg-cyan-100 text-cyan-700", "bg-blue-100 text-blue-700", "bg-indigo-100 text-indigo-700", "bg-violet-100 text-violet-700", "bg-fuchsia-100 text-fuchsia-700"];
    return colors[classLevel % colors.length] || "bg-slate-100 text-slate-700";
  };

  if (loadingAlloc || loadingRooms) return <LoadingScreen />;

  return (
    <div className="max-w-none mx-auto print-container pb-20 p-6">
      <div className="no-print mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-3xl font-display font-bold">Seating Plan</h1>
          <p className="text-muted-foreground mt-1">{allocations.length} students allocated. Click a student to move them.</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <Button variant="outline" onClick={() => clear.mutate(undefined)} disabled={allocations.length === 0}><Trash2 className="w-4 h-4 mr-2" /> Clear</Button>
          )}
          {isAdmin && (
            <Button onClick={handleGenerate} disabled={generate.isPending}><RefreshCw className={`w-4 h-4 mr-2 ${generate.isPending ? 'animate-spin' : ''}`} /> Generate</Button>
          )}
          <Button className="bg-slate-900" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Print</Button>
        </div>
      </div>

      <div className="space-y-12">
        {roomAllocations.map((room) => (
          <div key={room.id} className="page-break relative">
            <div className="mb-6 flex justify-between items-end border-b-2 border-slate-900 pb-2">
              <div>
                <h2 className="text-2xl font-bold font-display">{room.name} ({room.block})</h2>
              </div>
            </div>

            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${room.seatsPerRow}, minmax(0, 1fr))` }}>
              {Array.from({ length: room.rows * room.seatsPerRow }).map((_, idx) => {
                const row = Math.floor(idx / room.seatsPerRow) + 1;
                const seat = (idx % room.seatsPerRow) + 1;
                const allocation = room.allocations.find(a => a.row === row && a.seat === seat);

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (!isAdmin) return;
                      if (selectedSeat) {
                        handleSwap(room.id, row, seat);
                      } else if (allocation) {
                        setSelectedSeat({ allocationId: allocation.id, studentName: allocation.student.name });
                        setShowMoveHint(true);
                        setTimeout(() => setShowMoveHint(false), 2000);
                      }
                    }}
                    className={`
                      relative p-3 rounded-lg border text-center flex flex-col items-center justify-center min-h-[100px] ${isAdmin ? 'cursor-pointer' : 'cursor-default'} transition-all
                      ${selectedSeat?.allocationId === allocation?.id ? "ring-2 ring-primary scale-95" : ""}
                      ${selectedSeat && !allocation ? "hover:bg-primary/10 border-dashed border-primary" : ""}
                      ${allocation ? getClassColor(allocation.student.classLevel, !!allocation.isLocked) : "bg-slate-50 border-slate-100 text-slate-300"}
                    `}
                  >
                    <div className="absolute top-1 right-2 text-[10px] font-mono opacity-50">R{row}:S{seat}</div>
                    {allocation ? (
                      <>
                        <div className="min-w-[28px] h-6 px-1 rounded-full bg-white/50 flex items-center justify-center text-[10px] font-bold mb-1 shadow-sm text-slate-900">{allocation.student.classLevel}{allocation.student.section ? `-${allocation.student.section}` : ''}</div>
                        <p className="text-xs font-bold leading-tight line-clamp-2">{allocation.student.name}</p>
                        <p className="text-[10px] opacity-80 font-mono mt-1">{allocation.student.rollNumber}</p>
                        {allocation.isLocked && <div className="absolute top-1 left-2"><Move className="w-3 h-3" /></div>}
                      </>
                    ) : (
                      <span className="text-xs font-medium">Empty</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selectedSeat && (
        <div className="no-print fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-4 z-50">
          <span>Moving <strong>{selectedSeat.studentName}</strong> - Click any seat</span>
          <Button size="sm" variant="secondary" onClick={() => setSelectedSeat(null)}>Cancel</Button>
        </div>
      )}
    </div>
  );
}
