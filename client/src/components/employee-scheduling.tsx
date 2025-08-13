import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";
import { Calendar, Clock, User, MapPin, Plus, Edit, Trash2, Eye, Users, AlertTriangle, Copy, RefreshCw, ArrowLeft, Home } from "lucide-react";
import { Link } from "wouter";
import type { Employee, Job, EmployeeSchedule, InsertEmployeeSchedule } from "@shared/schema";

export function EmployeeScheduling() {
  const { toast } = useToast();
  const { language, isAdmin } = useLanguage();
  const queryClient = useQueryClient();
  
  // Admin mode always shows English, employee mode shows selected language
  const displayLang = isAdmin ? 'en' : language;

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<EmployeeSchedule | null>(null);
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Form state
  const [formData, setFormData] = useState({
    employeeId: "",
    jobId: "",
    scheduleDate: new Date().toISOString().split('T')[0],
    startTime: "08:00",
    endTime: "17:00",
    priority: "normal",
    status: "scheduled",
    taskDescription: "",
    notes: "",
    createdBy: ""
  });

  const [showConflictWarning, setShowConflictWarning] = useState(false);
  const [conflictingSchedules, setConflictingSchedules] = useState<EmployeeSchedule[]>([]);

  // Fetch data
  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  // Get date range for current view
  const getDateRange = () => {
    const selected = new Date(selectedDate);
    if (viewMode === "week") {
      const startOfWeek = new Date(selected);
      startOfWeek.setDate(selected.getDate() - selected.getDay()); // Start from Sunday
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      return {
        start: startOfWeek.toISOString().split('T')[0],
        end: endOfWeek.toISOString().split('T')[0]
      };
    } else {
      const startOfMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
      const endOfMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 0);
      
      return {
        start: startOfMonth.toISOString().split('T')[0],
        end: endOfMonth.toISOString().split('T')[0]
      };
    }
  };

  const dateRange = getDateRange();

  const { data: schedules = [] } = useQuery<EmployeeSchedule[]>({
    queryKey: ["/api/employee-schedules", dateRange.start, dateRange.end],
    queryFn: async () => {
      const response = await fetch(`/api/employee-schedules?startDate=${dateRange.start}&endDate=${dateRange.end}`);
      if (!response.ok) throw new Error("Failed to fetch schedules");
      return response.json();
    }
  });

  // Mutations
  const createScheduleMutation = useMutation({
    mutationFn: async (scheduleData: InsertEmployeeSchedule) => {
      const response = await fetch("/api/employee-schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scheduleData),
      });
      if (!response.ok) throw new Error("Failed to create schedule");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-schedules"] });
      toast({
        title: t("scheduleCreated", displayLang),
        description: t("scheduleCreated", displayLang),
      });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({
        title: t("error", displayLang),
        description: "Failed to create schedule",
        variant: "destructive",
      });
    }
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EmployeeSchedule> }) => {
      const response = await fetch(`/api/employee-schedules/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update schedule");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-schedules"] });
      toast({
        title: t("scheduleUpdated", displayLang),
        description: t("scheduleUpdated", displayLang),
      });
      setIsDialogOpen(false);
      setEditingSchedule(null);
      resetForm();
    }
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/employee-schedules/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete schedule");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee-schedules"] });
      toast({
        title: t("scheduleDeleted", displayLang),
        description: t("scheduleDeleted", displayLang),
      });
    }
  });

  const resetForm = () => {
    setFormData({
      employeeId: "",
      jobId: "",
      scheduleDate: new Date().toISOString().split('T')[0],
      startTime: "08:00",
      endTime: "17:00",
      priority: "normal",
      status: "scheduled",
      taskDescription: "",
      notes: "",
      createdBy: employees[0]?.id || ""
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.employeeId || !formData.jobId || !formData.scheduleDate) {
      toast({
        title: t("error", displayLang),
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Calculate estimated hours
    const start = new Date(`2000-01-01T${formData.startTime}`);
    const end = new Date(`2000-01-01T${formData.endTime}`);
    const estimatedHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

    const scheduleData = {
      ...formData,
      estimatedHours: estimatedHours.toString(),
      createdBy: employees[0]?.id || "" // In real app, this would be current user
    } as InsertEmployeeSchedule;

    if (editingSchedule) {
      updateScheduleMutation.mutate({ id: editingSchedule.id, data: scheduleData });
    } else {
      createScheduleMutation.mutate(scheduleData);
    }
  };

  const handleEdit = (schedule: EmployeeSchedule) => {
    setEditingSchedule(schedule);
    setFormData({
      employeeId: schedule.employeeId,
      jobId: schedule.jobId,
      scheduleDate: new Date(schedule.scheduleDate).toISOString().split('T')[0],
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      priority: schedule.priority,
      status: schedule.status,
      taskDescription: schedule.taskDescription || "",
      notes: schedule.notes || "",
      createdBy: schedule.createdBy
    });
    setIsDialogOpen(true);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-red-100 text-red-800";
      case "high": return "bg-orange-100 text-orange-800";
      case "normal": return "bg-blue-100 text-blue-800";
      case "low": return "bg-gray-100 text-gray-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled": return "bg-blue-100 text-blue-800";
      case "confirmed": return "bg-green-100 text-green-800";
      case "in_progress": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-green-100 text-green-800";
      case "cancelled": return "bg-red-100 text-red-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  return (
    <div className="px-3 sm:px-4 py-4 space-y-6">
      {/* Mobile-Optimized Header with Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="text-center sm:text-left">
            <h2 className="text-xl sm:text-2xl font-bold">{t("employeeScheduling", displayLang)}</h2>
            <p className="text-sm sm:text-base text-gray-600">Plan and coordinate employee work assignments</p>
          </div>
          <Link href="/" className="flex-shrink-0">
            <Button variant="ghost" size="sm" className="py-2 px-3">
              <ArrowLeft className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Button>
          </Link>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="flex-1 sm:w-auto py-3 text-base"
          />
          
          <Select value={viewMode} onValueChange={(value: "week" | "month") => setViewMode(value)}>
            <SelectTrigger className="flex-1 sm:w-32 py-3 text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">{t("weekView", displayLang)}</SelectItem>
              <SelectItem value="month">{t("monthView", displayLang)}</SelectItem>
            </SelectContent>
          </Select>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="py-3 px-4 text-base">
                <Plus className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">{t("scheduleEmployee", displayLang)}</span>
                <span className="sm:hidden">Schedule</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingSchedule ? t("updateSchedule", displayLang) : t("createSchedule", displayLang)}
                </DialogTitle>
                <DialogDescription>
                  Schedule an employee for a specific job and time period
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="employee">{t("employee", displayLang)} *</Label>
                    <Select 
                      value={formData.employeeId} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, employeeId: value }))}
                    >
                      <SelectTrigger>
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
                    <Label htmlFor="job">{t("job", displayLang)} *</Label>
                    <Select 
                      value={formData.jobId} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, jobId: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("selectJob", displayLang)} />
                      </SelectTrigger>
                      <SelectContent>
                        {jobs.map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.jobNumber} - {job.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="date">{t("scheduleDate", displayLang)} *</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.scheduleDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduleDate: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="startTime">{t("startTime", displayLang)} *</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="endTime">{t("endTime", displayLang)} *</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={formData.endTime}
                      onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="priority">{t("priority", displayLang)}</Label>
                    <Select 
                      value={formData.priority} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="urgent">{t("urgent", displayLang)}</SelectItem>
                        <SelectItem value="high">{t("high", displayLang)}</SelectItem>
                        <SelectItem value="normal">{t("normal", displayLang)}</SelectItem>
                        <SelectItem value="low">{t("low", displayLang)}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="status">{t("status", displayLang)}</Label>
                    <Select 
                      value={formData.status} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="scheduled">{t("scheduled", displayLang)}</SelectItem>
                        <SelectItem value="confirmed">{t("confirmed", displayLang)}</SelectItem>
                        <SelectItem value="in_progress">{t("inProgress", displayLang)}</SelectItem>
                        <SelectItem value="completed">{t("completed", displayLang)}</SelectItem>
                        <SelectItem value="cancelled">{t("cancelled", displayLang)}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="taskDescription">{t("taskDescription", displayLang)}</Label>
                  <Input
                    id="taskDescription"
                    value={formData.taskDescription}
                    onChange={(e) => setFormData(prev => ({ ...prev, taskDescription: e.target.value }))}
                    placeholder="What will the employee be working on?"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">{t("notes", displayLang)}</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Additional notes or instructions"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false);
                      setEditingSchedule(null);
                      resetForm();
                    }}
                  >
                    {t("cancel", displayLang)}
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createScheduleMutation.isPending || updateScheduleMutation.isPending}
                  >
                    {editingSchedule ? t("updateSchedule", displayLang) : t("createSchedule", displayLang)}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Schedule View */}
      <Tabs defaultValue="calendar" className="w-full">
        <TabsList>
          <TabsTrigger value="calendar">{t("viewSchedule", displayLang)}</TabsTrigger>
          <TabsTrigger value="list">List View</TabsTrigger>
          <TabsTrigger value="manager">{t("managerView", displayLang)}</TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {viewMode === "week" ? t("thisWeeksSchedule", displayLang) : "Monthly Schedule"}
              </CardTitle>
              <CardDescription>
                Showing schedules from {dateRange.start} to {dateRange.end}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {schedules.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500">{t("noSchedulesFound", displayLang)}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {schedules.map((schedule) => {
                    const employee = employees.find(e => e.id === schedule.employeeId);
                    const job = jobs.find(j => j.id === schedule.jobId);
                    
                    return (
                      <div
                        key={schedule.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center space-x-4">
                          <div className="text-center min-w-0">
                            <div className="text-sm font-medium">
                              {new Date(schedule.scheduleDate).toLocaleDateString()}
                            </div>
                            <div className="text-xs text-gray-500">
                              {schedule.startTime} - {schedule.endTime}
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="font-medium">{employee?.name}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <MapPin className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600">{job?.name}</span>
                            </div>
                            {schedule.taskDescription && (
                              <div className="text-sm text-gray-600 mt-1">
                                {schedule.taskDescription}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Badge className={getPriorityColor(schedule.priority)}>
                              {t(schedule.priority as any, displayLang)}
                            </Badge>
                            <Badge className={getStatusColor(schedule.status)}>
                              {t(schedule.status as any, displayLang)}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(schedule)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteScheduleMutation.mutate(schedule.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>Schedule List</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("employee", displayLang)}</TableHead>
                    <TableHead>{t("job", displayLang)}</TableHead>
                    <TableHead>{t("scheduleDate", displayLang)}</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>{t("priority", displayLang)}</TableHead>
                    <TableHead>{t("status", displayLang)}</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((schedule) => {
                    const employee = employees.find(e => e.id === schedule.employeeId);
                    const job = jobs.find(j => j.id === schedule.jobId);
                    
                    return (
                      <TableRow key={schedule.id}>
                        <TableCell>{employee?.name}</TableCell>
                        <TableCell>{job?.name}</TableCell>
                        <TableCell>{new Date(schedule.scheduleDate).toLocaleDateString()}</TableCell>
                        <TableCell>{schedule.startTime} - {schedule.endTime}</TableCell>
                        <TableCell>
                          <Badge className={getPriorityColor(schedule.priority)}>
                            {t(schedule.priority as any, displayLang)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(schedule.status)}>
                            {t(schedule.status as any, displayLang)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(schedule)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => deleteScheduleMutation.mutate(schedule.id)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manager">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Schedule Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  {t("todaysSchedule", displayLang)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {schedules
                  .filter(s => new Date(s.scheduleDate).toDateString() === new Date().toDateString())
                  .map(schedule => {
                    const employee = employees.find(e => e.id === schedule.employeeId);
                    const job = jobs.find(j => j.id === schedule.jobId);
                    
                    return (
                      <div key={schedule.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                        <div>
                          <div className="font-medium">{employee?.name}</div>
                          <div className="text-sm text-gray-600">{job?.name}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm">{schedule.startTime} - {schedule.endTime}</div>
                          <Badge className={getStatusColor(schedule.status)}>
                            {t(schedule.status as any, displayLang)}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
              </CardContent>
            </Card>

            {/* Employee Workload Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Employee Workload
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {employees.map(employee => {
                    const employeeSchedules = schedules.filter(s => s.employeeId === employee.id);
                    const totalHours = employeeSchedules.reduce((sum, s) => {
                      const start = new Date(`2000-01-01T${s.startTime}`);
                      const end = new Date(`2000-01-01T${s.endTime}`);
                      return sum + (end.getTime() - start.getTime()) / (1000 * 60 * 60);
                    }, 0);
                    
                    return (
                      <div key={employee.id} className="flex items-center justify-between">
                        <span className="font-medium">{employee.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">{totalHours.toFixed(1)}h</span>
                          <Badge variant="outline">
                            {employeeSchedules.length} assignments
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}