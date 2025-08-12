import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Trophy, Star, Target, Gift, Crown, TrendingUp, Award, Zap } from "lucide-react";

interface EmployeeStats {
  id: string;
  employeeId: string;
  totalPoints: number;
  currentLevel: number;
  totalAchievements: number;
  projectsCompleted: number;
  onTimeCompletions: number;
  qualityScore: string;
  streak: number;
  lastActivityDate: string | null;
  updatedAt: string;
}

interface Milestone {
  id: string;
  name: string;
  description: string | null;
  type: string;
  targetValue: string | null;
  points: number;
  badge: string | null;
  isActive: boolean;
  createdAt: string;
}

interface Achievement {
  id: string;
  employeeId: string;
  milestoneId: string;
  jobId: string | null;
  achievedValue: string | null;
  pointsEarned: number;
  achievedAt: string;
  notes: string | null;
}

interface Reward {
  id: string;
  name: string;
  description: string | null;
  type: string;
  value: string | null;
  pointsCost: number;
  isAvailable: boolean;
  maxRedemptions: number | null;
  currentRedemptions: number;
  createdAt: string;
}

interface Redemption {
  id: string;
  employeeId: string;
  rewardId: string;
  pointsSpent: number;
  status: string;
  redeemedAt: string;
  fulfilledAt: string | null;
  approvedBy: string | null;
  notes: string | null;
}

export default function GamificationSystem() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [showRewardDialog, setShowRewardDialog] = useState(false);
  const [newMilestone, setNewMilestone] = useState({
    name: "",
    description: "",
    type: "project_completion",
    targetValue: "",
    points: 100,
    badge: ""
  });
  
  const [newReward, setNewReward] = useState({
    name: "",
    description: "",
    type: "monetary",
    value: "",
    pointsCost: 100
  });

  // Fetch data
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
  });

  const { data: milestones = [], isLoading: milestonesLoading } = useQuery({
    queryKey: ["/api/milestones"],
  });

  const { data: achievements = [], isLoading: achievementsLoading } = useQuery({
    queryKey: ["/api/achievements"],
  });

  const { data: rewards = [], isLoading: rewardsLoading } = useQuery({
    queryKey: ["/api/rewards"],
  });

  const { data: redemptions = [], isLoading: redemptionsLoading } = useQuery({
    queryKey: ["/api/redemptions"],
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery({
    queryKey: ["/api/leaderboard"],
  });

  // Mutations
  const createMilestoneMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/milestones", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/milestones"] });
      setShowMilestoneDialog(false);
      setNewMilestone({
        name: "",
        description: "",
        type: "project_completion",
        targetValue: "",
        points: 100,
        badge: ""
      });
      toast({
        title: "Success",
        description: "Milestone created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create milestone",
        variant: "destructive",
      });
    },
  });

  const createRewardMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/rewards", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setShowRewardDialog(false);
      setNewReward({
        name: "",
        description: "",
        type: "monetary",
        value: "",
        pointsCost: 100
      });
      toast({
        title: "Success",
        description: "Reward created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create reward",
        variant: "destructive",
      });
    },
  });

  const redeemRewardMutation = useMutation({
    mutationFn: async (data: { rewardId: string; pointsSpent: number }) => {
      return await apiRequest("/api/redemptions", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Success",
        description: "Reward redeemed successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to redeem reward",
        variant: "destructive",
      });
    },
  });

  const handleCreateMilestone = () => {
    const milestoneData = {
      ...newMilestone,
      targetValue: newMilestone.targetValue ? parseFloat(newMilestone.targetValue) : null,
    };
    createMilestoneMutation.mutate(milestoneData);
  };

  const handleCreateReward = () => {
    const rewardData = {
      ...newReward,
      value: newReward.value ? parseFloat(newReward.value) : null,
    };
    createRewardMutation.mutate(rewardData);
  };

  const handleRedeemReward = (reward: Reward) => {
    if (stats && stats.totalPoints >= reward.pointsCost) {
      redeemRewardMutation.mutate({
        rewardId: reward.id,
        pointsSpent: reward.pointsCost
      });
    } else {
      toast({
        title: "Insufficient Points",
        description: "You don't have enough points to redeem this reward",
        variant: "destructive",
      });
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "project_completion": return <Target className="h-4 w-4" />;
      case "time_based": return <TrendingUp className="h-4 w-4" />;
      case "task_completion": return <Award className="h-4 w-4" />;
      case "quality_achievement": return <Star className="h-4 w-4" />;
      default: return <Trophy className="h-4 w-4" />;
    }
  };

  const getRewardTypeIcon = (type: string) => {
    switch (type) {
      case "monetary": return <Gift className="h-4 w-4" />;
      case "time_off": return <Zap className="h-4 w-4" />;
      case "recognition": return <Crown className="h-4 w-4" />;
      case "gift_card": return <Gift className="h-4 w-4" />;
      case "equipment": return <Trophy className="h-4 w-4" />;
      default: return <Gift className="h-4 w-4" />;
    }
  };

  if (statsLoading || milestonesLoading || achievementsLoading || rewardsLoading) {
    return <div className="p-6">Loading gamification system...</div>;
  }

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-6 sm:mb-8 text-center sm:text-left">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Milestone Rewards</h1>
        <p className="text-sm sm:text-base text-gray-600">Track progress, earn points, and unlock rewards</p>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList className="flex w-full flex-wrap gap-1 h-auto p-2 sm:grid sm:grid-cols-5 sm:h-10 sm:p-1">
          <TabsTrigger value="dashboard" className="flex-1 min-w-[75px] text-xs sm:text-sm">Dashboard</TabsTrigger>
          <TabsTrigger value="milestones" className="flex-1 min-w-[75px] text-xs sm:text-sm">Milestones</TabsTrigger>
          <TabsTrigger value="achievements" className="flex-1 min-w-[80px] text-xs sm:text-sm">Achievements</TabsTrigger>
          <TabsTrigger value="rewards" className="flex-1 min-w-[70px] text-xs sm:text-sm">Rewards</TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex-1 min-w-[85px] text-xs sm:text-sm">Leaderboard</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          {/* Employee Stats Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Points</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.totalPoints || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Level {stats?.currentLevel || 1}
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Achievements</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.totalAchievements || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Milestones unlocked
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Projects Completed</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.projectsCompleted || 0}</div>
                <p className="text-xs text-muted-foreground">
                  {stats?.onTimeCompletions || 0} on time
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.streak || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Days active
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Achievements */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Achievements</CardTitle>
              <CardDescription>Your latest milestone completions</CardDescription>
            </CardHeader>
            <CardContent>
              {achievements.length > 0 ? (
                <div className="space-y-4">
                  {achievements.slice(0, 5).map((achievement: Achievement) => {
                    const milestone = milestones.find((m: Milestone) => m.id === achievement.milestoneId);
                    return (
                      <div key={achievement.id} className="flex items-center space-x-4">
                        <div className="p-2 bg-primary/10 rounded-full">
                          {getTypeIcon(milestone?.type || "")}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{milestone?.name}</p>
                          <p className="text-sm text-gray-600">
                            Earned {achievement.pointsEarned} points • {new Date(achievement.achievedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant="secondary">+{achievement.pointsEarned}</Badge>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-500">No achievements yet. Complete your first milestone!</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="milestones" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold">Available Milestones</h2>
            <Dialog open={showMilestoneDialog} onOpenChange={setShowMilestoneDialog}>
              <DialogTrigger asChild>
                <Button>Create Milestone</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Milestone</DialogTitle>
                  <DialogDescription>
                    Add a new milestone for employees to achieve
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="milestone-name">Name</Label>
                    <Input
                      id="milestone-name"
                      value={newMilestone.name}
                      onChange={(e) => setNewMilestone(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="First Project Completion"
                    />
                  </div>
                  <div>
                    <Label htmlFor="milestone-description">Description</Label>
                    <Textarea
                      id="milestone-description"
                      value={newMilestone.description}
                      onChange={(e) => setNewMilestone(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Complete your first project successfully"
                    />
                  </div>
                  <div>
                    <Label htmlFor="milestone-type">Type</Label>
                    <Select 
                      value={newMilestone.type} 
                      onValueChange={(value) => setNewMilestone(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="project_completion">Project Completion</SelectItem>
                        <SelectItem value="time_based">Time Based</SelectItem>
                        <SelectItem value="task_completion">Task Completion</SelectItem>
                        <SelectItem value="quality_achievement">Quality Achievement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="milestone-target">Target Value</Label>
                    <Input
                      id="milestone-target"
                      type="number"
                      value={newMilestone.targetValue}
                      onChange={(e) => setNewMilestone(prev => ({ ...prev, targetValue: e.target.value }))}
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="milestone-points">Points Reward</Label>
                    <Input
                      id="milestone-points"
                      type="number"
                      value={newMilestone.points}
                      onChange={(e) => setNewMilestone(prev => ({ ...prev, points: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="milestone-badge">Badge</Label>
                    <Input
                      id="milestone-badge"
                      value={newMilestone.badge}
                      onChange={(e) => setNewMilestone(prev => ({ ...prev, badge: e.target.value }))}
                      placeholder="🏆"
                    />
                  </div>
                  <Button onClick={handleCreateMilestone} disabled={createMilestoneMutation.isPending}>
                    {createMilestoneMutation.isPending ? "Creating..." : "Create Milestone"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {milestones.map((milestone: Milestone) => (
              <Card key={milestone.id}>
                <CardHeader>
                  <div className="flex items-center space-x-2">
                    {getTypeIcon(milestone.type)}
                    <CardTitle className="text-lg">{milestone.name}</CardTitle>
                    {milestone.badge && <span className="text-xl">{milestone.badge}</span>}
                  </div>
                  <CardDescription>{milestone.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-600">Target: {milestone.targetValue}</p>
                      <p className="text-sm text-gray-600">Type: {milestone.type.replace('_', ' ')}</p>
                    </div>
                    <Badge variant="outline">
                      {milestone.points} pts
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="achievements" className="space-y-6">
          <h2 className="text-2xl font-bold">Your Achievements</h2>
          
          {achievements.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {achievements.map((achievement: Achievement) => {
                const milestone = milestones.find((m: Milestone) => m.id === achievement.milestoneId);
                return (
                  <Card key={achievement.id}>
                    <CardHeader>
                      <div className="flex items-center space-x-2">
                        {getTypeIcon(milestone?.type || "")}
                        <CardTitle className="text-lg">{milestone?.name}</CardTitle>
                        {milestone?.badge && <span className="text-xl">{milestone.badge}</span>}
                      </div>
                      <CardDescription>
                        Achieved on {new Date(achievement.achievedAt).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm text-gray-600">
                            Points Earned: {achievement.pointsEarned}
                          </p>
                          {achievement.achievedValue && (
                            <p className="text-sm text-gray-600">
                              Value: {achievement.achievedValue}
                            </p>
                          )}
                        </div>
                        <Badge>
                          +{achievement.pointsEarned}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No achievements yet. Start completing milestones to earn your first achievement!</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="rewards" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold">Available Rewards</h2>
            <Dialog open={showRewardDialog} onOpenChange={setShowRewardDialog}>
              <DialogTrigger asChild>
                <Button>Create Reward</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Reward</DialogTitle>
                  <DialogDescription>
                    Add a new reward employees can redeem with points
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="reward-name">Name</Label>
                    <Input
                      id="reward-name"
                      value={newReward.name}
                      onChange={(e) => setNewReward(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Extra Day Off"
                    />
                  </div>
                  <div>
                    <Label htmlFor="reward-description">Description</Label>
                    <Textarea
                      id="reward-description"
                      value={newReward.description}
                      onChange={(e) => setNewReward(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Get an extra day off to spend with family"
                    />
                  </div>
                  <div>
                    <Label htmlFor="reward-type">Type</Label>
                    <Select 
                      value={newReward.type} 
                      onValueChange={(value) => setNewReward(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monetary">Monetary</SelectItem>
                        <SelectItem value="time_off">Time Off</SelectItem>
                        <SelectItem value="recognition">Recognition</SelectItem>
                        <SelectItem value="gift_card">Gift Card</SelectItem>
                        <SelectItem value="equipment">Equipment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="reward-value">Value ($)</Label>
                    <Input
                      id="reward-value"
                      type="number"
                      value={newReward.value}
                      onChange={(e) => setNewReward(prev => ({ ...prev, value: e.target.value }))}
                      placeholder="50"
                    />
                  </div>
                  <div>
                    <Label htmlFor="reward-cost">Points Cost</Label>
                    <Input
                      id="reward-cost"
                      type="number"
                      value={newReward.pointsCost}
                      onChange={(e) => setNewReward(prev => ({ ...prev, pointsCost: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <Button onClick={handleCreateReward} disabled={createRewardMutation.isPending}>
                    {createRewardMutation.isPending ? "Creating..." : "Create Reward"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rewards.map((reward: Reward) => (
              <Card key={reward.id}>
                <CardHeader>
                  <div className="flex items-center space-x-2">
                    {getRewardTypeIcon(reward.type)}
                    <CardTitle className="text-lg">{reward.name}</CardTitle>
                  </div>
                  <CardDescription>{reward.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Cost:</span>
                      <Badge variant="outline">{reward.pointsCost} pts</Badge>
                    </div>
                    {reward.value && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Value:</span>
                        <span className="text-sm font-medium">${reward.value}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Available:</span>
                      <span className="text-sm">{reward.isAvailable ? "Yes" : "No"}</span>
                    </div>
                    <Button 
                      className="w-full" 
                      onClick={() => handleRedeemReward(reward)}
                      disabled={!reward.isAvailable || (stats?.totalPoints || 0) < reward.pointsCost || redeemRewardMutation.isPending}
                    >
                      {(stats?.totalPoints || 0) < reward.pointsCost ? "Insufficient Points" : "Redeem"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-6">
          <h2 className="text-2xl font-bold">Leaderboard</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Weekly Rankings</CardTitle>
              <CardDescription>Top performers this week</CardDescription>
            </CardHeader>
            <CardContent>
              {leaderboard.length > 0 ? (
                <div className="space-y-4">
                  {leaderboard.map((entry: any, index: number) => (
                    <div key={entry.id} className="flex items-center space-x-4">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold">{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">Employee {entry.employeeId}</p>
                        <p className="text-sm text-gray-600">{entry.category}: {entry.score}</p>
                      </div>
                      {index === 0 && <Crown className="h-5 w-5 text-yellow-500" />}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No leaderboard data available yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}