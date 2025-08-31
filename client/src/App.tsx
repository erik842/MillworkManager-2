import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import Home from "@/pages/Home";
import Landing from "@/pages/Landing";
import PendingApproval from "@/pages/PendingApproval";
import TimeSheet from "@/pages/TimeSheet";
import Jobs from "@/pages/Jobs";
import Shop from "@/pages/Shop";
import Cutlists from "@/pages/Cutlists";
import Workflow from "@/pages/Workflow";
import Employees from "@/pages/Employees";
import CompanyComms from "@/pages/CompanyComms";
import StandardOperatingProcedures from "@/pages/StandardOperatingProcedures";
import InstallationProcedures from "@/pages/sop/InstallationProcedures";
import TrainingDevelopment from "@/pages/sop/TrainingDevelopment";
import DailyOperations from "@/pages/sop/DailyOperations";
import RecentRework from "@/pages/RecentRework";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isPendingApproval, isLoading, user } = useAuth();

  return (
    <Switch>
      {isLoading ? (
        <Route path="/" component={() => <div className="flex items-center justify-center min-h-screen">Loading...</div>} />
      ) : isPendingApproval && user ? (
        <Route path="/" component={() => <PendingApproval user={user} />} />
      ) : !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Home} />
          <Route path="/timesheet" component={TimeSheet} />
          <Route path="/jobs" component={Jobs} />
          <Route path="/shop" component={Shop} />
          <Route path="/cutlists" component={Cutlists} />
          <Route path="/workflow" component={Workflow} />
          <Route path="/company-comms" component={CompanyComms} />
          <Route path="/sop" component={StandardOperatingProcedures} />
          <Route path="/sop/installation" component={InstallationProcedures} />
          <Route path="/sop/training" component={TrainingDevelopment} />
          <Route path="/sop/operations" component={DailyOperations} />
          <Route path="/recent-rework" component={RecentRework} />
          <Route path="/employees" component={Employees} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
