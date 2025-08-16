import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Play, Square, Clock, Download, FileSpreadsheet, Calendar, DollarSign, Edit, Trash2, Plus, AlertCircle, CheckCircle, Home, FileText, Package, Camera, MapPin } from "lucide-react";
import { Link } from "wouter";
import type { Employee, TimeEntry, Job } from "@shared/schema";
import { JobLocationManager } from "./job-location-manager";
import { WorkPhotos } from "./work-photos";
import { EmployeeScheduling } from "./employee-scheduling";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";

export default function EmployeeHours() {
  const { toast } = useToast();
  const { language, isAdmin } = useLanguage();
  
  // Admin mode always shows English, employee mode shows selected language
  const displayLang = isAdmin ? 'en' : language;
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [manualEntry, setManualEntry] = useState({
    employeeId: "",
    jobId: "",
    date: new Date().toISOString().split('T')[0],
    startTime: "",
    endTime: "",
    description: "",
  });

  const [exportSettings, setExportSettings] = useState({
    startDate: new Date(new Date().setDate(new Date().getDate() - 14)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    format: "csv",
    employeeId: "all",
  });

  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [filterByJob, setFilterByJob] = useState<string>("all");
  const [filterByEmployee, setFilterByEmployee] = useState<string>("all");
  const [filterByDate, setFilterByDate] = useState<string>("");

  // Fetch employees
  const { data: employees = [], isLoading: loadingEmployees } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Fetch jobs
  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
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

  // Fetch timesheet exports
  const { data: timesheetExports = [] } = useQuery({
    queryKey: ["/api/timesheet/exports"],
  });

  // Clock in mutation
  const clockInMutation = useMutation({
    mutationFn: async ({ employeeId, jobId, location }: { employeeId: string; jobId?: string; location?: { latitude: number; longitude: number; address: string } }) => {
      const response = await apiRequest("POST", "/api/time-entries/clock-in", { 
        employeeId, 
        jobId: jobId || null,
        location 
      });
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
      setSelectedJobId("");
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
    mutationFn: async ({ employeeId, location }: { employeeId: string; location?: { latitude: number; longitude: number; address: string } }) => {
      const response = await apiRequest("POST", "/api/time-entries/clock-out", { employeeId, location });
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
      setSelectedJobId("");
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
        jobId: entry.jobId,
        clockIn: clockIn.toISOString(),
        clockOut: clockOut.toISOString(),
        description: entry.description || null,
        noLunchTaken: false, // Default to false, admin can change later
        lunchDeducted: true,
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
        jobId: "",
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

  // Edit time entry mutation
  const editEntryMutation = useMutation({
    mutationFn: async (entry: TimeEntry) => {
      const response = await apiRequest("PUT", `/api/time-entries/${entry.id}`, entry);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({
        title: "Entry Updated",
        description: "Time entry has been updated successfully.",
      });
      setEditingEntry(null);
      setShowEditDialog(false);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Could not update time entry.",
        variant: "destructive",
      });
    },
  });

  // Delete time entry mutation
  const deleteEntryMutation = useMutation({
    mutationFn: async (entryId: string) => {
      const response = await apiRequest("DELETE", `/api/time-entries/${entryId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({
        title: "Entry Deleted",
        description: "Time entry has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Could not delete time entry.",
        variant: "destructive",
      });
    },
  });

  // Update lunch preferences mutation
  const updateLunchMutation = useMutation({
    mutationFn: async ({ id, noLunchTaken }: { id: string; noLunchTaken: boolean }) => {
      const response = await apiRequest("PUT", `/api/time-entries/${id}`, { noLunchTaken });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({
        title: "Lunch Settings Updated",
        description: "Time entry lunch settings have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Could not update lunch settings.",
        variant: "destructive",
      });
    },
  });

  // Export timesheet mutation
  const exportTimesheetMutation = useMutation({
    mutationFn: async (exportData: typeof exportSettings) => {
      const response = await fetch("/api/timesheet/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(exportData),
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      // If CSV or BizChecks format, trigger download
      if (exportData.format === 'csv' || exportData.format === 'bizChecks') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const fileName = exportData.format === 'bizChecks' 
          ? `bizchecks_payroll_${exportData.startDate}_to_${exportData.endDate}.csv`
          : `timesheet_${exportData.startDate}_to_${exportData.endDate}.csv`;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        return { downloaded: true };
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timesheet/exports"] });
      toast({
        title: "Export Successful",
        description: "Timesheet data has been exported successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Could not export timesheet data.",
        variant: "destructive",
      });
    },
  });

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  const getCurrentLocation = (): Promise<{ latitude: number; longitude: number; address: string }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by this browser"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          // Get address from coordinates using reverse geocoding
          try {
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            );
            const data = await response.json();
            const address = data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            
            resolve({ latitude, longitude, address });
          } catch (error) {
            // If geocoding fails, use coordinates as address
            resolve({ 
              latitude, 
              longitude, 
              address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}` 
            });
          }
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  };

  const handleClockIn = async () => {
    if (!selectedEmployeeId) {
      toast({
        title: t("selectEmployeeToClock", displayLang),
        description: t("selectEmployeeToClock", displayLang),
        variant: "destructive",
      });
      return;
    }
    if (!selectedJobId) {
      toast({
        title: "Select Job",
        description: "Please select a job to clock in to.",
        variant: "destructive",
      });
      return;
    }

    try {
      const location = await getCurrentLocation();
      
      // Check geofencing if job has location data
      const selectedJob = jobs.find(job => job.id === selectedJobId);
      if (selectedJob && selectedJob.latitude && selectedJob.longitude) {
        const jobLat = parseFloat(selectedJob.latitude);
        const jobLng = parseFloat(selectedJob.longitude);
        const distance = calculateDistance(location.latitude, location.longitude, jobLat, jobLng);
        const geofenceRadius = selectedJob.geofenceRadius || 100;
        
        if (distance > geofenceRadius) {
          toast({
            title: t("locationAlert", displayLang),
            description: t("outsideJobSite", displayLang, {
              distance: Math.round(distance).toString(),
              address: selectedJob.jobAddress || '',
              radius: geofenceRadius.toString()
            }),
            variant: "destructive",
          });
          // Still allow clock in but with warning
        } else {
          toast({
            title: t("locationVerified", displayLang),
            description: t("atCorrectJobSite", displayLang, {
              distance: Math.round(distance).toString()
            }),
          });
        }
      }
      
      clockInMutation.mutate({ 
        employeeId: selectedEmployeeId,
        jobId: selectedJobId,
        location
      });
    } catch (error) {
      // Proceed without location if geolocation fails
      toast({
        title: "Location Access",
        description: "Unable to get location. Proceeding without location tracking.",
        variant: "destructive",
      });
      clockInMutation.mutate({ 
        employeeId: selectedEmployeeId,
        jobId: selectedJobId
      });
    }
  };

  const handleClockOut = async () => {
    if (!selectedEmployeeId) {
      toast({
        title: "Select Employee",
        description: "Please select an employee to clock out.",
        variant: "destructive",
      });
      return;
    }

    try {
      const location = await getCurrentLocation();
      clockOutMutation.mutate({ 
        employeeId: selectedEmployeeId, 
        location 
      });
    } catch (error) {
      // Proceed without location if geolocation fails
      toast({
        title: "Location Access",
        description: "Unable to get location. Proceeding without location tracking.",
        variant: "destructive",
      });
      clockOutMutation.mutate({ employeeId: selectedEmployeeId });
    }
  };

  const handleManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEntry.employeeId || !manualEntry.jobId || !manualEntry.startTime || !manualEntry.endTime) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields including job selection.",
        variant: "destructive",
      });
      return;
    }
    
    const startTime = new Date(`${manualEntry.date}T${manualEntry.startTime}`);
    const endTime = new Date(`${manualEntry.date}T${manualEntry.endTime}`);
    
    if (endTime <= startTime) {
      toast({
        title: "Invalid Time Range",
        description: "End time must be after start time.",
        variant: "destructive",
      });
      return;
    }
    
    manualEntryMutation.mutate(manualEntry);
  };

  const handleExportTimesheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exportSettings.startDate || !exportSettings.endDate) {
      toast({
        title: "Missing Dates",
        description: "Please select start and end dates for export.",
        variant: "destructive",
      });
      return;
    }
    exportTimesheetMutation.mutate(exportSettings);
  };

  const getEmployeeName = (employeeId: string) => {
    return employees.find(emp => emp.id === employeeId)?.name || "Unknown";
  };

  const getJobName = (jobId: string | null) => {
    if (!jobId) return "No Job Assigned";
    return jobs.find(job => job.id === jobId)?.name || "Unknown Job";
  };

  const formatDuration = (clockIn: Date, clockOut?: Date) => {
    const start = new Date(clockIn);
    const end = clockOut ? new Date(clockOut) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString();
  };

  const calculateTotalHours = (entries: TimeEntry[]) => {
    return entries.reduce((total, entry) => {
      if (entry.totalHours) {
        return total + parseFloat(entry.totalHours);
      }
      return total;
    }, 0);
  };

  const calculateTotalPay = (entries: TimeEntry[]) => {
    return entries.reduce((total, entry) => {
      const employee = employees.find(emp => emp.id === entry.employeeId);
      if (entry.totalHours && employee?.hourlyRate) {
        return total + (parseFloat(entry.totalHours) * parseFloat(employee.hourlyRate));
      }
      return total;
    }, 0);
  };

  // Filter time entries
  const filteredEntries = timeEntries.filter(entry => {
    const employeeMatch = filterByEmployee === "all" || entry.employeeId === filterByEmployee;
    const jobMatch = filterByJob === "all" || entry.jobId === filterByJob || (filterByJob === "none" && !entry.jobId);
    const dateMatch = !filterByDate || new Date(entry.clockIn).toISOString().split('T')[0] === filterByDate;
    return employeeMatch && jobMatch && dateMatch;
  });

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

  // Calculate weekly and period totals
  const getWeeklyHours = (employeeId: string) => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    return timeEntries
      .filter(entry => 
        entry.employeeId === employeeId && 
        new Date(entry.clockIn) >= oneWeekAgo &&
        (entry.workingHours || entry.totalHours)
      )
      .reduce((sum, entry) => sum + parseFloat(entry.workingHours || entry.totalHours || "0"), 0);
  };

  const getPayPeriodHours = (employeeId: string) => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    
    return timeEntries
      .filter(entry => 
        entry.employeeId === employeeId && 
        new Date(entry.clockIn) >= twoWeeksAgo &&
        (entry.workingHours || entry.totalHours)
      )
      .reduce((sum, entry) => sum + parseFloat(entry.workingHours || entry.totalHours || "0"), 0);
  };

  return (
    <div className="px-3 sm:px-4 py-4 space-y-6">
      {/* Mobile-Optimized Header with Home Button */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-3 sm:space-y-0">
        <h1 className="text-xl sm:text-2xl font-bold text-center sm:text-left">{t("timeTracking", displayLang)}</h1>
        <Link href="/">
          <Button variant="ghost" size="sm" className="w-full sm:w-auto py-3 sm:py-2">
            <Home className="h-4 w-4 mr-2" />
            {t("home", displayLang)}
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="timeclock" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1 sm:gap-0.5 h-auto p-1 bg-gray-100 dark:bg-gray-800">
          <TabsTrigger value="timeclock" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <Clock className="h-3 w-3 mb-1" />
            <span className="text-center">{t("timeClock", displayLang)}</span>
          </TabsTrigger>
          <TabsTrigger value="records" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <FileText className="h-3 w-3 mb-1" />
            <span className="text-center">{t("timeRecords", displayLang)}</span>
          </TabsTrigger>
          <TabsTrigger value="export" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <Package className="h-3 w-3 mb-1" />
            <span className="text-center">{t("payrollExport", displayLang)}</span>
          </TabsTrigger>
          <TabsTrigger value="photos" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <Camera className="h-3 w-3 mb-1" />
            <span className="text-center">{t("workPhotos", displayLang)}</span>
          </TabsTrigger>
          <TabsTrigger value="schedule" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <Calendar className="h-3 w-3 mb-1" />
            <span className="text-center">{t("employeeScheduling", displayLang)}</span>
          </TabsTrigger>
          <TabsTrigger value="geofencing" className="flex flex-col items-center py-2 px-1 sm:px-1 text-[10px] sm:text-[10px] leading-tight">
            <MapPin className="h-3 w-3 mb-1" />
            <span className="text-center">{t("jobLocations", displayLang)}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="timeclock" className="space-y-4">
          {/* Mobile-Optimized Clock In/Out Section */}
          <Card>
            <CardContent className="p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">{t("quickClockInOut", displayLang)}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="employee-select" className="text-base font-medium">{t("employee", displayLang)}</Label>
                    <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                      <SelectTrigger className="mt-2 py-3 text-base">
                        <SelectValue placeholder={t("selectEmployee", displayLang)} />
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
                    <Label htmlFor="job-select" className="text-base font-medium">{t("job", displayLang)} *</Label>
                    <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                      <SelectTrigger className="mt-2 py-3 text-base">
                        <SelectValue placeholder={t("selectJobRequired", displayLang)} />
                      </SelectTrigger>
                      <SelectContent>
                        {jobs.map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                        <div className="flex flex-col">
                          <span>{job.name}</span>
                          {job.jobAddress && (
                            <span className="text-xs text-gray-500 truncate max-w-64">
                              📍 {job.jobAddress}
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Mobile-Optimized Clock Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button 
                  onClick={handleClockIn} 
                  disabled={clockInMutation.isPending}
                  className="py-4 text-base bg-success hover:bg-green-600"
                >
                  <Play size={18} className="mr-2" />
                  {t("clockIn", displayLang)}
                </Button>
                <Button 
                  onClick={handleClockOut} 
                  disabled={clockOutMutation.isPending}
                  className="py-4 text-base bg-error hover:bg-red-600"
                >
                  <Square size={18} className="mr-2" />
                  {t("clockOut", displayLang)}
                </Button>
              </div>
            </div>
            
            <div className="md:col-span-2">
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3">{t("currentlyClockedIn", displayLang)}</h3>
                <div className="space-y-2">
                  {activeEntries.length === 0 ? (
                    <p className="text-sm text-gray-500">{t("noEmployeesClockedIn", displayLang)}</p>
                  ) : (
                    activeEntries.map((entry) => {
                      const job = jobs.find(j => j.id === entry.jobId);
                      const isLocationMismatch = job && job.latitude && job.longitude && 
                        entry.clockInLatitude && entry.clockInLongitude && 
                        calculateDistance(
                          parseFloat(entry.clockInLatitude), 
                          parseFloat(entry.clockInLongitude),
                          parseFloat(job.latitude),
                          parseFloat(job.longitude)
                        ) > (job.geofenceRadius || 100);

                      return (
                        <div key={entry.id} className="flex justify-between items-center py-2 px-3 bg-white rounded border">
                          <div className="flex items-center space-x-3">
                            <div className={`w-2 h-2 rounded-full ${isLocationMismatch ? 'bg-yellow-500' : 'bg-success'}`}></div>
                            <div>
                              <span className="font-medium">{getEmployeeName(entry.employeeId)}</span>
                              <p className="text-xs text-gray-600">Job: {getJobName(entry.jobId)}</p>
                              {entry.clockInAddress && (
                                <p className="text-xs text-gray-500 truncate max-w-32">📍 {entry.clockInAddress}</p>
                              )}
                              {isLocationMismatch && (
                                <p className="text-xs text-yellow-600">⚠️ Outside job geofence</p>
                              )}
                            </div>
                          </div>
                          <span className="text-sm text-gray-600">
                            {t("started", displayLang)}: {new Date(entry.clockIn).toLocaleTimeString()} ({formatDuration(entry.clockIn)})
                          </span>
                        </div>
                      );
                    })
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
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{t("todaysSummary", displayLang)}</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">{t("totalHours", displayLang)}:</span>
                <span className="font-semibold">{totalHoursToday.toFixed(1)}h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("activeEmployees", displayLang)}:</span>
                <span className="font-semibold">{activeEmployeesCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("avgHoursPerEmployee", displayLang)}:</span>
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
          <form onSubmit={handleManualEntry} className="grid grid-cols-1 md:grid-cols-7 gap-4">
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
              <Label htmlFor="manual-job">Job *</Label>
              <Select value={manualEntry.jobId} onValueChange={(value) => setManualEntry(prev => ({ ...prev, jobId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Job (Required)" />
                </SelectTrigger>
                <SelectContent>
                  {jobs.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.name}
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
            <div className="md:col-span-2">
              <Label htmlFor="manual-description">Description (Optional)</Label>
              <Input
                id="manual-description"
                type="text"
                placeholder="Work description..."
                value={manualEntry.description}
                onChange={(e) => setManualEntry(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-gray-600 italic">
                Note: 30 minutes will be automatically deducted for lunch on shifts over 6 hours. Contact admin to adjust if no lunch was taken.
              </p>
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={manualEntryMutation.isPending} className="w-full">
                {manualEntryMutation.isPending ? "Adding..." : "Add Entry"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="records" className="space-y-6">
          {/* Employee Hours Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {employees.map((employee) => {
              const weeklyHours = getWeeklyHours(employee.id);
              const payPeriodHours = getPayPeriodHours(employee.id);
              const hourlyRate = parseFloat(employee.hourlyRate || "0");
              const weeklyPay = weeklyHours * hourlyRate;
              const payPeriodPay = payPeriodHours * hourlyRate;

              return (
                <Card key={employee.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">{employee.name}</h3>
                      <div className="text-sm text-gray-600">${hourlyRate}/hr</div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">This Week:</span>
                        <div className="text-right">
                          <div className="font-semibold">{weeklyHours.toFixed(1)}h</div>
                          <div className="text-sm text-gray-600">${weeklyPay.toFixed(2)}</div>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Pay Period:</span>
                        <div className="text-right">
                          <div className="font-semibold">{payPeriodHours.toFixed(1)}h</div>
                          <div className="text-sm text-gray-600">${payPeriodPay.toFixed(2)}</div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-gray-600">Today:</span>
                        <span className="font-semibold">
                          {todaysEntries
                            .filter(entry => entry.employeeId === employee.id)
                            .reduce((sum, entry) => sum + parseFloat(entry.totalHours || "0"), 0)
                            .toFixed(1)}h
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Recent Time Entries Table */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Time Entries</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Clock In</TableHead>
                    <TableHead>Clock Out</TableHead>
                    <TableHead>Total Hours</TableHead>
                    <TableHead>Working Hours</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Lunch</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timeEntries.slice(0, 10).map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium">{getEmployeeName(entry.employeeId)}</TableCell>
                      <TableCell className="font-medium">{getJobName(entry.jobId)}</TableCell>
                      <TableCell>{new Date(entry.clockIn).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(entry.clockIn).toLocaleTimeString()}</TableCell>
                      <TableCell>
                        {entry.clockOut ? new Date(entry.clockOut).toLocaleTimeString() : "Active"}
                      </TableCell>
                      <TableCell>{entry.totalHours ? `${entry.totalHours}h` : "-"}</TableCell>
                      <TableCell className="font-medium">
                        {entry.workingHours ? `${entry.workingHours}h` : "-"}
                      </TableCell>
                      <TableCell className="text-xs max-w-40 truncate">
                        {entry.clockInAddress || "No location"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {entry.noLunchTaken ? (
                            <Badge variant="secondary" className="text-xs">Admin: No Lunch</Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">30min deducted</Badge>
                          )}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => setEditingEntry(entry)}
                                title="Admin: Edit lunch settings"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Admin: Edit Lunch Settings</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                                  <p className="text-sm text-yellow-800 font-medium">Admin Override</p>
                                  <p className="text-xs text-yellow-700 mt-1">
                                    Only administrators should modify lunch deductions. This affects payroll calculations.
                                  </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="edit-no-lunch"
                                    checked={editingEntry?.noLunchTaken || false}
                                    onCheckedChange={(checked) => {
                                      if (editingEntry) {
                                        updateLunchMutation.mutate({
                                          id: editingEntry.id,
                                          noLunchTaken: checked as boolean
                                        });
                                      }
                                    }}
                                  />
                                  <Label htmlFor="edit-no-lunch">
                                    Employee did not take lunch - pay full hours
                                  </Label>
                                </div>
                                <p className="text-sm text-gray-600">
                                  Check this only if the employee genuinely worked through their entire shift without taking any lunch break or extended breaks.
                                </p>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </TableCell>
                      <TableCell>{entry.description || "General Work"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          {/* Admin Lunch Management Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-orange-500" />
                <span>Admin: Lunch Override Management</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <h4 className="font-medium text-amber-800 mb-2">Lunch Deduction Policy</h4>
                  <p className="text-sm text-amber-700">
                    • 30 minutes is automatically deducted for lunch on shifts over 6 hours<br/>
                    • Only administrators can override lunch deductions<br/>
                    • Override should only be used when employee genuinely worked through entire shift without breaks
                  </p>
                </div>
                
                <h4 className="font-semibold">Recent Time Entries Requiring Review</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Total Hours</TableHead>
                      <TableHead>Working Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timeEntries
                      .filter(entry => entry.clockOut && parseFloat(entry.totalHours || "0") > 6)
                      .slice(0, 5)
                      .map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{getEmployeeName(entry.employeeId)}</TableCell>
                        <TableCell>{new Date(entry.clockIn).toLocaleDateString()}</TableCell>
                        <TableCell>{entry.totalHours}h</TableCell>
                        <TableCell className="font-medium">{entry.workingHours}h</TableCell>
                        <TableCell>
                          {entry.noLunchTaken ? (
                            <Badge variant="secondary" className="text-xs">No Lunch Deducted</Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">Lunch Deducted</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              updateLunchMutation.mutate({
                                id: entry.id,
                                noLunchTaken: !entry.noLunchTaken
                              });
                            }}
                          >
                            {entry.noLunchTaken ? "Apply Lunch Deduction" : "Remove Lunch Deduction"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          {/* Payroll Export Section */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-3 mb-6">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <DollarSign className="text-primary" size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Payroll Export</h3>
                  <p className="text-sm text-gray-600">Export timesheet data for payroll processing</p>
                </div>
              </div>

              <form onSubmit={handleExportTimesheet} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="start-date">Pay Period Start</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={exportSettings.startDate}
                      onChange={(e) => setExportSettings(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-date">Pay Period End</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={exportSettings.endDate}
                      onChange={(e) => setExportSettings(prev => ({ ...prev, endDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="format">Export Format</Label>
                    <Select value={exportSettings.format} onValueChange={(value) => setExportSettings(prev => ({ ...prev, format: value }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="csv">CSV Spreadsheet</SelectItem>
                        <SelectItem value="excel">Excel Workbook</SelectItem>
                        <SelectItem value="bizChecks">BizChecks Format</SelectItem>
                        <SelectItem value="pdf">PDF Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <Button type="submit" disabled={exportTimesheetMutation.isPending} className="bg-primary hover:bg-primary-dark">
                    <Download size={16} className="mr-2" />
                    {exportTimesheetMutation.isPending ? "Exporting..." : "Export Timesheet"}
                  </Button>
                  <Button type="button" variant="outline">
                    <FileSpreadsheet size={16} className="mr-2" />
                    Link to Spreadsheet
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Export History */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Exports</h3>
              <div className="space-y-3">
                {timesheetExports.length > 0 ? (
                  timesheetExports.slice(0, 5).map((export_: any) => (
                    <div key={export_.id} className="flex justify-between items-center py-3 px-4 bg-gray-50 rounded border">
                      <div>
                        <p className="font-medium">
                          Pay Period {new Date(export_.periodStart).toLocaleDateString()} - {new Date(export_.periodEnd).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-gray-600">
                          Exported as {export_.format.toUpperCase()} • {export_.totalHours} total hours • {export_.totalEmployees} employees
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">{new Date(export_.createdAt).toLocaleDateString()}</span>
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                          {export_.format === 'bizChecks' ? 'BizChecks' : export_.format.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No exports found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="photos">
          <WorkPhotos />
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
          <EmployeeScheduling />
        </TabsContent>

        <TabsContent value="geofencing" className="space-y-6">
          <JobLocationManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
