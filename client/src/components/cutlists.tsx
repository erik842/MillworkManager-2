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
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Search, Plus, Download, FileText, Printer, Edit, MoreVertical, Calculator, Ruler, Package, Settings, Layers, Grid, Home, Crown } from "lucide-react";
import type { Job, Cutlist, CutlistItem } from "@shared/schema";

export default function Cutlists() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
  const [showGenerator, setShowGenerator] = useState(false);
  const [selectedGenerator, setSelectedGenerator] = useState("");
  const [generatorParams, setGeneratorParams] = useState<Record<string, any>>({});
  const [newCutlist, setNewCutlist] = useState({
    name: "",
    jobId: "",
    material: "",
  });

  // Fetch jobs for filter dropdown
  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  // Fetch cutlists
  const { data: cutlists = [], isLoading } = useQuery<Cutlist[]>({
    queryKey: ["/api/cutlists"],
  });

  // Fetch cutlist items for each cutlist
  const cutlistItemsQueries = useQuery({
    queryKey: ["/api/cutlist-items", cutlists.map(c => c.id)],
    queryFn: async () => {
      const itemsMap: Record<string, CutlistItem[]> = {};
      for (const cutlist of cutlists) {
        try {
          const response = await fetch(`/api/cutlists/${cutlist.id}/items`, {
            credentials: "include",
          });
          if (response.ok) {
            itemsMap[cutlist.id] = await response.json();
          } else {
            itemsMap[cutlist.id] = [];
          }
        } catch {
          itemsMap[cutlist.id] = [];
        }
      }
      return itemsMap;
    },
    enabled: cutlists.length > 0,
  });

  // Create cutlist mutation
  const createCutlistMutation = useMutation({
    mutationFn: async (cutlist: any) => {
      const response = await apiRequest("POST", "/api/cutlists", cutlist);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
      toast({
        title: "Cutlist Created",
        description: "New cutlist has been created successfully.",
      });
      setNewCutlist({
        name: "",
        jobId: "",
        material: "",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Create Cutlist",
        description: "Could not create the cutlist. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreateCutlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCutlist.name || !newCutlist.jobId || !newCutlist.material) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    createCutlistMutation.mutate(newCutlist);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-success";
      case "in_progress":
        return "bg-warning";
      case "draft":
        return "bg-gray-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
        return "Completed";
      case "in_progress":
        return "In Progress";
      case "draft":
        return "Draft";
      default:
        return status;
    }
  };

  const getItemStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-success";
      case "in_progress":
        return "bg-warning";
      case "pending":
        return "bg-gray-500";
      default:
        return "bg-gray-500";
    }
  };

  const getItemStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
        return "Complete";
      case "in_progress":
        return "In Progress";
      case "pending":
        return "Pending";
      default:
        return status;
    }
  };

  const getJobName = (jobId: string) => {
    return jobs.find(job => job.id === jobId)?.name || "Unknown Job";
  };

  const getJobNumber = (jobId: string) => {
    return jobs.find(job => job.id === jobId)?.jobNumber || "";
  };

  const filteredCutlists = cutlists.filter((cutlist) => {
    const matchesSearch = cutlist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         cutlist.material.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesJob = jobFilter === "all" || cutlist.jobId === jobFilter;
    return matchesSearch && matchesJob;
  });

  const cutlistItems = cutlistItemsQueries.data || {};

  if (isLoading) {
    return <div className="text-center py-8">Loading cutlists...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Input
              type="text"
              placeholder="Search cutlists..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={16} />
            </div>
          </div>
          <Select value={jobFilter} onValueChange={setJobFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Jobs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jobs</SelectItem>
              {jobs.map((job) => (
                <SelectItem key={job.id} value={job.id}>
                  {job.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline">
            <Download size={16} className="mr-2" />
            Export
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setShowGenerator(true)}
            className="border-primary text-primary hover:bg-primary hover:text-white"
          >
            <Calculator size={16} className="mr-2" />
            Generate Cutlist
          </Button>
          <Button className="bg-primary hover:bg-primary-dark">
            <Plus size={16} className="mr-2" />
            New Cutlist
          </Button>
        </div>
      </div>

      {/* Cutlists */}
      <div className="space-y-6">
        {filteredCutlists.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm || jobFilter !== "all" ? "No cutlists match your filters" : "No cutlists created yet"}
          </div>
        ) : (
          filteredCutlists.map((cutlist) => {
            const items = cutlistItems[cutlist.id] || [];
            const completedItems = items.filter(item => item.status === 'completed').reduce((sum, item) => sum + item.quantity, 0);
            const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <Card key={cutlist.id}>
                <CardContent className="p-6 border-b border-gray-200">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{cutlist.name}</h3>
                      <p className="text-sm text-gray-600">
                        Job: {getJobName(cutlist.jobId)} (#{getJobNumber(cutlist.jobId)})
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Badge className={`${getStatusColor(cutlist.status)} text-white`}>
                        {getStatusLabel(cutlist.status)}
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <MoreVertical size={16} />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-6">
                    <div>
                      <span className="text-gray-600">Material:</span>
                      <p className="font-medium">{cutlist.material}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Total Pieces:</span>
                      <p className="font-medium">{totalItems} pieces</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Est. Waste:</span>
                      <p className="font-medium">{cutlist.estimatedWaste || 15}%</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Sheet Count:</span>
                      <p className="font-medium">{cutlist.sheetCount || "TBD"} sheets</p>
                    </div>
                  </div>

                  {cutlist.status === 'draft' ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText size={48} className="mx-auto mb-2" />
                      <p>Cutlist is in draft mode</p>
                      <Button className="mt-3 bg-primary hover:bg-primary-dark">
                        Edit Cutlist
                      </Button>
                    </div>
                  ) : (
                    <>
                      <h4 className="text-md font-semibold text-gray-900 mb-3">Cut Pieces</h4>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Qty</TableHead>
                              <TableHead>Description</TableHead>
                              <TableHead>Dimensions</TableHead>
                              <TableHead>Grain Direction</TableHead>
                              <TableHead>Notes</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {items.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-gray-500">
                                  No items in this cutlist
                                </TableCell>
                              </TableRow>
                            ) : (
                              items.map((item) => (
                                <TableRow key={item.id}>
                                  <TableCell>{item.quantity}</TableCell>
                                  <TableCell className="font-medium">{item.description}</TableCell>
                                  <TableCell>
                                    {item.length && item.width 
                                      ? `${item.length}" x ${item.width}"`
                                      : "Not specified"
                                    }
                                  </TableCell>
                                  <TableCell>{item.grainDirection || "Not specified"}</TableCell>
                                  <TableCell>{item.notes || "-"}</TableCell>
                                  <TableCell>
                                    <Badge className={`${getItemStatusColor(item.status)} text-white`}>
                                      {getItemStatusLabel(item.status)}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  )}
                </CardContent>

                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    Progress: {completedItems} of {totalItems} pieces complete
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm">
                      <Printer size={14} className="mr-1" />
                      Printer
                    </Button>
                    <Button size="sm" className="bg-primary hover:bg-primary-dark">
                      <Edit size={14} className="mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Quick Cutlist Creation */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Cutlist</h3>
          <form onSubmit={handleCreateCutlist} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="cutlist-name">Cutlist Name</Label>
                <Input
                  id="cutlist-name"
                  type="text"
                  placeholder="Enter cutlist name..."
                  value={newCutlist.name}
                  onChange={(e) => setNewCutlist(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="cutlist-job">Associated Job</Label>
                <Select value={newCutlist.jobId} onValueChange={(value) => setNewCutlist(prev => ({ ...prev, jobId: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Job" />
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
                <Label htmlFor="cutlist-material">Material Type</Label>
                <Select value={newCutlist.material} onValueChange={(value) => setNewCutlist(prev => ({ ...prev, material: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Material" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Oak Plywood 3/4&quot;">Oak Plywood 3/4"</SelectItem>
                    <SelectItem value="Maple Hardwood">Maple Hardwood</SelectItem>
                    <SelectItem value="Pine Lumber">Pine Lumber</SelectItem>
                    <SelectItem value="Birch Plywood 1/2&quot;">Birch Plywood 1/2"</SelectItem>
                    <SelectItem value="Cherry Hardwood">Cherry Hardwood</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={createCutlistMutation.isPending} className="bg-primary hover:bg-primary-dark">
                {createCutlistMutation.isPending ? "Creating..." : "Create & Edit Cutlist"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Algorithm Generator Dialog */}
      <Dialog open={showGenerator} onOpenChange={setShowGenerator}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Intelligent Cutlist Generator</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="select" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="select">Select Type</TabsTrigger>
              <TabsTrigger value="configure" disabled={!selectedGenerator}>Configure & Generate</TabsTrigger>
            </TabsList>

            <TabsContent value="select" className="space-y-4">
              <p className="text-gray-600">Choose the type of millwork to generate a cutlist for:</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    id: "doorinstall",
                    name: "Door Installation",
                    icon: Home,
                    description: "Standard door hanging with casing and trim"
                  },
                  {
                    id: "crown",
                    name: "Crown Molding",
                    icon: Crown,
                    description: "Calculate crown molding for room perimeter with waste"
                  },
                  {
                    id: "coffered",
                    name: "Coffered Ceiling",
                    icon: Grid,
                    description: "Beams and panels for coffered ceiling systems"
                  },
                  {
                    id: "baseboard",
                    name: "Baseboard Trim",
                    icon: Layers,
                    description: "Room perimeter baseboard with door cutouts"
                  },
                  {
                    id: "paneling",
                    name: "Wall Paneling",
                    icon: Package,
                    description: "Wainscoting or full wall paneling systems"
                  },
                  {
                    id: "faceframes",
                    name: "Cabinet Face Frames",
                    icon: Settings,
                    description: "Face frame rails and stiles for cabinet boxes"
                  },
                  {
                    id: "windowtrim",
                    name: "Window Trim",
                    icon: Ruler,
                    description: "Window casing and apron trim calculations"
                  }
                ].map((generator) => {
                  const IconComponent = generator.icon;
                  return (
                    <Card 
                      key={generator.id} 
                      className={`cursor-pointer transition-all hover:shadow-md ${
                        selectedGenerator === generator.id ? 'ring-2 ring-primary' : ''
                      }`}
                      onClick={() => setSelectedGenerator(generator.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="p-2 bg-primary/10 rounded-lg">
                            <IconComponent className="text-primary" size={20} />
                          </div>
                          <h3 className="font-semibold">{generator.name}</h3>
                        </div>
                        <p className="text-sm text-gray-600">{generator.description}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="configure" className="space-y-4">
              {selectedGenerator === "doorinstall" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Door Installation Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Number of Doors *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.doorCount || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, doorCount: parseInt(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Door Width (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.doorWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, doorWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Door Height (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.doorHeight || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, doorHeight: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Wall Thickness (inches)</Label>
                      <Input 
                        type="number" 
                        step="0.125"
                        value={generatorParams.wallThickness || 4.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, wallThickness: parseFloat(e.target.value) || 4.5}))}
                      />
                    </div>
                    <div>
                      <Label>Casing Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.casingWidth || 3.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, casingWidth: parseFloat(e.target.value) || 3.5}))}
                      />
                    </div>
                    <div>
                      <Label>Jamb Material Thickness</Label>
                      <Input 
                        value={generatorParams.jambThickness || "11/16"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, jambThickness: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Jamb Material</Label>
                      <Input 
                        value={generatorParams.jambMaterial || "Pine"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, jambMaterial: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Casing Material</Label>
                      <Input 
                        value={generatorParams.casingMaterial || "Pine"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, casingMaterial: e.target.value}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "crown" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Crown Molding Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Room Length (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomLength || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomLength: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Room Width (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Molding Profile</Label>
                      <Input 
                        value={generatorParams.moldingProfile || "4-1/4"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, moldingProfile: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Material</Label>
                      <Input 
                        value={generatorParams.material || "Pine"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "coffered" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Coffered Ceiling Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Room Length (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomLength || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomLength: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Room Width (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Coffers Width-wise *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.coffersX || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, coffersX: parseInt(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Coffers Length-wise *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.coffersY || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, coffersY: parseInt(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Beam Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.beamWidth || 4} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, beamWidth: parseFloat(e.target.value) || 4}))}
                      />
                    </div>
                    <div>
                      <Label>Beam Depth (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.beamDepth || 3} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, beamDepth: parseFloat(e.target.value) || 3}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "baseboard" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Baseboard Trim Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Room Length (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomLength || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomLength: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Room Width (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Baseboard Height (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.baseboardHeight || 5.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, baseboardHeight: parseFloat(e.target.value) || 5.5}))}
                      />
                    </div>
                    <div>
                      <Label>Doorway Width (feet)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.doorwayWidth || 3} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, doorwayWidth: parseFloat(e.target.value) || 3}))}
                      />
                    </div>
                    <div>
                      <Label>Material Thickness</Label>
                      <Input 
                        value={generatorParams.thickness || "11/16"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, thickness: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Material</Label>
                      <Input 
                        value={generatorParams.material || "Pine"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "paneling" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Wall Paneling Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Wall Height (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.wallHeight || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, wallHeight: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Wall Width (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.wallWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, wallWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Panel Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.panelWidth || 12} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, panelWidth: parseFloat(e.target.value) || 12}))}
                      />
                    </div>
                    <div>
                      <Label>Panel Height (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.panelHeight || 24} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, panelHeight: parseFloat(e.target.value) || 24}))}
                      />
                    </div>
                    <div>
                      <Label>Stile Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.stileWidth || 2} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, stileWidth: parseFloat(e.target.value) || 2}))}
                      />
                    </div>
                    <div>
                      <Label>Rail Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.railWidth || 2} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, railWidth: parseFloat(e.target.value) || 2}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "faceframes" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Cabinet Face Frame Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Cabinet Width (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.cabinetWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, cabinetWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Cabinet Height (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.cabinetHeight || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, cabinetHeight: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Number of Doors *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.doorCount || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, doorCount: parseInt(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Stile Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.stileWidth || 1.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, stileWidth: parseFloat(e.target.value) || 1.5}))}
                      />
                    </div>
                    <div>
                      <Label>Rail Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.railWidth || 1.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, railWidth: parseFloat(e.target.value) || 1.5}))}
                      />
                    </div>
                    <div>
                      <Label>Center Stile Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.centerStileWidth || 1.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, centerStileWidth: parseFloat(e.target.value) || 1.5}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "windowtrim" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Window Trim Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Window Width (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.windowWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, windowWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Window Height (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.windowHeight || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, windowHeight: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Casing Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.casingWidth || 3.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, casingWidth: parseFloat(e.target.value) || 3.5}))}
                      />
                    </div>
                    <div>
                      <Label>Reveal (inches)</Label>
                      <Input 
                        type="number" 
                        step="0.125"
                        value={generatorParams.reveal || 0.25} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, reveal: parseFloat(e.target.value) || 0.25}))}
                      />
                    </div>
                    <div>
                      <Label>Apron Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.apronWidth || 3.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, apronWidth: parseFloat(e.target.value) || 3.5}))}
                      />
                    </div>
                    <div>
                      <Label>Material</Label>
                      <Input 
                        value={generatorParams.material || "Pine"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div>
                  <Label>Associate with Job</Label>
                  <Select value={generatorParams.jobId || ""} onValueChange={(value) => setGeneratorParams(prev => ({...prev, jobId: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Job (Optional)" />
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
              </div>

              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowGenerator(false)}>
                  Cancel
                </Button>
                <Button 
                  className="bg-primary hover:bg-primary-dark"
                  onClick={async () => {
                    const generator = [
                      {
                        id: "doorinstall",
                        name: "Door Installation",
                        generator: (params: any) => {
                          const { doorCount, doorWidth, doorHeight, wallThickness = 4.5, casingWidth = 3.5 } = params;
                          const cutlist = [];

                          for (let i = 1; i <= doorCount; i++) {
                            // Door jambs
                            cutlist.push({
                              description: `Door ${i} - Head Jamb`,
                              length: doorWidth,
                              width: wallThickness,
                              thickness: params.jambThickness || "11/16",
                              quantity: 1,
                              material: params.jambMaterial || "Pine",
                            });

                            cutlist.push({
                              description: `Door ${i} - Side Jambs`,
                              length: doorHeight + 1, // Allow for adjustments
                              width: wallThickness,
                              thickness: params.jambThickness || "11/16",
                              quantity: 2,
                              material: params.jambMaterial || "Pine",
                            });

                            // Door casing (both sides)
                            cutlist.push({
                              description: `Door ${i} - Head Casing`,
                              length: doorWidth + (2 * casingWidth) + 2, // Extra for miters
                              width: casingWidth,
                              thickness: params.jambThickness || "11/16",
                              quantity: 2, // Both sides of door
                              material: params.casingMaterial || "Pine",
                            });

                            cutlist.push({
                              description: `Door ${i} - Side Casing`,
                              length: doorHeight + casingWidth + 2, // Extra for miters
                              width: casingWidth,
                              thickness: params.jambThickness || "11/16",
                              quantity: 4, // Two per side, both sides of door
                              material: params.casingMaterial || "Pine",
                            });

                            // Door stops
                            cutlist.push({
                              description: `Door ${i} - Door Stops`,
                              length: 8, // Standard 8-foot length, cut to fit
                              width: 0.5,
                              thickness: 0.25,
                              quantity: 3, // Head and two sides
                              material: params.jambMaterial || "Pine",
                              notes: "Cut to fit door opening",
                            });
                          }

                          return cutlist;
                        }
                      },
                      {
                        id: "crown",
                        name: "Crown Molding",
                        generator: (params: any) => {
                          const { roomLength, roomWidth } = params;
                          const perimeter = (2 * roomLength) + (2 * roomWidth);
                          const totalLength = perimeter * 1.1; // 10% waste
                          const piecesNeeded = Math.ceil(totalLength / 8);
                          
                          return [{
                            description: `Crown Molding - ${params.moldingProfile || "4-1/4"}`,
                            length: 8,
                            width: params.moldingProfile || "4-1/4",
                            thickness: params.moldingProfile || "4-1/4",
                            quantity: piecesNeeded,
                            material: params.material || "Pine",
                            notes: `Room perimeter: ${perimeter}', Total needed: ${totalLength.toFixed(1)}'`,
                          }];
                        }
                      },
                      {
                        id: "coffered",
                        name: "Coffered Ceiling",
                        generator: (params: any) => {
                          const { roomLength, roomWidth, coffersX, coffersY, beamWidth = 4, beamDepth = 3 } = params;
                          const cutlist = [];

                          cutlist.push({
                            description: "Main Beams (Length-wise)",
                            length: roomLength,
                            width: beamWidth,
                            thickness: beamDepth,
                            quantity: coffersY + 1,
                            material: params.material || "Pine",
                          });

                          cutlist.push({
                            description: "Cross Beams (Width-wise)",
                            length: roomWidth,
                            width: beamWidth,
                            thickness: beamDepth,
                            quantity: coffersX + 1,
                            material: params.material || "Pine",
                          });

                          const cofferWidth = (roomWidth - ((coffersX + 1) * beamWidth)) / coffersX;
                          const cofferLength = (roomLength - ((coffersY + 1) * beamWidth)) / coffersY;

                          cutlist.push({
                            description: "Coffer Panels",
                            length: cofferLength,
                            width: cofferWidth,
                            thickness: "1/2",
                            quantity: coffersX * coffersY,
                            material: "MDF",
                          });

                          return cutlist;
                        }
                      },
                      {
                        id: "baseboard",
                        name: "Baseboard Trim",
                        generator: (params: any) => {
                          const { roomLength, roomWidth, baseboardHeight = 5.5, doorwayWidth = 0 } = params;
                          const perimeter = (2 * roomLength) + (2 * roomWidth) - doorwayWidth;
                          const totalLength = perimeter * 1.15; // 15% waste
                          const piecesNeeded = Math.ceil(totalLength / 8);
                          
                          return [{
                            description: `Baseboard - ${baseboardHeight}" height`,
                            length: 8,
                            width: baseboardHeight,
                            thickness: params.thickness || "11/16",
                            quantity: piecesNeeded,
                            material: params.material || "Pine",
                            notes: `Room perimeter: ${perimeter}', minus doorway: ${doorwayWidth}'`,
                          }];
                        }
                      },
                      {
                        id: "paneling",
                        name: "Wall Paneling",
                        generator: (params: any) => {
                          const { wallHeight, wallWidth, panelWidth = 12, panelHeight = 24, stileWidth = 2, railWidth = 2 } = params;
                          const cutlist = [];

                          const panelsX = Math.floor(wallWidth / panelWidth);
                          const panelsY = Math.floor(wallHeight / panelHeight);
                          const totalPanels = panelsX * panelsY;

                          cutlist.push({
                            description: "Vertical Stiles",
                            length: panelHeight,
                            width: stileWidth,
                            thickness: params.thickness || "3/4",
                            quantity: (panelsX + 1) * panelsY,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Horizontal Rails",
                            length: panelWidth,
                            width: railWidth,
                            thickness: params.thickness || "3/4",
                            quantity: (panelsY + 1) * panelsX,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Wall Panels",
                            length: panelHeight - (2 * railWidth),
                            width: panelWidth - (2 * stileWidth),
                            thickness: params.panelThickness || "1/4",
                            quantity: totalPanels,
                            material: params.panelMaterial || "Plywood",
                          });

                          return cutlist;
                        }
                      },
                      {
                        id: "faceframes",
                        name: "Cabinet Face Frames",
                        generator: (params: any) => {
                          const { cabinetWidth, cabinetHeight, doorCount = 2, stileWidth = 1.5, railWidth = 1.5, centerStileWidth = 1.5 } = params;
                          const cutlist = [];

                          // Outer stiles
                          cutlist.push({
                            description: "Left Outer Stile",
                            length: cabinetHeight,
                            width: stileWidth,
                            thickness: "3/4",
                            quantity: 1,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Right Outer Stile",
                            length: cabinetHeight,
                            width: stileWidth,
                            thickness: "3/4",
                            quantity: 1,
                            material: params.material || "Hardwood",
                          });

                          // Center stile for two-door cabinets
                          if (doorCount === 2) {
                            cutlist.push({
                              description: "Center Stile",
                              length: cabinetHeight,
                              width: centerStileWidth,
                              thickness: "3/4",
                              quantity: 1,
                              material: params.material || "Hardwood",
                            });
                          }

                          // Rails
                          const railLength = cabinetWidth - (2 * stileWidth);
                          cutlist.push({
                            description: "Top Rail",
                            length: railLength,
                            width: railWidth,
                            thickness: "3/4",
                            quantity: 1,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Bottom Rail",
                            length: railLength,
                            width: railWidth,
                            thickness: "3/4",
                            quantity: 1,
                            material: params.material || "Hardwood",
                          });

                          return cutlist;
                        }
                      },
                      {
                        id: "windowtrim",
                        name: "Window Trim",
                        generator: (params: any) => {
                          const { windowWidth, windowHeight, casingWidth = 3.5, reveal = 0.25, apronWidth = 3.5 } = params;
                          const cutlist = [];

                          // Head casing
                          cutlist.push({
                            description: "Head Casing",
                            length: windowWidth + (2 * casingWidth) + (2 * reveal),
                            width: casingWidth,
                            thickness: params.thickness || "11/16",
                            quantity: 1,
                            material: params.material || "Pine",
                          });

                          // Side casings
                          cutlist.push({
                            description: "Side Casings",
                            length: windowHeight + casingWidth + (2 * reveal),
                            width: casingWidth,
                            thickness: params.thickness || "11/16",
                            quantity: 2,
                            material: params.material || "Pine",
                          });

                          // Apron
                          cutlist.push({
                            description: "Window Apron",
                            length: windowWidth + (2 * casingWidth),
                            width: apronWidth,
                            thickness: params.thickness || "11/16",
                            quantity: 1,
                            material: params.material || "Pine",
                          });

                          return cutlist;
                        }
                      }
                    ].find(g => g.id === selectedGenerator);

                    if (generator) {
                      try {
                        const items = generator.generator(generatorParams);
                        
                        const cutlistData = {
                          name: `${generator.name} - ${new Date().toLocaleDateString()}`,
                          jobId: generatorParams.jobId || "",
                          material: items[0]?.material || "Mixed",
                        };

                        const response = await apiRequest("POST", "/api/cutlists", cutlistData);
                        const cutlist = await response.json();

                        for (const item of items) {
                          await apiRequest("POST", `/api/cutlists/${cutlist.id}/items`, {
                            ...item,
                            cutlistId: cutlist.id,
                          });
                        }

                        queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
                        setShowGenerator(false);
                        setGeneratorParams({});
                        setSelectedGenerator("");
                        
                        toast({
                          title: "Cutlist Generated",
                          description: `Generated ${items.length} items for ${generator.name}`,
                        });
                      } catch (error) {
                        toast({
                          title: "Generation Failed",
                          description: "Could not generate cutlist",
                          variant: "destructive",
                        });
                      }
                    }
                  }}
                >
                  <Calculator size={16} className="mr-2" />
                  Generate Cutlist
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
