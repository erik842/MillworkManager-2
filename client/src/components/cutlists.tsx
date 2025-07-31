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
import { Search, Plus, Download, FileText, Printer, Edit, MoreVertical } from "lucide-react";
import type { Job, Cutlist, CutlistItem } from "@shared/schema";

export default function Cutlists() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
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
    </div>
  );
}
