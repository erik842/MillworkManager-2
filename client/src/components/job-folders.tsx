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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Search, Plus, Eye, Edit, Calendar, MapPin, Users, FileText, DollarSign, Package, Clock, Upload, Phone, Mail } from "lucide-react";
import type { Job, JobContact, JobPlan, ExtraWork, MaterialPurchase, JobTask, JobCommunication, Employee } from "@shared/schema";

export default function JobFolders() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [newJob, setNewJob] = useState({
    name: "",
    client: "",
    builder: "",
    dueDate: "",
    budget: "",
    jobAddress: "",
    scopeStartDate: "",
    scopeEndDate: "",
    workingHours: "",
  });

  // Fetch jobs
  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  // Fetch job details when a job is selected
  const { data: jobContacts = [] } = useQuery<JobContact[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "contacts"],
    enabled: !!selectedJob?.id,
  });

  const { data: jobPlans = [] } = useQuery<JobPlan[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "plans"],
    enabled: !!selectedJob?.id,
  });

  const { data: extraWork = [] } = useQuery<ExtraWork[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "extra-work"],
    enabled: !!selectedJob?.id,
  });

  const { data: materialPurchases = [] } = useQuery<MaterialPurchase[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "materials"],
    enabled: !!selectedJob?.id,
  });

  const { data: jobTasks = [] } = useQuery<JobTask[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "tasks"],
    enabled: !!selectedJob?.id,
  });

  const { data: jobCommunications = [] } = useQuery<JobCommunication[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "communications"],
    enabled: !!selectedJob?.id,
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Communication state
  const [newMessage, setNewMessage] = useState("");
  const [messageType, setMessageType] = useState("general");
  const [messagePriority, setMessagePriority] = useState("normal");

  // Create job communication mutation
  const createCommunicationMutation = useMutation({
    mutationFn: async (communication: { message: string; messageType: string; priority: string; authorId: string }) => {
      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/communications`, communication);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "communications"] });
      setNewMessage("");
      setMessageType("general");
      setMessagePriority("normal");
      toast({
        title: "Message Sent",
        description: "Your message has been added to the conversation.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Send Message",
        description: "Could not send the message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedJob) return;
    
    // For demo purposes, using the first employee as the author
    // In a real app, this would be the logged-in user
    const authorId = employees[0]?.id;
    if (!authorId) {
      toast({
        title: "Error",
        description: "No employee found. Please ensure employees are loaded.",
        variant: "destructive",
      });
      return;
    }

    createCommunicationMutation.mutate({
      message: newMessage,
      messageType,
      priority: messagePriority,
      authorId
    });
  };

  // Create job mutation
  const createJobMutation = useMutation({
    mutationFn: async (job: any) => {
      const jobData = {
        ...job,
        budget: job.budget ? job.budget : null,
        dueDate: job.dueDate ? new Date(job.dueDate).toISOString() : null,
        status: "active",
        progress: 0,
      };
      const response = await apiRequest("POST", "/api/jobs", jobData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Job Created",
        description: "New job has been created successfully.",
      });
      setNewJob({
        name: "",
        client: "",
        builder: "",
        dueDate: "",
        budget: "",
        jobAddress: "",
        scopeStartDate: "",
        scopeEndDate: "",
        workingHours: "",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Create Job",
        description: "Could not create the job. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJob.name || !newJob.client) {
      toast({
        title: "Missing Information",
        description: "Please fill in job name and client.",
        variant: "destructive",
      });
      return;
    }
    createJobMutation.mutate(newJob);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-success";
      case "completed":
        return "bg-gray-500";
      case "on_hold":
        return "bg-warning";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active";
      case "completed":
        return "Completed";
      case "on_hold":
        return "On Hold";
      default:
        return status;
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 80) return "bg-success";
    if (progress >= 50) return "bg-primary";
    if (progress >= 25) return "bg-warning";
    return "bg-gray-300";
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = job.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.jobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.builder && job.builder.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === "all" || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading jobs...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={16} />
            </div>
          </div>
        </div>
        <div className="flex space-x-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
            </SelectContent>
          </Select>
          <Button className="bg-primary hover:bg-primary-dark">
            <Plus size={16} className="mr-2" />
            New Job
          </Button>
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJobs.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">
            {searchTerm || statusFilter !== "all" ? "No jobs match your filters" : "No jobs created yet"}
          </div>
        ) : (
          filteredJobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{job.name}</h3>
                    <p className="text-sm text-gray-600">Job #{job.jobNumber}</p>
                  </div>
                  <Badge className={`${getStatusColor(job.status)} text-white`}>
                    {getStatusLabel(job.status)}
                  </Badge>
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Client:</span>
                    <span className="font-medium">{job.client}</span>
                  </div>
                  {job.builder && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Builder:</span>
                      <span className="font-medium">{job.builder}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Due Date:</span>
                    <span className="font-medium">
                      {job.dueDate ? new Date(job.dueDate).toLocaleDateString() : "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Budget:</span>
                    <span className="font-medium">
                      {job.budget ? `$${parseFloat(job.budget).toLocaleString()}` : "Not set"}
                    </span>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-medium">{job.progress}%</span>
                  </div>
                  <Progress 
                    value={job.progress} 
                    className="w-full"
                  />
                </div>

                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => {
                      setSelectedJob(job);
                      setShowJobDetails(true);
                    }}
                  >
                    <Eye size={14} className="mr-1" />
                    View Details
                  </Button>
                  <Button size="sm" className="flex-1 bg-primary hover:bg-primary-dark">
                    <Edit size={14} className="mr-1" />
                    Edit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Job Creation Form */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Job</h3>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="job-name">Job Name *</Label>
                <Input
                  id="job-name"
                  type="text"
                  placeholder="Enter job name..."
                  value={newJob.name}
                  onChange={(e) => setNewJob(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-client">Client *</Label>
                <Input
                  id="job-client"
                  type="text"
                  placeholder="Client name..."
                  value={newJob.client}
                  onChange={(e) => setNewJob(prev => ({ ...prev, client: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-builder">Builder</Label>
                <Input
                  id="job-builder"
                  type="text"
                  placeholder="Builder/contractor name..."
                  value={newJob.builder}
                  onChange={(e) => setNewJob(prev => ({ ...prev, builder: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-address">Job Address</Label>
                <Input
                  id="job-address"
                  type="text"
                  placeholder="Job site address..."
                  value={newJob.jobAddress}
                  onChange={(e) => setNewJob(prev => ({ ...prev, jobAddress: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-working-hours">Working Hours</Label>
                <Input
                  id="job-working-hours"
                  type="text"
                  placeholder="e.g., 8AM - 5PM weekdays"
                  value={newJob.workingHours}
                  onChange={(e) => setNewJob(prev => ({ ...prev, workingHours: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="scope-start">Scope Start Date</Label>
                <Input
                  id="scope-start"
                  type="date"
                  value={newJob.scopeStartDate}
                  onChange={(e) => setNewJob(prev => ({ ...prev, scopeStartDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="scope-end">Scope End Date</Label>
                <Input
                  id="scope-end"
                  type="date"
                  value={newJob.scopeEndDate}
                  onChange={(e) => setNewJob(prev => ({ ...prev, scopeEndDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-due-date">Final Due Date</Label>
                <Input
                  id="job-due-date"
                  type="date"
                  value={newJob.dueDate}
                  onChange={(e) => setNewJob(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="job-budget">Budget</Label>
                <Input
                  id="job-budget"
                  type="number"
                  placeholder="0.00"
                  value={newJob.budget}
                  onChange={(e) => setNewJob(prev => ({ ...prev, budget: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={createJobMutation.isPending} className="bg-primary hover:bg-primary-dark">
                {createJobMutation.isPending ? "Creating..." : "Create Job"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Job Details Dialog */}
      {selectedJob && (
        <Dialog open={showJobDetails} onOpenChange={setShowJobDetails}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <div>
                  <span className="text-xl font-bold">{selectedJob.name}</span>
                  <div className="text-sm text-gray-600">Job #{selectedJob.jobNumber} • {selectedJob.client}</div>
                </div>
                <Badge className={`${getStatusColor(selectedJob.status)} text-white`}>
                  {getStatusLabel(selectedJob.status)}
                </Badge>
              </DialogTitle>
            </DialogHeader>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-7">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="schedule">Schedule</TabsTrigger>
                <TabsTrigger value="contacts">Contacts</TabsTrigger>
                <TabsTrigger value="plans">Plans</TabsTrigger>
                <TabsTrigger value="costs">Costs</TabsTrigger>
                <TabsTrigger value="tasks">Tasks</TabsTrigger>
                <TabsTrigger value="communication">Communication</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3 flex items-center">
                        <MapPin size={16} className="mr-2" />
                        Job Information
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Client:</span>
                          <span>{selectedJob.client}</span>
                        </div>
                        {selectedJob.builder && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Builder:</span>
                            <span>{selectedJob.builder}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-gray-600">Address:</span>
                          <span>{selectedJob.jobAddress || "Not set"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Working Hours:</span>
                          <span>{selectedJob.workingHours || "Not set"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Lock Box Code:</span>
                          <span>{selectedJob.lockboxCode || "Not set"}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3 flex items-center">
                        <DollarSign size={16} className="mr-2" />
                        Financial Summary
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Budget:</span>
                          <span>${parseFloat(selectedJob.budget || "0").toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Actual Cost:</span>
                          <span>${parseFloat(selectedJob.actualCost || "0").toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Extra Work:</span>
                          <span>${extraWork.reduce((sum, item) => sum + parseFloat(item.totalCost || "0"), 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {selectedJob.additionalNotes && (
                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3">Additional Notes</h4>
                      <p className="text-sm text-gray-700">{selectedJob.additionalNotes}</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="schedule" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3 flex items-center">
                        <Calendar size={16} className="mr-2" />
                        Project Timeline
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <Label className="text-sm text-gray-600">Scope Start Date</Label>
                          <p className="font-medium">
                            {selectedJob.scopeStartDate ? new Date(selectedJob.scopeStartDate).toLocaleDateString() : "Not scheduled"}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm text-gray-600">Scope End Date</Label>
                          <p className="font-medium">
                            {selectedJob.scopeEndDate ? new Date(selectedJob.scopeEndDate).toLocaleDateString() : "Not scheduled"}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm text-gray-600">Return/Punch List Date</Label>
                          <p className="font-medium">
                            {selectedJob.returnDate ? new Date(selectedJob.returnDate).toLocaleDateString() : "Not scheduled"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3">Punch List Notes</h4>
                      <div className="bg-gray-50 p-3 rounded text-sm">
                        {selectedJob.punchListNotes || "No punch list items noted"}
                      </div>
                      <Button variant="outline" size="sm" className="mt-3">
                        <Edit size={14} className="mr-1" />
                        Edit Punch List
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="contacts" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Job Contacts</h4>
                  <Button size="sm" className="bg-primary hover:bg-primary-dark">
                    <Plus size={14} className="mr-1" />
                    Add Contact
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jobContacts.length === 0 ? (
                    <div className="col-span-2 text-center py-8 text-gray-500">
                      No contacts added yet
                    </div>
                  ) : (
                    jobContacts.map((contact) => (
                      <Card key={contact.id}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="font-medium">{contact.name}</h5>
                            <Badge variant="outline" className="text-xs">{contact.role}</Badge>
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            {contact.company && <p>{contact.company}</p>}
                            {contact.phone && (
                              <p className="flex items-center">
                                <Phone size={12} className="mr-1" />
                                {contact.phone}
                              </p>
                            )}
                            {contact.email && (
                              <p className="flex items-center">
                                <Mail size={12} className="mr-1" />
                                {contact.email}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="plans" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Plans & Documents</h4>
                  <Button size="sm" className="bg-primary hover:bg-primary-dark">
                    <Upload size={14} className="mr-1" />
                    Upload Plan
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {["architectural", "shop_drawing", "cabinet_plan"].map((planType) => {
                    const typePlans = jobPlans.filter(plan => plan.planType === planType);
                    const typeLabel = planType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                    
                    return (
                      <Card key={planType}>
                        <CardContent className="p-4">
                          <h5 className="font-medium mb-3 flex items-center">
                            <FileText size={14} className="mr-2" />
                            {typeLabel}
                          </h5>
                          {typePlans.length === 0 ? (
                            <p className="text-sm text-gray-500">No plans uploaded</p>
                          ) : (
                            <div className="space-y-2">
                              {typePlans.map((plan) => (
                                <div key={plan.id} className="flex items-center justify-between">
                                  <span className="text-sm truncate">{plan.title}</span>
                                  <Button variant="ghost" size="sm">
                                    <Eye size={12} />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="costs" className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold">Extra Work</h4>
                        <Button size="sm" variant="outline">
                          <Plus size={14} className="mr-1" />
                          Add Extra Work
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {extraWork.length === 0 ? (
                          <p className="text-sm text-gray-500">No extra work recorded</p>
                        ) : (
                          extraWork.map((item) => (
                            <div key={item.id} className="flex justify-between items-center py-2 border-b">
                              <div>
                                <p className="font-medium text-sm">{item.description}</p>
                                <p className="text-xs text-gray-600">{item.hours}h</p>
                              </div>
                              <span className="font-medium">${parseFloat(item.totalCost || "0").toFixed(2)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold">Material Purchases</h4>
                        <Button size="sm" variant="outline">
                          <Plus size={14} className="mr-1" />
                          Add Purchase
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {materialPurchases.length === 0 ? (
                          <p className="text-sm text-gray-500">No purchases recorded</p>
                        ) : (
                          materialPurchases.map((purchase) => (
                            <div key={purchase.id} className="flex justify-between items-center py-2 border-b">
                              <div>
                                <p className="font-medium text-sm">{purchase.description}</p>
                                <p className="text-xs text-gray-600">{purchase.supplier}</p>
                              </div>
                              <span className="font-medium">${parseFloat(purchase.totalCost || "0").toFixed(2)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="tasks" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Job Tasks</h4>
                  <Button size="sm" className="bg-primary hover:bg-primary-dark">
                    <Plus size={14} className="mr-1" />
                    Add Task
                  </Button>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead>Projected Hours</TableHead>
                      <TableHead>Actual Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobTasks.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                          No tasks created yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      jobTasks.map((task) => (
                        <TableRow key={task.id}>
                          <TableCell className="font-medium">{task.taskName}</TableCell>
                          <TableCell>{task.projectedHours || "-"}</TableCell>
                          <TableCell>{task.actualHours || "-"}</TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(task.status)} text-white`}>
                              {task.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>{task.assignedTo || "Unassigned"}</TableCell>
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
              </TabsContent>

              <TabsContent value="communication" className="space-y-4">
                <div className="flex flex-col h-96">
                  {/* Message List */}
                  <div className="flex-1 overflow-y-auto border rounded-lg p-4 space-y-4 bg-gray-50">
                    {jobCommunications.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        No messages yet. Start the conversation!
                      </div>
                    ) : (
                      jobCommunications.map((comm) => {
                        const author = employees.find(emp => emp.id === comm.authorId);
                        const getPriorityColor = (priority: string) => {
                          switch (priority) {
                            case "urgent": return "bg-red-100 border-red-200";
                            case "high": return "bg-orange-100 border-orange-200";
                            case "normal": return "bg-white border-gray-200";
                            case "low": return "bg-gray-100 border-gray-200";
                            default: return "bg-white border-gray-200";
                          }
                        };
                        
                        const getMessageTypeIcon = (type: string) => {
                          switch (type) {
                            case "update": return "📢";
                            case "issue": return "⚠️";
                            case "question": return "❓";
                            case "note": return "📝";
                            default: return "💬";
                          }
                        };

                        return (
                          <div key={comm.id} className={`p-3 rounded-lg border ${getPriorityColor(comm.priority)}`}>
                            <div className="flex items-start justify-between">
                              <div className="flex items-center space-x-2">
                                <span className="text-lg">{getMessageTypeIcon(comm.messageType)}</span>
                                <div>
                                  <div className="font-medium text-sm">
                                    {author?.name || "Unknown"}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {new Date(comm.createdAt).toLocaleString()}
                                  </div>
                                </div>
                              </div>
                              <div className="flex space-x-1">
                                <Badge 
                                  variant="outline" 
                                  className="text-xs"
                                >
                                  {comm.messageType}
                                </Badge>
                                {comm.priority !== "normal" && (
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs ${
                                      comm.priority === "urgent" ? "border-red-500 text-red-700" :
                                      comm.priority === "high" ? "border-orange-500 text-orange-700" :
                                      "border-gray-500 text-gray-700"
                                    }`}
                                  >
                                    {comm.priority}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="mt-2 text-sm text-gray-800">
                              {comm.message}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Message Input Form */}
                  <form onSubmit={handleSendMessage} className="space-y-3 pt-4 border-t">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="messageType" className="text-xs font-medium">Type</Label>
                        <Select value={messageType} onValueChange={setMessageType}>
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">💬 General</SelectItem>
                            <SelectItem value="update">📢 Update</SelectItem>
                            <SelectItem value="issue">⚠️ Issue</SelectItem>
                            <SelectItem value="question">❓ Question</SelectItem>
                            <SelectItem value="note">📝 Note</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="messagePriority" className="text-xs font-medium">Priority</Label>
                        <Select value={messagePriority} onValueChange={setMessagePriority}>
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 min-h-[80px] resize-none"
                      />
                      <Button 
                        type="submit" 
                        disabled={!newMessage.trim() || createCommunicationMutation.isPending}
                        className="bg-primary hover:bg-primary-dark self-end"
                      >
                        {createCommunicationMutation.isPending ? "Sending..." : "Send"}
                      </Button>
                    </div>
                  </form>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
