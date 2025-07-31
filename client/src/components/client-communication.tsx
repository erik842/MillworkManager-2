import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";
import {
  MessageCircle,
  Send,
  Bell,
  Settings,
  Eye,
  Edit,
  Trash2,
  Plus,
  Calendar,
  User,
  Phone,
  Mail,
  Clock,
  CheckCircle,
  AlertCircle,
  Info,
  Camera,
  TrendingUp,
} from "lucide-react";
import type { ClientMessage, ProjectStatusUpdate, CommunicationTemplate, ClientPreferences } from "@shared/schema";

// Form schemas
const messageFormSchema = z.object({
  jobId: z.string().min(1, "Job is required"),
  messageType: z.enum(["status_update", "general", "issue", "completion"]),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Message is required"),
  sentBy: z.string().min(1, "Sender is required"),
  sentTo: z.string().optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

const statusUpdateFormSchema = z.object({
  jobId: z.string().min(1, "Job is required"),
  updateType: z.enum(["progress", "milestone", "delay", "completion", "issue"]),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  previousProgress: z.number().int().min(0).max(100).optional(),
  newProgress: z.number().int().min(0).max(100).optional(),
  milestoneName: z.string().optional(),
  expectedDate: z.string().optional(),
  actualDate: z.string().optional(),
  delayReason: z.string().optional(),
  impactDescription: z.string().optional(),
  nextSteps: z.string().optional(),
  updatedBy: z.string().min(1, "Updated by is required"),
});

const preferencesFormSchema = z.object({
  primaryContactName: z.string().min(1, "Primary contact name is required"),
  primaryContactEmail: z.string().email().optional().or(z.literal("")),
  primaryContactPhone: z.string().optional(),
  communicationMethod: z.enum(["email", "sms", "phone", "app"]).default("email"),
  updateFrequency: z.enum(["daily", "weekly", "biweekly", "monthly", "as_needed"]).default("weekly"),
  preferredTimeOfDay: z.enum(["morning", "afternoon", "evening"]).optional(),
  includePhotos: z.boolean().default(true),
  detailLevel: z.enum(["brief", "standard", "detailed"]).default("standard"),
  autoNotifications: z.boolean().default(true),
  milestoneNotifications: z.boolean().default(true),
  delayNotifications: z.boolean().default(true),
  completionNotifications: z.boolean().default(true),
  language: z.enum(["en", "pt"]).default("en"),
});

interface ClientCommunicationProps {
  jobId?: string;
}

export default function ClientCommunication({ jobId }: ClientCommunicationProps) {
  const { displayLang } = useLanguage();
  const { toast } = useToast();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [showNewStatusUpdate, setShowNewStatusUpdate] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [selectedJob, setSelectedJob] = useState(jobId || "");

  // Fetch jobs for selection
  const { data: jobs = [] } = useQuery({
    queryKey: ["/api/jobs"],
  });

  // Fetch client messages
  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ["/api/client-messages", selectedJob],
    queryFn: () => apiRequest("GET", `/api/client-messages${selectedJob ? `?jobId=${selectedJob}` : ""}`),
  });

  // Fetch project status updates
  const { data: statusUpdates = [], isLoading: updatesLoading } = useQuery({
    queryKey: ["/api/project-status-updates", selectedJob],
    queryFn: () => apiRequest("GET", `/api/project-status-updates${selectedJob ? `?jobId=${selectedJob}` : ""}`),
  });

  // Fetch communication templates
  const { data: templates = [] } = useQuery({
    queryKey: ["/api/communication-templates"],
  });

  // Fetch client preferences
  const { data: preferences } = useQuery({
    queryKey: ["/api/jobs", selectedJob, "client-preferences"],
    queryFn: () => selectedJob ? apiRequest("GET", `/api/jobs/${selectedJob}/client-preferences`) : null,
    enabled: !!selectedJob,
  });

  // Create message mutation
  const createMessageMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/client-messages", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client-messages"] });
      setShowNewMessage(false);
      toast({
        title: "Message Created",
        description: "Client message has been created successfully",
      });
    },
  });

  // Create status update mutation
  const createStatusUpdateMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/project-status-updates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-status-updates"] });
      setShowNewStatusUpdate(false);
      toast({
        title: "Status Update Created",
        description: "Project status update has been created successfully",
      });
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: (data: any) => 
      preferences
        ? apiRequest("PATCH", `/api/jobs/${selectedJob}/client-preferences`, data)
        : apiRequest("POST", `/api/jobs/${selectedJob}/client-preferences`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob, "client-preferences"] });
      setShowPreferences(false);
      toast({
        title: "Preferences Updated",
        description: "Client preferences have been updated successfully",
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (messageId: string) => 
      apiRequest("PATCH", `/api/client-messages/${messageId}`, {
        status: "sent",
        sentAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client-messages"] });
      toast({
        title: "Message Sent",
        description: "Message has been sent to client",
      });
    },
  });

  // Forms
  const messageForm = useForm({
    resolver: zodResolver(messageFormSchema),
    defaultValues: {
      jobId: selectedJob,
      messageType: "general" as const,
      priority: "normal" as const,
      sentBy: "Admin",
    },
  });

  const statusUpdateForm = useForm({
    resolver: zodResolver(statusUpdateFormSchema),
    defaultValues: {
      jobId: selectedJob,
      updateType: "progress" as const,
      updatedBy: "Admin",
    },
  });

  const preferencesForm = useForm({
    resolver: zodResolver(preferencesFormSchema),
    defaultValues: preferences || {
      communicationMethod: "email" as const,
      updateFrequency: "weekly" as const,
      includePhotos: true,
      detailLevel: "standard" as const,
      autoNotifications: true,
      milestoneNotifications: true,
      delayNotifications: true,
      completionNotifications: true,
      language: "en" as const,
    },
  });

  const onCreateMessage = (data: any) => {
    createMessageMutation.mutate({ ...data, jobId: selectedJob });
  };

  const onCreateStatusUpdate = (data: any) => {
    createStatusUpdateMutation.mutate({ ...data, jobId: selectedJob });
  };

  const onUpdatePreferences = (data: any) => {
    updatePreferencesMutation.mutate(data);
  };

  const getMessageIcon = (type: string) => {
    switch (type) {
      case "status_update": return <TrendingUp className="h-4 w-4" />;
      case "issue": return <AlertCircle className="h-4 w-4" />;
      case "completion": return <CheckCircle className="h-4 w-4" />;
      default: return <MessageCircle className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "destructive";
      case "high": return "destructive";
      case "normal": return "secondary";
      case "low": return "outline";
      default: return "secondary";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "sent": return "default";
      case "delivered": return "secondary";
      case "read": return "default";
      case "draft": return "outline";
      default: return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{t("clientCommunication", displayLang)}</h2>
        <div className="flex items-center space-x-4">
          <Select value={selectedJob} onValueChange={setSelectedJob}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Select Job" />
            </SelectTrigger>
            <SelectContent>
              {jobs.map((job: any) => (
                <SelectItem key={job.id} value={job.id}>
                  {job.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {selectedJob && (
            <Button variant="outline" onClick={() => setShowPreferences(true)}>
              <Settings className="h-4 w-4 mr-2" />
              {t("preferences", displayLang)}
            </Button>
          )}
        </div>
      </div>

      {selectedJob ? (
        <Tabs defaultValue="messages" className="space-y-4">
          <TabsList>
            <TabsTrigger value="messages">
              <MessageCircle className="h-4 w-4 mr-2" />
              {t("messages", displayLang)}
            </TabsTrigger>
            <TabsTrigger value="status-updates">
              <TrendingUp className="h-4 w-4 mr-2" />
              {t("statusUpdates", displayLang)}
            </TabsTrigger>
            <TabsTrigger value="templates">
              <Edit className="h-4 w-4 mr-2" />
              {t("templates", displayLang)}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="messages" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">{t("clientMessages", displayLang)}</h3>
              <Dialog open={showNewMessage} onOpenChange={setShowNewMessage}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    {t("newMessage", displayLang)}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>{t("createNewMessage", displayLang)}</DialogTitle>
                  </DialogHeader>
                  <Form {...messageForm}>
                    <form onSubmit={messageForm.handleSubmit(onCreateMessage)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={messageForm.control}
                          name="messageType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("messageType", displayLang)}</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="general">{t("general", displayLang)}</SelectItem>
                                  <SelectItem value="status_update">{t("statusUpdate", displayLang)}</SelectItem>
                                  <SelectItem value="issue">{t("issue", displayLang)}</SelectItem>
                                  <SelectItem value="completion">{t("completion", displayLang)}</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={messageForm.control}
                          name="priority"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("priority", displayLang)}</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="low">{t("low", displayLang)}</SelectItem>
                                  <SelectItem value="normal">{t("normal", displayLang)}</SelectItem>
                                  <SelectItem value="high">{t("high", displayLang)}</SelectItem>
                                  <SelectItem value="urgent">{t("urgent", displayLang)}</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={messageForm.control}
                          name="sentBy"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("sentBy", displayLang)}</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={messageForm.control}
                          name="sentTo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("sentTo", displayLang)} ({t("optional", displayLang)})</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="client@email.com" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={messageForm.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("subject", displayLang)}</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("message", displayLang)}</FormLabel>
                            <FormControl>
                              <Textarea {...field} rows={6} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setShowNewMessage(false)}>
                          {t("cancel", displayLang)}
                        </Button>
                        <Button type="submit" disabled={createMessageMutation.isPending}>
                          {createMessageMutation.isPending ? t("creating", displayLang) : t("createMessage", displayLang)}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {messagesLoading ? (
                <div className="text-center py-8 text-gray-500">Loading messages...</div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No messages found for this job</div>
              ) : (
                messages.map((message: ClientMessage) => (
                  <Card key={message.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {getMessageIcon(message.messageType)}
                          <div>
                            <CardTitle className="text-base">{message.subject}</CardTitle>
                            <p className="text-sm text-gray-600">
                              {t("from", displayLang)}: {message.sentBy}
                              {message.sentTo && (
                                <span> • {t("to", displayLang)}: {message.sentTo}</span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={getPriorityColor(message.priority)}>
                            {message.priority}
                          </Badge>
                          <Badge variant={getStatusColor(message.status)}>
                            {message.status}
                          </Badge>
                          {message.status === "draft" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => sendMessageMutation.mutate(message.id)}
                              disabled={sendMessageMutation.isPending}
                            >
                              <Send className="h-3 w-3 mr-1" />
                              {t("send", displayLang)}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-700 mb-3">{message.message}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{new Date(message.createdAt).toLocaleDateString()}</span>
                        {message.sentAt && (
                          <span>{t("sent", displayLang)}: {new Date(message.sentAt).toLocaleDateString()}</span>
                        )}
                      </div>
                      {message.responseReceived && message.clientResponse && (
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm font-medium text-blue-900">{t("clientResponse", displayLang)}:</p>
                          <p className="text-sm text-blue-800 mt-1">{message.clientResponse}</p>
                          <p className="text-xs text-blue-600 mt-2">
                            {new Date(message.responseReceivedAt!).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="status-updates" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">{t("projectStatusUpdates", displayLang)}</h3>
              <Dialog open={showNewStatusUpdate} onOpenChange={setShowNewStatusUpdate}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    {t("newStatusUpdate", displayLang)}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>{t("createStatusUpdate", displayLang)}</DialogTitle>
                  </DialogHeader>
                  <Form {...statusUpdateForm}>
                    <form onSubmit={statusUpdateForm.handleSubmit(onCreateStatusUpdate)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={statusUpdateForm.control}
                          name="updateType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("updateType", displayLang)}</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="progress">{t("progress", displayLang)}</SelectItem>
                                  <SelectItem value="milestone">{t("milestone", displayLang)}</SelectItem>
                                  <SelectItem value="delay">{t("delay", displayLang)}</SelectItem>
                                  <SelectItem value="completion">{t("completion", displayLang)}</SelectItem>
                                  <SelectItem value="issue">{t("issue", displayLang)}</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={statusUpdateForm.control}
                          name="updatedBy"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("updatedBy", displayLang)}</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={statusUpdateForm.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("title", displayLang)}</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={statusUpdateForm.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("description", displayLang)}</FormLabel>
                            <FormControl>
                              <Textarea {...field} rows={4} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={statusUpdateForm.control}
                          name="previousProgress"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("previousProgress", displayLang)} (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  max="100" 
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={statusUpdateForm.control}
                          name="newProgress"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("newProgress", displayLang)} (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  max="100" 
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={statusUpdateForm.control}
                        name="nextSteps"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("nextSteps", displayLang)}</FormLabel>
                            <FormControl>
                              <Textarea {...field} rows={3} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setShowNewStatusUpdate(false)}>
                          {t("cancel", displayLang)}
                        </Button>
                        <Button type="submit" disabled={createStatusUpdateMutation.isPending}>
                          {createStatusUpdateMutation.isPending ? t("creating", displayLang) : t("createUpdate", displayLang)}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {updatesLoading ? (
                <div className="text-center py-8 text-gray-500">Loading status updates...</div>
              ) : statusUpdates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No status updates found for this job</div>
              ) : (
                statusUpdates.map((update: ProjectStatusUpdate) => (
                  <Card key={update.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${
                            update.updateType === "completion" ? "bg-green-100 text-green-600" :
                            update.updateType === "delay" ? "bg-red-100 text-red-600" :
                            update.updateType === "issue" ? "bg-yellow-100 text-yellow-600" :
                            "bg-blue-100 text-blue-600"
                          }`}>
                            {update.updateType === "completion" ? <CheckCircle className="h-4 w-4" /> :
                             update.updateType === "delay" || update.updateType === "issue" ? <AlertCircle className="h-4 w-4" /> :
                             <TrendingUp className="h-4 w-4" />}
                          </div>
                          <div>
                            <CardTitle className="text-base">{update.title}</CardTitle>
                            <p className="text-sm text-gray-600">
                              {t("by", displayLang)}: {update.updatedBy} • {update.updateType}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {update.previousProgress !== null && update.newProgress !== null && (
                            <Badge variant="outline">
                              {update.previousProgress}% → {update.newProgress}%
                            </Badge>
                          )}
                          <Badge variant={update.clientNotified ? "default" : "secondary"}>
                            {update.clientNotified ? t("notified", displayLang) : t("pending", displayLang)}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-700 mb-3">{update.description}</p>
                      {update.nextSteps && (
                        <div className="mb-3">
                          <p className="text-sm font-medium text-gray-900">{t("nextSteps", displayLang)}:</p>
                          <p className="text-sm text-gray-700">{update.nextSteps}</p>
                        </div>
                      )}
                      {update.delayReason && (
                        <div className="mb-3 p-3 bg-yellow-50 rounded-lg">
                          <p className="text-sm font-medium text-yellow-900">{t("delayReason", displayLang)}:</p>
                          <p className="text-sm text-yellow-800">{update.delayReason}</p>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{new Date(update.createdAt).toLocaleDateString()}</span>
                        {update.clientNotificationSent && (
                          <span>{t("notifiedOn", displayLang)}: {new Date(update.clientNotificationSent).toLocaleDateString()}</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="templates">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">{t("communicationTemplates", displayLang)}</h3>
              <div className="grid gap-4">
                {templates.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No templates found</div>
                ) : (
                  templates.map((template: CommunicationTemplate) => (
                    <Card key={template.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{template.name}</CardTitle>
                          <Badge variant="outline">{template.category}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 mb-2">
                          <strong>{t("subject", displayLang)}:</strong> {template.subject}
                        </p>
                        <p className="text-sm text-gray-700">{template.messageTemplate}</p>
                        <div className="mt-3 text-xs text-gray-500">
                          {t("used", displayLang)}: {template.useFrequency} {t("times", displayLang)}
                          {template.lastUsed && (
                            <span> • {t("lastUsed", displayLang)}: {new Date(template.lastUsed).toLocaleDateString()}</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      ) : (
        <div className="text-center py-12">
          <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">{t("selectJob", displayLang)}</h3>
          <p className="text-gray-600">{t("selectJobToManageCommunication", displayLang)}</p>
        </div>
      )}

      {/* Client Preferences Dialog */}
      <Dialog open={showPreferences} onOpenChange={setShowPreferences}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("clientPreferences", displayLang)}</DialogTitle>
          </DialogHeader>
          <Form {...preferencesForm}>
            <form onSubmit={preferencesForm.handleSubmit(onUpdatePreferences)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={preferencesForm.control}
                  name="primaryContactName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("primaryContactName", displayLang)}</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={preferencesForm.control}
                  name="communicationMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("communicationMethod", displayLang)}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="email">{t("email", displayLang)}</SelectItem>
                          <SelectItem value="sms">{t("sms", displayLang)}</SelectItem>
                          <SelectItem value="phone">{t("phone", displayLang)}</SelectItem>
                          <SelectItem value="app">{t("app", displayLang)}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={preferencesForm.control}
                  name="primaryContactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("primaryContactEmail", displayLang)}</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={preferencesForm.control}
                  name="primaryContactPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("primaryContactPhone", displayLang)}</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={preferencesForm.control}
                  name="updateFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("updateFrequency", displayLang)}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">{t("daily", displayLang)}</SelectItem>
                          <SelectItem value="weekly">{t("weekly", displayLang)}</SelectItem>
                          <SelectItem value="biweekly">{t("biweekly", displayLang)}</SelectItem>
                          <SelectItem value="monthly">{t("monthly", displayLang)}</SelectItem>
                          <SelectItem value="as_needed">{t("asNeeded", displayLang)}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={preferencesForm.control}
                  name="detailLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("detailLevel", displayLang)}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="brief">{t("brief", displayLang)}</SelectItem>
                          <SelectItem value="standard">{t("standard", displayLang)}</SelectItem>
                          <SelectItem value="detailed">{t("detailed", displayLang)}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={preferencesForm.control}
                  name="language"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("language", displayLang)}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="en">{t("english", displayLang)}</SelectItem>
                          <SelectItem value="pt">{t("portuguese", displayLang)}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="space-y-3">
                <Label>{t("notificationSettings", displayLang)}</Label>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={preferencesForm.control}
                    name="autoNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="rounded"
                          />
                        </FormControl>
                        <FormLabel className="text-sm">{t("autoNotifications", displayLang)}</FormLabel>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={preferencesForm.control}
                    name="milestoneNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="rounded"
                          />
                        </FormControl>
                        <FormLabel className="text-sm">{t("milestoneNotifications", displayLang)}</FormLabel>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={preferencesForm.control}
                    name="delayNotifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="rounded"
                          />
                        </FormControl>
                        <FormLabel className="text-sm">{t("delayNotifications", displayLang)}</FormLabel>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={preferencesForm.control}
                    name="includePhotos"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="rounded"
                          />
                        </FormControl>
                        <FormLabel className="text-sm">{t("includePhotos", displayLang)}</FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowPreferences(false)}>
                  {t("cancel", displayLang)}
                </Button>
                <Button type="submit" disabled={updatePreferencesMutation.isPending}>
                  {updatePreferencesMutation.isPending ? t("saving", displayLang) : t("savePreferences", displayLang)}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}