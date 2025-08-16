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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Search, Plus, Eye, Edit, Calendar, MapPin, Users, FileText, DollarSign, Package, Clock, Upload, Phone, Mail, Send, Smile, Paperclip, MoreVertical, Home, LogOut, User, Pencil, Building, CheckCircle, Pause, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import type { Job, JobContact, JobPlan, ExtraWork, MaterialPurchase, JobTask, JobCommunication, Employee, JobSchedule, InsertExtraWork, InsertMaterialPurchase } from "@shared/schema";
import { ObjectUploader } from "./ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { useAuth } from "@/hooks/use-auth";

export default function JobFolders() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [isEditingJob, setIsEditingJob] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [newJob, setNewJob] = useState({
    name: "",
    builder: "",
    dueDate: "",
    budget: "",
    jobAddress: "",
    scopeStartDate: "",
    scopeEndDate: "",
    workingHours: "",
    lockboxCode: "",
  });

  // Schedule state
  const [newScheduleEvent, setNewScheduleEvent] = useState({
    eventType: "",
    eventName: "",
    description: "",
    scheduledDate: "",
    priority: "medium",
  });
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);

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

  // Fetch job schedule
  const { data: jobSchedule = [] } = useQuery<JobSchedule[]>({
    queryKey: ["/api/jobs", selectedJob?.id, "schedule"],
    enabled: !!selectedJob?.id,
  });

  // Communication state
  const [newMessage, setNewMessage] = useState("");
  const [messageType, setMessageType] = useState("general");
  const [messagePriority, setMessagePriority] = useState("normal");
  const [showChatMembers, setShowChatMembers] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState<string | null>(null);

  // Extra Work state
  const [showNewExtraWork, setShowNewExtraWork] = useState(false);
  const [showEditExtraWork, setShowEditExtraWork] = useState(false);
  const [editingExtraWork, setEditingExtraWork] = useState<ExtraWorkFormData | null>(null);

  // Task state
  const [showNewTask, setShowNewTask] = useState(false);
  const [showEditTask, setShowEditTask] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskFormData | null>(null);
  
  // Extra Work state types
  interface ExtraWorkFormData {
    description: string;
    hours: string;
    ratePerHour: string;
    materialCost: string;
    laborCost: string;
    totalCost: string;
    notes: string;
  }
  
  const [newExtraWork, setNewExtraWork] = useState<ExtraWorkFormData>({
    description: "",
    hours: "",
    ratePerHour: "",
    materialCost: "",
    laborCost: "",
    totalCost: "",
    notes: "",
  });

  // Task state types
  interface TaskFormData {
    taskName: string;
    projectedHours: string;
    assignedTo: string;
    startDate: string;
    notes: string;
  }

  const [newTask, setNewTask] = useState<TaskFormData>({
    taskName: "",
    projectedHours: "",
    assignedTo: "",
    startDate: "",
    notes: "",
  });

  // Material Purchase state
  interface PurchaseFormData {
    supplier: string;
    description: string;
    quantity: string;
    unitCost: string;
    totalCost: string;
    purchaseDate: string;
    deliveryDate: string;
    invoiceNumber: string;
    notes: string;
  }

  const [showNewPurchase, setShowNewPurchase] = useState(false);
  const [showEditPurchase, setShowEditPurchase] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseFormData | null>(null);
  const [newPurchase, setNewPurchase] = useState<PurchaseFormData>({
    supplier: "",
    description: "",
    quantity: "",
    unitCost: "",
    totalCost: "",
    purchaseDate: new Date().toISOString().split('T')[0],
    deliveryDate: "",
    invoiceNumber: "",
    notes: "",
  });

  // Contact state
  interface ContactFormData {
    name: string;
    role: string;
    phone: string;
    email: string;
    company: string;
    notes: string;
  }

  const [showNewContact, setShowNewContact] = useState(false);
  const [showEditContact, setShowEditContact] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactFormData | null>(null);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [newContact, setNewContact] = useState<ContactFormData>({
    name: "",
    role: "",
    phone: "",
    email: "",
    company: "",
    notes: "",
  });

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

  // Emoji reaction mutation
  const emojiReactionMutation = useMutation({
    mutationFn: async ({ communicationId, emoji, action }: { communicationId: string; emoji: string; action: 'add' | 'remove' }) => {
      const method = action === 'add' ? 'POST' : 'DELETE';
      const response = await apiRequest(method, `/api/communications/${communicationId}/reactions`, { emoji });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "communications"] });
    },
    onError: () => {
      toast({
        title: "Failed to Update Reaction",
        description: "Could not update emoji reaction. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update job status mutation
  const updateJobStatusMutation = useMutation({
    mutationFn: async ({ jobId, status }: { jobId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/jobs/${jobId}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Status Updated",
        description: "Job status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Update Status",
        description: "Could not update job status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handler for status updates
  const handleStatusUpdate = (job: Job, newStatus: string) => {
    updateJobStatusMutation.mutate({ jobId: job.id, status: newStatus });
  };

  // Handler for emoji reactions
  const handleEmojiReaction = (communicationId: string, emoji: string) => {
    if (!user?.id) return;
    
    const communication = jobCommunications.find(c => c.id === communicationId);
    if (!communication) return;

    const reactions = communication.reactions as Record<string, string[]> || {};
    const hasReacted = reactions[emoji]?.includes(user.id);
    
    emojiReactionMutation.mutate({
      communicationId,
      emoji,
      action: hasReacted ? 'remove' : 'add'
    });
  };

  // Create extra work mutation
  const createExtraWorkMutation = useMutation({
    mutationFn: async (extraWorkData: typeof newExtraWork) => {
      const hours = extraWorkData.hours ? parseFloat(extraWorkData.hours) : 0;
      const ratePerHour = extraWorkData.ratePerHour ? parseFloat(extraWorkData.ratePerHour) : 0;
      const materialCost = extraWorkData.materialCost ? parseFloat(extraWorkData.materialCost) : 0;
      const laborCost = hours * ratePerHour;
      const totalCost = laborCost + materialCost;

      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/extra-work`, {
        ...extraWorkData,
        jobId: selectedJob?.id,
        hours: hours || null,
        ratePerHour: ratePerHour || null,
        materialCost: materialCost || null,
        laborCost: laborCost || null,
        totalCost: totalCost || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "extra-work"] });
      setNewExtraWork({
        description: "",
        hours: "",
        ratePerHour: "",
        materialCost: "",
        laborCost: "",
        totalCost: "",
        notes: "",
      });
      setShowNewExtraWork(false);
      toast({
        title: "Extra Work Added",
        description: "Extra work item has been recorded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Add Extra Work",
        description: "Could not add the extra work item. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update material purchase mutation
  const updatePurchaseMutation = useMutation({
    mutationFn: async (purchaseData: any) => {
      const response = await apiRequest("PUT", `/api/jobs/${selectedJob?.id}/materials/${purchaseData.id}`, purchaseData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "materials"] });
      setShowEditPurchase(false);
      setEditingPurchase(null);
      toast({
        title: "Material Purchase Updated",
        description: "The purchase has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update purchase. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update extra work mutation
  const updateExtraWorkMutation = useMutation({
    mutationFn: async (extraWorkData: any) => {
      const hours = extraWorkData.hours ? parseFloat(extraWorkData.hours) : 0;
      const ratePerHour = extraWorkData.ratePerHour ? parseFloat(extraWorkData.ratePerHour) : 0;
      const materialCost = extraWorkData.materialCost ? parseFloat(extraWorkData.materialCost) : 0;
      const laborCost = hours * ratePerHour;
      const totalCost = laborCost + materialCost;

      const response = await apiRequest("PUT", `/api/jobs/${selectedJob?.id}/extra-work/${extraWorkData.id}`, {
        ...extraWorkData,
        hours: hours || null,
        ratePerHour: ratePerHour || null,
        materialCost: materialCost || null,
        laborCost: laborCost || null,
        totalCost: totalCost || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "extra-work"] });
      setShowEditExtraWork(false);
      setEditingExtraWork(null);
      toast({
        title: "Extra Work Updated",
        description: "Extra work item has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Update Extra Work",
        description: "Could not update the extra work item. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: async (taskData: typeof newTask) => {
      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/tasks`, {
        ...taskData,
        jobId: selectedJob?.id,
        projectedHours: taskData.projectedHours || null,
        startDate: taskData.startDate ? taskData.startDate : null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "tasks"] });
      setNewTask({
        taskName: "",
        projectedHours: "",
        assignedTo: "",
        startDate: "",
        notes: "",
      });
      setShowNewTask(false);
      toast({
        title: "Task Created",
        description: "Task has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Create Task",
        description: "Could not create the task. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await apiRequest("PUT", `/api/jobs/${selectedJob?.id}/tasks/${taskData.id}`, {
        ...taskData,
        projectedHours: taskData.projectedHours || null,
        startDate: taskData.startDate ? taskData.startDate : null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "tasks"] });
      setShowEditTask(false);
      setEditingTask(null);
      toast({
        title: "Task Updated",
        description: "Task has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Update Task",
        description: "Could not update the task. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create material purchase mutation
  const createPurchaseMutation = useMutation({
    mutationFn: async (purchaseData: typeof newPurchase) => {
      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/materials`, {
        ...purchaseData,
        jobId: selectedJob?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "materials"] });
      setNewPurchase({
        supplier: "",
        description: "",
        quantity: "",
        unitCost: "",
        totalCost: "",
        purchaseDate: new Date().toISOString().split('T')[0],
        deliveryDate: "",
        invoiceNumber: "",
        notes: "",
      });
      setShowNewPurchase(false);
      toast({
        title: "Purchase Added",
        description: "Material purchase has been recorded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Add Purchase",
        description: "Could not add the material purchase. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create contact mutation
  const createContactMutation = useMutation({
    mutationFn: async (contactData: typeof newContact) => {
      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/contacts`, {
        ...contactData,
        jobId: selectedJob?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "contacts"] });
      setNewContact({
        name: "",
        role: "",
        phone: "",
        email: "",
        company: "",
        notes: "",
      });
      setShowNewContact(false);
      toast({
        title: "Contact Added",
        description: "New contact has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Add Contact",
        description: "Could not add the contact. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update contact mutation
  const updateContactMutation = useMutation({
    mutationFn: async (contactData: any) => {
      const response = await apiRequest("PUT", `/api/jobs/${selectedJob?.id}/contacts/${contactData.id}`, {
        ...contactData,
        jobId: selectedJob?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "contacts"] });
      setShowEditContact(false);
      setEditingContact(null);
      setEditingContactId(null);
      toast({
        title: "Contact Updated",
        description: "Contact has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Update Contact",
        description: "Could not update the contact. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Schedule mutations
  const createScheduleEventMutation = useMutation({
    mutationFn: async (event: any) => {
      const response = await apiRequest("POST", `/api/jobs/${selectedJob?.id}/schedule`, event);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "schedule"] });
      setNewScheduleEvent({ eventType: "", eventName: "", description: "", scheduledDate: "", priority: "medium" });
      setShowScheduleForm(false);
      toast({
        title: "Schedule Event Created",
        description: "New schedule event has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Create Event",
        description: "Could not create the schedule event. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateScheduleEventMutation = useMutation({
    mutationFn: async ({ id, ...event }: any) => {
      // Remove fields that shouldn't be updated (id, createdAt are managed by the database)
      const { createdAt, ...updateData } = event;
      const response = await apiRequest("PUT", `/api/schedule/${id}`, updateData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "schedule"] });
      setEditingScheduleId(null);
      setShowScheduleForm(false);
      toast({
        title: "Schedule Event Updated",
        description: "Schedule event has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Update Event",
        description: "Could not update the schedule event. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteScheduleEventMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/schedule/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "schedule"] });
      toast({
        title: "Schedule Event Deleted",
        description: "Schedule event has been removed successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Delete Event",
        description: "Could not delete the schedule event. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedJob) return;
    
    // Find the employee record that matches the current authenticated user
    const currentUserEmployee = employees.find(emp => {
      const empName = emp.name.toLowerCase();
      const empUsername = emp.username.toLowerCase();
      const userFirstName = user?.firstName?.toLowerCase().trim() || '';
      
      // Try exact matches first - prioritize Erik Ward
      if (empName === 'erik ward' || empUsername === 'erikward') {
        return true;
      }
      
      // Match by user's first name
      if (userFirstName === 'erik' && empName.includes('erik')) {
        return true;
      }
      
      return false;
    });
    
    // Fallback: if we can't match by name/email, use the first employee for the admin user
    const authorId = currentUserEmployee?.id || (user?.role === 'admin' ? employees[0]?.id : null);
    
    if (!authorId) {
      toast({
        title: "Error",
        description: "Unable to identify current user employee record. Please contact admin.",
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

  // Schedule event handlers
  const handleCreateScheduleEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScheduleEvent.eventName || !newScheduleEvent.eventType) {
      toast({
        title: "Missing Information",
        description: "Please fill in event name and type.",
        variant: "destructive",
      });
      return;
    }

    if (editingScheduleId) {
      updateScheduleEventMutation.mutate({
        id: editingScheduleId,
        ...newScheduleEvent,
      });
    } else {
      createScheduleEventMutation.mutate(newScheduleEvent);
    }
  };

  const handleEditScheduleEvent = (event: JobSchedule) => {
    setEditingScheduleId(event.id);
    setNewScheduleEvent({
      eventType: event.eventType,
      eventName: event.eventName,
      description: event.description || "",
      scheduledDate: event.scheduledDate ? new Date(event.scheduledDate).toISOString().split('T')[0] : "",
      priority: event.priority,
    });
    setShowScheduleForm(true);
    
    // Scroll to the schedule form after a brief delay to allow DOM update
    setTimeout(() => {
      const formElement = document.querySelector('[data-schedule-form]');
      if (formElement) {
        formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleDeleteScheduleEvent = (id: string) => {
    if (confirm("Are you sure you want to delete this schedule event?")) {
      deleteScheduleEventMutation.mutate(id);
    }
  };

  const handleCancelScheduleEdit = () => {
    setEditingScheduleId(null);
    setNewScheduleEvent({ eventType: "", eventName: "", description: "", scheduledDate: "", priority: "medium" });
    setShowScheduleForm(false);
  };

  // Contact handlers
  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.name || !newContact.role) {
      toast({
        title: "Missing Information",
        description: "Please fill in contact name and role.",
        variant: "destructive",
      });
      return;
    }
    
    createContactMutation.mutate(newContact);
  };

  const handleCancelContactEdit = () => {
    setNewContact({
      name: "",
      role: "",
      phone: "",
      email: "",
      company: "",
      notes: "",
    });
    setEditingContact(null);
    setEditingContactId(null);
    setShowNewContact(false);
    setShowEditContact(false);
  };

  const handleEditContact = (contact: any) => {
    setEditingContact({
      name: contact.name,
      role: contact.role,
      phone: contact.phone || "",
      email: contact.email || "",
      company: contact.company || "",
      notes: contact.notes || "",
    });
    setEditingContactId(contact.id);
    setShowEditContact(true);
  };

  const handleUpdateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact?.name || !editingContact?.role) {
      toast({
        title: "Missing Information",
        description: "Please fill in contact name and role.",
        variant: "destructive",
      });
      return;
    }
    
    if (!editingContactId) {
      toast({
        title: "Error",
        description: "Cannot update contact: missing contact ID.",
        variant: "destructive",
      });
      return;
    }
    
    updateContactMutation.mutate({
      ...editingContact,
      id: editingContactId
    });
  };

  // Function to start editing a job
  const handleEditJob = (job: Job) => {
    setIsEditingJob(true);
    setEditingJobId(job.id);
    setNewJob({
      name: job.name || "",
      builder: job.client || job.builder || "", // Use client as builder for backwards compatibility
      dueDate: job.dueDate ? new Date(job.dueDate).toISOString().split('T')[0] : "",
      budget: job.budget ? job.budget.toString() : "",
      jobAddress: job.jobAddress || "",
      scopeStartDate: job.scopeStartDate ? new Date(job.scopeStartDate).toISOString().split('T')[0] : "",
      scopeEndDate: job.scopeEndDate ? new Date(job.scopeEndDate).toISOString().split('T')[0] : "",
      workingHours: job.workingHours || "",
      lockboxCode: job.lockboxCode || "",
    });
    setShowJobDetails(false); // Close the details dialog
  };

  // Create or update job mutation
  const createJobMutation = useMutation({
    mutationFn: async (job: any) => {
      const jobData = {
        ...job,
        // Use job address as name if no homeowner name is provided
        name: job.name || job.jobAddress || null,
        client: job.builder, // Use builder as client
        budget: job.budget ? parseFloat(job.budget) : null,
        dueDate: job.dueDate || null,
        scopeStartDate: job.scopeStartDate || null,
        scopeEndDate: job.scopeEndDate || null,
        lockboxCode: job.lockboxCode || null,
        status: "active",
        progress: 0,
      };
      console.log("Sending job data:", jobData); // Debug log
      
      if (isEditingJob && editingJobId) {
        // Update existing job
        const response = await apiRequest("PUT", `/api/jobs/${editingJobId}`, jobData);
        return response.json();
      } else {
        // Create new job
        const response = await apiRequest("POST", "/api/jobs", jobData);
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: isEditingJob ? "Job Updated" : "Job Created",
        description: isEditingJob ? "Job has been updated successfully." : "New job has been created successfully.",
      });
      
      // Reset form and editing state
      setNewJob({
        name: "",
        builder: "",
        dueDate: "",
        budget: "",
        jobAddress: "",
        scopeStartDate: "",
        scopeEndDate: "",
        workingHours: "",
        lockboxCode: "",
      });
      setIsEditingJob(false);
      setEditingJobId(null);
    },
    onError: () => {
      toast({
        title: isEditingJob ? "Failed to Update Job" : "Failed to Create Job",
        description: isEditingJob ? "Could not update the job. Please try again." : "Could not create the job. Please try again.",
        variant: "destructive",
      });
    },
  });

  // PDF upload mutations
  const uploadPlanMutation = useMutation({
    mutationFn: async ({ jobId, planFileURL, fileName, planType }: { 
      jobId: string; 
      planFileURL: string; 
      fileName: string; 
      planType: string;
    }) => {
      const response = await apiRequest("PUT", "/api/job-plans", {
        jobId,
        planFileURL,
        fileName,
        planType,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", selectedJob?.id, "plans"] });
      toast({
        title: "Plan Uploaded",
        description: "PDF plan has been uploaded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Could not upload the plan. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Upload handlers
  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {});
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = (planType: string) => (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0 && selectedJob) {
      const uploadedFile = result.successful[0];
      uploadPlanMutation.mutate({
        jobId: selectedJob.id,
        planFileURL: uploadedFile.uploadURL as string,
        fileName: uploadedFile.name || 'uploaded-plan.pdf',
        planType,
      });
    }
  };

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJob.builder) {
      toast({
        title: "Missing Information",
        description: "Please fill in builder/customer field.",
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
    const matchesSearch = searchTerm === "" || 
                         (job.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.client || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.jobNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.builder || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.jobAddress || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading jobs...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-Optimized Navigation Header */}
      <div className="bg-white border-b sticky top-0 z-50">
        <div className="px-3 sm:px-4">
          <div className="flex justify-between items-center py-3">
            <div className="flex items-center space-x-2">
              <Link href="/">
                <Button variant="ghost" size="sm" className="p-2">
                  <Home className="h-5 w-5" />
                </Button>
              </Link>
              <h2 className="text-lg font-semibold text-gray-900 hidden sm:block">Job Folders</h2>
              <h2 className="text-base font-semibold text-gray-900 sm:hidden">Jobs</h2>
            </div>
            
            {/* Mobile Navigation Menu - Compact */}
            <div className="flex items-center space-x-1">
              <Link href="/timesheet">
                <Button variant="ghost" size="sm" className="p-2 text-xs">
                  <Clock className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Time</span>
                </Button>
              </Link>
              <Link href="/shop">
                <Button variant="ghost" size="sm" className="p-2 text-xs">
                  <Building className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Shop</span>
                </Button>
              </Link>
              <Link href="/cutlists">
                <Button variant="ghost" size="sm" className="p-2 text-xs">
                  <FileText className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Cuts</span>
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="sm"
                className="p-2"
                onClick={() => window.location.href = '/api/logout'}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="px-3 sm:px-4 py-4 space-y-4">
        {/* Mobile-First Search and Filter Bar */}
        <div className="space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Input
              type="text"
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 text-base py-3"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={18} />
            </div>
          </div>
          
          {/* Filter and New Job Row */}
          <div className="flex justify-between items-center gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="flex-1 max-w-[150px] text-base py-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="on_hold">On Hold</SelectItem>
              </SelectContent>
            </Select>
            <Button className="bg-primary hover:bg-primary-dark px-4 py-3 text-base">
              <Plus size={18} className="mr-2" />
              New Job
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile-Optimized Jobs List */}
      <div className="px-3 sm:px-4 space-y-3">
        {filteredJobs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-base">
              {searchTerm || statusFilter !== "all" ? "No jobs match your filters" : "No jobs created yet"}
            </div>
          </div>
        ) : (
          filteredJobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                {/* Mobile-First Job Header */}
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 truncate">{job.name || job.jobAddress || 'Untitled Job'}</h3>
                    <p className="text-sm text-gray-600">#{job.jobNumber}</p>
                  </div>
                  <Badge className={`${getStatusColor(job.status)} text-white text-xs px-2 py-1 ml-2 shrink-0`}>
                    {getStatusLabel(job.status)}
                  </Badge>
                </div>
                
                <div className="space-y-3 mb-4">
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

                {/* Mobile-Optimized Action Buttons */}
                <div className="flex gap-1">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1 py-3 text-xs"
                    onClick={() => {
                      setSelectedJob(job);
                      setShowJobDetails(true);
                    }}
                  >
                    <Eye size={14} className="mr-1" />
                    View
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm" 
                    className="flex-1 py-3 text-xs"
                    onClick={() => handleEditJob(job)}
                  >
                    <Edit size={14} className="mr-1" />
                    Edit
                  </Button>
                  {job.status === "active" && (
                    <>
                      <Button 
                        variant="outline"
                        size="sm" 
                        className="flex-1 py-3 text-xs text-green-600 hover:bg-green-50"
                        onClick={() => handleStatusUpdate(job, "completed")}
                      >
                        <CheckCircle size={14} className="mr-1" />
                        Done
                      </Button>
                      <Button 
                        variant="outline"
                        size="sm" 
                        className="flex-1 py-3 text-xs text-yellow-600 hover:bg-yellow-50"
                        onClick={() => handleStatusUpdate(job, "on_hold")}
                      >
                        <Pause size={14} className="mr-1" />
                        Hold
                      </Button>
                    </>
                  )}
                  {(job.status === "completed" || job.status === "on_hold") && (
                    <Button 
                      variant="outline"
                      size="sm" 
                      className="flex-1 py-3 text-xs text-blue-600 hover:bg-blue-50"
                      onClick={() => handleStatusUpdate(job, "active")}
                    >
                      <RotateCcw size={14} className="mr-1" />
                      Reopen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Mobile-Optimized Job Creation Form */}
      <div className="px-3 sm:px-4 pb-6">
        <Card>
          <CardContent className="p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {isEditingJob ? "Edit Job" : "Create New Job"}
            </h3>
            <form onSubmit={handleCreateJob} className="space-y-4">
              {/* Mobile-First: Single column layout with larger touch targets */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="job-name" className="text-base font-medium">Homeowner Name (Optional)</Label>
                  <Input
                    id="job-name"
                    type="text"
                    placeholder="Enter homeowner name..."
                    value={newJob.name}
                    onChange={(e) => setNewJob(prev => ({ ...prev, name: e.target.value }))}
                    className="mt-2 py-3 text-base"
                  />
                </div>
                <div>
                  <Label htmlFor="job-builder" className="text-base font-medium">Builder/Customer *</Label>
                  <Input
                    id="job-builder"
                    type="text"
                    placeholder="Builder/contractor name..."
                    value={newJob.builder}
                    onChange={(e) => setNewJob(prev => ({ ...prev, builder: e.target.value }))}
                    className="mt-2 py-3 text-base"
                  />
                </div>
                <div>
                  <Label htmlFor="job-address" className="text-base font-medium">Job Address</Label>
                  <Input
                    id="job-address"
                    type="text"
                    placeholder="Job site address..."
                    value={newJob.jobAddress}
                    onChange={(e) => setNewJob(prev => ({ ...prev, jobAddress: e.target.value }))}
                    className="mt-2 py-3 text-base"
                  />
                </div>
                <div>
                  <Label htmlFor="lockbox-code" className="text-base font-medium">Lockbox Code</Label>
                  <Input
                    id="lockbox-code"
                    type="text"
                    placeholder="Enter lockbox code..."
                    value={newJob.lockboxCode}
                    onChange={(e) => setNewJob(prev => ({ ...prev, lockboxCode: e.target.value }))}
                    className="mt-2 py-3 text-base"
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
                {createJobMutation.isPending 
                  ? (isEditingJob ? "Updating..." : "Creating...") 
                  : (isEditingJob ? "Update Job" : "Create Job")
                }
              </Button>
              {isEditingJob && (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsEditingJob(false);
                    setEditingJobId(null);
                    setNewJob({
                      name: "",
                      builder: "",
                      dueDate: "",
                      budget: "",
                      jobAddress: "",
                      scopeStartDate: "",
                      scopeEndDate: "",
                      workingHours: "",
                      lockboxCode: "",
                    });
                  }}
                  className="ml-2"
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Job Details Dialog */}
      {selectedJob && (
        <Dialog open={showJobDetails} onOpenChange={setShowJobDetails}>
          <DialogContent className="w-[95vw] max-w-6xl max-h-[90vh] overflow-y-auto p-3 sm:p-6">
            <DialogHeader className="pb-4">
              <DialogTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h1 className="text-lg sm:text-xl font-bold truncate">{selectedJob.name || selectedJob.jobAddress || 'Untitled Job'}</h1>
                  <div className="text-sm text-gray-600">Job #{selectedJob.jobNumber} • {selectedJob.builder}</div>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 shrink-0">
                  <Badge className={`${getStatusColor(selectedJob.status)} text-white self-start`}>
                    {getStatusLabel(selectedJob.status)}
                  </Badge>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="flex-1 sm:flex-none text-xs py-2"
                      onClick={() => setShowJobDetails(false)}
                    >
                      ← Back
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="flex-1 sm:flex-none text-xs py-2"
                      onClick={() => {
                        handleEditJob(selectedJob);
                        setShowJobDetails(false); // Close the dialog when editing
                      }}
                    >
                      <Edit size={12} className="mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
              </DialogTitle>
            </DialogHeader>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="flex flex-wrap justify-start sm:grid sm:grid-cols-7 gap-0.5 h-auto p-1 bg-gray-100 dark:bg-gray-800 mb-4">
                <TabsTrigger value="overview" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <Eye className="h-3 w-3 mb-1" />
                  <span>View</span>
                </TabsTrigger>
                <TabsTrigger value="schedule" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <Calendar className="h-3 w-3 mb-1" />
                  <span>Schedule</span>
                </TabsTrigger>
                <TabsTrigger value="contacts" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <Users className="h-3 w-3 mb-1" />
                  <span>Contacts</span>
                </TabsTrigger>
                <TabsTrigger value="plans" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <FileText className="h-3 w-3 mb-1" />
                  <span>Plans</span>
                </TabsTrigger>
                <TabsTrigger value="costs" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <DollarSign className="h-3 w-3 mb-1" />
                  <span>Costs</span>
                </TabsTrigger>
                <TabsTrigger value="tasks" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <Package className="h-3 w-3 mb-1" />
                  <span>Tasks</span>
                </TabsTrigger>
                <TabsTrigger value="communication" className="flex flex-col items-center py-2 px-1 text-[10px] leading-tight">
                  <Phone className="h-3 w-3 mb-1" />
                  <span>Chat</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold mb-3 flex items-center">
                        <MapPin size={16} className="mr-2" />
                        Job Information
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600">Builder:</span>
                          <span className="break-words text-right sm:text-left">{selectedJob.client || selectedJob.builder}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600">Address:</span>
                          <span className="break-words text-right sm:text-left">{selectedJob.jobAddress || "Not set"}</span>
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
                        <div className="flex justify-between">
                          <span className="text-gray-600">Material Purchases:</span>
                          <span>${materialPurchases.reduce((sum, item) => sum + (parseFloat(item.quantity || "0") * parseFloat(item.unitCost || "0")), 0).toLocaleString()}</span>
                        </div>
                        <hr className="my-2" />
                        <div className="flex justify-between font-semibold">
                          <span>Total Additional Costs:</span>
                          <span>${(extraWork.reduce((sum, item) => sum + parseFloat(item.totalCost || "0"), 0) + materialPurchases.reduce((sum, item) => sum + (parseFloat(item.quantity || "0") * parseFloat(item.unitCost || "0")), 0)).toLocaleString()}</span>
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
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Project Schedule</h4>
                  <Button 
                    size="sm" 
                    className="bg-primary hover:bg-primary-dark"
                    onClick={() => setShowScheduleForm(true)}
                  >
                    <Plus size={14} className="mr-1" />
                    Add Schedule Event
                  </Button>
                </div>

                {/* Original project timeline overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <Calendar size={20} className="mx-auto text-blue-600 mb-2" />
                        <Label className="text-xs text-gray-600 block">Scope Start</Label>
                        <p className="font-medium text-sm">
                          {selectedJob.scopeStartDate ? new Date(selectedJob.scopeStartDate).toLocaleDateString() : "Not set"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <Calendar size={20} className="mx-auto text-green-600 mb-2" />
                        <Label className="text-xs text-gray-600 block">Scope End</Label>
                        <p className="font-medium text-sm">
                          {selectedJob.scopeEndDate ? new Date(selectedJob.scopeEndDate).toLocaleDateString() : "Not set"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <Clock size={20} className="mx-auto text-orange-600 mb-2" />
                        <Label className="text-xs text-gray-600 block">Due Date</Label>
                        <p className="font-medium text-sm">
                          {selectedJob.dueDate ? new Date(selectedJob.dueDate).toLocaleDateString() : "Not set"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Schedule events list */}
                <Card>
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-4 flex items-center">
                      <Calendar size={16} className="mr-2" />
                      Schedule Events
                    </h4>
                    
                    {jobSchedule.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                        <p>No schedule events added yet</p>
                        <p className="text-sm">Click "Add Schedule Event" to start planning</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {jobSchedule
                          .sort((a, b) => {
                            const dateA = a.scheduledDate ? new Date(a.scheduledDate).getTime() : 0;
                            const dateB = b.scheduledDate ? new Date(b.scheduledDate).getTime() : 0;
                            return dateA - dateB;
                          })
                          .map((event) => (
                            <div 
                              key={event.id} 
                              className={`border rounded-lg p-4 ${event.priority === 'high' || event.priority === 'critical' ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'}`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Badge variant={event.priority === 'high' || event.priority === 'critical' ? "destructive" : "secondary"} className="text-xs">
                                      {event.eventType}
                                    </Badge>
                                    {(event.priority === 'high' || event.priority === 'critical') && (
                                      <Badge variant="outline" className="text-xs text-red-600 border-red-300">
                                        {event.priority === 'critical' ? 'Critical' : 'High Priority'}
                                      </Badge>
                                    )}
                                  </div>
                                  <h5 className="font-medium text-sm mb-1">{event.eventName}</h5>
                                  {event.scheduledDate && (
                                    <p className="text-xs text-gray-600 mb-2">
                                      {new Date(event.scheduledDate).toLocaleDateString('en-US', {
                                        weekday: 'short',
                                        month: 'short', 
                                        day: 'numeric',
                                        year: 'numeric'
                                      })}
                                    </p>
                                  )}
                                  {event.description && (
                                    <p className="text-xs text-gray-700">{event.description}</p>
                                  )}
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditScheduleEvent(event)}
                                  >
                                    <Edit size={14} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteScheduleEvent(event.id)}
                                  >
                                    <MoreVertical size={14} />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Schedule form dialog */}
                {showScheduleForm && (
                  <Card className="border-2 border-primary" data-schedule-form>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="font-semibold">
                          {editingScheduleId ? "Edit Schedule Event" : "Add New Schedule Event"}
                        </h4>
                        <Button variant="ghost" size="sm" onClick={handleCancelScheduleEdit}>
                          ✕
                        </Button>
                      </div>
                      
                      <form onSubmit={handleCreateScheduleEvent} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="eventType">Event Type *</Label>
                            <Select 
                              value={newScheduleEvent.eventType} 
                              onValueChange={(value) => setNewScheduleEvent({...newScheduleEvent, eventType: value})}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select event type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="measurement">Measurement</SelectItem>
                                <SelectItem value="delivery">Material Delivery</SelectItem>
                                <SelectItem value="installation">Installation</SelectItem>
                                <SelectItem value="painting">Painting</SelectItem>
                                <SelectItem value="wood_floors">Wood Floors</SelectItem>
                                <SelectItem value="tile">Tile</SelectItem>
                                <SelectItem value="other_subcontractors">Other Subcontractors</SelectItem>
                                <SelectItem value="meeting">Client Meeting</SelectItem>
                                <SelectItem value="walkthrough">Walkthrough</SelectItem>
                                <SelectItem value="punchlist">Punch List</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <Label htmlFor="scheduledDate">Date *</Label>
                            <Input
                              id="scheduledDate"
                              type="date"
                              value={newScheduleEvent.scheduledDate}
                              onChange={(e) => setNewScheduleEvent({...newScheduleEvent, scheduledDate: e.target.value})}
                              required
                            />
                          </div>
                        </div>
                        
                        <div>
                          <Label htmlFor="eventName">Event Name *</Label>
                          <Input
                            id="eventName"
                            value={newScheduleEvent.eventName}
                            onChange={(e) => setNewScheduleEvent({...newScheduleEvent, eventName: e.target.value})}
                            placeholder="e.g., Initial measurement, Trim delivery"
                            required
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="description">Description</Label>
                          <Textarea
                            id="description"
                            value={newScheduleEvent.description}
                            onChange={(e) => setNewScheduleEvent({...newScheduleEvent, description: e.target.value})}
                            placeholder="Additional details about this event..."
                            rows={3}
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="priority">Priority</Label>
                          <Select 
                            value={newScheduleEvent.priority} 
                            onValueChange={(value) => setNewScheduleEvent({...newScheduleEvent, priority: value})}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="flex gap-2 pt-2">
                          <Button 
                            type="submit" 
                            size="sm"
                            disabled={createScheduleEventMutation.isPending || updateScheduleEventMutation.isPending}
                          >
                            {editingScheduleId ? "Update Event" : "Add Event"}
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={handleCancelScheduleEdit}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="contacts" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Job Contacts</h4>
                  <Button 
                    size="sm" 
                    className="bg-primary hover:bg-primary-dark"
                    onClick={() => setShowNewContact(true)}
                  >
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
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">{contact.role}</Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditContact({ ...contact, id: contact.id })}
                                className="h-6 w-6 p-0"
                              >
                                <Edit size={12} />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            {contact.company && (
                              <p className="flex items-center">
                                <Building size={12} className="mr-1" />
                                {contact.company}
                              </p>
                            )}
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
                            {contact.notes && (
                              <p className="text-xs text-gray-500 mt-2 p-2 bg-gray-50 rounded">
                                <strong>Notes:</strong> {contact.notes}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                {/* Contact form */}
                {showNewContact && (
                  <Card className="border-2 border-primary">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="font-semibold">Add New Contact</h4>
                        <Button variant="ghost" size="sm" onClick={handleCancelContactEdit}>
                          ✕
                        </Button>
                      </div>
                      
                      <form onSubmit={handleCreateContact} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="contactName">Name *</Label>
                            <Input
                              id="contactName"
                              value={newContact.name}
                              onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                              placeholder="Contact name"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="contactRole">Role *</Label>
                            <Select 
                              value={newContact.role} 
                              onValueChange={(value) => setNewContact({...newContact, role: value})}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select role" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="builder">Builder/Contractor</SelectItem>
                                <SelectItem value="site_super">Site Superintendent</SelectItem>
                                <SelectItem value="architect">Architect</SelectItem>
                                <SelectItem value="designer">Designer</SelectItem>
                                <SelectItem value="homeowner">Homeowner</SelectItem>
                                <SelectItem value="project_manager">Project Manager</SelectItem>
                                <SelectItem value="foreman">Foreman</SelectItem>
                                <SelectItem value="inspector">Inspector</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="contactPhone">Phone</Label>
                            <Input
                              id="contactPhone"
                              type="tel"
                              value={newContact.phone}
                              onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                              placeholder="(555) 123-4567"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="contactEmail">Email</Label>
                            <Input
                              id="contactEmail"
                              type="email"
                              value={newContact.email}
                              onChange={(e) => setNewContact({...newContact, email: e.target.value})}
                              placeholder="contact@company.com"
                              className="mt-1"
                            />
                          </div>
                        </div>
                        
                        <div>
                          <Label htmlFor="contactCompany">Company</Label>
                          <Input
                            id="contactCompany"
                            value={newContact.company}
                            onChange={(e) => setNewContact({...newContact, company: e.target.value})}
                            placeholder="Company name"
                            className="mt-1"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="contactNotes">Notes</Label>
                          <Textarea
                            id="contactNotes"
                            value={newContact.notes}
                            onChange={(e) => setNewContact({...newContact, notes: e.target.value})}
                            placeholder="Additional notes about this contact"
                            className="mt-1"
                            rows={3}
                          />
                        </div>
                        
                        <div className="flex gap-2 pt-2">
                          <Button 
                            type="submit" 
                            size="sm"
                            disabled={createContactMutation.isPending}
                          >
                            {createContactMutation.isPending ? "Adding..." : "Add Contact"}
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={handleCancelContactEdit}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {/* Edit Contact form */}
                {showEditContact && editingContact && (
                  <Card className="border-2 border-primary">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="font-semibold">Edit Contact</h4>
                        <Button variant="ghost" size="sm" onClick={handleCancelContactEdit}>
                          ✕
                        </Button>
                      </div>
                      
                      <form onSubmit={handleUpdateContact} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="editContactName">Name *</Label>
                            <Input
                              id="editContactName"
                              value={editingContact.name}
                              onChange={(e) => setEditingContact({...editingContact, name: e.target.value})}
                              placeholder="Contact name"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="editContactRole">Role *</Label>
                            <Select 
                              value={editingContact.role} 
                              onValueChange={(value) => setEditingContact({...editingContact, role: value})}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select role" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="builder">Builder/Contractor</SelectItem>
                                <SelectItem value="site_super">Site Superintendent</SelectItem>
                                <SelectItem value="architect">Architect</SelectItem>
                                <SelectItem value="designer">Designer</SelectItem>
                                <SelectItem value="homeowner">Homeowner</SelectItem>
                                <SelectItem value="project_manager">Project Manager</SelectItem>
                                <SelectItem value="foreman">Foreman</SelectItem>
                                <SelectItem value="inspector">Inspector</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="editContactPhone">Phone</Label>
                            <Input
                              id="editContactPhone"
                              type="tel"
                              value={editingContact.phone}
                              onChange={(e) => setEditingContact({...editingContact, phone: e.target.value})}
                              placeholder="(555) 123-4567"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="editContactEmail">Email</Label>
                            <Input
                              id="editContactEmail"
                              type="email"
                              value={editingContact.email}
                              onChange={(e) => setEditingContact({...editingContact, email: e.target.value})}
                              placeholder="contact@company.com"
                              className="mt-1"
                            />
                          </div>
                        </div>
                        
                        <div>
                          <Label htmlFor="editContactCompany">Company</Label>
                          <Input
                            id="editContactCompany"
                            value={editingContact.company}
                            onChange={(e) => setEditingContact({...editingContact, company: e.target.value})}
                            placeholder="Company name"
                            className="mt-1"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="editContactNotes">Notes</Label>
                          <Textarea
                            id="editContactNotes"
                            value={editingContact.notes}
                            onChange={(e) => setEditingContact({...editingContact, notes: e.target.value})}
                            placeholder="Additional notes about this contact"
                            className="mt-1"
                            rows={3}
                          />
                        </div>
                        
                        <div className="flex gap-2 pt-2">
                          <Button 
                            type="submit" 
                            size="sm"
                            disabled={updateContactMutation.isPending}
                          >
                            {updateContactMutation.isPending ? "Updating..." : "Update Contact"}
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={handleCancelContactEdit}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="plans" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold">Plans & Documents</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {["architectural", "shop_drawing", "general"].map((planType) => {
                    const typePlans = jobPlans.filter(plan => plan.planType === planType);
                    const typeLabel = planType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                    
                    return (
                      <Card key={planType}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-medium flex items-center">
                              <FileText size={14} className="mr-2" />
                              {typeLabel}
                            </h5>
                            <ObjectUploader
                              maxNumberOfFiles={1}
                              maxFileSize={52428800} // 50MB
                              acceptedFileTypes={['.pdf']}
                              onGetUploadParameters={handleGetUploadParameters}
                              onComplete={handleUploadComplete(planType)}
                              buttonClassName="h-8 px-2 text-xs"
                            >
                              <Upload size={12} className="mr-1" />
                              Upload
                            </ObjectUploader>
                          </div>
                          {typePlans.length === 0 ? (
                            <p className="text-sm text-gray-500">No plans uploaded</p>
                          ) : (
                            <div className="space-y-2">
                              {typePlans.map((plan) => (
                                <div key={plan.id} className="flex items-center justify-between">
                                  <span className="text-sm truncate" title={plan.fileName || plan.title || undefined}>
                                    {plan.fileName || plan.title}
                                  </span>
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => {
                                      if (plan.filePath) {
                                        window.open(plan.filePath, '_blank');
                                      }
                                    }}
                                  >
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
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setShowNewExtraWork(true)}
                        >
                          <Plus size={14} className="mr-1" />
                          Add Extra Work
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {extraWork.length === 0 ? (
                          <p className="text-sm text-gray-500">No extra work recorded</p>
                        ) : (
                          extraWork.map((item) => (
                            <div key={item.id} className="py-3 border-b">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex-1">
                                  <p className="font-medium text-sm">{item.description}</p>
                                  <div className="flex items-center space-x-4 text-xs text-gray-600 mt-1">
                                    {item.hours && <span>Hours: {item.hours}</span>}
                                    {item.ratePerHour && <span>Rate: ${parseFloat(item.ratePerHour || "0").toFixed(2)}/hr</span>}
                                    {item.materialCost && <span>Materials: ${parseFloat(item.materialCost || "0").toFixed(2)}</span>}
                                    {item.laborCost && <span>Labor: ${parseFloat(item.laborCost || "0").toFixed(2)}</span>}
                                  </div>
                                  {item.notes && (
                                    <p className="text-xs text-gray-500 mt-1">{item.notes}</p>
                                  )}
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium text-sm">
                                    ${item.totalCost ? parseFloat(item.totalCost).toFixed(2) : 
                                      (parseFloat(item.materialCost || "0") + parseFloat(item.laborCost || "0")).toFixed(2)}
                                  </span>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                                    onClick={() => {
                                      setEditingExtraWork({
                                        description: item.description,
                                        hours: item.hours || "",
                                        ratePerHour: item.ratePerHour || "",
                                        materialCost: item.materialCost || "",
                                        laborCost: item.laborCost || "",
                                        totalCost: item.totalCost || "",
                                        notes: item.notes || "",
                                      });
                                      setShowEditExtraWork(true);
                                    }}
                                  >
                                    <Edit size={12} />
                                  </Button>
                                </div>
                              </div>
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
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setShowNewPurchase(true)}
                        >
                          <Plus size={14} className="mr-1" />
                          Add Purchase
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {materialPurchases.length === 0 ? (
                          <p className="text-sm text-gray-500">No purchases recorded</p>
                        ) : (
                          materialPurchases.map((purchase) => (
                            <div key={purchase.id} className="border rounded p-4 space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium">{purchase.description}</h4>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-green-600">
                                    ${parseFloat(purchase.totalCost || "0").toFixed(2)}
                                  </span>
                                  <Button
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      setEditingPurchase({
                                        supplier: purchase.supplier,
                                        description: purchase.description,
                                        quantity: purchase.quantity || "",
                                        unitCost: purchase.unitCost || "",
                                        totalCost: purchase.totalCost || "",
                                        purchaseDate: new Date(purchase.purchaseDate).toISOString().split('T')[0],
                                        deliveryDate: purchase.deliveryDate ? new Date(purchase.deliveryDate).toISOString().split('T')[0] : '',
                                        invoiceNumber: purchase.invoiceNumber || "",
                                        notes: purchase.notes || "",
                                      });
                                      setShowEditPurchase(true);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <div><strong>Supplier:</strong> {purchase.supplier || 'Not specified'}</div>
                                <div className="flex gap-4">
                                  <span><strong>Qty:</strong> {purchase.quantity || 'N/A'}</span>
                                  <span><strong>Unit Cost:</strong> ${parseFloat(purchase.unitCost || "0").toFixed(2)}</span>
                                  {purchase.invoiceNumber && <span><strong>Invoice:</strong> {purchase.invoiceNumber}</span>}
                                </div>
                                <div><strong>Purchase Date:</strong> {new Date(purchase.purchaseDate).toLocaleDateString()}</div>
                                {purchase.deliveryDate && (
                                  <div><strong>Delivery Date:</strong> {new Date(purchase.deliveryDate).toLocaleDateString()}</div>
                                )}
                                {purchase.notes && (
                                  <div><strong>Notes:</strong> {purchase.notes}</div>
                                )}
                              </div>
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
                  <Button 
                    size="sm" 
                    className="bg-primary hover:bg-primary-dark"
                    onClick={() => setShowNewTask(true)}
                  >
                    <Plus size={14} className="mr-1" />
                    Add Task
                  </Button>
                </div>

                {/* Desktop table view */}
                <div className="hidden lg:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task</TableHead>
                        <TableHead className="text-xs">Proj. Hrs</TableHead>
                        <TableHead className="text-xs">Actual Hrs</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-xs">Assigned</TableHead>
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
                            <TableCell className="text-sm">{task.projectedHours || "-"}</TableCell>
                            <TableCell className="text-sm">{task.actualHours || "-"}</TableCell>
                            <TableCell>
                              <Badge className={`${getStatusColor(task.status)} text-white text-xs`}>
                                {task.status.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {!task.assignedTo 
                                ? "Unassigned"
                                : task.assignedTo === "other"
                                ? "Other Employee"
                                : employees.find(emp => emp.id === task.assignedTo)?.name || "Unknown Employee"
                              }
                            </TableCell>
                            <TableCell>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setEditingTask({
                                    taskName: task.taskName,
                                    projectedHours: task.projectedHours || "",
                                    assignedTo: task.assignedTo || "",
                                    startDate: task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : "",
                                    notes: task.notes || "",
                                  });
                                  setShowEditTask(true);
                                }}
                              >
                                Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile card view */}
                <div className="lg:hidden space-y-3">
                  {jobTasks.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">
                      No tasks created yet
                    </div>
                  ) : (
                    jobTasks.map((task) => (
                      <Card key={task.id} className="p-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <h5 className="font-medium text-sm leading-tight">{task.taskName}</h5>
                            <Badge className={`${getStatusColor(task.status)} text-white text-xs shrink-0`}>
                              {task.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 text-xs text-gray-600">
                            <div className="flex justify-between">
                              <span>Projected:</span>
                              <span className="font-medium">{task.projectedHours || "-"} hrs</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Actual:</span>
                              <span className="font-medium">{task.actualHours || "-"} hrs</span>
                            </div>
                          </div>
                          
                          <div className="text-xs text-gray-600">
                            <span>Assigned to: </span>
                            <span className="font-medium">
                              {!task.assignedTo 
                                ? "Unassigned"
                                : task.assignedTo === "other"
                                ? "Other Employee"
                                : employees.find(emp => emp.id === task.assignedTo)?.name || "Unknown Employee"
                              }
                            </span>
                          </div>
                          
                          <div className="flex justify-end pt-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="text-xs py-1 px-3"
                              onClick={() => {
                                setEditingTask({
                                  taskName: task.taskName,
                                  projectedHours: task.projectedHours || "",
                                  assignedTo: task.assignedTo || "",
                                  startDate: task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : "",
                                  notes: task.notes || "",
                                });
                                setShowEditTask(true);
                              }}
                            >
                              Edit Task
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="communication" className="h-[600px] flex flex-col">
                {/* Mobile-optimized chat header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border-b bg-white gap-2 sm:gap-0">
                  <div className="flex items-center space-x-2 min-w-0">
                    <h3 className="font-semibold text-sm sm:text-lg truncate">#{(selectedJob.name || 'untitled-job').toLowerCase().replace(/[^a-z0-9]/g, '-')}</h3>
                    <Badge variant="outline" className="text-xs shrink-0">
                      {jobCommunications.length}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end space-x-2">
                    <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                      📱 SMS Chat
                    </Badge>
                    <div className="flex items-center space-x-1">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-xs py-1 px-2"
                        onClick={() => setShowChatMembers(true)}
                      >
                        <Users size={14} className="mr-1" />
                        {(() => {
                          // Get employees assigned to this job through tasks
                          const assignedEmployeeIds = new Set(
                            jobTasks.filter(task => task.assignedTo).map(task => task.assignedTo)
                          );
                          
                          const assignedEmployees = employees.filter(emp => 
                            assignedEmployeeIds.has(emp.id) && emp.phoneNumber && emp.isActive
                          );
                          
                          return assignedEmployees.length;
                        })()}
                      </Button>
                      <Button variant="ghost" size="sm" className="py-1 px-2">
                        <MoreVertical size={14} />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Slack-style message list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-white">
                  {jobCommunications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <Users size={24} className="text-gray-400" />
                      </div>
                      <h4 className="font-medium text-gray-900 mb-2">This is the beginning of your team conversation</h4>
                      <p className="text-gray-500 text-sm max-w-md">
                        This is a group chat for {selectedJob.name}. All team members will receive SMS notifications when messages are posted. Send your first message to get started!
                      </p>
                      <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-gray-400">
                        <Users size={14} />
                        <button 
                          className="hover:text-gray-600 underline cursor-pointer"
                          onClick={() => setShowChatMembers(true)}
                        >
                          {(() => {
                            // Get employees assigned to this job through tasks
                            const assignedEmployeeIds = new Set(
                              jobTasks.filter(task => task.assignedTo).map(task => task.assignedTo)
                            );
                            
                            const assignedEmployees = employees.filter(emp => 
                              assignedEmployeeIds.has(emp.id) && emp.phoneNumber && emp.isActive
                            );
                            
                            return `${assignedEmployees.length} assigned team members with SMS notifications enabled`;
                          })()}
                        </button>
                      </div>
                    </div>
                  ) : (
                    jobCommunications.map((comm, index) => {
                      const author = employees.find(emp => emp.id === comm.authorId);
                      const prevMessage = index > 0 ? jobCommunications[index - 1] : null;
                      const sameAuthor = prevMessage?.authorId === comm.authorId;
                      const timeDiff = prevMessage ? new Date(comm.createdAt).getTime() - new Date(prevMessage.createdAt).getTime() : null;
                      const showHeader = true; // Always show header with author name

                      const formatTime = (date: string | Date) => {
                        const d = new Date(date);
                        const now = new Date();
                        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const messageDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                        
                        if (messageDate.getTime() === today.getTime()) {
                          return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        } else {
                          return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' at ' + 
                                 d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        }
                      };

                      const getInitials = (name: string) => {
                        return name.split(' ').map(n => n[0]).join('').toUpperCase();
                      };

                      const getPriorityIndicator = (priority: string) => {
                        switch (priority) {
                          case "urgent": return "🔴";
                          case "high": return "🟡";
                          case "low": return "🔵";
                          default: return null;
                        }
                      };

                      const getTypeIcon = (type: string) => {
                        switch (type) {
                          case "update": return "📢";
                          case "issue": return "⚠️";
                          case "question": return "❓";
                          case "note": return "📝";
                          default: return null;
                        }
                      };

                      return (
                        <div key={comm.id} className="group hover:bg-gray-50 -mx-4 px-4 py-2 relative">
                          <div className="flex items-start space-x-3">
                            {/* Avatar */}
                            <div className={`flex-shrink-0 ${showHeader ? 'mt-1' : 'mt-0'}`}>
                              {showHeader ? (
                                <div className="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center text-white text-sm font-medium">
                                  {getInitials(author?.name || "U")}
                                </div>
                              ) : (
                                <div className="w-9 h-9 flex items-center justify-center text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {formatTime(comm.createdAt).split(' ')[0]}
                                </div>
                              )}
                            </div>

                            {/* Message content */}
                            <div className="flex-1 min-w-0">
                              {showHeader && (
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className="font-semibold text-gray-900 text-sm">
                                    {author?.name || "Unknown User"}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {formatTime(comm.createdAt)}
                                  </span>
                                  {getTypeIcon(comm.messageType) && (
                                    <span className="text-xs" title={comm.messageType}>
                                      {getTypeIcon(comm.messageType)}
                                    </span>
                                  )}
                                  {getPriorityIndicator(comm.priority) && (
                                    <span className="text-xs" title={`${comm.priority} priority`}>
                                      {getPriorityIndicator(comm.priority)}
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="text-sm text-gray-900 leading-relaxed whitespace-pre-wrap break-words">
                                {comm.message}
                              </div>
                              
                              {/* Display emoji reactions */}
                              {comm.reactions && Object.keys(comm.reactions as Record<string, unknown>).length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {Object.entries(comm.reactions as Record<string, string[]>)
                                    .filter(([_, userIds]) => Array.isArray(userIds) && userIds.length > 0)
                                    .map(([emoji, userIds]) => (
                                      <button
                                        key={emoji}
                                        onClick={() => handleEmojiReaction(comm.id, emoji)}
                                        className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs border transition-colors ${
                                          userIds.includes(user?.id || '') 
                                            ? 'bg-blue-100 border-blue-300 text-blue-700' 
                                            : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                                        }`}
                                      >
                                        <span>{emoji}</span>
                                        <span>{userIds.length}</span>
                                      </button>
                                    ))}
                                </div>
                              )}
                            </div>

                            {/* Message actions */}
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                              <Popover open={emojiPickerOpen === comm.id} onOpenChange={(open) => setEmojiPickerOpen(open ? comm.id : null)}>
                                <PopoverTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                    <Smile size={14} />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-64 p-2" align="end">
                                  <div className="grid grid-cols-8 gap-1">
                                    {['👍', '👎', '❤️', '😂', '😮', '😢', '😡', '🎉', '🔥', '💯', '✅', '❌', '👀', '🙏', '💪', '🤔'].map((emoji) => (
                                      <Button
                                        key={emoji}
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 text-lg hover:bg-gray-100"
                                        onClick={() => {
                                          handleEmojiReaction(comm.id, emoji);
                                          setEmojiPickerOpen(null);
                                        }}
                                      >
                                        {emoji}
                                      </Button>
                                    ))}
                                  </div>
                                </PopoverContent>
                              </Popover>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <MoreVertical size={14} />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Improved message input */}
                <div className="border-t bg-white p-4">
                  <form onSubmit={handleSendMessage} className="space-y-3">
                    {/* Clean message input area */}
                    <div className="flex items-end space-x-3">
                      <div className="flex-1">
                        <Textarea
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage(e);
                            }
                          }}
                          placeholder={`Message #${(selectedJob.name || 'untitled-job').toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                          className="resize-none min-h-[60px] max-h-32 border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                          rows={2}
                        />
                      </div>
                      
                      <Button 
                        type="submit" 
                        disabled={!newMessage.trim() || createCommunicationMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 h-auto"
                      >
                        <Send size={16} className="mr-1" />
                        Send
                      </Button>
                    </div>

                    {/* Mobile-optimized action toolbar */}
                    <div className="space-y-2">
                      {/* Top row - Type and Priority selectors */}
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center space-x-2">
                          <label className="text-xs text-gray-600">Type:</label>
                          <Select value={messageType} onValueChange={setMessageType}>
                            <SelectTrigger className="w-28 h-8 text-xs">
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

                        <div className="flex items-center space-x-2">
                          <label className="text-xs text-gray-600">Priority:</label>
                          <Select value={messagePriority} onValueChange={setMessagePriority}>
                            <SelectTrigger className="w-24 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">🔵 Low</SelectItem>
                              <SelectItem value="normal">⚪ Normal</SelectItem>
                              <SelectItem value="high">🟡 High</SelectItem>
                              <SelectItem value="urgent">🔴 Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center space-x-1">
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            className="h-7 w-7 p-0 text-gray-500 hover:text-gray-700"
                            title="Attach file"
                          >
                            <Paperclip size={14} />
                          </Button>
                          <Popover open={emojiPickerOpen === 'compose'} onOpenChange={(open) => setEmojiPickerOpen(open ? 'compose' : null)}>
                            <PopoverTrigger asChild>
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="sm" 
                                className="h-7 w-7 p-0 text-gray-500 hover:text-gray-700"
                                title="Add emoji"
                              >
                                <Smile size={14} />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-64 p-2" align="end">
                              <div className="grid grid-cols-8 gap-1">
                                {['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕'].map((emoji) => (
                                  <Button
                                    key={emoji}
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-lg hover:bg-gray-100"
                                    onClick={() => {
                                      setNewMessage(prev => prev + emoji);
                                      setEmojiPickerOpen(null);
                                    }}
                                  >
                                    {emoji}
                                  </Button>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                        </div>
                      </div>

                      {/* Bottom row - Status info */}
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          {newMessage.length > 0 && (
                            <span>{newMessage.length} chars</span>
                          )}
                          <div className="flex items-center space-x-1">
                            <span className="text-green-600">📱</span>
                            <span className="hidden sm:inline">
                              {employees.filter(emp => emp.phoneNumber && emp.isActive).length} team members
                            </span>
                            <span className="sm:hidden">
                              {employees.filter(emp => emp.phoneNumber && emp.isActive).length} members
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Help text */}
                    <div className="text-xs text-gray-500">
                      Press Enter to send, Shift+Enter for new line
                    </div>
                  </form>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Extra Work Dialog */}
      <Dialog open={showNewExtraWork} onOpenChange={setShowNewExtraWork}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Extra Work</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="extra-work-description">Description *</Label>
              <Input
                id="extra-work-description"
                value={newExtraWork.description}
                onChange={(e) => setNewExtraWork(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Description of extra work..."
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="extra-work-hours">Hours</Label>
                <Input
                  id="extra-work-hours"
                  type="number"
                  step="0.25"
                  value={newExtraWork.hours}
                  onChange={(e) => {
                    const hours = e.target.value;
                    const ratePerHour = newExtraWork.ratePerHour ? parseFloat(newExtraWork.ratePerHour) : 0;
                    const laborCost = hours && ratePerHour ? (parseFloat(hours) * ratePerHour).toFixed(2) : "";
                    const materialCost = newExtraWork.materialCost ? parseFloat(newExtraWork.materialCost) : 0;
                    const totalCost = laborCost && materialCost ? (parseFloat(laborCost) + materialCost).toFixed(2) : laborCost || "";
                    setNewExtraWork(prev => ({ 
                      ...prev, 
                      hours,
                      laborCost,
                      totalCost
                    }));
                  }}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="extra-work-rate">Rate per Hour</Label>
                <Input
                  id="extra-work-rate"
                  type="number"
                  step="0.01"
                  value={newExtraWork.ratePerHour}
                  onChange={(e) => {
                    const ratePerHour = e.target.value;
                    const hours = newExtraWork.hours ? parseFloat(newExtraWork.hours) : 0;
                    const laborCost = ratePerHour && hours ? (parseFloat(ratePerHour) * hours).toFixed(2) : "";
                    const materialCost = newExtraWork.materialCost ? parseFloat(newExtraWork.materialCost) : 0;
                    const totalCost = laborCost && materialCost ? (parseFloat(laborCost) + materialCost).toFixed(2) : laborCost || "";
                    setNewExtraWork(prev => ({ 
                      ...prev, 
                      ratePerHour,
                      laborCost,
                      totalCost
                    }));
                  }}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="extra-work-material">Material Cost</Label>
                <Input
                  id="extra-work-material"
                  type="number"
                  step="0.01"
                  value={newExtraWork.materialCost}
                  onChange={(e) => {
                    const materialCost = e.target.value;
                    const laborCost = newExtraWork.laborCost ? parseFloat(newExtraWork.laborCost) : 0;
                    const totalCost = materialCost && laborCost ? (parseFloat(materialCost) + laborCost).toFixed(2) : materialCost || "";
                    setNewExtraWork(prev => ({ 
                      ...prev, 
                      materialCost,
                      totalCost
                    }));
                  }}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="extra-work-labor">Labor Cost (Auto)</Label>
                <Input
                  id="extra-work-labor"
                  type="text"
                  value={newExtraWork.laborCost}
                  disabled
                  placeholder="0.00"
                  className="mt-1 bg-gray-50"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="extra-work-total">Total Cost (Auto)</Label>
              <Input
                id="extra-work-total"
                type="text"
                value={newExtraWork.totalCost}
                disabled
                placeholder="0.00"
                className="mt-1 bg-gray-50 font-semibold text-green-700"
              />
            </div>
            <div>
              <Label htmlFor="extra-work-notes">Notes</Label>
              <Textarea
                id="extra-work-notes"
                value={newExtraWork.notes}
                onChange={(e) => setNewExtraWork(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional notes..."
                className="mt-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setShowNewExtraWork(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => createExtraWorkMutation.mutate(newExtraWork)}
                disabled={!newExtraWork.description || createExtraWorkMutation.isPending}
                className="bg-primary hover:bg-primary-dark"
              >
                {createExtraWorkMutation.isPending ? "Adding..." : "Add Extra Work"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Extra Work Dialog */}
      <Dialog open={showEditExtraWork} onOpenChange={setShowEditExtraWork}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Extra Work</DialogTitle>
          </DialogHeader>
          {editingExtraWork && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-extra-work-description">Description *</Label>
                <Input
                  id="edit-extra-work-description"
                  value={editingExtraWork.description || ""}
                  onChange={(e) => setEditingExtraWork(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                  placeholder="Description of extra work..."
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-extra-work-hours">Hours</Label>
                  <Input
                    id="edit-extra-work-hours"
                    type="number"
                    step="0.25"
                    value={editingExtraWork.hours || ""}
                    onChange={(e) => {
                      const hours = e.target.value;
                      const ratePerHour = editingExtraWork.ratePerHour ? parseFloat(editingExtraWork.ratePerHour) : 0;
                      const laborCost = hours && ratePerHour ? (parseFloat(hours) * ratePerHour).toFixed(2) : "";
                      const materialCost = editingExtraWork.materialCost ? parseFloat(editingExtraWork.materialCost) : 0;
                      const totalCost = laborCost && materialCost ? (parseFloat(laborCost) + materialCost).toFixed(2) : laborCost || "";
                      setEditingExtraWork(prev => prev ? ({ 
                        ...prev, 
                        hours,
                        laborCost,
                        totalCost
                      }) : null);
                    }}
                    placeholder="0.00"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-extra-work-rate">Rate per Hour</Label>
                  <Input
                    id="edit-extra-work-rate"
                    type="number"
                    step="0.01"
                    value={editingExtraWork.ratePerHour || ""}
                    onChange={(e) => {
                      const ratePerHour = e.target.value;
                      const hours = editingExtraWork.hours ? parseFloat(editingExtraWork.hours) : 0;
                      const laborCost = ratePerHour && hours ? (parseFloat(ratePerHour) * hours).toFixed(2) : "";
                      const materialCost = editingExtraWork.materialCost ? parseFloat(editingExtraWork.materialCost) : 0;
                      const totalCost = laborCost && materialCost ? (parseFloat(laborCost) + materialCost).toFixed(2) : laborCost || "";
                      setEditingExtraWork(prev => prev ? ({ 
                        ...prev, 
                        ratePerHour,
                        laborCost,
                        totalCost
                      }) : null);
                    }}
                    placeholder="0.00"
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-extra-work-material">Material Cost</Label>
                  <Input
                    id="edit-extra-work-material"
                    type="number"
                    step="0.01"
                    value={editingExtraWork.materialCost || ""}
                    onChange={(e) => {
                      const materialCost = e.target.value;
                      const laborCost = editingExtraWork.laborCost ? parseFloat(editingExtraWork.laborCost) : 0;
                      const totalCost = materialCost && laborCost ? (parseFloat(materialCost) + laborCost).toFixed(2) : materialCost || "";
                      setEditingExtraWork(prev => prev ? ({ 
                        ...prev, 
                        materialCost,
                        totalCost
                      }) : null);
                    }}
                    placeholder="0.00"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-extra-work-labor">Labor Cost (Auto)</Label>
                  <Input
                    id="edit-extra-work-labor"
                    type="text"
                    value={editingExtraWork.laborCost || ""}
                    disabled
                    placeholder="0.00"
                    className="mt-1 bg-gray-50"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-extra-work-total">Total Cost (Auto)</Label>
                <Input
                  id="edit-extra-work-total"
                  type="text"
                  value={editingExtraWork.totalCost || ""}
                  disabled
                  placeholder="0.00"
                  className="mt-1 bg-gray-50 font-semibold text-green-700"
                />
              </div>
              <div>
                <Label htmlFor="edit-extra-work-notes">Notes</Label>
                <Textarea
                  id="edit-extra-work-notes"
                  value={editingExtraWork.notes || ""}
                  onChange={(e) => setEditingExtraWork(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  placeholder="Additional notes..."
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowEditExtraWork(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => updateExtraWorkMutation.mutate(editingExtraWork)}
                  disabled={!editingExtraWork.description || updateExtraWorkMutation.isPending}
                  className="bg-primary hover:bg-primary-dark"
                >
                  {updateExtraWorkMutation.isPending ? "Updating..." : "Update Extra Work"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Task Dialog */}
      <Dialog open={showNewTask} onOpenChange={setShowNewTask}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="task-name">Task Name *</Label>
              <Input
                id="task-name"
                value={newTask.taskName}
                onChange={(e) => setNewTask(prev => ({ ...prev, taskName: e.target.value }))}
                placeholder="Enter task name..."
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="task-hours">Projected Hours</Label>
                <Input
                  id="task-hours"
                  type="number"
                  step="0.25"
                  value={newTask.projectedHours}
                  onChange={(e) => setNewTask(prev => ({ ...prev, projectedHours: e.target.value }))}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="task-assigned">Assigned To</Label>
                <select
                  id="task-assigned"
                  value={newTask.assignedTo}
                  onChange={(e) => setNewTask(prev => ({ ...prev, assignedTo: e.target.value }))}
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Unassigned</option>
                  <option value="other">Other (Non-listed employee)</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="task-start-date">Start Date</Label>
              <Input
                id="task-start-date"
                type="date"
                value={newTask.startDate}
                onChange={(e) => setNewTask(prev => ({ ...prev, startDate: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="task-notes">Notes</Label>
              <Textarea
                id="task-notes"
                value={newTask.notes}
                onChange={(e) => setNewTask(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional notes..."
                className="mt-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setShowNewTask(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => createTaskMutation.mutate(newTask)}
                disabled={!newTask.taskName || createTaskMutation.isPending}
                className="bg-primary hover:bg-primary-dark"
              >
                {createTaskMutation.isPending ? "Creating..." : "Create Task"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog open={showEditTask} onOpenChange={setShowEditTask}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-task-name">Task Name *</Label>
                <Input
                  id="edit-task-name"
                  value={editingTask.taskName || ""}
                  onChange={(e) => setEditingTask(prev => prev ? ({ ...prev, taskName: e.target.value }) : null)}
                  placeholder="Enter task name..."
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-task-hours">Projected Hours</Label>
                  <Input
                    id="edit-task-hours"
                    type="number"
                    step="0.25"
                    value={editingTask.projectedHours || ""}
                    onChange={(e) => setEditingTask(prev => prev ? ({ ...prev, projectedHours: e.target.value }) : null)}
                    placeholder="0.00"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-task-assigned">Assigned To</Label>
                  <select
                    id="edit-task-assigned"
                    value={editingTask.assignedTo || ""}
                    onChange={(e) => setEditingTask(prev => prev ? ({ ...prev, assignedTo: e.target.value }) : null)}
                    className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Unassigned</option>
                    <option value="other">Other (Non-listed employee)</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="edit-task-start-date">Start Date</Label>
                <Input
                  id="edit-task-start-date"
                  type="date"
                  value={editingTask.startDate ? new Date(editingTask.startDate).toISOString().split('T')[0] : ""}
                  onChange={(e) => setEditingTask(prev => prev ? ({ ...prev, startDate: e.target.value }) : null)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="edit-task-notes">Notes</Label>
                <Textarea
                  id="edit-task-notes"
                  value={editingTask.notes || ""}
                  onChange={(e) => setEditingTask(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  placeholder="Additional notes..."
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowEditTask(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => updateTaskMutation.mutate(editingTask)}
                  disabled={!editingTask.taskName || updateTaskMutation.isPending}
                  className="bg-primary hover:bg-primary-dark"
                >
                  {updateTaskMutation.isPending ? "Updating..." : "Update Task"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Material Purchase Dialog */}
      <Dialog open={showNewPurchase} onOpenChange={setShowNewPurchase}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Material Purchase</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="purchase-supplier">Supplier *</Label>
                <Input
                  id="purchase-supplier"
                  value={newPurchase.supplier}
                  onChange={(e) => setNewPurchase(prev => ({ ...prev, supplier: e.target.value }))}
                  placeholder="Supplier name..."
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="purchase-invoice">Invoice Number</Label>
                <Input
                  id="purchase-invoice"
                  value={newPurchase.invoiceNumber}
                  onChange={(e) => setNewPurchase(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                  placeholder="Invoice #..."
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="purchase-description">Description *</Label>
              <Input
                id="purchase-description"
                value={newPurchase.description}
                onChange={(e) => setNewPurchase(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Material description..."
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="purchase-quantity">Quantity</Label>
                <Input
                  id="purchase-quantity"
                  type="number"
                  step="0.01"
                  value={newPurchase.quantity}
                  onChange={(e) => {
                    const quantity = e.target.value;
                    const unitCost = newPurchase.unitCost;
                    const total = quantity && unitCost ? (parseFloat(quantity) * parseFloat(unitCost)).toFixed(2) : "";
                    setNewPurchase(prev => ({ ...prev, quantity, totalCost: total }));
                  }}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="purchase-unit-cost">Unit Cost</Label>
                <Input
                  id="purchase-unit-cost"
                  type="number"
                  step="0.01"
                  value={newPurchase.unitCost}
                  onChange={(e) => {
                    const unitCost = e.target.value;
                    const quantity = newPurchase.quantity;
                    const total = quantity && unitCost ? (parseFloat(quantity) * parseFloat(unitCost)).toFixed(2) : "";
                    setNewPurchase(prev => ({ ...prev, unitCost, totalCost: total }));
                  }}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="purchase-total-cost">Total Cost</Label>
                <Input
                  id="purchase-total-cost"
                  type="number"
                  step="0.01"
                  value={newPurchase.totalCost}
                  onChange={(e) => setNewPurchase(prev => ({ ...prev, totalCost: e.target.value }))}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="purchase-date">Purchase Date *</Label>
                <Input
                  id="purchase-date"
                  type="date"
                  value={newPurchase.purchaseDate}
                  onChange={(e) => setNewPurchase(prev => ({ ...prev, purchaseDate: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="delivery-date">Delivery Date</Label>
                <Input
                  id="delivery-date"
                  type="date"
                  value={newPurchase.deliveryDate}
                  onChange={(e) => setNewPurchase(prev => ({ ...prev, deliveryDate: e.target.value }))}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="purchase-notes">Notes</Label>
              <Textarea
                id="purchase-notes"
                value={newPurchase.notes}
                onChange={(e) => setNewPurchase(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional notes..."
                className="mt-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setShowNewPurchase(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => createPurchaseMutation.mutate(newPurchase)}
                disabled={!newPurchase.supplier || !newPurchase.description || createPurchaseMutation.isPending}
                className="bg-primary hover:bg-primary-dark"
              >
                {createPurchaseMutation.isPending ? "Adding..." : "Add Purchase"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Material Purchase Dialog */}
      <Dialog open={showEditPurchase} onOpenChange={setShowEditPurchase}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Material Purchase</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-supplier">Supplier *</Label>
                <Input
                  id="edit-supplier"
                  value={editingPurchase?.supplier || ''}
                  onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, supplier: e.target.value }) : null)}
                  placeholder="Supplier name..."
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="edit-invoice">Invoice Number</Label>
                <Input
                  id="edit-invoice"
                  value={editingPurchase?.invoiceNumber || ''}
                  onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, invoiceNumber: e.target.value }) : null)}
                  placeholder="Invoice #..."
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-description">Description *</Label>
              <Input
                id="edit-description"
                value={editingPurchase?.description || ''}
                onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                placeholder="Material description..."
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="edit-quantity">Quantity</Label>
                <Input
                  id="edit-quantity"
                  type="number"
                  step="0.01"
                  value={editingPurchase?.quantity || ''}
                  onChange={(e) => {
                    const quantity = e.target.value;
                    const unitCost = editingPurchase?.unitCost;
                    const total = quantity && unitCost ? (parseFloat(quantity) * parseFloat(unitCost)).toFixed(2) : "";
                    setEditingPurchase(prev => prev ? ({ ...prev, quantity, totalCost: total }) : null);
                  }}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="edit-unit-cost">Unit Cost</Label>
                <Input
                  id="edit-unit-cost"
                  type="number"
                  step="0.01"
                  value={editingPurchase?.unitCost || ''}
                  onChange={(e) => {
                    const unitCost = e.target.value;
                    const quantity = editingPurchase?.quantity;
                    const total = quantity && unitCost ? (parseFloat(quantity) * parseFloat(unitCost)).toFixed(2) : "";
                    setEditingPurchase(prev => prev ? ({ ...prev, unitCost, totalCost: total }) : null);
                  }}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="edit-total-cost">Total Cost</Label>
                <Input
                  id="edit-total-cost"
                  type="number"
                  step="0.01"
                  value={editingPurchase?.totalCost || ''}
                  onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, totalCost: e.target.value }) : null)}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-purchase-date">Purchase Date *</Label>
                <Input
                  id="edit-purchase-date"
                  type="date"
                  value={editingPurchase?.purchaseDate || ''}
                  onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, purchaseDate: e.target.value }) : null)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="edit-delivery-date">Delivery Date</Label>
                <Input
                  id="edit-delivery-date"
                  type="date"
                  value={editingPurchase?.deliveryDate || ''}
                  onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, deliveryDate: e.target.value }) : null)}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={editingPurchase?.notes || ''}
                onChange={(e) => setEditingPurchase(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                placeholder="Additional notes..."
                className="mt-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setShowEditPurchase(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => updatePurchaseMutation.mutate(editingPurchase)}
                disabled={!editingPurchase?.supplier || !editingPurchase?.description || updatePurchaseMutation.isPending}
                className="bg-primary hover:bg-primary-dark"
              >
                {updatePurchaseMutation.isPending ? "Updating..." : "Update Purchase"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Members Dialog */}
      <Dialog open={showChatMembers} onOpenChange={setShowChatMembers}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Team Members in Chat</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {(() => {
              // Get employees assigned to this job through tasks
              const assignedEmployeeIds = new Set(
                jobTasks.filter(task => task.assignedTo).map(task => task.assignedTo)
              );
              
              // All assigned employees (regardless of phone number)
              const allAssignedEmployees = employees.filter(emp => 
                assignedEmployeeIds.has(emp.id) && emp.isActive
              );
              
              // Only assigned employees with phone numbers (chat eligible)
              const assignedEmployees = allAssignedEmployees.filter(emp => emp.phoneNumber);
              
              // Assigned employees without phone numbers (can't receive SMS)
              const assignedWithoutPhone = allAssignedEmployees.filter(emp => !emp.phoneNumber);

              const unassignedEmployees = employees.filter(emp => 
                !assignedEmployeeIds.has(emp.id) && emp.phoneNumber && emp.isActive
              );
              
              return (
                <>
                  {/* Current Chat Members */}
                  <div>
                    <h4 className="text-sm font-medium mb-2">Current Chat Members ({assignedEmployees.length})</h4>
                    {assignedEmployees.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-3 bg-gray-50 rounded-lg">
                        No employees assigned to tasks yet. Assign employees to tasks to add them to the chat.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {assignedEmployees.map(emp => (
                          <div key={emp.id} className="flex items-center space-x-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                              {emp.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="text-sm font-medium">{emp.name}</div>
                              <div className="text-xs text-gray-500">{emp.phoneNumber}</div>
                            </div>
                            <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                              In Chat
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Assigned but Missing Phone Numbers */}
                  {assignedWithoutPhone.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2 text-orange-700">Assigned but Missing Phone Numbers ({assignedWithoutPhone.length})</h4>
                      <p className="text-xs text-orange-600 mb-3">
                        These employees are assigned to tasks but can't receive SMS notifications. Add their phone numbers to include them in the chat.
                      </p>
                      <div className="space-y-2">
                        {assignedWithoutPhone.map(emp => (
                          <div key={emp.id} className="flex items-center space-x-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                            <div className="w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-white text-sm font-medium">
                              {emp.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="text-sm font-medium">{emp.name}</div>
                              <div className="text-xs text-orange-600">No phone number on file</div>
                            </div>
                            <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">
                              No SMS
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Available to Add */}
                  {unassignedEmployees.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Add to Chat ({unassignedEmployees.length} available)</h4>
                      <p className="text-xs text-gray-500 mb-3">
                        To add someone to the chat, assign them to a task. Click an employee below to quickly assign them.
                      </p>
                      <div className="space-y-2">
                        {unassignedEmployees.map(emp => (
                          <div key={emp.id} className="flex items-center space-x-3 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer"
                               onClick={() => {
                                 // Close chat members dialog and show new task dialog with this employee pre-selected
                                 setShowChatMembers(false);
                                 setNewTask({ 
                                   taskName: '', 
                                   projectedHours: '', 
                                   assignedTo: emp.id,
                                   startDate: '',
                                   notes: ''
                                 });
                                 setShowNewTask(true);
                               }}>
                            <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-medium">
                              {emp.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="text-sm font-medium">{emp.name}</div>
                              <div className="text-xs text-gray-500">{emp.phoneNumber}</div>
                            </div>
                            <Button size="sm" variant="outline">
                              <Plus size={14} className="mr-1" />
                              Assign Task
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <Button variant="outline" onClick={() => setShowChatMembers(false)}>
                      Close
                    </Button>
                  </div>
                </>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
