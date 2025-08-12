import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
  Lightbulb, 
  Clock, 
  DollarSign, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  BarChart3,
  Settings,
  Target,
  Zap,
  Star,
  ThumbsUp,
  ThumbsDown,
  Play,
  Pause
} from "lucide-react";
import type { 
  WorkflowRecommendation, 
  WorkflowPattern, 
  WorkflowMetric,
  WorkflowOptimization 
} from "@shared/schema";

interface WorkflowRecommendationsProps {
  className?: string;
}

export function WorkflowRecommendations({ className }: WorkflowRecommendationsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedRecommendation, setSelectedRecommendation] = useState<WorkflowRecommendation | null>(null);
  const [feedbackDialog, setFeedbackDialog] = useState(false);
  const [feedbackScore, setFeedbackScore] = useState<number>(0);
  const [feedbackNotes, setFeedbackNotes] = useState("");

  // Fetch workflow recommendations
  const { data: recommendations = [], isLoading: loadingRecommendations } = useQuery<WorkflowRecommendation[]>({
    queryKey: ["/api/workflow/recommendations"],
    enabled: !!user,
  });

  // Fetch workflow patterns
  const { data: patterns = [] } = useQuery<WorkflowPattern[]>({
    queryKey: ["/api/workflow/patterns"],
    enabled: !!user,
  });

  // Fetch workflow metrics
  const { data: metrics = [] } = useQuery<WorkflowMetric[]>({
    queryKey: ["/api/workflow/metrics"],
    enabled: !!user,
  });

  // Fetch workflow optimizations
  const { data: optimizations = [] } = useQuery<WorkflowOptimization[]>({
    queryKey: ["/api/workflow/optimizations"],
    enabled: !!user,
  });

  // Mutation to update recommendation status
  const updateRecommendationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<WorkflowRecommendation> }) => {
      const response = await apiRequest("PUT", `/api/workflow/recommendations/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflow/recommendations"] });
      toast({
        title: "Recommendation Updated",
        description: "The recommendation status has been updated successfully.",
      });
    },
  });

  // Mutation to activate/deactivate optimization
  const toggleOptimizationMutation = useMutation({
    mutationFn: async ({ id, activate }: { id: string; activate: boolean }) => {
      const endpoint = activate ? "activate" : "deactivate";
      const response = await apiRequest("PUT", `/api/workflow/optimizations/${id}/${endpoint}`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflow/optimizations"] });
      toast({
        title: "Optimization Updated",
        description: "The optimization has been updated successfully.",
      });
    },
  });

  // Create sample recommendation for demonstration
  const createSampleRecommendationMutation = useMutation({
    mutationFn: async () => {
      const sampleRecommendation = {
        recommendationType: "task_optimization",
        title: "Optimize Baseboard Installation Sequence",
        description: "Based on your recent patterns, reordering your baseboard installation tasks could save 15% time per room.",
        actionableSteps: [
          "Start with longest walls first to establish baseline measurements",
          "Complete all straight cuts before moving to cope cuts",
          "Group similar corner types together to maintain saw settings",
          "Pre-fit all pieces before final installation"
        ],
        priority: "high",
        estimatedImpact: "time_savings",
        impactMetrics: {
          timeSavingsPercentage: 15,
          estimatedMinutesSaved: 45,
          difficultyLevel: "easy"
        },
        basedOnPatterns: [],
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      };
      
      const response = await apiRequest("POST", "/api/workflow/recommendations", sampleRecommendation);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflow/recommendations"] });
      toast({
        title: "Sample Recommendation Created",
        description: "A sample workflow recommendation has been generated for demonstration.",
      });
    },
  });

  const handleAcceptRecommendation = (recommendation: WorkflowRecommendation) => {
    updateRecommendationMutation.mutate({
      id: recommendation.id,
      data: { status: "accepted", implementedAt: new Date() }
    });
  };

  const handleDismissRecommendation = (recommendation: WorkflowRecommendation) => {
    updateRecommendationMutation.mutate({
      id: recommendation.id,
      data: { status: "dismissed" }
    });
  };

  const handleSubmitFeedback = () => {
    if (selectedRecommendation) {
      updateRecommendationMutation.mutate({
        id: selectedRecommendation.id,
        data: { 
          feedbackScore, 
          feedbackNotes,
          status: "implemented"
        }
      });
      setFeedbackDialog(false);
      setSelectedRecommendation(null);
      setFeedbackScore(0);
      setFeedbackNotes("");
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "default";
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case "time_savings": return <Clock className="h-4 w-4" />;
      case "cost_reduction": return <DollarSign className="h-4 w-4" />;
      case "quality_improvement": return <Star className="h-4 w-4" />;
      default: return <TrendingUp className="h-4 w-4" />;
    }
  };

  const pendingRecommendations = recommendations.filter(r => r.status === "pending");
  const implementedRecommendations = recommendations.filter(r => r.status === "implemented");
  const activeOptimizations = optimizations.filter(o => o.isActive);

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div className="text-center sm:text-left">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Workflow Recommendations</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            AI-powered insights to optimize your millwork processes
          </p>
        </div>
        <Button 
          onClick={() => createSampleRecommendationMutation.mutate()}
          disabled={createSampleRecommendationMutation.isPending}
          className="w-full sm:w-auto py-3 sm:py-2"
        >
          <Lightbulb className="h-4 w-4 mr-2" />
          Generate Sample
        </Button>
      </div>

      <Tabs defaultValue="recommendations" className="space-y-6">
        <TabsList className="flex w-full flex-wrap gap-1 h-auto p-2 sm:grid sm:grid-cols-4 sm:h-10 sm:p-1">
          <TabsTrigger value="recommendations" className="flex-1 min-w-[100px] flex items-center justify-center gap-1 text-xs sm:text-sm">
            <Lightbulb className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Recommendations</span>
            <span className="sm:hidden">Recs</span>
          </TabsTrigger>
          <TabsTrigger value="patterns" className="flex-1 min-w-[80px] flex items-center justify-center gap-1 text-xs sm:text-sm">
            <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
            Patterns
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex-1 min-w-[75px] flex items-center justify-center gap-1 text-xs sm:text-sm">
            <Target className="h-3 w-3 sm:h-4 sm:w-4" />
            Metrics
          </TabsTrigger>
          <TabsTrigger value="optimizations" className="flex-1 min-w-[90px] flex items-center justify-center gap-1 text-xs sm:text-sm">
            <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Optimizations</span>
            <span className="sm:hidden">Opts</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Pending</p>
                    <p className="text-2xl font-bold">{pendingRecommendations.length}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Implemented</p>
                    <p className="text-2xl font-bold">{implementedRecommendations.length}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Active Optimizations</p>
                    <p className="text-2xl font-bold">{activeOptimizations.length}</p>
                  </div>
                  <Zap className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Pending Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Pending Recommendations</CardTitle>
              <CardDescription>
                AI-generated suggestions based on your workflow patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRecommendations ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="border rounded-lg p-4 animate-pulse">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-100 rounded mb-1"></div>
                      <div className="h-3 bg-gray-100 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : pendingRecommendations.length === 0 ? (
                <div className="text-center py-8">
                  <Lightbulb className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No pending recommendations</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Complete more tasks to generate personalized recommendations
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingRecommendations.map((recommendation) => (
                    <div key={recommendation.id} className="border rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={getPriorityColor(recommendation.priority)}>
                              {recommendation.priority}
                            </Badge>
                            <Badge variant="outline" className="flex items-center gap-1">
                              {getImpactIcon(recommendation.estimatedImpact)}
                              {recommendation.estimatedImpact.replace('_', ' ')}
                            </Badge>
                          </div>
                          <h3 className="text-lg font-semibold mb-2">{recommendation.title}</h3>
                          <p className="text-gray-600 mb-4">{recommendation.description}</p>
                        </div>
                      </div>

                      {/* Impact Metrics */}
                      {recommendation.impactMetrics && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                          <h4 className="font-medium text-blue-900 mb-2">Expected Impact</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            {recommendation.impactMetrics.timeSavingsPercentage && (
                              <div>
                                <p className="text-blue-700">Time Savings</p>
                                <p className="font-semibold text-blue-900">
                                  {recommendation.impactMetrics.timeSavingsPercentage}%
                                </p>
                              </div>
                            )}
                            {recommendation.impactMetrics.estimatedMinutesSaved && (
                              <div>
                                <p className="text-blue-700">Minutes Saved</p>
                                <p className="font-semibold text-blue-900">
                                  {recommendation.impactMetrics.estimatedMinutesSaved} min
                                </p>
                              </div>
                            )}
                            {recommendation.impactMetrics.difficultyLevel && (
                              <div>
                                <p className="text-blue-700">Difficulty</p>
                                <p className="font-semibold text-blue-900 capitalize">
                                  {recommendation.impactMetrics.difficultyLevel}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Actionable Steps */}
                      <div className="mb-4">
                        <h4 className="font-medium mb-2">Implementation Steps</h4>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                          {recommendation.actionableSteps?.map((step, index) => (
                            <li key={index}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center justify-between pt-4 border-t">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleAcceptRecommendation(recommendation)}
                            disabled={updateRecommendationMutation.isPending}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDismissRecommendation(recommendation)}
                            disabled={updateRecommendationMutation.isPending}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Dismiss
                          </Button>
                        </div>
                        <Dialog open={feedbackDialog} onOpenChange={setFeedbackDialog}>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedRecommendation(recommendation)}
                            >
                              <Star className="h-4 w-4 mr-1" />
                              Provide Feedback
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Recommendation Feedback</DialogTitle>
                              <DialogDescription>
                                Help us improve our recommendations with your feedback
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <label className="text-sm font-medium">Rating (1-5)</label>
                                <Select value={feedbackScore.toString()} onValueChange={(v) => setFeedbackScore(parseInt(v))}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select rating" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {[1, 2, 3, 4, 5].map(score => (
                                      <SelectItem key={score} value={score.toString()}>
                                        {score} - {score === 1 ? "Poor" : score === 2 ? "Fair" : score === 3 ? "Good" : score === 4 ? "Very Good" : "Excellent"}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Comments</label>
                                <Textarea
                                  value={feedbackNotes}
                                  onChange={(e) => setFeedbackNotes(e.target.value)}
                                  placeholder="Share your thoughts on this recommendation..."
                                  rows={3}
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setFeedbackDialog(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={handleSubmitFeedback}>
                                  Submit Feedback
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workflow Patterns</CardTitle>
              <CardDescription>
                Detected patterns in your work behavior and preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              {patterns.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No patterns detected yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Continue working to build your workflow patterns
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {patterns.map((pattern) => (
                    <div key={pattern.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline" className="capitalize">
                          {pattern.patternType.replace('_', ' ')}
                        </Badge>
                        <div className="text-sm text-gray-500">
                          Success Rate: {pattern.successRate}%
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Frequency</p>
                          <p className="font-semibold">{pattern.frequency} times</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Last Observed</p>
                          <p className="font-semibold">
                            {new Date(pattern.lastObserved).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>
                Track your workflow efficiency and productivity over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              {metrics.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No metrics available</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Metrics will be collected as you use the system
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {metrics.map((metric) => (
                    <div key={metric.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline" className="capitalize">
                          {metric.metricType.replace('_', ' ')}
                        </Badge>
                        <div className="text-sm text-gray-500">
                          {new Date(metric.recordedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-2xl font-bold">{metric.metricValue}</div>
                        {metric.metricType.includes('percentage') && (
                          <Progress value={parseFloat(metric.metricValue)} className="flex-1" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="optimizations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Optimizations</CardTitle>
              <CardDescription>
                Workflow optimizations currently active in your system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {optimizations.length === 0 ? (
                <div className="text-center py-8">
                  <Zap className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No optimizations available</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Optimizations will be suggested based on your patterns
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {optimizations.map((optimization) => (
                    <div key={optimization.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">
                            {optimization.optimizationType.replace('_', ' ')}
                          </Badge>
                          <Badge variant={optimization.isActive ? "default" : "secondary"}>
                            {optimization.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <Button
                          size="sm"
                          variant={optimization.isActive ? "outline" : "default"}
                          onClick={() => toggleOptimizationMutation.mutate({
                            id: optimization.id,
                            activate: !optimization.isActive
                          })}
                          disabled={toggleOptimizationMutation.isPending}
                        >
                          {optimization.isActive ? (
                            <>
                              <Pause className="h-4 w-4 mr-1" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-1" />
                              Activate
                            </>
                          )}
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {optimization.performanceGain && (
                          <div>
                            <p className="text-sm text-gray-600">Performance Gain</p>
                            <p className="font-semibold text-green-600">
                              +{optimization.performanceGain}%
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-sm text-gray-600">Complexity</p>
                          <p className="font-semibold capitalize">
                            {optimization.implementationComplexity}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Created</p>
                          <p className="font-semibold">
                            {new Date(optimization.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}