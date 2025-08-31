import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, AlertTriangle, Plus, Calendar, Users, Wrench, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ReworkItem {
  id: string;
  jobName: string;
  teamMember: string;
  issueDescription: string;
  rootCause: string;
  solution: string;
  preventionPlan: string;
  dateOccurred: string;
  dateResolved?: string;
  status: 'open' | 'resolved';
  severity: 'low' | 'medium' | 'high';
  category: 'installation' | 'measurement' | 'material' | 'communication' | 'other';
}

export default function RecentRework() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  // Mock data for demonstration - replace with real API calls
  const mockReworkItems: ReworkItem[] = [
    {
      id: "1",
      jobName: "Johnson Kitchen Remodel",
      teamMember: "Carlos Silva",
      issueDescription: "Cabinet doors not aligned properly after installation",
      rootCause: "Measurements were taken before drywall was completely finished",
      solution: "Adjusted hinges and door positions, added shims where needed",
      preventionPlan: "Always verify final wall measurements after all finishing work is complete",
      dateOccurred: "2025-08-25",
      dateResolved: "2025-08-26",
      status: "resolved",
      severity: "medium",
      category: "measurement"
    },
    {
      id: "2", 
      jobName: "Martinez Master Bath",
      teamMember: "Ana Santos",
      issueDescription: "Crown molding gaps at corners",
      rootCause: "Walls not perfectly square, standard 45-degree cuts didn't fit",
      solution: "Used coping saw to create custom fit joints",
      preventionPlan: "Check wall angles with digital protractor before cutting trim",
      dateOccurred: "2025-08-22",
      dateResolved: "2025-08-23",
      status: "resolved", 
      severity: "low",
      category: "installation"
    },
    {
      id: "3",
      jobName: "Thompson Office Built-ins",
      teamMember: "João Oliveira",
      issueDescription: "Wrong wood stain color delivered and partially applied",
      rootCause: "Miscommunication between customer and supplier",
      solution: "Strip and re-stain all affected pieces",
      preventionPlan: "Create written color confirmation process with customer sign-off",
      dateOccurred: "2025-08-20",
      status: "open",
      severity: "high",
      category: "communication"
    }
  ];

  const { data: reworkItems = mockReworkItems, isLoading } = useQuery<ReworkItem[]>({
    queryKey: ["/api/rework-items"],
    enabled: false // Disable until API is implemented
  });

  const addReworkMutation = useMutation({
    mutationFn: async (newItem: Omit<ReworkItem, 'id'>) => {
      const response = await fetch('/api/rework-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rework-items"] });
      setIsAddDialogOpen(false);
      toast({ title: "Rework item added successfully" });
    }
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'installation': return Wrench;
      case 'measurement': return Calendar;
      case 'communication': return Users;
      default: return AlertTriangle;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const openItems = reworkItems.filter(item => item.status === 'open');
  const resolvedItems = reworkItems.filter(item => item.status === 'resolved');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="px-3 sm:px-4 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4" data-testid="button-back-home">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('back')}
            </Button>
          </Link>
          
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-600 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                  Recent Rework
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Track project issues and improvement solutions
                </p>
              </div>
            </div>
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-rework">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Issue
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Rework Item</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Job Name</label>
                      <Input placeholder="Enter job name" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Team Member</label>
                      <Input placeholder="Enter team member name" />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Issue Description</label>
                    <Textarea placeholder="Describe what went wrong..." />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Root Cause</label>
                    <Textarea placeholder="What caused this issue?" />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Solution Applied</label>
                    <Textarea placeholder="How was this fixed?" />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Prevention Plan</label>
                    <Textarea placeholder="How to prevent this in the future?" />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium">Severity</label>
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Category</label>
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="installation">Installation</SelectItem>
                          <SelectItem value="measurement">Measurement</SelectItem>
                          <SelectItem value="material">Material</SelectItem>
                          <SelectItem value="communication">Communication</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Date Occurred</label>
                      <Input type="date" />
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button>Save Rework Item</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{openItems.length}</div>
              <div className="text-sm text-gray-600">Open Issues</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{resolvedItems.length}</div>
              <div className="text-sm text-gray-600">Resolved</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{reworkItems.length}</div>
              <div className="text-sm text-gray-600">Total Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {resolvedItems.length > 0 ? Math.round((resolvedItems.length / reworkItems.length) * 100) : 0}%
              </div>
              <div className="text-sm text-gray-600">Resolution Rate</div>
            </CardContent>
          </Card>
        </div>

        {/* Rework Items */}
        <div className="space-y-4">
          {reworkItems.map((item) => {
            const CategoryIcon = getCategoryIcon(item.category);
            return (
              <Card key={item.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <CategoryIcon className="h-4 w-4 text-gray-500" />
                        <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
                          {item.jobName}
                        </CardTitle>
                        <Badge className={getSeverityColor(item.severity)}>
                          {item.severity.toUpperCase()}
                        </Badge>
                        <Badge variant={item.status === 'resolved' ? 'default' : 'destructive'}>
                          {item.status === 'resolved' ? (
                            <><CheckCircle className="h-3 w-3 mr-1" />Resolved</>
                          ) : (
                            <><AlertTriangle className="h-3 w-3 mr-1" />Open</>
                          )}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 mb-2 text-sm text-gray-500">
                        <span>Team: {item.teamMember}</span>
                        <span>•</span>
                        <span>Occurred: {formatDate(item.dateOccurred)}</span>
                        {item.dateResolved && (
                          <>
                            <span>•</span>
                            <span>Resolved: {formatDate(item.dateResolved)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Issue:</h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{item.issueDescription}</p>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Root Cause:</h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{item.rootCause}</p>
                    </div>
                    
                    {item.solution && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Solution:</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{item.solution}</p>
                      </div>
                    )}
                    
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Prevention Plan:</h4>
                      <p className="text-sm text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 p-2 rounded">
                        {item.preventionPlan}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {reworkItems.length === 0 && (
          <Card className="text-center py-8">
            <CardContent>
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No Rework Items Yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Start tracking project issues and solutions to improve your processes.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Issue
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}