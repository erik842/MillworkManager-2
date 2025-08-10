import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Plus, Package, AlertTriangle, Calendar, Truck, Calculator, Download, Home, Grid, FileText, Eye } from "lucide-react";
import type { ShopMaterial, MaterialRequest, ShopSchedule, Employee, JobPlan } from "@shared/schema";

export default function Shop() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [materialTypeFilter, setMaterialTypeFilter] = useState("all");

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
    <div className="space-y-6">
      {/* Shop Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="materials">Materials & Inventory</TabsTrigger>
          <TabsTrigger value="requests">Material Requests</TabsTrigger>
          <TabsTrigger value="schedule">Shop Schedule</TabsTrigger>
          <TabsTrigger value="drawings">Shop Drawings</TabsTrigger>
          <TabsTrigger value="cutlists">Cabinetry Cutlists</TabsTrigger>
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
            <Button className="bg-primary hover:bg-primary-dark">
              <Plus size={16} className="mr-2" />
              Add Material
            </Button>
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
                            <Button variant="outline" size="sm">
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

        <TabsContent value="requests" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Material Requests</h3>
            <Button className="bg-primary hover:bg-primary-dark">
              <Plus size={16} className="mr-2" />
              New Request
            </Button>
          </div>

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
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                        No material requests
                      </TableCell>
                    </TableRow>
                  ) : (
                    requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">
                          {materials.find(m => m.id === request.materialId)?.name || "Unknown Material"}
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
                          <Badge className={`${getStatusColor(request.status)} text-white capitalize`}>
                            {request.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Update
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Shop Schedule</h3>
            <Button className="bg-primary hover:bg-primary-dark">
              <Plus size={16} className="mr-2" />
              Schedule Task
            </Button>
          </div>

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
                  {schedule.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                        No scheduled tasks
                      </TableCell>
                    </TableRow>
                  ) : (
                    schedule.map((item) => (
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
                          <Button variant="outline" size="sm">
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drawings" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Shop Drawings</h3>
            <Button className="bg-primary hover:bg-primary-dark">
              <Plus size={16} className="mr-2" />
              Upload Drawing
            </Button>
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
                  {shopDrawings.filter(plan => plan.title.toLowerCase().includes('cabinet')).length === 0 ? (
                    <p className="text-sm text-gray-500">No cabinet plans uploaded</p>
                  ) : (
                    shopDrawings.filter(plan => plan.title.toLowerCase().includes('cabinet')).map(plan => (
                      <div key={plan.id} className="flex items-center justify-between">
                        <span className="text-sm truncate">{plan.title}</span>
                        <Button variant="ghost" size="sm">
                          <Eye size={12} />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
                <Button variant="outline" size="sm" className="w-full mt-3">
                  Upload Cabinet Plans
                </Button>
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
                  <p className="text-sm text-gray-500">No millwork details uploaded</p>
                </div>
                <Button variant="outline" size="sm" className="w-full mt-3">
                  Upload Millwork Details
                </Button>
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
                  <p className="text-sm text-gray-500">No assembly drawings uploaded</p>
                </div>
                <Button variant="outline" size="sm" className="w-full mt-3">
                  Upload Assembly Drawings
                </Button>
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
                      <Button variant="ghost" size="sm">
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
              <Button variant="outline">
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