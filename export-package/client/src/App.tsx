import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Sidebar } from "@/components/Sidebar";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import Rooms from "@/pages/Rooms";
import SeatingPlan from "@/pages/SeatingPlan";
import Reports from "@/pages/Reports";
import TeachersPage from "@/pages/Teachers";
import DutiesPage from "@/pages/Duties";
import PaperTrackingPage from "@/pages/PaperTracking";
import Login from "@/pages/Login";
import AdminPanel from "@/pages/AdminPanel";
import Profile from "@/pages/Profile";

function ProtectedRoute({ feature, component: Component }: { feature: string; component: React.ComponentType }) {
  const { hasFeature } = useAuth();
  if (!hasFeature(feature)) {
    return <Redirect to="/" />;
  }
  return <Component />;
}

function Router() {
  const { user, isAdmin, hasFeature } = useAuth();

  const defaultPage = hasFeature("dashboard") ? "/" :
    hasFeature("seating-plan") ? "/seating-plan" :
    hasFeature("duties") ? "/duties" : "/";

  return (
    <Switch>
      <Route path="/">
        {hasFeature("dashboard") ? <Dashboard /> : <Redirect to={defaultPage} />}
      </Route>
      <Route path="/students">
        <ProtectedRoute feature="students" component={Students} />
      </Route>
      <Route path="/rooms">
        <ProtectedRoute feature="rooms" component={Rooms} />
      </Route>
      <Route path="/seating-plan">
        <ProtectedRoute feature="seating-plan" component={SeatingPlan} />
      </Route>
      <Route path="/reports">
        <ProtectedRoute feature="reports" component={Reports} />
      </Route>
      <Route path="/teachers">
        <ProtectedRoute feature="teachers" component={TeachersPage} />
      </Route>
      <Route path="/duties">
        <ProtectedRoute feature="duties" component={DutiesPage} />
      </Route>
      <Route path="/paper-tracking">
        <ProtectedRoute feature="paper-tracking" component={PaperTrackingPage} />
      </Route>
      <Route path="/profile" component={Profile} />
      {isAdmin && <Route path="/admin" component={AdminPanel} />}
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedApp() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 transition-all duration-300 print:ml-0 print:p-0 print:bg-white">
        <Router />
      </main>
    </div>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
