import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Play, Square, Clock } from "lucide-react";
import type { Employee, TimeEntry } from "@shared/schema";

export default function EmployeeHours() {
  const { toast } = useToast();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [manualEntry, setManualEntry] = useState({
    employeeId: "",
    date: new Date().toISOString().split('T')[0],
    startTime: "",
    endTime: "",
    description: "",
  });

  // Fetch employees
  const { data: employees = [], isLoading: loadingEmployees } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Fetch time entries
  const { data: timeEntries = [], isLoading: loadingEntries } = useQuery<TimeEntry[]>({
    queryKey: ["/api/time-entries"],
  });

  // Fetch active time entries
  const { data: activeEntries = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/time-entries/active"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Clock in mutation
  const clockInMutation = useMutation({
    mutationFn: async ({ employeeId }: { employeeId: string }) => {
      const response = await apiRequest("POST", "/api/time-entries/clock-in", { employeeId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries/active"] });
      toast({
        title: "Clocked In",
        description: "Employee has been clocked in successfully.",
      });
      setSelectedEmployeeId("");
    },
    onError: (error: any) => {
      toast({
        title: "Clock In Failed",
        description: error.message || "Failed to clock in employee.",
        variant: "destructive",
      });
    },
  });

  // Clock out mutation
  const clockOutMutation = useMutation({
    mutationFn: async ({ employeeId }: { employeeId: string }) => {
      const response = await apiRequest("POST", "/api/time-entries/clock-out", { employeeId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries/active"] });
      toast({
        title: "Clocked Out",
        description: "Employee has been clocked out successfully.",
      });
      setSelectedEmployeeId("");
    },
    onError: (error: any) => {
      toast({
        title: "Clock Out Failed",
        description: error.message || "Failed to clock out employee.",
        variant: "destructive",
      });
    },
  });

  // Manual time entry mutation
  const manualEntryMutation = useMutation({
    mutationFn: async (entry: any) => {
      const clockIn = new Date(`${entry.date}T${entry.startTime}`);
      const clockOut = new Date(`${entry.date}T${entry.endTime}`);
      
      const response = await apiRequest("POST", "/api/time-entries", {
        employeeId: entry.employeeId,
        clockIn: clockIn.toISOString(),
        clockOut: clockOut.toISOString(),
        description: entry.description || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({
        title: "Time Entry Added",
        description: "Manual time entry has been created successfully.",
      });
      setManualEntry({
        employeeId: "",
        date: new Date().toISOString().split('T')[0],
        startTime: "",
        endTime: "",
        description: "",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Add Entry",
        description: "Could not create manual time entry.",
        variant: "destructive",
      });
    },
  });

  const handleClockIn = () => {
    if (!selectedEmployeeId) {
      toast({
        title: "Select Employee",
        description: "Please select an employee to clock in.",
        variant: "destructive",
      });
      return;
    }
    clockInMutation.mutate({ employeeId: selectedEmployeeId });
  };

  const handleClockOut = () => {
    if (!selectedEmployeeId) {
      toast({
        title: "Select Employee",
        description: "Please select an employee to clock out.",
        variant: "destructive",
      });
      return;
    }
    clockOutMutation.mutate({ employeeId: selectedEmployeeId });
  };

  const handleManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEntry.employeeId || !manualEntry.startTime || !manualEntry.endTime) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    manualEntryMutation.mutate(manualEntry);
  };

  const getEmployeeName = (employeeId: string) => {
    return employees.find(emp => emp.id === employeeId)?.name || "Unknown";
  };

  const formatDuration = (clockIn: Date, clockOut?: Date) => {
    const start = new Date(clockIn);
    const end = clockOut ? new Date(clockOut) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const todaysEntries = timeEntries.filter(entry => {
    const entryDate = new Date(entry.clockIn).toDateString();
    const today = new Date().toDateString();
    return entryDate === today;
  });

  const totalHoursToday = todaysEntries.reduce((sum, entry) => {
    if (entry.totalHours) {
      return sum + parseFloat(entry.totalHours);
    }
    return sum;
  }, 0);

  const activeEmployeesCount = activeEntries.length;
  const avgHoursPerEmployee = activeEmployeesCount > 0 ? totalHoursToday / employees.length : 0;

  if (loadingEmployees || loadingEntries) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Clock In/Out Section */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Clock In/Out</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="employee-select">Employee</Label>
                <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((employee) => (
                      <SelectItem key={employee.id} value={employee.id}>
                        {employee.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex space-x-2">
                <Button 
                  onClick={handleClockIn} 
                  disabled={clockInMutation.isPending}
                  className="flex-1 bg-success hover:bg-green-600"
                >
                  <Play size={16} className="mr-2" />
                  Clock In
                </Button>
                <Button 
                  onClick={handleClockOut} 
                  disabled={clockOutMutation.isPending}
                  className="flex-1 bg-error hover:bg-red-600"
                >
                  <Square size={16} className="mr-2" />
                  Clock Out
                </Button>
              </div>
            </div>
            
            <div className="md:col-span-2">
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Currently Clocked In</h3>
                <div className="space-y-2">
                  {activeEntries.length === 0 ? (
                    <p className="text-sm text-gray-500">No employees currently clocked in</p>
                  ) : (
                    activeEntries.map((entry) => (
                      <div key={entry.id} className="flex justify-between items-center py-2 px-3 bg-white rounded border">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-success rounded-full"></div>
                          <span className="font-medium">{getEmployeeName(entry.employeeId)}</span>
                        </div>
                        <span className="text-sm text-gray-600">
                          Started: {new Date(entry.clockIn).toLocaleTimeString()} ({formatDuration(entry.clockIn)})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hours Summary and Records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Hours:</span>
                <span className="font-semibold">{totalHoursToday.toFixed(1)}h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Employees:</span>
                <span className="font-semibold">{activeEmployeesCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Avg Hours/Employee:</span>
                <span className="font-semibold">{avgHoursPerEmployee.toFixed(1)}h</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Time Entries</h3>
              <Button variant="ghost" size="sm" className="text-primary hover:text-primary-dark">
                View All →
              </Button>
            </div>
            <div className="space-y-3">
              {timeEntries.slice(0, 3).length === 0 ? (
                <p className="text-sm text-gray-500">No time entries yet</p>
              ) : (
                timeEntries.slice(0, 3).map((entry) => (
                  <div key={entry.id} className="flex justify-between items-center py-3 border-b border-gray-100 last:border-b-0">
                    <div>
                      <p className="font-medium text-gray-900">{getEmployeeName(entry.employeeId)}</p>
                      <p className="text-sm text-gray-600">{entry.description || "General Work"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{entry.totalHours ? `${entry.totalHours} hours` : "Active"}</p>
                      <p className="text-sm text-gray-600">{new Date(entry.clockIn).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Manual Time Entry Form */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Manual Time Entry</h3>
          <form onSubmit={handleManualEntry} className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="manual-employee">Employee</Label>
              <Select value={manualEntry.employeeId} onValueChange={(value) => setManualEntry(prev => ({ ...prev, employeeId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="manual-date">Date</Label>
              <Input
                id="manual-date"
                type="date"
                value={manualEntry.date}
                onChange={(e) => setManualEntry(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="manual-start">Start Time</Label>
              <Input
                id="manual-start"
                type="time"
                value={manualEntry.startTime}
                onChange={(e) => setManualEntry(prev => ({ ...prev, startTime: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="manual-end">End Time</Label>
              <Input
                id="manual-end"
                type="time"
                value={manualEntry.endTime}
                onChange={(e) => setManualEntry(prev => ({ ...prev, endTime: e.target.value }))}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={manualEntryMutation.isPending} className="w-full">
                {manualEntryMutation.isPending ? "Adding..." : "Add Entry"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
