import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  Users, 
  DoorOpen, 
  Armchair, 
  GraduationCap,
  FileBarChart,
  UserCheck,
  ClipboardCheck,
  FileCheck,
  Shield,
  LogOut,
  Loader2,
  Settings
} from "lucide-react";

const allLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, feature: "dashboard" },
  { href: "/students", label: "Students", icon: Users, feature: "students" },
  { href: "/rooms", label: "Rooms", icon: DoorOpen, feature: "rooms" },
  { href: "/seating-plan", label: "Seating Plan", icon: Armchair, feature: "seating-plan" },
  { href: "/reports", label: "Reports", icon: FileBarChart, feature: "reports" },
  { href: "/teachers", label: "Teachers", icon: UserCheck, feature: "teachers" },
  { href: "/duties", label: "Duties", icon: ClipboardCheck, feature: "duties" },
  { href: "/paper-tracking", label: "Paper Tracking", icon: FileCheck, feature: "paper-tracking" },
];

export function Sidebar() {
  const [location] = useLocation();
  const { user, isAdmin, hasFeature, logout } = useAuth();

  const visibleLinks = allLinks.filter(link => hasFeature(link.feature));

  return (
    <div className="w-64 h-screen bg-white border-r border-border flex flex-col fixed left-0 top-0 no-print z-50">
      <div className="p-6 flex items-center gap-3 border-b border-border/50">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/25">
          <GraduationCap className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display font-bold text-lg leading-tight text-slate-900">ExamMS</h1>
          <p className="text-xs text-muted-foreground font-medium">Management Software</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {visibleLinks.map((link) => {
          const isActive = location === link.href;
          return (
            <Link key={link.href} href={link.href} className={`
              flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
              ${isActive 
                ? "bg-primary text-white shadow-md shadow-primary/25 font-semibold" 
                : "text-muted-foreground hover:bg-slate-50 hover:text-slate-900"
              }
            `} data-testid={`nav-${link.feature}`}>
              <link.icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400 group-hover:text-primary"}`} />
              {link.label}
            </Link>
          );
        })}

        {isAdmin && (
          <>
            <div className="border-t border-border/50 my-2" />
            <Link href="/admin" className={`
              flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
              ${location === "/admin"
                ? "bg-amber-600 text-white shadow-md shadow-amber-600/25 font-semibold"
                : "text-amber-700 hover:bg-amber-50 hover:text-amber-800"
              }
            `} data-testid="nav-admin">
              <Shield className={`w-5 h-5 ${location === "/admin" ? "text-white" : "text-amber-500 group-hover:text-amber-600"}`} />
              Admin Panel
            </Link>
          </>
        )}
      </nav>

      <div className="p-4 border-t border-border/50 space-y-3">
        {user && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {user.profilePicture ? (
                  <img src={user.profilePicture} alt="" className="w-7 h-7 rounded-lg object-cover" />
                ) : (
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${isAdmin ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                    {(user.displayName || user.username).charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-slate-700 leading-tight">{user.displayName || user.username}</p>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{user.role}</p>
                </div>
              </div>
              <button
                onClick={() => logout.mutate()}
                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                disabled={logout.isPending}
                data-testid="button-logout"
              >
                {logout.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              </button>
            </div>
            <Link href="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:bg-slate-50 hover:text-slate-700 transition-colors" data-testid="nav-profile">
              <Settings className="w-3.5 h-3.5" /> Profile Settings
            </Link>
          </div>
        )}
        <div className="bg-slate-50 rounded-xl p-3 border border-border/50">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-medium text-slate-500">System Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
}
