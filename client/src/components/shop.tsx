import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Search, Plus, Package, AlertTriangle, Calendar, Truck, Calculator, Download, Home, Grid, FileText, Eye } from "lucide-react";
import type { ShopMaterial, MaterialRequest, ShopSchedule, Employee, JobPlan } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";

export default function Shop() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [materialTypeFilter, setMaterialTypeFilter] = useState("all");
  
  // Modal state management
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [showNewRequest, setShowNewRequest] = useState(false);
  const [showScheduleTask, setShowScheduleTask] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<ShopMaterial | null>(null);
  const [editingRequest, setEditingRequest] = useState<MaterialRequest | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<ShopSchedule | null>(null);
  
  // Form state
  const [newMaterial, setNewMaterial] = useState({
    name: "",
    type: "",
    currentStock: "",
    minimumStock: "",
    unit: "",
    unitCost: "",
    supplier: "",
  });
  
  const [newRequest, setNewRequest] = useState({
    materialName: "",
    quantityNeeded: "",
    priority: "normal",
    neededBy: "",
    notes: "",
  });
  
  const [newScheduleItem, setNewScheduleItem] = useState({
    taskName: "",
    description: "",
    assignedTo: "",
    scheduledDate: "",
    priority: "normal",
    estimatedHours: "",
  });

  // Fetch shop materials
  const { data: materials = [], isLoading: loadingMaterials } = useQuery<ShopMaterial[]>({
    queryKey: ["/api/shop/materials"],
  });

  // Fetch material requests
  const { data: requests = [], isLoading: loadingRequests } = useQuery<MaterialRequest[]>({
    queryKey: ["/api/shop/material-requests"],
  });

  // Fetch shop schedule
  const { data: schedule = [], isLoading: loadingSchedule } = useQuery<ShopSchedule[]>({
    queryKey: ["/api/shop/schedule"],
  });

  // Fetch employees for assignments
  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Fetch shop drawings (cabinet plans)
  const { data: shopDrawings = [] } = useQuery<JobPlan[]>({
    queryKey: ["/api/shop/drawings"],
  });

  // Add Material Mutation
  const addMaterialMutation = useMutation({
    mutationFn: async (material: any) => {
      const response = await apiRequest("POST", "/api/shop/materials", {
        ...material,
        currentStock: parseInt(material.currentStock),
        minimumStock: parseInt(material.minimumStock),
        unitCost: parseFloat(material.unitCost),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      toast({ title: "Success", description: "Material added successfully." });
      setShowAddMaterial(false);
      setNewMaterial({ name: "", type: "", currentStock: "", minimumStock: "", unit: "", unitCost: "", supplier: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add material.", variant: "destructive" });
    },
  });

  // Update Material Mutation
  const updateMaterialMutation = useMutation({
    mutationFn: async ({ id, ...material }: any) => {
      const response = await apiRequest("PUT", `/api/shop/materials/${id}`, {
        ...material,
        currentStock: parseInt(material.currentStock),
        minimumStock: parseInt(material.minimumStock),
        unitCost: parseFloat(material.unitCost),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/materials"] });
      toast({ title: "Success", description: "Material updated successfully." });
      setEditingMaterial(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update material.", variant: "destructive" });
    },
  });

  // Add Request Mutation
  const addRequestMutation = useMutation({
    mutationFn: async (request: any) => {
      const response = await apiRequest("POST", "/api/shop/material-requests", {
        ...request,
        quantityNeeded: parseInt(request.quantityNeeded),
        neededBy: request.neededBy || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/material-requests"] });
      toast({ title: "Success", description: "Material request created successfully." });
      setShowNewRequest(false);
      setNewRequest({ materialName: "", quantityNeeded: "", priority: "normal", neededBy: "", notes: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create request.", variant: "destructive" });
    },
  });

  // Update Request Mutation
  const updateRequestMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/shop/material-requests/${id}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/material-requests"] });
      toast({ title: "Success", description: "Request status updated successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update request.", variant: "destructive" });
    },
  });

  // Add Schedule Item Mutation
  const addScheduleMutation = useMutation({
    mutationFn: async (scheduleItem: any) => {
      const response = await apiRequest("POST", "/api/shop/schedule", {
        ...scheduleItem,
        estimatedHours: parseFloat(scheduleItem.estimatedHours) || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ title: "Success", description: "Task scheduled successfully." });
      setShowScheduleTask(false);
      setNewScheduleItem({ taskName: "", description: "", assignedTo: "", scheduledDate: "", priority: "normal", estimatedHours: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to schedule task.", variant: "destructive" });
    },
  });

  // Update Schedule Item Mutation
  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/shop/schedule/${id}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/schedule"] });
      toast({ title: "Success", description: "Schedule status updated successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update schedule.", variant: "destructive" });
    },
  });

  const getStockStatusColor = (current: number, minimum: number) => {
    if (current <= minimum * 0.5) return "bg-error";
    if (current <= minimum) return "bg-warning";
    return "bg-success";
  };

  const getStockStatusLabel = (current: number, minimum: number) => {
    if (current <= minimum * 0.5) return "Critical";
    if (current <= minimum) return "Low";
    return "Good";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-error";
      case "high": return "bg-warning";
      case "normal": return "bg-primary";
      case "low": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-success";
      case "in_progress": return "bg-warning";
      case "scheduled": return "bg-primary";
      case "received": return "bg-success";
      case "ordered": return "bg-warning";
      case "pending": return "bg-gray-500";
      default: return "bg-gray-500";
    }
  };

  const getEmployeeName = (employeeId: string) => {
    return employees.find(emp => emp.id === employeeId)?.name || "Unassigned";
  };

  const filteredMaterials = materials.filter((material) => {
    const matchesSearch = material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         material.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = materialTypeFilter === "all" || material.type === materialTypeFilter;
    return matchesSearch && matchesType;
  });

  const lowStockMaterials = materials.filter(material => 
    parseFloat(material.currentStock || "0") <= parseFloat(material.minimumStock || "0")
  );

  const urgentRequests = requests.filter(request => 
    request.priority === "urgent" || request.priority === "high"
  );

  const todaySchedule = schedule.filter(item => {
    const scheduledDate = new Date(item.scheduledDate).toDateString();
    const today = new Date().toDateString();
    return scheduledDate === today;
  });

  if (loadingMaterials || loadingRequests || loadingSchedule) {
    return <div className="text-center py-8">Loading shop data...</div>;
  }

  return (
    <div className="px-3 sm:px-4 py-4 space-y-6">
      {/* Mobile-Optimized Header with Home Button */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-3 sm:space-y-0">
        <h1 className="text-xl sm:text-2xl font-bold text-center sm:text-left">Shop Management</h1>
        <Link href="/">
          <Button variant="ghost" size="sm" className="w-full sm:w-auto py-3 sm:py-2">
            <Home className="h-4 w-4 mr-2" />
            Home
          </Button>
        </Link>
      </div>

      {/* Mobile-First Shop Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Package className="text-primary" size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Materials</p>
                <p className="text-2xl font-bold">{materials.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-error/10 rounded-lg">
                <AlertTriangle className="text-error" size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Low Stock Items</p>
                <p className="text-2xl font-bold text-error">{lowStockMaterials.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-warning/10 rounded-lg">
                <Truck className="text-warning" size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Urgent Requests</p>
                <p className="text-2xl font-bold text-warning">{urgentRequests.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-success/10 rounded-lg">
                <Calendar className="text-success" size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Today's Tasks</p>
                <p className="text-2xl font-bold text-success">{todaySchedule.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="materials" className="w-full">
        <TabsList className="flex w-full flex-wrap gap-1 h-auto p-2 sm:grid sm:grid-cols-7 sm:h-10 sm:p-1">
          <TabsTrigger value="materials" className="flex-1 min-w-[70px] text-xs sm:text-sm">Materials</TabsTrigger>
          <TabsTrigger value="requests" className="flex-1 min-w-[70px] text-xs sm:text-sm">Requests</TabsTrigger>
          <TabsTrigger value="prior-requests" className="flex-1 min-w-[60px] text-xs sm:text-sm">Prior</TabsTrigger>
          <TabsTrigger value="schedule" className="flex-1 min-w-[70px] text-xs sm:text-sm">Schedule</TabsTrigger>
          <TabsTrigger value="prior-tasks" className="flex-1 min-w-[60px] text-xs sm:text-sm">Done</TabsTrigger>
          <TabsTrigger value="drawings" className="flex-1 min-w-[70px] text-xs sm:text-sm">Drawings</TabsTrigger>
          <TabsTrigger value="cutlists" className="flex-1 min-w-[70px] text-xs sm:text-sm">Cabinetry</TabsTrigger>
        </TabsList>

        <TabsContent value="materials" className="space-y-4">
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Input
                  type="text"
                  placeholder="Search materials..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="text-gray-400" size={16} />
                </div>
              </div>
              <Select value={materialTypeFilter} onValueChange={setMaterialTypeFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="lumber">Lumber</SelectItem>
                  <SelectItem value="plywood">Plywood</SelectItem>
                  <SelectItem value="hardware">Hardware</SelectItem>
                  <SelectItem value="consumable">Consumables</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Dialog open={showAddMaterial} onOpenChange={setShowAddMaterial}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary-dark">
                  <Plus size={16} className="mr-2" />
                  Add Material
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Material</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="material-name">Material Name *</Label>
                    <Input
                      id="material-name"
                      value={newMaterial.name}
                      onChange={(e) => setNewMaterial(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter material name..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="material-type">Type *</Label>
                    <Select value={newMaterial.type} onValueChange={(value) => setNewMaterial(prev => ({ ...prev, type: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select material type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lumber">Lumber</SelectItem>
                        <SelectItem value="hardware">Hardware</SelectItem>
                        <SelectItem value="finish">Finish</SelectItem>
                        <SelectItem value="consumable">Consumables</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="current-stock">Current Stock *</Label>
                      <Input
                        id="current-stock"
                        type="number"
                        value={newMaterial.currentStock}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, currentStock: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="minimum-stock">Minimum Stock *</Label>
                      <Input
                        id="minimum-stock"
                        type="number"
                        value={newMaterial.minimumStock}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, minimumStock: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="unit">Unit</Label>
                      <Input
                        id="unit"
                        value={newMaterial.unit}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, unit: e.target.value }))}
                        placeholder="ea, ft, lf, etc."
                      />
                    </div>
                    <div>
                      <Label htmlFor="unit-cost">Unit Cost</Label>
                      <Input
                        id="unit-cost"
                        type="number"
                        step="0.01"
                        value={newMaterial.unitCost}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, unitCost: e.target.value }))}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="supplier">Supplier</Label>
                    <Input
                      id="supplier"
                      value={newMaterial.supplier}
                      onChange={(e) => setNewMaterial(prev => ({ ...prev, supplier: e.target.value }))}
                      placeholder="Supplier name..."
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button variant="outline" onClick={() => setShowAddMaterial(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => addMaterialMutation.mutate(newMaterial)}
                      disabled={!newMaterial.name || !newMaterial.type || !newMaterial.currentStock || !newMaterial.minimumStock || addMaterialMutation.isPending}
                    >
                      {addMaterialMutation.isPending ? "Adding..." : "Add Material"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Materials Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Material</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Minimum Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMaterials.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-gray-500 py-8">
                        No materials found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMaterials.map((material) => {
                      const current = parseFloat(material.currentStock || "0");
                      const minimum = parseFloat(material.minimumStock || "0");
                      return (
                        <TableRow key={material.id}>
                          <TableCell className="font-medium">{material.name}</TableCell>
                          <TableCell className="capitalize">{material.type}</TableCell>
                          <TableCell>{current} {material.unit}</TableCell>
                          <TableCell>{minimum} {material.unit}</TableCell>
                          <TableCell>
                            <Badge className={`${getStockStatusColor(current, minimum)} text-white`}>
                              {getStockStatusLabel(current, minimum)}
                            </Badge>
                          </TableCell>
                          <TableCell>${parseFloat(material.unitCost || "0").toFixed(2)}</TableCell>
                          <TableCell>{material.supplier || "Not set"}</TableCell>
                          <TableCell>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setEditingMaterial(material)}
                            >
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Edit Material Dialog */}
        {editingMaterial && (
          <Dialog open={!!editingMaterial} onOpenChange={() => setEditingMaterial(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Material</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-material-name">Material Name *</Label>
                  <Input
                    id="edit-material-name"
                    value={editingMaterial.name}
                    onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                    placeholder="Enter material name..."
                  />
                </div>
                <div>
                  <Label htmlFor="edit-material-type">Type *</Label>
                  <Select 
                    value={editingMaterial.type} 
                    onValueChange={(value) => setEditingMaterial(prev => prev ? ({ ...prev, type: value }) : null)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select material type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lumber">Lumber</SelectItem>
                      <SelectItem value="hardware">Hardware</SelectItem>
                      <SelectItem value="finish">Finish</SelectItem>
                      <SelectItem value="consumable">Consumables</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-current-stock">Current Stock *</Label>
                    <Input
                      id="edit-current-stock"
                      type="number"
                      value={editingMaterial.currentStock}
                      onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, currentStock: parseInt(e.target.value) }) : null)}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-minimum-stock">Minimum Stock *</Label>
                    <Input
                      id="edit-minimum-stock"
                      type="number"
                      value={editingMaterial.minimumStock}
                      onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, minimumStock: parseInt(e.target.value) }) : null)}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-unit">Unit</Label>
                    <Input
                      id="edit-unit"
                      value={editingMaterial.unit || ''}
                      onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, unit: e.target.value }) : null)}
                      placeholder="ea, ft, lf, etc."
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-unit-cost">Unit Cost</Label>
                    <Input
                      id="edit-unit-cost"
                      type="number"
                      step="0.01"
                      value={editingMaterial.unitCost || ''}
                      onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, unitCost: e.target.value }) : null)}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="edit-supplier">Supplier</Label>
                  <Input
                    id="edit-supplier"
                    value={editingMaterial.supplier || ''}
                    onChange={(e) => setEditingMaterial(prev => prev ? ({ ...prev, supplier: e.target.value }) : null)}
                    placeholder="Supplier name..."
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" onClick={() => setEditingMaterial(null)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={() => updateMaterialMutation.mutate(editingMaterial)}
                    disabled={!editingMaterial.name || !editingMaterial.type || updateMaterialMutation.isPending}
                  >
                    {updateMaterialMutation.isPending ? "Updating..." : "Update Material"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        <TabsContent value="requests" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Active Material Requests</h3>
            <Dialog open={showNewRequest} onOpenChange={setShowNewRequest}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary-dark">
                  <Plus size={16} className="mr-2" />
                  New Request
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>New Material Request</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="request-material">Material Name *</Label>
                    <Input
                      id="request-material"
                      value={newRequest.materialName}
                      onChange={(e) => setNewRequest(prev => ({ ...prev, materialName: e.target.value }))}
                      placeholder="Enter material name (e.g., 2x4 Lumber, MDF Board, etc.)"
                    />
                  </div>
                  <div>
                    <Label htmlFor="request-quantity">Quantity Needed *</Label>
                    <Input
                      id="request-quantity"
                      type="number"
                      value={newRequest.quantityNeeded}
                      onChange={(e) => setNewRequest(prev => ({ ...prev, quantityNeeded: e.target.value }))}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="request-priority">Priority *</Label>
                    <Select value={newRequest.priority} onValueChange={(value) => setNewRequest(prev => ({ ...prev, priority: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="request-needed-by">Needed By</Label>
                    <Input
                      id="request-needed-by"
                      type="date"
                      value={newRequest.neededBy}
                      onChange={(e) => setNewRequest(prev => ({ ...prev, neededBy: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="request-notes">Notes</Label>
                    <Textarea
                      id="request-notes"
                      value={newRequest.notes}
                      onChange={(e) => setNewRequest(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Additional notes or specifications..."
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button variant="outline" onClick={() => setShowNewRequest(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => addRequestMutation.mutate(newRequest)}
                      disabled={!newRequest.materialName || !newRequest.quantityNeeded || addRequestMutation.isPending}
                    >
                      {addRequestMutation.isPending ? "Creating..." : "Create Request"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Material</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Needed By</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.filter(req => req.status !== 'complete').length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-gray-500 py-8">
                          No material requests
                        </TableCell>
                      </TableRow>
                    ) : (
                      requests.filter(req => req.status !== 'complete').map((request) => (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">
                            {request.materialName || "Unknown Material"}
                          </TableCell>
                          <TableCell>{request.quantityNeeded}</TableCell>
                          <TableCell>
                            <Badge className={`${getPriorityColor(request.priority)} text-white capitalize`}>
                              {request.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {request.neededBy ? new Date(request.neededBy).toLocaleDateString() : "Not set"}
                          </TableCell>
                          <TableCell>{getEmployeeName(request.requestedBy)}</TableCell>
                          <TableCell>
                            {request.notes ? (
                              <div className="text-sm text-gray-600 max-w-[200px] truncate" title={request.notes}>
                                {request.notes}
                              </div>
                            ) : (
                              <span className="text-gray-400">No notes</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(request.status)} text-white capitalize`}>
                              {request.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={request.status}
                              onValueChange={(status) => updateRequestMutation.mutate({ id: request.id, status })}
                            >
                              <SelectTrigger className="w-[120px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="ordered">Ordered</SelectItem>
                                <SelectItem value="received">Received</SelectItem>
                                <SelectItem value="complete">Complete</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {requests.filter(req => req.status !== 'complete').length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No material requests
                </CardContent>
              </Card>
            ) : (
              requests.filter(req => req.status !== 'complete').map((request) => (
                <Card key={request.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg">{request.materialName || "Unknown Material"}</h4>
                        <p className="text-sm text-gray-600">Qty: {request.quantityNeeded}</p>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <Badge className={`${getPriorityColor(request.priority)} text-white capitalize`}>
                          {request.priority}
                        </Badge>
                        <Badge className={`${getStatusColor(request.status)} text-white capitalize`}>
                          {request.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div>
                        <span className="font-medium">Needed By: </span>
                        <span className="text-gray-600">
                          {request.neededBy ? new Date(request.neededBy).toLocaleDateString() : "Not set"}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium">Requested By: </span>
                        <span className="text-gray-600">{getEmployeeName(request.requestedBy)}</span>
                      </div>
                      {request.notes && (
                        <div>
                          <span className="font-medium">Notes: </span>
                          <span className="text-gray-600">{request.notes}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="pt-2 border-t">
                      <Select
                        value={request.status}
                        onValueChange={(status) => updateRequestMutation.mutate({ id: request.id, status })}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Update Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="ordered">Ordered</SelectItem>
                          <SelectItem value="received">Received</SelectItem>
                          <SelectItem value="complete">Complete</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="prior-requests" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Prior Material Requests</h3>
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Material</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Needed By</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Completed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.filter(req => req.status === 'complete').length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-gray-500 py-8">
                          No completed material requests
                        </TableCell>
                      </TableRow>
                    ) : (
                      requests.filter(req => req.status === 'complete').map((request) => (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">
                            {request.materialName || "Unknown Material"}
                          </TableCell>
                          <TableCell>{request.quantityNeeded}</TableCell>
                          <TableCell>
                            <Badge className={`${getPriorityColor(request.priority)} text-white capitalize`}>
                              {request.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {request.neededBy ? new Date(request.neededBy).toLocaleDateString() : "Not set"}
                          </TableCell>
                          <TableCell>{getEmployeeName(request.requestedBy)}</TableCell>
                          <TableCell>
                            {request.notes ? (
                              <div className="text-sm text-gray-600 max-w-[200px] truncate" title={request.notes}>
                                {request.notes}
                              </div>
                            ) : (
                              <span className="text-gray-400">No notes</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-green-500 text-white">
                              Complete
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-gray-500">
                              {new Date(request.createdAt).toLocaleDateString()}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {requests.filter(req => req.status === 'complete').length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No completed material requests
                </CardContent>
              </Card>
            ) : (
              requests.filter(req => req.status === 'complete').map((request) => (
                <Card key={request.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg">{request.materialName || "Unknown Material"}</h4>
                        <p className="text-sm text-gray-600">Qty: {request.quantityNeeded}</p>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <Badge className={`${getPriorityColor(request.priority)} text-white capitalize`}>
                          {request.priority}
                        </Badge>
                        <Badge className="bg-green-500 text-white">
                          Complete
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div>
                        <span className="font-medium">Needed By: </span>
                        <span className="text-gray-600">
                          {request.neededBy ? new Date(request.neededBy).toLocaleDateString() : "Not set"}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium">Requested By: </span>
                        <span className="text-gray-600">{getEmployeeName(request.requestedBy)}</span>
                      </div>
                      <div>
                        <span className="font-medium">Completed: </span>
                        <span className="text-gray-600">{new Date(request.createdAt).toLocaleDateString()}</span>
                      </div>
                      {request.notes && (
                        <div>
                          <span className="font-medium">Notes: </span>
                          <span className="text-gray-600">{request.notes}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Shop Schedule</h3>
            <Dialog open={showScheduleTask} onOpenChange={setShowScheduleTask}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary-dark">
                  <Plus size={16} className="mr-2" />
                  Schedule Task
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Schedule New Task</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="task-name">Task Name *</Label>
                    <Input
                      id="task-name"
                      value={newScheduleItem.taskName}
                      onChange={(e) => setNewScheduleItem(prev => ({ ...prev, taskName: e.target.value }))}
                      placeholder="Enter task name..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="task-description">Description</Label>
                    <Textarea
                      id="task-description"
                      value={newScheduleItem.description}
                      onChange={(e) => setNewScheduleItem(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Task description..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="task-assigned">Assigned To</Label>
                    <Select value={newScheduleItem.assignedTo} onValueChange={(value) => setNewScheduleItem(prev => ({ ...prev, assignedTo: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select employee" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map(employee => (
                          <SelectItem key={employee.id} value={employee.id}>
                            {employee.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="task-date">Scheduled Date *</Label>
                    <Input
                      id="task-date"
                      type="date"
                      value={newScheduleItem.scheduledDate}
                      onChange={(e) => setNewScheduleItem(prev => ({ ...prev, scheduledDate: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="task-priority">Priority</Label>
                      <Select value={newScheduleItem.priority} onValueChange={(value) => setNewScheduleItem(prev => ({ ...prev, priority: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="task-hours">Estimated Hours</Label>
                      <Input
                        id="task-hours"
                        type="number"
                        step="0.5"
                        value={newScheduleItem.estimatedHours}
                        onChange={(e) => setNewScheduleItem(prev => ({ ...prev, estimatedHours: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button variant="outline" onClick={() => setShowScheduleTask(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => addScheduleMutation.mutate(newScheduleItem)}
                      disabled={!newScheduleItem.taskName || !newScheduleItem.scheduledDate || addScheduleMutation.isPending}
                    >
                      {addScheduleMutation.isPending ? "Scheduling..." : "Schedule Task"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Scheduled Date</TableHead>
                      <TableHead>Est. Hours</TableHead>
                      <TableHead>Actual Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedule.filter(item => item.status !== 'completed').length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          No active scheduled tasks
                        </TableCell>
                      </TableRow>
                    ) : (
                      schedule.filter(item => item.status !== 'completed').map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.taskDescription}</TableCell>
                          <TableCell>{getEmployeeName(item.assignedTo || "")}</TableCell>
                          <TableCell>{new Date(item.scheduledDate).toLocaleDateString()}</TableCell>
                          <TableCell>{item.estimatedHours || "Not set"}</TableCell>
                          <TableCell>{item.actualHours || "-"}</TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(item.status)} text-white capitalize`}>
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={item.status}
                              onValueChange={(status) => updateScheduleMutation.mutate({ id: item.id, status })}
                            >
                              <SelectTrigger className="w-[120px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="scheduled">Scheduled</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {schedule.filter(item => item.status !== 'completed').length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No active scheduled tasks
                </CardContent>
              </Card>
            ) : (
              schedule.filter(item => item.status !== 'completed').map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg">{item.taskDescription}</h4>
                        <p className="text-sm text-gray-600">
                          Assigned to: {getEmployeeName(item.assignedTo || "")}
                        </p>
                      </div>
                      <Badge className={`${getStatusColor(item.status)} text-white capitalize`}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div>
                        <span className="font-medium">Scheduled: </span>
                        <span className="text-gray-600">
                          {new Date(item.scheduledDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="font-medium">Est. Hours: </span>
                          <span className="text-gray-600">{item.estimatedHours || "Not set"}</span>
                        </div>
                        <div>
                          <span className="font-medium">Actual: </span>
                          <span className="text-gray-600">{item.actualHours || "-"}</span>
                        </div>
                      </div>
                      {item.notes && (
                        <div>
                          <span className="font-medium">Notes: </span>
                          <span className="text-gray-600">{item.notes}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="pt-2 border-t">
                      <Select
                        value={item.status}
                        onValueChange={(status) => updateScheduleMutation.mutate({ id: item.id, status })}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Update Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="prior-tasks" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Completed Tasks</h3>
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Scheduled Date</TableHead>
                      <TableHead>Est. Hours</TableHead>
                      <TableHead>Actual Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Completed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedule.filter(item => item.status === 'completed').length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          No completed tasks
                        </TableCell>
                      </TableRow>
                    ) : (
                      schedule.filter(item => item.status === 'completed').map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.taskDescription}</TableCell>
                          <TableCell>{getEmployeeName(item.assignedTo || "")}</TableCell>
                          <TableCell>{new Date(item.scheduledDate).toLocaleDateString()}</TableCell>
                          <TableCell>{item.estimatedHours || "Not set"}</TableCell>
                          <TableCell>{item.actualHours || "-"}</TableCell>
                          <TableCell>
                            <Badge className="bg-success text-white">
                              Completed
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-gray-500">
                              {new Date(item.createdAt || new Date()).toLocaleDateString()}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {schedule.filter(item => item.status === 'completed').length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No completed tasks
                </CardContent>
              </Card>
            ) : (
              schedule.filter(item => item.status === 'completed').map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg">{item.taskDescription}</h4>
                        <p className="text-sm text-gray-600">
                          Assigned to: {getEmployeeName(item.assignedTo || "")}
                        </p>
                      </div>
                      <Badge className="bg-success text-white">
                        Completed
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div>
                        <span className="font-medium">Scheduled: </span>
                        <span className="text-gray-600">
                          {new Date(item.scheduledDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="font-medium">Est. Hours: </span>
                          <span className="text-gray-600">{item.estimatedHours || "Not set"}</span>
                        </div>
                        <div>
                          <span className="font-medium">Actual: </span>
                          <span className="text-gray-600">{item.actualHours || "-"}</span>
                        </div>
                      </div>
                      <div>
                        <span className="font-medium">Completed: </span>
                        <span className="text-gray-600">
                          {new Date(item.createdAt || new Date()).toLocaleDateString()}
                        </span>
                      </div>
                      {item.notes && (
                        <div>
                          <span className="font-medium">Notes: </span>
                          <span className="text-gray-600">{item.notes}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="drawings" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Shop Drawings</h3>
            <ObjectUploader
              maxNumberOfFiles={5}
              maxFileSize={50485760} // 50MB
              onGetUploadParameters={async () => {
                const response = await apiRequest("POST", "/api/objects/upload");
                const data = await response.json();
                return {
                  method: "PUT" as const,
                  url: data.uploadURL,
                };
              }}
              onComplete={async (result) => {
                try {
                  for (const file of result.successful || []) {
                    await apiRequest("POST", "/api/shop/drawings", {
                      title: file.name,
                      type: "shop_drawing",
                      fileUrl: file.uploadURL,
                    });
                  }
                  queryClient.invalidateQueries({ queryKey: ["/api/shop/drawings"] });
                  toast({ title: "Success", description: "Drawing(s) uploaded successfully." });
                } catch (error) {
                  toast({ title: "Error", description: "Failed to save drawing information.", variant: "destructive" });
                }
              }}
            >
              <Plus size={16} className="mr-2" />
              Upload Drawing
            </ObjectUploader>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <h5 className="font-medium mb-3 flex items-center">
                  <Home size={14} className="mr-2" />
                  Cabinet Plans
                </h5>
                <p className="text-sm text-gray-500 mb-4">Detailed cabinet construction drawings and specifications</p>
                <div className="space-y-2">
                  {shopDrawings.filter(plan => plan.planType === 'cabinet_plan').length === 0 ? (
                    <p className="text-sm text-gray-500">No cabinet plans uploaded</p>
                  ) : (
                    shopDrawings.filter(plan => plan.planType === 'cabinet_plan').map(plan => (
                      <div key={plan.id} className="flex items-center justify-between">
                        <span className="text-sm truncate">{plan.title}</span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            const fileUrl = plan.filePath || plan.fileUrl;
                            if (fileUrl) {
                              // Convert direct storage URLs to authenticated route
                              const fileName = fileUrl.split('/').pop();
                              const authenticatedUrl = `/api/shop/drawings/file/${fileName}`;
                              window.open(authenticatedUrl, '_blank');
                            }
                          }}
                        >
                          <Eye size={12} />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
                <ObjectUploader
                  maxNumberOfFiles={3}
                  maxFileSize={50485760} // 50MB
                  onGetUploadParameters={async () => {
                    const response = await apiRequest("POST", "/api/objects/upload");
                    const data = await response.json();
                    return {
                      method: "PUT" as const,
                      url: data.uploadURL,
                    };
                  }}
                  onComplete={async (result) => {
                    try {
                      for (const file of result.successful || []) {
                        await apiRequest("POST", "/api/shop/drawings", {
                          title: `Cabinet Plan - ${file.name}`,
                          type: "cabinet_plan",
                          fileUrl: file.uploadURL,
                        });
                      }
                      queryClient.invalidateQueries({ queryKey: ["/api/shop/drawings"] });
                      toast({ title: "Success", description: "Cabinet plan(s) uploaded successfully." });
                    } catch (error) {
                      toast({ title: "Error", description: "Failed to save cabinet plan information.", variant: "destructive" });
                    }
                  }}
                  buttonClassName="w-full mt-3"
                >
                  Upload Cabinet Plans
                </ObjectUploader>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h5 className="font-medium mb-3 flex items-center">
                  <Grid size={14} className="mr-2" />
                  Millwork Details
                </h5>
                <p className="text-sm text-gray-500 mb-4">Custom millwork and trim detail drawings</p>
                <div className="space-y-2">
                  {shopDrawings.filter(plan => plan.planType === 'millwork_detail').length === 0 ? (
                    <p className="text-sm text-gray-500">No millwork details uploaded</p>
                  ) : (
                    shopDrawings.filter(plan => plan.planType === 'millwork_detail').map(plan => (
                      <div key={plan.id} className="flex items-center justify-between">
                        <span className="text-sm truncate">{plan.title}</span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            const fileUrl = plan.filePath || plan.fileUrl;
                            if (fileUrl) {
                              // Convert direct storage URLs to authenticated route
                              const fileName = fileUrl.split('/').pop();
                              const authenticatedUrl = `/api/shop/drawings/file/${fileName}`;
                              window.open(authenticatedUrl, '_blank');
                            }
                          }}
                        >
                          <Eye size={12} />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
                <ObjectUploader
                  maxNumberOfFiles={3}
                  maxFileSize={50485760} // 50MB
                  onGetUploadParameters={async () => {
                    const response = await apiRequest("POST", "/api/objects/upload");
                    const data = await response.json();
                    return {
                      method: "PUT" as const,
                      url: data.uploadURL,
                    };
                  }}
                  onComplete={async (result) => {
                    try {
                      for (const file of result.successful || []) {
                        await apiRequest("POST", "/api/shop/drawings", {
                          title: `Millwork Detail - ${file.name}`,
                          type: "millwork_detail",
                          fileUrl: file.uploadURL,
                        });
                      }
                      queryClient.invalidateQueries({ queryKey: ["/api/shop/drawings"] });
                      toast({ title: "Success", description: "Millwork detail(s) uploaded successfully." });
                    } catch (error) {
                      toast({ title: "Error", description: "Failed to save millwork detail information.", variant: "destructive" });
                    }
                  }}
                  buttonClassName="w-full mt-3"
                >
                  Upload Millwork Details
                </ObjectUploader>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h5 className="font-medium mb-3 flex items-center">
                  <Package size={14} className="mr-2" />
                  Assembly Drawings
                </h5>
                <p className="text-sm text-gray-500 mb-4">Step-by-step assembly and installation guides</p>
                <div className="space-y-2">
                  {shopDrawings.filter(plan => plan.planType === 'assembly_drawing').length === 0 ? (
                    <p className="text-sm text-gray-500">No assembly drawings uploaded</p>
                  ) : (
                    shopDrawings.filter(plan => plan.planType === 'assembly_drawing').map(plan => (
                      <div key={plan.id} className="flex items-center justify-between">
                        <span className="text-sm truncate">{plan.title}</span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            const fileUrl = plan.filePath || plan.fileUrl;
                            if (fileUrl) {
                              // Convert direct storage URLs to authenticated route
                              const fileName = fileUrl.split('/').pop();
                              const authenticatedUrl = `/api/shop/drawings/file/${fileName}`;
                              window.open(authenticatedUrl, '_blank');
                            }
                          }}
                        >
                          <Eye size={12} />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
                <ObjectUploader
                  maxNumberOfFiles={3}
                  maxFileSize={50485760} // 50MB
                  onGetUploadParameters={async () => {
                    const response = await apiRequest("POST", "/api/objects/upload");
                    const data = await response.json();
                    return {
                      method: "PUT" as const,
                      url: data.uploadURL,
                    };
                  }}
                  onComplete={async (result) => {
                    try {
                      for (const file of result.successful || []) {
                        await apiRequest("POST", "/api/shop/drawings", {
                          title: `Assembly Drawing - ${file.name}`,
                          type: "assembly_drawing",
                          fileUrl: file.uploadURL,
                        });
                      }
                      queryClient.invalidateQueries({ queryKey: ["/api/shop/drawings"] });
                      toast({ title: "Success", description: "Assembly drawing(s) uploaded successfully." });
                    } catch (error) {
                      toast({ title: "Error", description: "Failed to save assembly drawing information.", variant: "destructive" });
                    }
                  }}
                  buttonClassName="w-full mt-3"
                >
                  Upload Assembly Drawings
                </ObjectUploader>
              </CardContent>
            </Card>
          </div>

          {/* Recent Drawings */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium mb-4">Recent Shop Drawings</h4>
              {shopDrawings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No shop drawings uploaded yet. Upload your first drawing to get started.
                </div>
              ) : (
                <div className="space-y-3">
                  {shopDrawings.slice(0, 5).map((drawing) => (
                    <div key={drawing.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText size={16} className="text-primary" />
                        <div>
                          <p className="font-medium text-sm">{drawing.title}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(drawing.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          if (drawing.filePath) {
                            window.open(drawing.filePath, '_blank');
                          } else if (drawing.fileUrl) {
                            window.open(drawing.fileUrl, '_blank');
                          }
                        }}
                      >
                        <Eye size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cutlists" className="space-y-4">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 flex-1">
              <Button 
                className="bg-primary text-white hover:bg-primary-dark"
                onClick={() => {
                  toast({ 
                    title: "Cabinetry Generator", 
                    description: "Opening cutlist generator for cabinetry components..." 
                  });
                  // TODO: Navigate to cutlist generator or open modal
                }}
              >
                <Calculator size={16} className="mr-2" />
                Cabinetry Generator
              </Button>
              
              <div className="relative flex-1 max-w-md">
                <Input
                  type="text"
                  placeholder="Search cabinetry cutlists..."
                  className="pl-10"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="text-gray-400" size={16} />
                </div>
              </div>
              
              <Select>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Jobs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Jobs</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-3">
              <Button 
                variant="outline"
                onClick={() => {
                  toast({ 
                    title: "Export", 
                    description: "Exporting cutlist data to CSV format..." 
                  });
                  // TODO: Implement CSV export of cutlist data
                }}
              >
                <Download size={16} className="mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Cabinetry Types Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="cursor-pointer transition-all hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Home className="text-primary" size={20} />
                  </div>
                  <h4 className="font-semibold">Cabinet Doors</h4>
                </div>
                <p className="text-sm text-gray-600">Cabinet door panels with rails and stiles</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer transition-all hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Grid className="text-primary" size={20} />
                  </div>
                  <h4 className="font-semibold">Face Frames</h4>
                </div>
                <p className="text-sm text-gray-600">Face frame rails and stiles for cabinet boxes</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer transition-all hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Package className="text-primary" size={20} />
                  </div>
                  <h4 className="font-semibold">Cabinet Boxes</h4>
                </div>
                <p className="text-sm text-gray-600">Cabinet box construction with sides, backs, and shelves</p>
              </CardContent>
            </Card>
          </div>

          {/* Existing Cabinetry Cutlists */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Existing Cabinetry Cutlists</h3>
            <div className="text-center py-8 text-gray-500">
              No cabinetry cutlists created yet
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}