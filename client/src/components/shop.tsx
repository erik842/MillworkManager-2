import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Search, 
  Plus, 
  Package, 
  Calendar, 
  FileText, 
  Edit, 
  Trash2, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  Wrench,
  Boxes,
  ClipboardList,
  Settings,
  Archive,
  ArrowLeft,
  Upload,
  Eye,
  Download
} from "lucide-react";
import type { 
  ShopMaterial, 
  MaterialRequest, 
  ShopSchedule, 
  Job, 
  Employee,
  JobPlan 
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

export default function Shop() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("materials");
  const [searchTerm, setSearchTerm] = useState("");

  // Material form state
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<ShopMaterial | null>(null);
  const [materialForm, setMaterialForm] = useState({
    name: "",
    type: "lumber",
    currentStock: "",
    minimumStock: "",
    unit: "board_feet",
    supplier: "",
    unitCost: "",
    notes: "",
  });

  // Request form state
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState<MaterialRequest | null>(null);
  const [requestForm, setRequestForm] = useState({
    jobId: "",
    materialName: "",
    materialId: "",
    quantityNeeded: "",
    priority: "normal",
    neededBy: "",
    notes: "",
  });

  // Schedule form state
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ShopSchedule | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    jobId: "",
    taskDescription: "",
    assignedTo: "",
    scheduledDate: "",
    estimatedHours: "",
    notes: "",
  });

  // Fetch data
  const { data: materials = [], isLoading: materialsLoading } = useQuery<ShopMaterial[]>({
    queryKey: ["/api/shop/materials"],
  });

  const { data: requests = [], isLoading: requestsLoading } = useQuery<MaterialRequest[]>({
    queryKey: ["/api/shop/material-requests"],
  });

  const { data: schedule = [], isLoading: scheduleLoading } = useQuery<ShopSchedule[]>({
    queryKey: ["/api/shop/schedule"],
  });

  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: shopDrawings = [] } = useQuery<JobPlan[]>({
    queryKey: ["/api/job-plans"],
    select: (data) => data.filter((plan) => plan.planType === "shop_drawing"),
  });

  // Mutations
  const createMaterialMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/shop/materials", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      toast({ description: "Material added successfully" });
      resetMaterialForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to add material" });
    },
  });

  const updateMaterialMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/shop/materials/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      toast({ description: "Material updated successfully" });
      resetMaterialForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to update material" });
    },
  });

  const createRequestMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/shop/material-requests", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/material-requests"] });
      toast({ description: "Request created successfully" });
      resetRequestForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to create request" });
    },
  });

  const updateRequestMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/shop/material-requests/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/material-requests"] });
      toast({ description: "Request updated successfully" });
      resetRequestForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to update request" });
    },
  });

  const completeRequestMutation = useMutation({
    mutationFn: (id: string) => 
      apiRequest("PUT", `/api/shop/material-requests/${id}`, { status: "completed" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/material-requests"] });
      toast({ description: "Request marked as completed" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to complete request" });
    },
  });

  const createScheduleMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/shop/schedule", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ description: "Schedule item created successfully" });
      resetScheduleForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to create schedule item" });
    },
  });

  const updateScheduleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/shop/schedule/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ description: "Schedule item updated successfully" });
      resetScheduleForm();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to update schedule item" });
    },
  });

  const completeScheduleMutation = useMutation({
    mutationFn: (id: string) => 
      apiRequest("PUT", `/api/shop/schedule/${id}`, { status: "completed" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ description: "Task marked as completed" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to complete task" });
    },
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (id: string) => 
      apiRequest("DELETE", `/api/shop/schedule/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ description: "Task deleted successfully" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to delete task" });
    },
  });

  // Shop drawing upload mutations
  const createShopDrawingMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/job-plans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-plans"] });
      toast({ description: "Shop drawing uploaded successfully" });
    },
    onError: (error) => {
      console.error("Shop drawing upload error:", error);
      toast({ variant: "destructive", description: "Failed to upload shop drawing" });
    },
  });

  const deleteShopDrawingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/job-plans/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-plans"] });
      toast({ description: "Shop drawing deleted successfully" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Failed to delete shop drawing" });
    },
  });

  // Form helpers
  const resetMaterialForm = () => {
    setMaterialForm({
      name: "",
      type: "lumber",
      currentStock: "",
      minimumStock: "",
      unit: "board_feet",
      supplier: "",
      unitCost: "",
      notes: "",
    });
    setEditingMaterial(null);
    setShowMaterialForm(false);
  };

  const resetRequestForm = () => {
    setRequestForm({
      jobId: "",
      materialName: "",
      materialId: "",
      quantityNeeded: "",
      priority: "normal",
      neededBy: "",
      notes: "",
    });
    setEditingRequest(null);
    setShowRequestForm(false);
  };

  const resetScheduleForm = () => {
    setScheduleForm({
      jobId: "",
      taskDescription: "",
      assignedTo: "",
      scheduledDate: "",
      estimatedHours: "",
      notes: "",
    });
    setEditingSchedule(null);
    setShowScheduleForm(false);
  };

  // Upload handlers for shop drawings
  const handleGetUploadParameters = async () => {
    try {
      const response = await fetch("/api/objects/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json() as { uploadURL: string };
      return {
        method: 'PUT' as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error("Error getting upload parameters:", error);
      toast({ variant: "destructive", description: "Failed to get upload URL" });
      throw error;
    }
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const fileName = uploadedFile.name || 'drawing.pdf';
      const uploadURL = uploadedFile.uploadURL;
      
      // Create job plan entry for the shop drawing
      createShopDrawingMutation.mutate({
        planFileURL: uploadURL,
        jobId: null, // No specific job for shop drawings
        planType: "shop_drawing",
        fileName: fileName,
      });
    }
  };

  const handleEditMaterial = (material: ShopMaterial) => {
    setEditingMaterial(material);
    setMaterialForm({
      name: material.name,
      type: material.type,
      currentStock: material.currentStock?.toString() || "",
      minimumStock: material.minimumStock?.toString() || "",
      unit: material.unit,
      supplier: material.supplier || "",
      unitCost: material.unitCost?.toString() || "",
      notes: material.notes || "",
    });
    setShowMaterialForm(true);
  };

  const handleEditRequest = (request: MaterialRequest) => {
    setEditingRequest(request);
    setRequestForm({
      jobId: request.jobId || "",
      materialName: request.materialName,
      materialId: request.materialId || "",
      quantityNeeded: request.quantityNeeded?.toString() || "",
      priority: request.priority,
      neededBy: request.neededBy ? new Date(request.neededBy).toISOString().split('T')[0] : "",
      notes: request.notes || "",
    });
    setShowRequestForm(true);
  };

  const handleEditSchedule = (scheduleItem: ShopSchedule) => {
    setEditingSchedule(scheduleItem);
    setScheduleForm({
      jobId: scheduleItem.jobId || "",
      taskDescription: scheduleItem.taskDescription,
      assignedTo: scheduleItem.assignedTo || "",
      scheduledDate: scheduleItem.scheduledDate ? new Date(scheduleItem.scheduledDate).toISOString().split('T')[0] : "",
      estimatedHours: scheduleItem.estimatedHours?.toString() || "",
      notes: scheduleItem.notes || "",
    });
    setShowScheduleForm(true);
  };

  const handleMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...materialForm,
      currentStock: materialForm.currentStock ? parseFloat(materialForm.currentStock) : null,
      minimumStock: materialForm.minimumStock ? parseFloat(materialForm.minimumStock) : null,
      unitCost: materialForm.unitCost ? parseFloat(materialForm.unitCost) : null,
      requestedBy: user?.id,
    };

    if (editingMaterial) {
      updateMaterialMutation.mutate({ id: editingMaterial.id, data });
    } else {
      createMaterialMutation.mutate(data);
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...requestForm,
      quantityNeeded: requestForm.quantityNeeded ? parseFloat(requestForm.quantityNeeded) : null,
      neededBy: requestForm.neededBy ? new Date(requestForm.neededBy) : null,
      requestedBy: user?.id,
    };

    if (editingRequest) {
      updateRequestMutation.mutate({ id: editingRequest.id, data });
    } else {
      createRequestMutation.mutate(data);
    }
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      jobId: scheduleForm.jobId || null,
      taskName: scheduleForm.taskDescription, // Map taskDescription to taskName for backend
      assignedTo: scheduleForm.assignedTo || null,
      scheduledDate: new Date(scheduleForm.scheduledDate),
      estimatedHours: scheduleForm.estimatedHours ? parseFloat(scheduleForm.estimatedHours) : null,
      description: scheduleForm.notes || null, // Map notes to description for backend
    };

    if (editingSchedule) {
      updateScheduleMutation.mutate({ id: editingSchedule.id, data });
    } else {
      createScheduleMutation.mutate(data);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: "secondary",
      ordered: "outline",
      received: "default",
      completed: "default",
      scheduled: "secondary",
      in_progress: "outline",
    } as const;

    return <Badge variant={variants[status as keyof typeof variants] || "secondary"}>{status}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      urgent: "destructive",
      high: "outline",
      normal: "secondary",
      low: "outline",
    } as const;

    return <Badge variant={variants[priority as keyof typeof variants] || "secondary"}>{priority}</Badge>;
  };

  // Filter data based on search
  const filteredMaterials = materials.filter(material =>
    material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    material.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    material.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRequests = requests.filter(request =>
    request.materialName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    request.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSchedule = schedule.filter(item =>
    item.taskDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Separate active and completed items
  const activeRequests = filteredRequests.filter(req => req.status !== "completed");
  const completedRequests = filteredRequests.filter(req => req.status === "completed");
  
  const activeSchedule = filteredSchedule.filter(item => item.status !== "completed");
  const completedSchedule = filteredSchedule.filter(item => item.status === "completed");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile-Optimized Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="px-3 sm:px-4 py-3">
          <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center space-x-3">
              <Link href="/" className="flex-shrink-0">
                <Button variant="ghost" size="sm" className="py-2 px-3">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Back to Home</span>
                  <span className="sm:hidden">Home</span>
                </Button>
              </Link>
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Wrench className="text-white" size={20} />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Shop Management</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Materials, Requests & Scheduling</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-3 sm:px-4 py-4">
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search materials, requests, or tasks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 text-base"
            />
          </div>
        </div>

        {/* Mobile-Optimized Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-7 gap-0.5 h-auto p-1 bg-gray-100 dark:bg-gray-800">
            <TabsTrigger value="materials" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <Package className="h-3 w-3 mb-1" />
              <span>Materials</span>
            </TabsTrigger>
            <TabsTrigger value="requests" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <ClipboardList className="h-3 w-3 mb-1" />
              <span>Requests</span>
            </TabsTrigger>
            <TabsTrigger value="prior-requests" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <Archive className="h-3 w-3 mb-1" />
              <span>Prior</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <Calendar className="h-3 w-3 mb-1" />
              <span>Schedule</span>
            </TabsTrigger>
            <TabsTrigger value="done" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <CheckCircle className="h-3 w-3 mb-1" />
              <span>Done</span>
            </TabsTrigger>
            <TabsTrigger value="drawings" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <FileText className="h-3 w-3 mb-1" />
              <span>Drawings</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
              <Settings className="h-3 w-3 mb-1" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Materials Tab */}
          <TabsContent value="materials" className="mt-4">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Shop Materials</h2>
                <Button onClick={() => setShowMaterialForm(true)} className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Material
                </Button>
              </div>

              {materialsLoading ? (
                <div className="text-center py-8">Loading materials...</div>
              ) : (
                <div className="grid gap-4">
                  {filteredMaterials.map((material) => (
                    <Card key={material.id} className="w-full">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-900 dark:text-white truncate">{material.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">{material.type}</p>
                            <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
                              <span>Stock: {material.currentStock || 0} {material.unit}</span>
                              <span>Min: {material.minimumStock || 0}</span>
                              {material.unitCost && <span>${material.unitCost}</span>}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {material.currentStock && material.minimumStock && 
                             parseFloat(material.currentStock) <= parseFloat(material.minimumStock) && (
                              <AlertTriangle className="h-4 w-4 text-orange-500" />
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditMaterial(material)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Active Requests Tab */}
          <TabsContent value="requests" className="mt-4">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Material Requests</h2>
                <Button onClick={() => setShowRequestForm(true)} className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  New Request
                </Button>
              </div>

              {requestsLoading ? (
                <div className="text-center py-8">Loading requests...</div>
              ) : (
                <div className="grid gap-4">
                  {activeRequests.map((request) => (
                    <Card key={request.id} className="w-full">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="font-medium text-gray-900 dark:text-white">{request.materialName}</h3>
                              {getStatusBadge(request.status)}
                              {getPriorityBadge(request.priority)}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Qty: {request.quantityNeeded}
                              {request.neededBy && ` • Due: ${new Date(request.neededBy).toLocaleDateString()}`}
                            </p>
                            {request.notes && (
                              <p className="text-xs text-gray-500 mt-1">{request.notes}</p>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => completeRequestMutation.mutate(request.id)}
                              disabled={completeRequestMutation.isPending}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Complete
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditRequest(request)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Completed Requests Tab */}
          <TabsContent value="prior-requests" className="mt-4">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Completed Requests</h2>
              
              <div className="grid gap-4">
                {completedRequests.map((request) => (
                  <Card key={request.id} className="w-full opacity-75">
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-medium text-gray-900 dark:text-white">{request.materialName}</h3>
                            {getStatusBadge(request.status)}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Qty: {request.quantityNeeded}
                            {request.neededBy && ` • Due: ${new Date(request.neededBy).toLocaleDateString()}`}
                          </p>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Active Schedule Tab */}
          <TabsContent value="schedule" className="mt-4">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Shop Schedule</h2>
                <Button onClick={() => setShowScheduleForm(true)} className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  New Task
                </Button>
              </div>

              {scheduleLoading ? (
                <div className="text-center py-8">Loading schedule...</div>
              ) : (
                <div className="grid gap-4">
                  {activeSchedule.map((item) => (
                    <Card key={item.id} className="w-full">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="font-medium text-gray-900 dark:text-white">{item.taskDescription}</h3>
                              {getStatusBadge(item.status)}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Due: {new Date(item.scheduledDate).toLocaleDateString()}
                              {item.estimatedHours && ` • Est: ${item.estimatedHours}h`}
                            </p>
                            {item.notes && (
                              <p className="text-xs text-gray-500 mt-1">{item.notes}</p>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => completeScheduleMutation.mutate(item.id)}
                              disabled={completeScheduleMutation.isPending}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Complete
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditSchedule(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Completed Schedule Tab */}
          <TabsContent value="done" className="mt-4">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Completed Tasks</h2>
              
              <div className="grid gap-4">
                {completedSchedule.map((item) => (
                  <Card key={item.id} className="w-full opacity-75">
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-medium text-gray-900 dark:text-white">{item.taskDescription}</h3>
                            {getStatusBadge(item.status)}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Completed: {new Date(item.scheduledDate).toLocaleDateString()}
                            {item.actualHours && ` • Actual: ${item.actualHours}h`}
                            {item.estimatedHours && ` (Est: ${item.estimatedHours}h)`}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteScheduleMutation.mutate(item.id)}
                            disabled={deleteScheduleMutation.isPending}
                            className="text-red-600 border-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Shop Drawings Tab */}
          <TabsContent value="drawings" className="mt-4">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Shop Drawings</h2>
                
                {/* Upload Button */}
                <ObjectUploader
                  maxNumberOfFiles={5}
                  maxFileSize={52428800} // 50MB
                  acceptedFileTypes={['.pdf', '.dwg', '.jpg', '.png']}
                  onGetUploadParameters={handleGetUploadParameters}
                  onComplete={handleUploadComplete}
                  buttonClassName="flex items-center gap-2 py-3 px-4"
                >
                  <Upload className="h-4 w-4" />
                  Upload Drawing
                </ObjectUploader>
              </div>
              
              {shopDrawings.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Shop Drawings</h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Upload your first shop drawing to get started.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {shopDrawings.map((drawing) => (
                    <Card key={drawing.id} className="w-full">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-900 dark:text-white">{drawing.title || drawing.fileName}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Type: {drawing.planType} • Uploaded: {new Date(drawing.uploadedAt).toLocaleDateString()}
                            </p>
                            {drawing.notes && (
                              <p className="text-xs text-gray-500 mt-1">{drawing.notes}</p>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => window.open(drawing.filePath || '', '_blank')}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                const link = document.createElement('a');
                                link.href = drawing.filePath || '';
                                link.download = drawing.fileName || '';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => {
                                if (window.confirm('Are you sure you want to delete this drawing? This action cannot be undone.')) {
                                  deleteShopDrawingMutation.mutate(drawing.id);
                                }
                              }}
                              disabled={deleteShopDrawingMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="mt-4">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Shop Settings</h2>
              
              <Card>
                <CardHeader>
                  <CardTitle>Shop Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Configure shop settings, material categories, and default values.
                  </p>
                  <Button variant="outline" className="w-full sm:w-auto">
                    <Settings className="h-4 w-4 mr-2" />
                    Manage Settings
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Material Form Dialog */}
      <Dialog open={showMaterialForm} onOpenChange={setShowMaterialForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingMaterial ? "Edit Material" : "Add Material"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleMaterialSubmit} className="space-y-4">
            <div className="grid gap-4">
              <div>
                <Label htmlFor="name">Material Name</Label>
                <Input
                  id="name"
                  value={materialForm.name}
                  onChange={(e) => setMaterialForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="type">Type</Label>
                <Select
                  value={materialForm.type}
                  onValueChange={(value) => setMaterialForm(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lumber">Lumber</SelectItem>
                    <SelectItem value="plywood">Plywood</SelectItem>
                    <SelectItem value="hardware">Hardware</SelectItem>
                    <SelectItem value="consumable">Consumable</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currentStock">Current Stock</Label>
                  <Input
                    id="currentStock"
                    type="number"
                    step="0.01"
                    value={materialForm.currentStock}
                    onChange={(e) => setMaterialForm(prev => ({ ...prev, currentStock: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="minimumStock">Minimum Stock</Label>
                  <Input
                    id="minimumStock"
                    type="number"
                    step="0.01"
                    value={materialForm.minimumStock}
                    onChange={(e) => setMaterialForm(prev => ({ ...prev, minimumStock: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="unit">Unit</Label>
                  <Select
                    value={materialForm.unit}
                    onValueChange={(value) => setMaterialForm(prev => ({ ...prev, unit: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="board_feet">Board Feet</SelectItem>
                      <SelectItem value="sheets">Sheets</SelectItem>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="linear_feet">Linear Feet</SelectItem>
                      <SelectItem value="square_feet">Square Feet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="unitCost">Unit Cost ($)</Label>
                  <Input
                    id="unitCost"
                    type="number"
                    step="0.01"
                    value={materialForm.unitCost}
                    onChange={(e) => setMaterialForm(prev => ({ ...prev, unitCost: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="supplier">Supplier</Label>
                <Input
                  id="supplier"
                  value={materialForm.supplier}
                  onChange={(e) => setMaterialForm(prev => ({ ...prev, supplier: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={materialForm.notes}
                  onChange={(e) => setMaterialForm(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
              <Button type="button" variant="outline" onClick={resetMaterialForm}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMaterialMutation.isPending || updateMaterialMutation.isPending}
              >
                {editingMaterial ? "Update" : "Add"} Material
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request Form Dialog */}
      <Dialog open={showRequestForm} onOpenChange={setShowRequestForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRequest ? "Edit Request" : "New Request"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <div className="grid gap-4">
              <div>
                <Label htmlFor="materialName">Material Name</Label>
                <Input
                  id="materialName"
                  value={requestForm.materialName}
                  onChange={(e) => setRequestForm(prev => ({ ...prev, materialName: e.target.value }))}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="jobId">Job (Optional)</Label>
                <Select
                  value={requestForm.jobId || "none"}
                  onValueChange={(value) => setRequestForm(prev => ({ ...prev, jobId: value === "none" ? "" : value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select job" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific job</SelectItem>
                    {jobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>{job.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quantityNeeded">Quantity</Label>
                  <Input
                    id="quantityNeeded"
                    type="number"
                    step="0.01"
                    value={requestForm.quantityNeeded}
                    onChange={(e) => setRequestForm(prev => ({ ...prev, quantityNeeded: e.target.value }))}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={requestForm.priority}
                    onValueChange={(value) => setRequestForm(prev => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="neededBy">Needed By</Label>
                <Input
                  id="neededBy"
                  type="date"
                  value={requestForm.neededBy}
                  onChange={(e) => setRequestForm(prev => ({ ...prev, neededBy: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={requestForm.notes}
                  onChange={(e) => setRequestForm(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
              <Button type="button" variant="outline" onClick={resetRequestForm}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createRequestMutation.isPending || updateRequestMutation.isPending}
              >
                {editingRequest ? "Update" : "Create"} Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Schedule Form Dialog */}
      <Dialog open={showScheduleForm} onOpenChange={setShowScheduleForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingSchedule ? "Edit Task" : "New Task"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <div className="grid gap-4">
              <div>
                <Label htmlFor="taskDescription">Task Description</Label>
                <Input
                  id="taskDescription"
                  value={scheduleForm.taskDescription}
                  onChange={(e) => setScheduleForm(prev => ({ ...prev, taskDescription: e.target.value }))}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="jobId">Job (Optional)</Label>
                <Select
                  value={scheduleForm.jobId || "none"}
                  onValueChange={(value) => setScheduleForm(prev => ({ ...prev, jobId: value === "none" ? "" : value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select job" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific job</SelectItem>
                    {jobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>{job.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="assignedTo">Assigned To</Label>
                <Select
                  value={scheduleForm.assignedTo || "none"}
                  onValueChange={(value) => setScheduleForm(prev => ({ ...prev, assignedTo: value === "none" ? "" : value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {employees.map((employee) => (
                      <SelectItem key={employee.id} value={employee.id}>
                        {employee.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="scheduledDate">Scheduled Date</Label>
                  <Input
                    id="scheduledDate"
                    type="date"
                    value={scheduleForm.scheduledDate}
                    onChange={(e) => setScheduleForm(prev => ({ ...prev, scheduledDate: e.target.value }))}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="estimatedHours">Est. Hours</Label>
                  <Input
                    id="estimatedHours"
                    type="number"
                    step="0.5"
                    value={scheduleForm.estimatedHours}
                    onChange={(e) => setScheduleForm(prev => ({ ...prev, estimatedHours: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
              <Button type="button" variant="outline" onClick={resetScheduleForm}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createScheduleMutation.isPending || updateScheduleMutation.isPending}
              >
                {editingSchedule ? "Update" : "Create"} Task
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}