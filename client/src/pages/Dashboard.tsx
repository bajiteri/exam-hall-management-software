import { useStudents } from "@/hooks/use-students";
import { useRooms } from "@/hooks/use-rooms";
import { useAllocations } from "@/hooks/use-allocations";
import { useQuery } from "@tanstack/react-query";
import { StatsCard } from "@/components/StatsCard";
import { Users, DoorOpen, Armchair, AlertCircle, CalendarCheck, Clock } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { motion } from "framer-motion";
import type { DutyAssignmentWithDetails, ExamDay } from "@shared/schema";

export default function Dashboard() {
  const { data: students = [], isLoading: loadingStudents } = useStudents();
  const { data: rooms = [], isLoading: loadingRooms } = useRooms();
  const { data: allocations = [], isLoading: loadingAllocations } = useAllocations();
  const { data: duties = [] } = useQuery<DutyAssignmentWithDetails[]>({
    queryKey: ["/api/duties"],
  });
  const { data: examDays = [] } = useQuery<ExamDay[]>({
    queryKey: ["/api/exam-days"],
  });

  if (loadingStudents || loadingRooms || loadingAllocations) {
    return (
      <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  const totalCapacity = rooms.reduce((acc, room) => acc + room.capacity, 0);
  const utilization = totalCapacity > 0 ? Math.round((allocations.length / totalCapacity) * 100) : 0;
  
  const classData = students.reduce((acc, student) => {
    const key = `Class ${student.classLevel}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const pieData = Object.entries(classData).map(([name, value]) => ({ name, value }));
  const COLORS = ['#6366f1', '#ec4899', '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981'];

  const todayStr = new Date().toISOString().split("T")[0];
  const todayDay = examDays.find(d => d.date === todayStr);
  const todayDuties = todayDay
    ? duties.filter(d => d.examDay?.id === todayDay.id).sort((a, b) => {
        const blockA = a.room?.block || "";
        const blockB = b.room?.block || "";
        if (blockA !== blockB) return blockA.localeCompare(blockB);
        return (a.room?.name || "").localeCompare(b.room?.name || "");
      })
    : [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-7xl mx-auto space-y-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of examination logistics</p>
        </div>
        <div className="px-4 py-2 bg-white rounded-full border border-border shadow-sm text-sm font-medium flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${utilization > 100 ? 'bg-red-500' : 'bg-green-500'}`} />
          Capacity Utilization: {utilization}%
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard 
          title="Total Students" 
          value={students.length} 
          icon={Users} 
          color="text-blue-600 bg-blue-50"
        />
        <StatsCard 
          title="Total Rooms" 
          value={rooms.length} 
          icon={DoorOpen} 
          color="text-purple-600 bg-purple-50"
        />
        <StatsCard 
          title="Total Capacity" 
          value={totalCapacity} 
          icon={Armchair} 
          color="text-emerald-600 bg-emerald-50"
        />
        <StatsCard 
          title="Allocations Made" 
          value={allocations.length} 
          icon={AlertCircle}
          trend={allocations.length < students.length ? `${students.length - allocations.length} pending` : "All set!"}
          color="text-amber-600 bg-amber-50"
        />
      </div>

      {todayDuties.length > 0 && (
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden" data-testid="today-duty-schedule">
          <div className="px-6 py-4 border-b bg-gradient-to-r from-primary/5 to-transparent flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Today's Duty Schedule</h3>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
                {todayDay?.label ? ` — ${todayDay.label}` : ""}
              </p>
            </div>
            <div className="ml-auto px-3 py-1 bg-primary/10 rounded-full text-xs font-semibold text-primary">
              {todayDuties.length} duties
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="today-duties-table">
              <thead>
                <tr className="bg-slate-50 text-slate-600">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider border-b">#</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider border-b">Teacher</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider border-b">Room</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider border-b">Block/Wing</th>
                </tr>
              </thead>
              <tbody>
                {todayDuties.map((duty, idx) => (
                  <tr
                    key={duty.id}
                    className={`${idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"} hover:bg-blue-50/50 transition-colors`}
                    data-testid={`duty-row-${duty.id}`}
                  >
                    <td className="px-4 py-2.5 border-b text-muted-foreground text-xs">{idx + 1}</td>
                    <td className="px-4 py-2.5 border-b font-medium">{duty.teacher?.name || "—"}</td>
                    <td className="px-4 py-2.5 border-b">{duty.room?.name || "—"}</td>
                    <td className="px-4 py-2.5 border-b">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        duty.room?.block?.toLowerCase().includes("girl")
                          ? "bg-pink-100 text-pink-700"
                          : "bg-blue-100 text-blue-700"
                      }`}>
                        {duty.room?.block || "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {todayDuties.length === 0 && todayDay && (
        <div className="bg-white rounded-2xl border border-border shadow-sm p-6 text-center" data-testid="today-no-duties">
          <CalendarCheck className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
          <p className="font-medium text-slate-700">No duties assigned for today</p>
          <p className="text-xs text-muted-foreground mt-1">
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-border shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Students by Class</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-4 justify-center mt-4">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-sm text-slate-600">{entry.name} ({entry.value})</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-border shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Room Capacities</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rooms.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="capacity" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-4">
            Showing top 10 rooms by capacity
          </p>
        </div>
      </div>
    </motion.div>
  );
}
