import { useState } from "react";
import { useRooms, useCreateRoom, useDeleteRoom } from "@/hooks/use-rooms";
import { InsertRoom } from "@shared/routes";
import { DoorOpen, Trash2, Plus, Grid3X3, Users, Settings2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { LoadingScreen } from "@/components/LoadingScreen";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Rooms() {
  const { data: rooms = [], isLoading } = useRooms();
  const createRoom = useCreateRoom();
  const deleteRoom = useDeleteRoom();
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  const [form, setForm] = useState<InsertRoom>({
    name: "",
    block: "Boys",
    rows: 5,
    seatsPerRow: 6,
    capacity: 30,
    maxStrength: null,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRoom.mutate(form, {
      onSuccess: () => {
        toast({ title: "Room Created", description: `${form.name} added successfully.` });
        setForm({ ...form, name: "", maxStrength: null });
      },
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
    });
  };

  const updateCapacity = (rows: number, seats: number) => {
    setForm(prev => ({ ...prev, rows, seatsPerRow: seats, capacity: rows * seats }));
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this room?")) {
      deleteRoom.mutate(id, {
        onSuccess: () => toast({ title: "Deleted", description: "Room removed." }),
      });
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Room Configuration</h1>
          <p className="text-muted-foreground mt-1">Manage exam halls and seating arrangements</p>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-3' : ''} gap-8`}>
        {isAdmin && (
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-border shadow-md p-6 sticky top-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Add New Room
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Room Name/Number</Label>
                <Input required placeholder="e.g. Room 101" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              </div>

              <div className="space-y-2">
                <Label>Block Wing</Label>
                <div className="grid grid-cols-2 gap-3">
                  {['Boys', 'Girls'].map(block => (
                    <button
                      key={block}
                      type="button"
                      onClick={() => setForm({...form, block})}
                      className={`py-2 rounded-xl text-sm font-semibold border transition-all ${form.block === block ? 'bg-slate-900 text-white border-slate-900 shadow-md' : 'bg-white text-slate-600 border-border hover:bg-slate-50'}`}
                    >
                      {block} Wing
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Rows</Label>
                  <Input type="number" min={1} value={form.rows} onChange={e => updateCapacity(Number(e.target.value), form.seatsPerRow)} />
                </div>
                <div className="space-y-2">
                  <Label>Seats/Row</Label>
                  <select
                    value={form.seatsPerRow}
                    onChange={e => updateCapacity(form.rows, Number(e.target.value))}
                    className="w-full px-4 py-2 rounded-xl border border-border bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all h-10"
                  >
                    <option value={5}>5 Seats</option>
                    <option value={6}>6 Seats</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t mt-4">
                <Label className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4" />
                  Max Enrollment Override
                </Label>
                <Input 
                  type="number" 
                  placeholder={`Default (${form.capacity <= 25 ? 23 : 28})`} 
                  value={form.maxStrength || ""} 
                  onChange={e => setForm({...form, maxStrength: e.target.value ? Number(e.target.value) : null})}
                />
                <p className="text-[10px] text-muted-foreground italic">Forces equal distribution by limiting seats</p>
              </div>

              <div className="pt-2">
                <div className="bg-slate-50 rounded-xl p-3 mb-4 border border-border/50 flex justify-between items-center">
                  <span className="text-sm text-muted-foreground font-medium">Total Capacity</span>
                  <span className="text-xl font-bold text-slate-900">{form.capacity}</span>
                </div>
                
                <button type="submit" disabled={createRoom.isPending} className="w-full py-3 bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:bg-primary/90 transition-all disabled:opacity-50">
                  {createRoom.isPending ? "Creating..." : "Create Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
        )}

        <div className={`${isAdmin ? 'lg:col-span-2' : ''} grid grid-cols-1 md:grid-cols-2 gap-4`}>
          {rooms.map((room) => (
            <motion.div key={room.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl border border-border p-5 hover:border-primary/30 hover:shadow-lg transition-all group">
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl group-hover:bg-primary/10 transition-colors">
                    <DoorOpen className="w-6 h-6 text-slate-400 group-hover:text-primary transition-colors" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{room.name}</h3>
                    <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-semibold rounded-md border ${room.block === 'Boys' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-pink-50 text-pink-700 border-pink-100'}`}>
                      {room.block} Wing
                    </span>
                  </div>
                </div>
                {isAdmin && (
                  <button onClick={() => handleDelete(room.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="mt-4 pt-4 border-t border-border/50 grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Grid3X3 className="w-4 h-4" />
                  <span>{room.rows} × {room.seatsPerRow} Grid</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span className="font-semibold text-slate-700">Limit: {room.maxStrength || (room.capacity <= 25 ? 23 : 28)}/{room.capacity}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
