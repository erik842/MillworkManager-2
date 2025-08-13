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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Package, Plus, Calendar, AlertTriangle, Clock, FileText, CheckCircle, X, Edit, Save, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { 
  ShopMaterial, 
  MaterialRequest, 
  ShopSchedule, 
  JobPlan,
  InsertShopMaterial, 
  InsertMaterialRequest, 
  InsertShopSchedule,
  InsertJobPlan,
  Job,
  Employee 
} from "@shared/schema";
import { 
  insertShopMaterialSchema, 
  insertMaterialRequestSchema, 
  insertShopScheduleSchema,
  insertJobPlanSchema
} from "@shared/schema";
import { ObjectUploader } from "./ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { useAuth } from "@/hooks/use-auth";

export default function Shop() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("materials");
  
  // Modals and editing states
  const [showMaterialDialog, setShowMaterialDialog] = useState(false);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showDrawingDialog, setShowDrawingDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Fetch data
  const { data: materials = [], isLoading: materialsLoading } = useQuery<ShopMaterial[]>({
    queryKey: ["/api/shop/materials"],
  });

  const { data: requests = [], isLoading: requestsLoading } = useQuery<MaterialRequest[]>({
    queryKey: ["/api/shop/requests"],
  });

  const { data: schedule = [], isLoading: scheduleLoading } = useQuery<ShopSchedule[]>({
    queryKey: ["/api/shop/schedule"],
  });

  const { data: drawings = [], isLoading: drawingsLoading } = useQuery<JobPlan[]>({
    queryKey: ["/api/shop/drawings"],
  });

  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Material form
  const materialForm = useForm<InsertShopMaterial>({
    resolver: zodResolver(insertShopMaterialSchema),
    defaultValues: {
      name: "",
      type: "lumber",
      currentStock: "0",
      minimumStock: "0",
      unit: "board_feet",
      supplier: "",
      unitCost: "0",
      notes: "",
    },
  });

  // Request form
  const requestForm = useForm<InsertMaterialRequest>({
    resolver: zodResolver(insertMaterialRequestSchema),
    defaultValues: {
      materialName: "",
      quantityNeeded: "0",
      priority: "normal",
      status: "pending",
      requestedBy: user?.id || "",
      notes: "",
    },
  });

  // Schedule form
  const scheduleForm = useForm<InsertShopSchedule>({
    resolver: zodResolver(insertShopScheduleSchema),
    defaultValues: {
      taskDescription: "",
      scheduledDate: new Date(),
      estimatedHours: "0",
      status: "scheduled",
      notes: "",
    },
  });

  // Drawing form
  const drawingForm = useForm<InsertJobPlan>({
    resolver: zodResolver(insertJobPlanSchema),
    defaultValues: {
      planType: "shop_drawing",
      title: "",
      notes: "",
    },
  });

  // Mutations
  const createMaterialMutation = useMutation({
    mutationFn: (data: InsertShopMaterial) => apiRequest("/api/shop/materials", { method: "POST", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      setShowMaterialDialog(false);
      materialForm.reset();
      toast({ title: "Material added successfully" });
    },
    onError: () => toast({ title: "Failed to add material", variant: "destructive" }),
  });

  const updateMaterialMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: InsertShopMaterial }) =>
      apiRequest(`/api/shop/materials/${id}`, { method: "PATCH", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      setEditingItem(null);
      toast({ title: "Material updated successfully" });
    },
    onError: () => toast({ title: "Failed to update material", variant: "destructive" }),
  });

  const createRequestMutation = useMutation({
    mutationFn: (data: InsertMaterialRequest) => apiRequest("/api/shop/requests", { method: "POST", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/requests"] });
      setShowRequestDialog(false);
      requestForm.reset();
      toast({ title: "Material request created successfully" });
    },
    onError: () => toast({ title: "Failed to create request", variant: "destructive" }),
  });

  const updateRequestMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertMaterialRequest> }) =>
      apiRequest(`/api/shop/requests/${id}`, { method: "PATCH", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/requests"] });
      toast({ title: "Request updated successfully" });
    },
    onError: () => toast({ title: "Failed to update request", variant: "destructive" }),
  });

  const createScheduleMutation = useMutation({
    mutationFn: (data: InsertShopSchedule) => apiRequest("/api/shop/schedule", { method: "POST", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      setShowScheduleDialog(false);
      scheduleForm.reset();
      toast({ title: "Schedule item added successfully" });
    },
    onError: () => toast({ title: "Failed to add schedule item", variant: "destructive" }),
  });

  const updateScheduleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertShopSchedule> }) =>
      apiRequest(`/api/shop/schedule/${id}`, { method: "PATCH", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ title: "Schedule updated successfully" });
    },
    onError: () => toast({ title: "Failed to update schedule", variant: "destructive" }),
  });

  const createDrawingMutation = useMutation({
    mutationFn: (data: InsertJobPlan) => apiRequest("/api/shop/drawings", { method: "POST", body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/drawings"] });
      setShowDrawingDialog(false);
      drawingForm.reset();
      toast({ title: "Shop drawing added successfully" });
    },
    onError: () => toast({ title: "Failed to add drawing", variant: "destructive" }),
  });

  // Helper functions
  const getStockStatus = (material: ShopMaterial) => {
    const current = parseFloat(material.currentStock || "0");
    const minimum = parseFloat(material.minimumStock || "0");
    if (current <= minimum) return "low";
    if (current <= minimum * 1.5) return "warning";
    return "good";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-red-500";
      case "high": return "bg-orange-500";
      case "normal": return "bg-blue-500";
      case "low": return "bg-gray-500";
      default: return "bg-blue-500";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": case "done": case "received": return "bg-green-500";
      case "in_progress": case "ordered": return "bg-yellow-500";
      case "scheduled": case "pending": return "bg-blue-500";
      default: return "bg-gray-500";
    }
  };

  const handleFileUpload = (result: UploadResult<any, any>) => {
    if (result.successful.length > 0) {
      const file = result.successful[0];
      drawingForm.setValue("fileName", file.name);
      drawingForm.setValue("fileUrl", file.url || "");
      drawingForm.setValue("filePath", file.url || "");
    }
  };

  // Filter functions
  const filteredMaterials = materials.filter(material =>
    material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    material.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeRequests = requests.filter(req => req.status !== "complete");
  const priorRequests = requests.filter(req => req.status === "complete");

  const activeSchedule = schedule.filter(item => item.status !== "done");
  const doneSchedule = schedule.filter(item => item.status === "done");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center sm:text-left">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Shop Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage materials, requests, schedule, and shop drawings
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <Input
            placeholder="Search materials, requests, or tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md mx-auto sm:mx-0"
          />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:flex lg:w-auto mb-6 h-auto">
            <TabsTrigger value="materials" className="py-3 text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Materials</span>
              <span className="sm:hidden">Items</span>
            </TabsTrigger>
            <TabsTrigger value="requests" className="py-3 text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Requests</span>
              <span className="sm:hidden">Req</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="py-3 text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Schedule</span>
              <span className="sm:hidden">Sched</span>
            </TabsTrigger>
            <TabsTrigger value="drawings" className="py-3 text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Drawings</span>
              <span className="sm:hidden">Draw</span>
            </TabsTrigger>
          </TabsList>

          {/* Materials Tab */}
          <TabsContent value="materials" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Materials Inventory ({filteredMaterials.length})
              </h2>
              <Dialog open={showMaterialDialog} onOpenChange={setShowMaterialDialog}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto py-3">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Material
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Material</DialogTitle>
                  </DialogHeader>
                  <Form {...materialForm}>
                    <form onSubmit={materialForm.handleSubmit((data) => createMaterialMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={materialForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Material Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={materialForm.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="lumber">Lumber</SelectItem>
                                <SelectItem value="plywood">Plywood</SelectItem>
                                <SelectItem value="hardware">Hardware</SelectItem>
                                <SelectItem value="consumable">Consumable</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={materialForm.control}
                          name="currentStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Current Stock</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={materialForm.control}
                          name="minimumStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Minimum Stock</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={materialForm.control}
                        name="unit"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Unit</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="board_feet">Board Feet</SelectItem>
                                <SelectItem value="sheets">Sheets</SelectItem>
                                <SelectItem value="pieces">Pieces</SelectItem>
                                <SelectItem value="linear_feet">Linear Feet</SelectItem>
                                <SelectItem value="pounds">Pounds</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={materialForm.control}
                        name="supplier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Supplier</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={materialForm.control}
                        name="unitCost"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Unit Cost ($)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={materialForm.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full py-3" 
                        disabled={createMaterialMutation.isPending}
                      >
                        {createMaterialMutation.isPending ? "Adding..." : "Add Material"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            {materialsLoading ? (
              <div className="text-center py-8">Loading materials...</div>
            ) : (
              <div className="grid gap-4">
                {filteredMaterials.map((material) => (
                  <Card key={material.id} className="p-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">{material.name}</h3>
                          <Badge variant="outline" className="text-xs">
                            {material.type}
                          </Badge>
                          <Badge 
                            className={`text-white text-xs ${
                              getStockStatus(material) === "low" ? "bg-red-500" :
                              getStockStatus(material) === "warning" ? "bg-yellow-500" : "bg-green-500"
                            }`}
                          >
                            {getStockStatus(material) === "low" ? "Low Stock" :
                             getStockStatus(material) === "warning" ? "Warning" : "Good"}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <div>
                            <span className="font-medium">Current:</span> {material.currentStock} {material.unit}
                          </div>
                          <div>
                            <span className="font-medium">Minimum:</span> {material.minimumStock} {material.unit}
                          </div>
                          <div>
                            <span className="font-medium">Unit Cost:</span> ${material.unitCost}
                          </div>
                          <div>
                            <span className="font-medium">Supplier:</span> {material.supplier || "N/A"}
                          </div>
                        </div>
                        {material.notes && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{material.notes}</p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingItem(material)}
                        className="py-2"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Material Requests Tab */}
          <TabsContent value="requests" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Material Requests
              </h2>
              <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto py-3">
                    <Plus className="h-4 w-4 mr-2" />
                    New Request
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Create Material Request</DialogTitle>
                  </DialogHeader>
                  <Form {...requestForm}>
                    <form onSubmit={requestForm.handleSubmit((data) => createRequestMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={requestForm.control}
                        name="materialName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Material Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={requestForm.control}
                        name="quantityNeeded"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity Needed</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={requestForm.control}
                        name="priority"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Priority</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="urgent">Urgent</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="normal">Normal</SelectItem>
                                <SelectItem value="low">Low</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={requestForm.control}
                        name="jobId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Job (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select job" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">No specific job</SelectItem>
                                {jobs.map((job) => (
                                  <SelectItem key={job.id} value={job.id}>
                                    {job.name || job.jobNumber}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={requestForm.control}
                        name="neededBy"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Needed By (Optional)</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} value={field.value?.toString().split('T')[0] || ""} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={requestForm.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full py-3" 
                        disabled={createRequestMutation.isPending}
                      >
                        {createRequestMutation.isPending ? "Creating..." : "Create Request"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <Tabs defaultValue="active" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="active">Active ({activeRequests.length})</TabsTrigger>
                <TabsTrigger value="prior">Prior ({priorRequests.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="active">
                {requestsLoading ? (
                  <div className="text-center py-8">Loading requests...</div>
                ) : (
                  <div className="grid gap-4">
                    {activeRequests.map((request) => (
                      <Card key={request.id} className="p-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-semibold text-lg">{request.materialName}</h3>
                              <Badge className={`text-white text-xs ${getPriorityColor(request.priority || "normal")}`}>
                                {request.priority}
                              </Badge>
                              <Badge className={`text-white text-xs ${getStatusColor(request.status || "pending")}`}>
                                {request.status}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600 dark:text-gray-400">
                              <div>
                                <span className="font-medium">Quantity:</span> {request.quantityNeeded}
                              </div>
                              <div>
                                <span className="font-medium">Needed By:</span>{" "}
                                {request.neededBy ? new Date(request.neededBy).toLocaleDateString() : "N/A"}
                              </div>
                              <div>
                                <span className="font-medium">Requested:</span>{" "}
                                {new Date(request.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                            {request.notes && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{request.notes}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {request.status === "pending" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateRequestMutation.mutate({ 
                                  id: request.id, 
                                  data: { status: "ordered" } 
                                })}
                                className="py-2"
                              >
                                Mark Ordered
                              </Button>
                            )}
                            {request.status === "ordered" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateRequestMutation.mutate({ 
                                  id: request.id, 
                                  data: { status: "complete" } 
                                })}
                                className="py-2"
                              >
                                Mark Complete
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="prior">
                <div className="grid gap-4">
                  {priorRequests.map((request) => (
                    <Card key={request.id} className="p-4 opacity-75">
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg">{request.materialName}</h3>
                            <Badge className="bg-green-500 text-white text-xs">
                              Complete
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <div>
                              <span className="font-medium">Quantity:</span> {request.quantityNeeded}
                            </div>
                            <div>
                              <span className="font-medium">Completed:</span>{" "}
                              {new Date(request.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Schedule Tab */}
          <TabsContent value="schedule" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Shop Schedule
              </h2>
              <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto py-3">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Task
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add Schedule Task</DialogTitle>
                  </DialogHeader>
                  <Form {...scheduleForm}>
                    <form onSubmit={scheduleForm.handleSubmit((data) => createScheduleMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={scheduleForm.control}
                        name="taskDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Task Description</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={scheduleForm.control}
                        name="jobId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Job (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select job" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">No specific job</SelectItem>
                                {jobs.map((job) => (
                                  <SelectItem key={job.id} value={job.id}>
                                    {job.name || job.jobNumber}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={scheduleForm.control}
                        name="assignedTo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Assigned To (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select employee" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">Unassigned</SelectItem>
                                {employees.map((employee) => (
                                  <SelectItem key={employee.id} value={employee.id}>
                                    {employee.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={scheduleForm.control}
                        name="scheduledDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Scheduled Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={scheduleForm.control}
                        name="estimatedHours"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Estimated Hours</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.5" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={scheduleForm.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full py-3" 
                        disabled={createScheduleMutation.isPending}
                      >
                        {createScheduleMutation.isPending ? "Adding..." : "Add Task"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <Tabs defaultValue="active" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="active">Active ({activeSchedule.length})</TabsTrigger>
                <TabsTrigger value="done">Done ({doneSchedule.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="active">
                {scheduleLoading ? (
                  <div className="text-center py-8">Loading schedule...</div>
                ) : (
                  <div className="grid gap-4">
                    {activeSchedule.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="h-4 w-4" />
                              <Badge className={`text-white text-xs ${getStatusColor(item.status || "scheduled")}`}>
                                {item.status}
                              </Badge>
                            </div>
                            <h3 className="font-semibold text-lg mb-2">{item.taskDescription}</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600 dark:text-gray-400">
                              <div>
                                <span className="font-medium">Scheduled:</span>{" "}
                                {new Date(item.scheduledDate).toLocaleDateString()}
                              </div>
                              <div>
                                <span className="font-medium">Estimated:</span> {item.estimatedHours || "0"} hours
                              </div>
                              <div>
                                <span className="font-medium">Assigned:</span>{" "}
                                {employees.find(emp => emp.id === item.assignedTo)?.name || "Unassigned"}
                              </div>
                            </div>
                            {item.notes && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{item.notes}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {item.status === "scheduled" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateScheduleMutation.mutate({ 
                                  id: item.id, 
                                  data: { status: "in_progress" } 
                                })}
                                className="py-2"
                              >
                                Start
                              </Button>
                            )}
                            {item.status === "in_progress" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateScheduleMutation.mutate({ 
                                  id: item.id, 
                                  data: { status: "done" } 
                                })}
                                className="py-2"
                              >
                                Complete
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="done">
                <div className="grid gap-4">
                  {doneSchedule.map((item) => (
                    <Card key={item.id} className="p-4 opacity-75">
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <Badge className="bg-green-500 text-white text-xs">
                              Done
                            </Badge>
                          </div>
                          <h3 className="font-semibold text-lg mb-2">{item.taskDescription}</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <div>
                              <span className="font-medium">Completed:</span>{" "}
                              {new Date(item.scheduledDate).toLocaleDateString()}
                            </div>
                            <div>
                              <span className="font-medium">Hours:</span>{" "}
                              {item.actualHours || item.estimatedHours || "0"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Shop Drawings Tab */}
          <TabsContent value="drawings" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Shop Drawings ({drawings.length})
              </h2>
              <Dialog open={showDrawingDialog} onOpenChange={setShowDrawingDialog}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto py-3">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Drawing
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add Shop Drawing</DialogTitle>
                  </DialogHeader>
                  <Form {...drawingForm}>
                    <form onSubmit={drawingForm.handleSubmit((data) => createDrawingMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={drawingForm.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Drawing Title</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={drawingForm.control}
                        name="jobId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Job (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select job" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">General shop drawing</SelectItem>
                                {jobs.map((job) => (
                                  <SelectItem key={job.id} value={job.id}>
                                    {job.name || job.jobNumber}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="space-y-2">
                        <Label>Upload Drawing File</Label>
                        <ObjectUploader
                          onUploadComplete={handleFileUpload}
                          allowedFileTypes={['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png']}
                          maxFileSize={50}
                          maxNumberOfFiles={1}
                        />
                      </div>

                      <FormField
                        control={drawingForm.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full py-3" 
                        disabled={createDrawingMutation.isPending}
                      >
                        {createDrawingMutation.isPending ? "Adding..." : "Add Drawing"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            {drawingsLoading ? (
              <div className="text-center py-8">Loading drawings...</div>
            ) : (
              <div className="grid gap-4">
                {drawings.map((drawing) => (
                  <Card key={drawing.id} className="p-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-4 w-4" />
                          <h3 className="font-semibold text-lg">{drawing.title}</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <div>
                            <span className="font-medium">File:</span> {drawing.fileName || "No file"}
                          </div>
                          <div>
                            <span className="font-medium">Job:</span>{" "}
                            {drawing.jobId ? 
                              jobs.find(job => job.id === drawing.jobId)?.name || "Unknown Job" : 
                              "General"
                            }
                          </div>
                          <div>
                            <span className="font-medium">Uploaded:</span>{" "}
                            {new Date(drawing.uploadedAt).toLocaleDateString()}
                          </div>
                        </div>
                        {drawing.notes && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{drawing.notes}</p>
                        )}
                      </div>
                      {drawing.fileUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(drawing.fileUrl!, '_blank')}
                          className="py-2"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          View
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}