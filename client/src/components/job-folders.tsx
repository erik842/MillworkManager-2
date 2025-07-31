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
import { Search, Plus, Eye, Edit } from "lucide-react";
import type { Job } from "@shared/schema";

export default function JobFolders() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [newJob, setNewJob] = useState({
    name: "",
    client: "",
    dueDate: "",
    budget: "",
  });

  // Fetch jobs
  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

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
        dueDate: "",
        budget: "",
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
                         job.jobNumber.toLowerCase().includes(searchTerm.toLowerCase());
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
                  <Button variant="outline" size="sm" className="flex-1">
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

      {/* Quick Job Creation */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Job Creation</h3>
          <form onSubmit={handleCreateJob} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="job-name">Job Name</Label>
              <Input
                id="job-name"
                type="text"
                placeholder="Enter job name..."
                value={newJob.name}
                onChange={(e) => setNewJob(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="job-client">Client</Label>
              <Input
                id="job-client"
                type="text"
                placeholder="Client name..."
                value={newJob.client}
                onChange={(e) => setNewJob(prev => ({ ...prev, client: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="job-due-date">Due Date</Label>
              <Input
                id="job-due-date"
                type="date"
                value={newJob.dueDate}
                onChange={(e) => setNewJob(prev => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={createJobMutation.isPending} className="w-full bg-primary hover:bg-primary-dark">
                {createJobMutation.isPending ? "Creating..." : "Create Job"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
