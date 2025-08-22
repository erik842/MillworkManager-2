import { 
  type Employee, 
  type InsertEmployee,
  type TimeEntry,
  type InsertTimeEntry,
  type Job,
  type InsertJob,
  type Cutlist,
  type InsertCutlist,
  type CutlistItem,
  type InsertCutlistItem,
  type JobPhoto,
  type InsertJobPhoto,
  type EmployeeSchedule,
  type InsertEmployeeSchedule,
  type ClientMessage,
  type InsertClientMessage,
  type ProjectStatusUpdate,
  type InsertProjectStatusUpdate,
  type CommunicationTemplate,
  type InsertCommunicationTemplate,
  type ClientPreferences,
  type InsertClientPreferences,
  type JobCommunication,
  type InsertJobCommunication,
  type JobSchedule,
  type InsertJobSchedule,
  type WorkflowPattern,
  type InsertWorkflowPattern,
  type WorkflowRecommendation,
  type InsertWorkflowRecommendation,
  type WorkflowMetric,
  type InsertWorkflowMetric,
  type WorkflowOptimization,
  type InsertWorkflowOptimization,
  type Milestone,
  type InsertMilestone,
  type EmployeeAchievement,
  type InsertEmployeeAchievement,
  type EmployeeStats,
  type InsertEmployeeStats,
  type Reward,
  type InsertReward,
  type RewardRedemption,
  type InsertRewardRedemption,
  type Leaderboard,
  type InsertLeaderboard,
  type User,
  type UpsertUser,
  type JobPlan,
  type InsertJobPlan,
  type ExtraWork,
  type InsertExtraWork,
  type MaterialPurchase,
  type InsertMaterialPurchase,
  type JobContact,
  type InsertJobContact,
  type JobTask,
  type InsertJobTask,
  type Notification,
  type InsertNotification,
  type ShopMaterial,
  type InsertShopMaterial,
  type MaterialRequest,
  type InsertMaterialRequest,
  type ShopSchedule,
  type InsertShopSchedule,
  type TimesheetExport,
  type InsertTimesheetExport,
  users,
  jobPlans,
  jobContacts,
  jobTasks,
  employees,
  timeEntries,
  jobs,
  cutlists,
  cutlistItems,
  jobPhotos,
  employeeSchedule,
  clientMessages,
  projectStatusUpdates,
  communicationTemplates,
  clientPreferences,
  jobCommunications,
  jobSchedule,
  workflowPatterns,
  workflowRecommendations,
  workflowMetrics,
  workflowOptimizations,
  milestones,
  employeeAchievements,
  employeeStats,
  rewards,
  rewardRedemptions,
  extraWork,
  materialPurchases,
  leaderboards,
  notifications,
  shopMaterials,
  materialRequests,
  shopSchedule,
  timesheetExports
} from "@shared/schema";
import { randomUUID } from "crypto";
import { sendBulkSMS, formatJobMessage, type SMSNotification } from './sms.js';
import { db } from './db';
import { eq, desc, or } from 'drizzle-orm';

export interface IStorage {
  // User methods (for authentication)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  activateUser(userId: string): Promise<User | undefined>;
  makeUserAdmin(userId: string): Promise<User | undefined>;

  // Employee methods
  getEmployees(): Promise<Employee[]>;
  getEmployee(id: string): Promise<Employee | undefined>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, employee: Partial<Employee>): Promise<Employee | undefined>;

  // Time entry methods
  getTimeEntries(employeeId?: string): Promise<TimeEntry[]>;
  getTimeEntry(id: string): Promise<TimeEntry | undefined>;
  createTimeEntry(timeEntry: InsertTimeEntry): Promise<TimeEntry>;
  updateTimeEntry(id: string, timeEntry: Partial<TimeEntry>): Promise<TimeEntry | undefined>;
  clockIn(employeeId: string, jobId?: string): Promise<TimeEntry>;
  clockOut(employeeId: string): Promise<TimeEntry | undefined>;
  getActiveTimeEntries(): Promise<TimeEntry[]>;

  // Job methods
  getJobs(): Promise<Job[]>;
  getJob(id: string): Promise<Job | undefined>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, job: Partial<Job>): Promise<Job | undefined>;

  // Extra work methods
  getExtraWork(jobId: string): Promise<ExtraWork[]>;
  createExtraWork(extraWork: InsertExtraWork): Promise<ExtraWork>;

  // Material purchase methods
  getMaterialPurchases(jobId: string): Promise<MaterialPurchase[]>;
  createMaterialPurchase(purchase: InsertMaterialPurchase): Promise<MaterialPurchase>;
  
  // Job contact methods
  getJobContacts(jobId: string): Promise<JobContact[]>;
  createJobContact(contact: InsertJobContact): Promise<JobContact>;
  updateJobContact(id: string, contact: Partial<JobContact>): Promise<JobContact | undefined>;
  
  // Job plan methods
  getJobPlans(jobId: string): Promise<JobPlan[]>;
  getAllJobPlans(): Promise<JobPlan[]>;
  deleteJobPlan(id: string): Promise<boolean>;
  
  // Job task methods
  getJobTasks(jobId: string): Promise<JobTask[]>;
  createJobTask(task: InsertJobTask): Promise<JobTask>;
  updateJobTask(id: string, task: Partial<JobTask>): Promise<JobTask | undefined>;

  // Shop drawings methods
  getShopDrawings(): Promise<JobPlan[]>;
  
  // Job plan methods
  addJobPlan(plan: { jobId: string; planType: string; filePath: string; fileName: string; uploadedBy: string; title?: string }): Promise<JobPlan>;

  // Cutlist methods
  getCutlists(jobId?: string): Promise<Cutlist[]>;
  getCutlist(id: string): Promise<Cutlist | undefined>;
  createCutlist(cutlist: InsertCutlist): Promise<Cutlist>;
  updateCutlist(id: string, cutlist: Partial<Cutlist>): Promise<Cutlist | undefined>;

  // Cutlist item methods
  getCutlistItems(cutlistId: string): Promise<CutlistItem[]>;
  createCutlistItem(item: InsertCutlistItem): Promise<CutlistItem>;
  updateCutlistItem(id: string, item: Partial<CutlistItem>): Promise<CutlistItem | undefined>;
  deleteCutlistItem(id: string): Promise<boolean>;

  // Job photo methods
  getJobPhotos(jobId?: string): Promise<JobPhoto[]>;
  getJobPhoto(id: string): Promise<JobPhoto | undefined>;
  createJobPhoto(photo: InsertJobPhoto): Promise<JobPhoto>;
  updateJobPhoto(id: string, photo: Partial<JobPhoto>): Promise<JobPhoto | undefined>;
  deleteJobPhoto(id: string): Promise<boolean>;

  // Employee schedule methods
  getEmployeeSchedules(employeeId?: string, startDate?: string, endDate?: string): Promise<EmployeeSchedule[]>;
  getEmployeeSchedule(id: string): Promise<EmployeeSchedule | undefined>;
  createEmployeeSchedule(schedule: InsertEmployeeSchedule): Promise<EmployeeSchedule>;
  updateEmployeeSchedule(id: string, schedule: Partial<EmployeeSchedule>): Promise<EmployeeSchedule | undefined>;
  deleteEmployeeSchedule(id: string): Promise<boolean>;
  getJobSchedules(jobId: string): Promise<EmployeeSchedule[]>;

  // Client communication methods
  getClientMessages(jobId?: string): Promise<ClientMessage[]>;
  getClientMessage(id: string): Promise<ClientMessage | undefined>;
  createClientMessage(message: InsertClientMessage): Promise<ClientMessage>;
  updateClientMessage(id: string, message: Partial<ClientMessage>): Promise<ClientMessage | undefined>;
  deleteClientMessage(id: string): Promise<boolean>;

  // Project status update methods
  getProjectStatusUpdates(jobId?: string): Promise<ProjectStatusUpdate[]>;
  getProjectStatusUpdate(id: string): Promise<ProjectStatusUpdate | undefined>;
  createProjectStatusUpdate(update: InsertProjectStatusUpdate): Promise<ProjectStatusUpdate>;
  updateProjectStatusUpdate(id: string, update: Partial<ProjectStatusUpdate>): Promise<ProjectStatusUpdate | undefined>;
  deleteProjectStatusUpdate(id: string): Promise<boolean>;

  // Communication template methods
  getCommunicationTemplates(category?: string): Promise<CommunicationTemplate[]>;
  getCommunicationTemplate(id: string): Promise<CommunicationTemplate | undefined>;
  createCommunicationTemplate(template: InsertCommunicationTemplate): Promise<CommunicationTemplate>;
  updateCommunicationTemplate(id: string, template: Partial<CommunicationTemplate>): Promise<CommunicationTemplate | undefined>;
  deleteCommunicationTemplate(id: string): Promise<boolean>;

  // Client preferences methods
  getClientPreferences(jobId: string): Promise<ClientPreferences | undefined>;
  createClientPreferences(preferences: InsertClientPreferences): Promise<ClientPreferences>;
  updateClientPreferences(jobId: string, preferences: Partial<ClientPreferences>): Promise<ClientPreferences | undefined>;
  deleteClientPreferences(jobId: string): Promise<boolean>;

  // Job communication methods
  getJobCommunications(jobId: string): Promise<JobCommunication[]>;
  getJobCommunication(id: string): Promise<JobCommunication | undefined>;
  createJobCommunication(communication: InsertJobCommunication): Promise<JobCommunication>;
  updateJobCommunication(id: string, communication: Partial<JobCommunication>): Promise<JobCommunication | undefined>;
  deleteJobCommunication(id: string): Promise<boolean>;
  markCommunicationAsRead(id: string, employeeId: string): Promise<JobCommunication | undefined>;
  
  // Notification methods
  createNotification(notification: InsertNotification): Promise<Notification>;
  getEmployeeNotifications(employeeId: string): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<void>;

  // Job schedule methods
  getJobSchedule(jobId: string): Promise<JobSchedule[]>;
  createJobScheduleEvent(event: InsertJobSchedule): Promise<JobSchedule>;
  updateJobScheduleEvent(id: string, event: Partial<JobSchedule>): Promise<JobSchedule | undefined>;
  deleteJobScheduleEvent(id: string): Promise<boolean>;

  // Workflow recommendation engine methods
  getWorkflowPatterns(userId: string): Promise<WorkflowPattern[]>;
  createWorkflowPattern(pattern: InsertWorkflowPattern): Promise<WorkflowPattern>;
  updateWorkflowPattern(id: string, pattern: Partial<WorkflowPattern>): Promise<WorkflowPattern | undefined>;
  deleteWorkflowPattern(id: string): Promise<boolean>;

  getWorkflowRecommendations(userId: string, status?: string): Promise<WorkflowRecommendation[]>;
  createWorkflowRecommendation(recommendation: InsertWorkflowRecommendation): Promise<WorkflowRecommendation>;
  updateWorkflowRecommendation(id: string, recommendation: Partial<WorkflowRecommendation>): Promise<WorkflowRecommendation | undefined>;
  deleteWorkflowRecommendation(id: string): Promise<boolean>;

  getWorkflowMetrics(userId: string, jobId?: string): Promise<WorkflowMetric[]>;
  createWorkflowMetric(metric: InsertWorkflowMetric): Promise<WorkflowMetric>;

  getWorkflowOptimizations(userId: string): Promise<WorkflowOptimization[]>;
  createWorkflowOptimization(optimization: InsertWorkflowOptimization): Promise<WorkflowOptimization>;
  updateWorkflowOptimization(id: string, optimization: Partial<WorkflowOptimization>): Promise<WorkflowOptimization | undefined>;
  activateWorkflowOptimization(id: string): Promise<WorkflowOptimization | undefined>;
  deactivateWorkflowOptimization(id: string): Promise<WorkflowOptimization | undefined>;

  // Gamification milestone rewards system methods
  getMilestones(isActive?: boolean): Promise<Milestone[]>;
  getMilestone(id: string): Promise<Milestone | undefined>;
  createMilestone(milestone: InsertMilestone): Promise<Milestone>;
  updateMilestone(id: string, milestone: Partial<Milestone>): Promise<Milestone | undefined>;
  deleteMilestone(id: string): Promise<boolean>;

  getEmployeeAchievements(employeeId: string, jobId?: string): Promise<EmployeeAchievement[]>;
  createEmployeeAchievement(achievement: InsertEmployeeAchievement): Promise<EmployeeAchievement>;
  getAchievementsByMilestone(milestoneId: string): Promise<EmployeeAchievement[]>;

  getEmployeeStats(employeeId: string): Promise<EmployeeStats | undefined>;
  createEmployeeStats(stats: InsertEmployeeStats): Promise<EmployeeStats>;
  updateEmployeeStats(employeeId: string, stats: Partial<EmployeeStats>): Promise<EmployeeStats | undefined>;
  incrementEmployeePoints(employeeId: string, points: number): Promise<EmployeeStats | undefined>;

  getRewards(isAvailable?: boolean): Promise<Reward[]>;
  getReward(id: string): Promise<Reward | undefined>;
  createReward(reward: InsertReward): Promise<Reward>;
  updateReward(id: string, reward: Partial<Reward>): Promise<Reward | undefined>;
  deleteReward(id: string): Promise<boolean>;

  getRewardRedemptions(employeeId?: string, status?: string): Promise<RewardRedemption[]>;
  createRewardRedemption(redemption: InsertRewardRedemption): Promise<RewardRedemption>;
  updateRewardRedemption(id: string, redemption: Partial<RewardRedemption>): Promise<RewardRedemption | undefined>;
  approveRewardRedemption(id: string, approvedBy: string): Promise<RewardRedemption | undefined>;

  getLeaderboard(period: string, category: string): Promise<Leaderboard[]>;
  updateLeaderboard(data: InsertLeaderboard[]): Promise<boolean>;
  calculateLeaderboardRankings(period: string, category: string): Promise<Leaderboard[]>;

  // Emoji reaction methods
  addEmojiReaction(communicationId: string, emoji: string, userId: string): Promise<JobCommunication | undefined>;
  removeEmojiReaction(communicationId: string, emoji: string, userId: string): Promise<JobCommunication | undefined>;

  // Shop material methods
  getShopMaterials(): Promise<ShopMaterial[]>;
  createShopMaterial(material: InsertShopMaterial): Promise<ShopMaterial>;
  updateShopMaterial(id: string, material: Partial<ShopMaterial>): Promise<ShopMaterial | undefined>;

  // Material request methods
  getMaterialRequests(): Promise<MaterialRequest[]>;
  createMaterialRequest(request: InsertMaterialRequest): Promise<MaterialRequest>;
  updateMaterialRequest(id: string, request: Partial<MaterialRequest>): Promise<MaterialRequest | undefined>;

  // Shop schedule methods
  getShopSchedule(): Promise<ShopSchedule[]>;
  createShopScheduleItem(item: InsertShopSchedule): Promise<ShopSchedule>;
  updateShopScheduleItem(id: string, item: Partial<ShopSchedule>): Promise<ShopSchedule | undefined>;
  deleteShopScheduleItem(id: string): Promise<boolean>;

  // Timesheet export methods
  getTimesheetExports(): Promise<TimesheetExport[]>;
  createTimesheetExport(export_: InsertTimesheetExport): Promise<TimesheetExport>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private employees: Map<string, Employee>;
  private timeEntries: Map<string, TimeEntry>;
  private jobs: Map<string, Job>;
  private cutlists: Map<string, Cutlist>;
  private cutlistItems: Map<string, CutlistItem>;
  private jobPhotos: Map<string, JobPhoto>;
  private employeeSchedules: Map<string, EmployeeSchedule>;
  private clientMessages: Map<string, ClientMessage>;
  private projectStatusUpdates: Map<string, ProjectStatusUpdate>;
  private communicationTemplates: Map<string, CommunicationTemplate>;
  private clientPreferences: Map<string, ClientPreferences>;
  private jobCommunications: Map<string, JobCommunication>;
  private extraWork: Map<string, ExtraWork>;
  private materialPurchases: Map<string, MaterialPurchase>;
  private jobContacts: Map<string, JobContact>;
  private jobPlans: Map<string, JobPlan>;
  private jobTasks: Map<string, JobTask>;
  private timesheetExports: Map<string, TimesheetExport>;
  private jobCounter: number;

  constructor() {
    this.users = new Map();
    this.employees = new Map();
    this.timeEntries = new Map();
    this.jobs = new Map();
    this.cutlists = new Map();
    this.cutlistItems = new Map();
    this.jobPhotos = new Map();
    this.employeeSchedules = new Map();
    this.clientMessages = new Map();
    this.projectStatusUpdates = new Map();
    this.communicationTemplates = new Map();
    this.clientPreferences = new Map();
    this.jobCommunications = new Map();
    this.extraWork = new Map();
    this.materialPurchases = new Map();
    this.jobContacts = new Map();
    this.jobPlans = new Map();
    this.jobTasks = new Map();
    this.timesheetExports = new Map();
    this.jobCounter = 1;

    // Initialize with some default employees
    this.seedData();
  }

  private async seedData() {
    const defaultEmployees = [
      { name: "Mike Johnson", username: "mjohnson", isActive: true, hourlyRate: "25.00", phoneNumber: "+15551234567" },
      { name: "Sarah Williams", username: "swilliams", isActive: true, hourlyRate: "28.00", phoneNumber: "+15551234568" },
      { name: "David Brown", username: "dbrown", isActive: true, hourlyRate: "30.00", phoneNumber: "+15551234569" },
    ];

    for (const emp of defaultEmployees) {
      await this.createEmployee(emp);
    }

    // Add sample jobs with locations for geofencing
    const sampleJobs = [
      {
        name: "Kitchen Remodel - Smith Residence",
        client: "John & Jane Smith",
        builder: "ABC Construction",
        status: "In Progress",
        jobAddress: "123 Main Street, Anytown, State 12345",
        latitude: "40.7128",
        longitude: "-74.0060",
        geofenceRadius: 150,
        lockboxCode: "1234",
        workingHours: "7:00 AM - 5:00 PM",
        additionalNotes: "Customer has two dogs. Park in driveway only.",
        budget: "15000.00",
        dueDate: new Date("2024-03-15"),
      },
      {
        name: "Bathroom Renovation - Johnson Home",
        client: "Robert Johnson",
        builder: "Elite Builders",
        status: "Planning",
        jobAddress: "456 Oak Avenue, Springfield, State 67890",
        latitude: "39.7817",
        longitude: "-89.6501",
        geofenceRadius: 100,
        lockboxCode: "5678",
        workingHours: "8:00 AM - 4:00 PM",
        additionalNotes: "Use side entrance. Elderly residents.",
        budget: "8500.00",
        dueDate: new Date("2024-04-01"),
      },
      {
        name: "Office Build-out - Tech Startup",
        client: "InnovaTech Solutions",
        builder: "Commercial Pro",
        status: "Active",
        jobAddress: "789 Business Park Drive, Metro City, State 11111",
        latitude: "34.0522",
        longitude: "-118.2437",
        geofenceRadius: 200,
        lockboxCode: "9999",
        workingHours: "6:00 AM - 6:00 PM",
        additionalNotes: "Security required after hours. Badge access needed.",
        budget: "45000.00",
        dueDate: new Date("2024-05-15"),
      }
    ];

    for (const job of sampleJobs) {
      await this.createJob(job);
    }
  }

  // User methods for authentication
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = this.users.get(userData.id!);
    if (existingUser) {
      const updated: User = {
        ...existingUser,
        ...userData,
        updatedAt: new Date(),
      };
      this.users.set(userData.id!, updated);
      return updated;
    } else {
      const newUser: User = {
        id: userData.id || randomUUID(),
        email: userData.email || null,
        firstName: userData.firstName || null,
        lastName: userData.lastName || null,
        profileImageUrl: userData.profileImageUrl || null,
        role: userData.role || "employee",
        isActive: userData.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.users.set(newUser.id, newUser);
      return newUser;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async activateUser(userId: string): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (!user) return undefined;
    
    const updated = { ...user, isActive: true, updatedAt: new Date() };
    this.users.set(userId, updated);
    return updated;
  }

  async makeUserAdmin(userId: string): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (!user) return undefined;
    
    const updated = { ...user, role: 'admin' as const, isActive: true, updatedAt: new Date() };
    this.users.set(userId, updated);
    return updated;
  }

  // Employee methods
  async getEmployees(): Promise<Employee[]> {
    return Array.from(this.employees.values()).filter(emp => emp.isActive);
  }

  async getEmployee(id: string): Promise<Employee | undefined> {
    return this.employees.get(id);
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const id = randomUUID();
    const employee: Employee = {
      ...insertEmployee,
      id,
      isActive: insertEmployee.isActive ?? true,
      createdAt: new Date(),
    };
    this.employees.set(id, employee);
    return employee;
  }

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee | undefined> {
    const employee = this.employees.get(id);
    if (!employee) return undefined;

    const updated = { ...employee, ...updates };
    this.employees.set(id, updated);
    return updated;
  }

  // Time entry methods
  async getTimeEntries(employeeId?: string): Promise<TimeEntry[]> {
    const entries = Array.from(this.timeEntries.values());
    if (employeeId) {
      return entries.filter(entry => entry.employeeId === employeeId);
    }
    return entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getTimeEntry(id: string): Promise<TimeEntry | undefined> {
    return this.timeEntries.get(id);
  }

  async createTimeEntry(insertTimeEntry: InsertTimeEntry): Promise<TimeEntry> {
    const id = randomUUID();
    let totalHours: string | null = null;
    let workingHours: string | null = null;
    
    if (insertTimeEntry.clockOut && insertTimeEntry.clockIn) {
      const clockIn = new Date(insertTimeEntry.clockIn);
      const clockOut = new Date(insertTimeEntry.clockOut);
      const diffMs = clockOut.getTime() - clockIn.getTime();
      totalHours = (diffMs / (1000 * 60 * 60)).toFixed(2);
      
      // Calculate working hours with lunch deduction
      const totalHoursNum = parseFloat(totalHours);
      const noLunchTaken = insertTimeEntry.noLunchTaken ?? false;
      const lunchDeducted = insertTimeEntry.lunchDeducted ?? true;
      
      if (lunchDeducted && !noLunchTaken && totalHoursNum > 6) {
        // Deduct 30 minutes (0.5 hours) for lunch if working more than 6 hours
        workingHours = (totalHoursNum - 0.5).toFixed(2);
      } else {
        workingHours = totalHours;
      }
    }

    const timeEntry: TimeEntry = {
      ...insertTimeEntry,
      id,
      description: insertTimeEntry.description ?? null,
      jobId: insertTimeEntry.jobId ?? null,
      clockOut: insertTimeEntry.clockOut ?? null,
      lunchDeducted: insertTimeEntry.lunchDeducted ?? true,
      noLunchTaken: insertTimeEntry.noLunchTaken ?? false,
      clockInLatitude: insertTimeEntry.clockInLatitude ?? null,
      clockInLongitude: insertTimeEntry.clockInLongitude ?? null,
      clockInAddress: insertTimeEntry.clockInAddress ?? null,
      clockOutLatitude: insertTimeEntry.clockOutLatitude ?? null,
      clockOutLongitude: insertTimeEntry.clockOutLongitude ?? null,
      clockOutAddress: insertTimeEntry.clockOutAddress ?? null,
      totalHours,
      workingHours,
      createdAt: new Date(),
    };
    this.timeEntries.set(id, timeEntry);
    return timeEntry;
  }

  async updateTimeEntry(id: string, updates: Partial<TimeEntry>): Promise<TimeEntry | undefined> {
    const entry = this.timeEntries.get(id);
    if (!entry) return undefined;

    const updated = { ...entry, ...updates };
    
    // Recalculate total hours and working hours if clockIn or clockOut changed
    if (updated.clockOut && updated.clockIn) {
      const clockIn = new Date(updated.clockIn);
      const clockOut = new Date(updated.clockOut);
      const diffMs = clockOut.getTime() - clockIn.getTime();
      updated.totalHours = (diffMs / (1000 * 60 * 60)).toFixed(2);
      
      // Calculate working hours with lunch deduction
      const totalHoursNum = parseFloat(updated.totalHours);
      const noLunchTaken = updated.noLunchTaken ?? false;
      const lunchDeducted = updated.lunchDeducted ?? true;
      
      if (lunchDeducted && !noLunchTaken && totalHoursNum > 6) {
        // Deduct 30 minutes (0.5 hours) for lunch if working more than 6 hours
        updated.workingHours = (totalHoursNum - 0.5).toFixed(2);
      } else {
        updated.workingHours = updated.totalHours;
      }
    }

    this.timeEntries.set(id, updated);
    return updated;
  }

  async deleteTimeEntry(id: string): Promise<boolean> {
    return this.timeEntries.delete(id);
  }

  async clockIn(employeeId: string, jobId?: string, location?: { latitude: number, longitude: number, address: string }): Promise<TimeEntry> {
    // Check if employee is already clocked in
    const activeEntry = Array.from(this.timeEntries.values())
      .find(entry => entry.employeeId === employeeId && !entry.clockOut);
    
    if (activeEntry) {
      throw new Error("Employee is already clocked in");
    }

    return this.createTimeEntry({
      employeeId,
      jobId: jobId || null,
      clockIn: new Date(),
      clockOut: null,
      description: null,
      clockInLatitude: location?.latitude ? location.latitude.toString() : null,
      clockInLongitude: location?.longitude ? location.longitude.toString() : null,
      clockInAddress: location?.address || null,
    });
  }

  async clockOut(employeeId: string, location?: { latitude: number, longitude: number, address: string }): Promise<TimeEntry | undefined> {
    const activeEntry = Array.from(this.timeEntries.values())
      .find(entry => entry.employeeId === employeeId && !entry.clockOut);
    
    if (!activeEntry) {
      throw new Error("No active clock-in found for employee");
    }

    return this.updateTimeEntry(activeEntry.id, {
      clockOut: new Date(),
      clockOutLatitude: location?.latitude ? location.latitude.toString() : null,
      clockOutLongitude: location?.longitude ? location.longitude.toString() : null,
      clockOutAddress: location?.address || null,
    });
  }

  async getActiveTimeEntries(): Promise<TimeEntry[]> {
    return Array.from(this.timeEntries.values())
      .filter(entry => !entry.clockOut);
  }

  // Job methods
  async getJobs(): Promise<Job[]> {
    return Array.from(this.jobs.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getJob(id: string): Promise<Job | undefined> {
    return this.jobs.get(id);
  }

  async createJob(insertJob: InsertJob): Promise<Job> {
    const id = randomUUID();
    const jobNumber = `2024-${String(this.jobCounter).padStart(3, '0')}`;
    this.jobCounter++;

    const job: Job = {
      ...insertJob,
      id,
      jobNumber,
      builder: insertJob.builder ?? null,
      createdAt: new Date(),
      completedDate: null,
      actualCost: null,
    };
    this.jobs.set(id, job);
    return job;
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job | undefined> {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const updated = { ...job, ...updates };
    this.jobs.set(id, updated);
    return updated;
  }

  // Extra work methods
  async getExtraWork(jobId: string): Promise<ExtraWork[]> {
    return Array.from(this.extraWork.values())
      .filter(work => work.jobId === jobId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createExtraWork(insertExtraWork: InsertExtraWork): Promise<ExtraWork> {
    const id = randomUUID();
    const extraWork: ExtraWork = {
      ...insertExtraWork,
      id,
      createdAt: new Date(),
      dateAdded: new Date(),
      hours: insertExtraWork.hours ?? null,
      materialCost: insertExtraWork.materialCost ?? null,
      laborCost: insertExtraWork.laborCost ?? null,
      totalCost: insertExtraWork.totalCost ?? null,
      approvedBy: insertExtraWork.approvedBy ?? null,
      notes: insertExtraWork.notes ?? null,
    };
    this.extraWork.set(id, extraWork);
    return extraWork;
  }

  // Material purchase methods
  async getMaterialPurchases(jobId: string): Promise<MaterialPurchase[]> {
    return Array.from(this.materialPurchases.values())
      .filter(purchase => purchase.jobId === jobId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createMaterialPurchase(insertPurchase: InsertMaterialPurchase): Promise<MaterialPurchase> {
    const id = randomUUID();
    const purchase: MaterialPurchase = {
      ...insertPurchase,
      id,
      createdAt: new Date(),
      totalCost: insertPurchase.totalCost ?? null,
      notes: insertPurchase.notes ?? null,
      quantity: insertPurchase.quantity ?? null,
      unitCost: insertPurchase.unitCost ?? null,
      deliveryDate: insertPurchase.deliveryDate ?? null,
      invoiceNumber: insertPurchase.invoiceNumber ?? null,
    };
    this.materialPurchases.set(id, purchase);
    return purchase;
  }

  // Job contact methods
  async getJobContacts(jobId: string): Promise<JobContact[]> {
    return Array.from(this.jobContacts.values())
      .filter(contact => contact.jobId === jobId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createJobContact(insertContact: InsertJobContact): Promise<JobContact> {
    const id = randomUUID();
    const contact: JobContact = {
      ...insertContact,
      id,
      phone: insertContact.phone ?? null,
      email: insertContact.email ?? null,
      company: insertContact.company ?? null,
      notes: insertContact.notes ?? null,
      createdAt: new Date(),
    };
    this.jobContacts.set(id, contact);
    return contact;
  }

  async updateJobContact(id: string, updates: Partial<JobContact>): Promise<JobContact | undefined> {
    const contact = this.jobContacts.get(id);
    if (!contact) return undefined;

    const updated = { ...contact, ...updates };
    this.jobContacts.set(id, updated);
    return updated;
  }

  // Job plan methods
  async getJobPlans(jobId: string): Promise<JobPlan[]> {
    return Array.from(this.jobPlans.values())
      .filter(plan => plan.jobId === jobId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getAllJobPlans(): Promise<JobPlan[]> {
    return Array.from(this.jobPlans.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Job task methods  
  async getJobTasks(jobId: string): Promise<JobTask[]> {
    return Array.from(this.jobTasks.values())
      .filter(task => task.jobId === jobId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Cutlist methods
  async getCutlists(jobId?: string): Promise<Cutlist[]> {
    const cutlists = Array.from(this.cutlists.values());
    if (jobId) {
      return cutlists.filter(cutlist => cutlist.jobId === jobId);
    }
    return cutlists.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getCutlist(id: string): Promise<Cutlist | undefined> {
    return this.cutlists.get(id);
  }

  async createCutlist(insertCutlist: InsertCutlist): Promise<Cutlist> {
    const id = randomUUID();
    const cutlist: Cutlist = {
      ...insertCutlist,
      id,
      status: insertCutlist.status ?? "draft",
      totalPieces: insertCutlist.totalPieces ?? 0,
      completedPieces: insertCutlist.completedPieces ?? 0,
      estimatedWaste: insertCutlist.estimatedWaste ?? null,
      sheetCount: insertCutlist.sheetCount ?? null,
      boardFeet: insertCutlist.boardFeet ?? null,
      createdAt: new Date(),
    };
    this.cutlists.set(id, cutlist);
    return cutlist;
  }

  async updateCutlist(id: string, updates: Partial<Cutlist>): Promise<Cutlist | undefined> {
    const cutlist = this.cutlists.get(id);
    if (!cutlist) return undefined;

    const updated = { ...cutlist, ...updates };
    this.cutlists.set(id, updated);
    return updated;
  }

  // Cutlist item methods
  async getCutlistItems(cutlistId: string): Promise<CutlistItem[]> {
    return Array.from(this.cutlistItems.values())
      .filter(item => item.cutlistId === cutlistId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createCutlistItem(insertItem: InsertCutlistItem): Promise<CutlistItem> {
    const id = randomUUID();
    const item: CutlistItem = {
      ...insertItem,
      id,
      length: insertItem.length ?? null,
      width: insertItem.width ?? null,
      thickness: insertItem.thickness ?? null,
      grainDirection: insertItem.grainDirection ?? null,
      notes: insertItem.notes ?? null,
      status: insertItem.status ?? "pending",
      createdAt: new Date(),
    };
    this.cutlistItems.set(id, item);

    // Update cutlist totals
    const cutlist = await this.getCutlist(insertItem.cutlistId);
    if (cutlist) {
      const items = await this.getCutlistItems(insertItem.cutlistId);
      const totalPieces = items.reduce((sum, item) => sum + item.quantity, 0);
      const completedPieces = items
        .filter(item => item.status === 'completed')
        .reduce((sum, item) => sum + item.quantity, 0);
      
      await this.updateCutlist(insertItem.cutlistId, {
        totalPieces,
        completedPieces,
      });
    }

    return item;
  }

  async updateCutlistItem(id: string, updates: Partial<CutlistItem>): Promise<CutlistItem | undefined> {
    const item = this.cutlistItems.get(id);
    if (!item) return undefined;

    const updated = { ...item, ...updates };
    this.cutlistItems.set(id, updated);

    // Update cutlist totals if status changed
    if (updates.status) {
      const cutlist = await this.getCutlist(item.cutlistId);
      if (cutlist) {
        const items = await this.getCutlistItems(item.cutlistId);
        const completedPieces = items
          .filter(item => item.status === 'completed')
          .reduce((sum, item) => sum + item.quantity, 0);
        
        await this.updateCutlist(item.cutlistId, {
          completedPieces,
        });
      }
    }

    return updated;
  }

  async deleteCutlistItem(id: string): Promise<boolean> {
    return this.cutlistItems.delete(id);
  }

  // Job photo methods
  async getJobPhotos(jobId?: string): Promise<JobPhoto[]> {
    const photos = Array.from(this.jobPhotos.values());
    if (jobId) {
      return photos.filter(photo => photo.jobId === jobId);
    }
    return photos.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  }

  async getJobPhoto(id: string): Promise<JobPhoto | undefined> {
    return this.jobPhotos.get(id);
  }

  async createJobPhoto(insertPhoto: InsertJobPhoto): Promise<JobPhoto> {
    const id = randomUUID();
    const photo: JobPhoto = {
      ...insertPhoto,
      id,
      thumbnailUrl: insertPhoto.thumbnailUrl ?? null,
      description: insertPhoto.description ?? null,
      location: insertPhoto.location ?? null,
      tags: insertPhoto.tags ?? null,
      uploadedAt: new Date(),
    };
    this.jobPhotos.set(id, photo);
    return photo;
  }

  async updateJobPhoto(id: string, updates: Partial<JobPhoto>): Promise<JobPhoto | undefined> {
    const photo = this.jobPhotos.get(id);
    if (!photo) return undefined;

    const updated = { ...photo, ...updates };
    this.jobPhotos.set(id, updated);
    return updated;
  }

  async deleteJobPhoto(id: string): Promise<boolean> {
    return this.jobPhotos.delete(id);
  }

  // Employee schedule methods
  async getEmployeeSchedules(employeeId?: string, startDate?: string, endDate?: string): Promise<EmployeeSchedule[]> {
    let schedules = Array.from(this.employeeSchedules.values());
    
    if (employeeId) {
      schedules = schedules.filter(schedule => schedule.employeeId === employeeId);
    }
    
    if (startDate && endDate) {
      schedules = schedules.filter(schedule => {
        const scheduleDate = new Date(schedule.scheduleDate).toISOString().split('T')[0];
        return scheduleDate >= startDate && scheduleDate <= endDate;
      });
    }
    
    return schedules.sort((a, b) => new Date(a.scheduleDate).getTime() - new Date(b.scheduleDate).getTime());
  }

  async getEmployeeSchedule(id: string): Promise<EmployeeSchedule | undefined> {
    return this.employeeSchedules.get(id);
  }

  async createEmployeeSchedule(insertSchedule: InsertEmployeeSchedule): Promise<EmployeeSchedule> {
    const id = randomUUID();
    const schedule: EmployeeSchedule = {
      ...insertSchedule,
      id,
      estimatedHours: insertSchedule.estimatedHours ?? null,
      taskDescription: insertSchedule.taskDescription ?? null,
      notes: insertSchedule.notes ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.employeeSchedules.set(id, schedule);
    return schedule;
  }

  async updateEmployeeSchedule(id: string, updates: Partial<EmployeeSchedule>): Promise<EmployeeSchedule | undefined> {
    const schedule = this.employeeSchedules.get(id);
    if (!schedule) return undefined;

    const updated = { 
      ...schedule, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.employeeSchedules.set(id, updated);
    return updated;
  }

  async deleteEmployeeSchedule(id: string): Promise<boolean> {
    return this.employeeSchedules.delete(id);
  }

  async getJobSchedules(jobId: string): Promise<EmployeeSchedule[]> {
    return Array.from(this.employeeSchedules.values())
      .filter(schedule => schedule.jobId === jobId)
      .sort((a, b) => new Date(a.scheduleDate).getTime() - new Date(b.scheduleDate).getTime());
  }

  // Client message methods
  async getClientMessages(jobId?: string): Promise<ClientMessage[]> {
    const messages = Array.from(this.clientMessages.values());
    if (jobId) {
      return messages.filter(message => message.jobId === jobId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return messages.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getClientMessage(id: string): Promise<ClientMessage | undefined> {
    return this.clientMessages.get(id);
  }

  async createClientMessage(insertMessage: InsertClientMessage): Promise<ClientMessage> {
    const id = randomUUID();
    const message: ClientMessage = {
      id,
      ...insertMessage,
      status: insertMessage.status || "draft",
      priority: insertMessage.priority || "normal",
      responseReceived: false,
      sentAt: null,
      deliveredAt: null,
      readAt: null,
      clientResponse: null,
      responseReceivedAt: null,
      createdAt: new Date(),
    };
    this.clientMessages.set(id, message);
    return message;
  }

  async updateClientMessage(id: string, updates: Partial<ClientMessage>): Promise<ClientMessage | undefined> {
    const message = this.clientMessages.get(id);
    if (!message) return undefined;

    const updated = { ...message, ...updates };
    this.clientMessages.set(id, updated);
    return updated;
  }

  async deleteClientMessage(id: string): Promise<boolean> {
    return this.clientMessages.delete(id);
  }

  // Project status update methods
  async getProjectStatusUpdates(jobId?: string): Promise<ProjectStatusUpdate[]> {
    const updates = Array.from(this.projectStatusUpdates.values());
    if (jobId) {
      return updates.filter(update => update.jobId === jobId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return updates.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getProjectStatusUpdate(id: string): Promise<ProjectStatusUpdate | undefined> {
    return this.projectStatusUpdates.get(id);
  }

  async createProjectStatusUpdate(insertUpdate: InsertProjectStatusUpdate): Promise<ProjectStatusUpdate> {
    const id = randomUUID();
    const update: ProjectStatusUpdate = {
      id,
      ...insertUpdate,
      clientNotified: false,
      clientNotificationSent: null,
      milestoneName: insertUpdate.milestoneName || null,
      expectedDate: insertUpdate.expectedDate || null,
      actualDate: insertUpdate.actualDate || null,
      delayReason: insertUpdate.delayReason || null,
      impactDescription: insertUpdate.impactDescription || null,
      nextSteps: insertUpdate.nextSteps || null,
      photos: insertUpdate.photos || null,
      previousProgress: insertUpdate.previousProgress || null,
      newProgress: insertUpdate.newProgress || null,
      createdAt: new Date(),
    };
    this.projectStatusUpdates.set(id, update);
    return update;
  }

  async updateProjectStatusUpdate(id: string, updates: Partial<ProjectStatusUpdate>): Promise<ProjectStatusUpdate | undefined> {
    const update = this.projectStatusUpdates.get(id);
    if (!update) return undefined;

    const updated = { ...update, ...updates };
    this.projectStatusUpdates.set(id, updated);
    return updated;
  }

  async deleteProjectStatusUpdate(id: string): Promise<boolean> {
    return this.projectStatusUpdates.delete(id);
  }

  // Communication template methods
  async getCommunicationTemplates(category?: string): Promise<CommunicationTemplate[]> {
    const templates = Array.from(this.communicationTemplates.values())
      .filter(template => template.isActive);
    
    if (category) {
      return templates.filter(template => template.category === category)
        .sort((a, b) => b.useFrequency - a.useFrequency);
    }
    return templates.sort((a, b) => b.useFrequency - a.useFrequency);
  }

  async getCommunicationTemplate(id: string): Promise<CommunicationTemplate | undefined> {
    return this.communicationTemplates.get(id);
  }

  async createCommunicationTemplate(insertTemplate: InsertCommunicationTemplate): Promise<CommunicationTemplate> {
    const id = randomUUID();
    const template: CommunicationTemplate = {
      id,
      ...insertTemplate,
      isActive: insertTemplate.isActive ?? true,
      useFrequency: 0,
      lastUsed: null,
      createdAt: new Date(),
    };
    this.communicationTemplates.set(id, template);
    return template;
  }

  async updateCommunicationTemplate(id: string, updates: Partial<CommunicationTemplate>): Promise<CommunicationTemplate | undefined> {
    const template = this.communicationTemplates.get(id);
    if (!template) return undefined;

    const updated = { ...template, ...updates };
    this.communicationTemplates.set(id, updated);
    return updated;
  }

  async deleteCommunicationTemplate(id: string): Promise<boolean> {
    return this.communicationTemplates.delete(id);
  }

  // Client preferences methods
  async getClientPreferences(jobId: string): Promise<ClientPreferences | undefined> {
    return Array.from(this.clientPreferences.values())
      .find(preferences => preferences.jobId === jobId);
  }

  async createClientPreferences(insertPreferences: InsertClientPreferences): Promise<ClientPreferences> {
    const id = randomUUID();
    const preferences: ClientPreferences = {
      id,
      ...insertPreferences,
      communicationMethod: insertPreferences.communicationMethod || "email",
      updateFrequency: insertPreferences.updateFrequency || "weekly",
      includePhotos: insertPreferences.includePhotos ?? true,
      detailLevel: insertPreferences.detailLevel || "standard",
      autoNotifications: insertPreferences.autoNotifications ?? true,
      milestoneNotifications: insertPreferences.milestoneNotifications ?? true,
      delayNotifications: insertPreferences.delayNotifications ?? true,
      completionNotifications: insertPreferences.completionNotifications ?? true,
      language: insertPreferences.language || "en",
      preferredTimeOfDay: insertPreferences.preferredTimeOfDay || null,
      primaryContactEmail: insertPreferences.primaryContactEmail || null,
      primaryContactPhone: insertPreferences.primaryContactPhone || null,
      createdAt: new Date(),
    };
    this.clientPreferences.set(id, preferences);
    return preferences;
  }

  async updateClientPreferences(jobId: string, updates: Partial<ClientPreferences>): Promise<ClientPreferences | undefined> {
    const existingPreferences = await this.getClientPreferences(jobId);
    if (!existingPreferences) return undefined;

    const updated = { ...existingPreferences, ...updates };
    this.clientPreferences.set(existingPreferences.id, updated);
    return updated;
  }

  async deleteClientPreferences(jobId: string): Promise<boolean> {
    const preferences = await this.getClientPreferences(jobId);
    if (!preferences) return false;
    return this.clientPreferences.delete(preferences.id);
  }

  // Job communication methods
  async getJobCommunications(jobId: string): Promise<JobCommunication[]> {
    const communications = Array.from(this.jobCommunications.values())
      .filter(comm => comm.jobId === jobId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return communications;
  }

  async getJobCommunication(id: string): Promise<JobCommunication | undefined> {
    return this.jobCommunications.get(id);
  }

  async createJobCommunication(insertCommunication: InsertJobCommunication): Promise<JobCommunication> {
    const id = randomUUID();
    const communication: JobCommunication = {
      id,
      jobId: insertCommunication.jobId,
      authorId: insertCommunication.authorId,
      message: insertCommunication.message,
      messageType: insertCommunication.messageType || "general",
      priority: insertCommunication.priority || "normal",
      attachments: insertCommunication.attachments || [],
      isRead: false,
      readBy: [],
      replyToId: insertCommunication.replyToId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.jobCommunications.set(id, communication);

    // Send SMS notifications to all employees with phone numbers
    try {
      const employees = await this.getEmployees();
      const job = await this.getJob(communication.jobId);
      const author = await this.getEmployee(communication.authorId);
      
      if (job && author) {
        const employeesWithPhones = employees.filter(emp => 
          emp.phoneNumber && 
          emp.id !== communication.authorId && // Don't notify the sender
          emp.isActive
        );

        if (employeesWithPhones.length > 0) {
          const notifications: SMSNotification[] = employeesWithPhones.map(emp => ({
            phoneNumber: emp.phoneNumber!,
            message: formatJobMessage(job.name, author.name, communication.priority, communication.message)
          }));

          const result = await sendBulkSMS(notifications);
          console.log(`SMS notifications sent: ${result.success} successful, ${result.failed} failed`);
        }
      }
    } catch (error) {
      console.error('Failed to send SMS notifications:', error);
    }

    return communication;
  }

  async updateJobCommunication(id: string, updates: Partial<JobCommunication>): Promise<JobCommunication | undefined> {
    const existing = this.jobCommunications.get(id);
    if (!existing) return undefined;

    const updated = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.jobCommunications.set(id, updated);
    return updated;
  }

  async deleteJobCommunication(id: string): Promise<boolean> {
    return this.jobCommunications.delete(id);
  }

  async markCommunicationAsRead(id: string, employeeId: string): Promise<JobCommunication | undefined> {
    const communication = this.jobCommunications.get(id);
    if (!communication) return undefined;

    const readBy = communication.readBy || [];
    if (!readBy.includes(employeeId)) {
      const updated = {
        ...communication,
        readBy: [...readBy, employeeId],
        updatedAt: new Date()
      };
      this.jobCommunications.set(id, updated);
      return updated;
    }
    return communication;
  }

  // Timesheet export methods
  async getTimesheetExports(): Promise<TimesheetExport[]> {
    // MemStorage doesn't persist data, so return empty array
    return [];
  }

  async createTimesheetExport(export_: InsertTimesheetExport): Promise<TimesheetExport> {
    // MemStorage doesn't persist data, so just return a mock export
    const id = randomUUID();
    return {
      id,
      ...export_,
      exportDate: new Date(),
      createdAt: new Date(),
    };
  }
}

// Create DatabaseStorage class that implements the full IStorage interface
export class DatabaseStorage implements IStorage {
  // User methods for authentication
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async activateUser(userId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isActive: true, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async makeUserAdmin(userId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role: 'admin', isActive: true, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Employee methods - stub implementations for now, will implement as needed
  async getEmployees(): Promise<Employee[]> {
    const result = await db.select().from(employees);
    return result;
  }

  async getEmployee(id: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.id, id));
    return employee;
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const [employee] = await db.insert(employees).values(insertEmployee).returning();
    return employee;
  }

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee | undefined> {
    const [employee] = await db
      .update(employees)
      .set(updates)
      .where(eq(employees.id, id))
      .returning();
    return employee;
  }

  async deleteEmployee(id: string): Promise<Employee | undefined> {
    const [employee] = await db
      .delete(employees)
      .where(eq(employees.id, id))
      .returning();
    return employee;
  }

  // Time entry methods
  async getTimeEntries(employeeId?: string): Promise<TimeEntry[]> {
    if (employeeId) {
      return await db.select().from(timeEntries).where(eq(timeEntries.employeeId, employeeId));
    }
    return await db.select().from(timeEntries);
  }

  async getTimeEntry(id: string): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db.select().from(timeEntries).where(eq(timeEntries.id, id));
    return timeEntry;
  }

  async createTimeEntry(insertTimeEntry: InsertTimeEntry): Promise<TimeEntry> {
    const [timeEntry] = await db.insert(timeEntries).values(insertTimeEntry).returning();
    return timeEntry;
  }

  async updateTimeEntry(id: string, updates: Partial<TimeEntry>): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db
      .update(timeEntries)
      .set(updates)
      .where(eq(timeEntries.id, id))
      .returning();
    return timeEntry;
  }

  async getActiveTimeEntries(): Promise<TimeEntry[]> {
    return await db.select().from(timeEntries).where(sql`clock_out IS NULL`);
  }

  async clockIn(employeeId: string, jobId?: string): Promise<TimeEntry> {
    const insertData: InsertTimeEntry = {
      employeeId,
      jobId: jobId || null,
      clockIn: new Date(),
      description: null,
      lunchDeducted: true,
      noLunchTaken: false
    };
    
    const [timeEntry] = await db.insert(timeEntries).values(insertData).returning();
    return timeEntry;
  }

  async clockOut(employeeId: string): Promise<TimeEntry | undefined> {
    // Find the active time entry for the employee
    const [activeEntry] = await db
      .select()
      .from(timeEntries)
      .where(sql`employee_id = ${employeeId} AND clock_out IS NULL`)
      .limit(1);

    if (!activeEntry) return undefined;

    const clockOutTime = new Date();
    const clockInTime = new Date(activeEntry.clockIn);
    const totalHours = (clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60);
    
    // Calculate working hours (deduct lunch if applicable)
    let workingHours = totalHours;
    if (activeEntry.lunchDeducted && !activeEntry.noLunchTaken && totalHours > 6) {
      workingHours = totalHours - 0.5; // Deduct 30 minutes for lunch
    }

    const [updatedEntry] = await db
      .update(timeEntries)
      .set({
        clockOut: clockOutTime,
        totalHours: totalHours.toFixed(2),
        workingHours: workingHours.toFixed(2)
      })
      .where(eq(timeEntries.id, activeEntry.id))
      .returning();

    return updatedEntry;
  }
  
  async getJobs(): Promise<Job[]> {
    return await db.select().from(jobs);
  }
  async getJob(id: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
    return job;
  }
  async createJob(insertJob: InsertJob): Promise<Job> {
    // Generate a unique job number
    const existingJobs = await db.select().from(jobs);
    const jobNumber = `2024-${String(existingJobs.length + 1).padStart(3, '0')}`;
    
    const [job] = await db
      .insert(jobs)
      .values({
        ...insertJob,
        jobNumber,
      })
      .returning();
    return job;
  }
  async updateJob(id: string, updates: Partial<Job>): Promise<Job | undefined> {
    const [job] = await db
      .update(jobs)
      .set(updates)
      .where(eq(jobs.id, id))
      .returning();
    return job;
  }

  // Extra work methods
  async getExtraWork(jobId: string): Promise<ExtraWork[]> {
    return await db
      .select()
      .from(extraWork)
      .where(eq(extraWork.jobId, jobId));
  }

  async createExtraWork(insertExtraWork: InsertExtraWork): Promise<ExtraWork> {
    const [work] = await db
      .insert(extraWork)
      .values(insertExtraWork)
      .returning();
    return work;
  }

  // Material purchase methods
  async getMaterialPurchases(jobId: string): Promise<MaterialPurchase[]> {
    return await db
      .select()
      .from(materialPurchases)
      .where(eq(materialPurchases.jobId, jobId));
  }

  async createMaterialPurchase(insertPurchase: InsertMaterialPurchase): Promise<MaterialPurchase> {
    const [purchase] = await db
      .insert(materialPurchases)
      .values(insertPurchase)
      .returning();
    return purchase;
  }

  async getShopDrawings(): Promise<JobPlan[]> {
    return await db.select().from(jobPlans).where(
      or(
        eq(jobPlans.planType, "shop_drawing"),
        eq(jobPlans.planType, "cabinet_plan"),
        eq(jobPlans.planType, "millwork_detail"),
        eq(jobPlans.planType, "assembly_drawing")
      )
    ).orderBy(desc(jobPlans.uploadedAt));
  }
  
  async addJobPlan(plan: { jobId: string; planType: string; filePath: string; fileName: string; uploadedBy: string; title?: string }): Promise<JobPlan> {
    const [jobPlan] = await db
      .insert(jobPlans)
      .values({
        jobId: plan.jobId,
        planType: plan.planType,
        filePath: plan.filePath,
        fileName: plan.fileName,
        uploadedBy: plan.uploadedBy,
        title: plan.title || plan.fileName,
      })
      .returning();
    return jobPlan;
  }

  async getCutlists(jobId?: string): Promise<Cutlist[]> {
    if (jobId) {
      return await db.select().from(cutlists).where(eq(cutlists.jobId, jobId));
    }
    return await db.select().from(cutlists);
  }

  async getCutlist(id: string): Promise<Cutlist | undefined> {
    const [cutlist] = await db.select().from(cutlists).where(eq(cutlists.id, id));
    return cutlist;
  }

  async createCutlist(insertCutlist: InsertCutlist): Promise<Cutlist> {
    const [cutlist] = await db
      .insert(cutlists)
      .values(insertCutlist)
      .returning();
    return cutlist;
  }

  async updateCutlist(id: string, updates: Partial<Cutlist>): Promise<Cutlist | undefined> {
    const [cutlist] = await db
      .update(cutlists)
      .set(updates)
      .where(eq(cutlists.id, id))
      .returning();
    return cutlist;
  }

  async deleteCutlist(id: string): Promise<boolean> {
    // First delete all associated cutlist items
    await db.delete(cutlistItems).where(eq(cutlistItems.cutlistId, id));
    
    // Then delete the cutlist
    const result = await db.delete(cutlists).where(eq(cutlists.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getCutlistItems(cutlistId: string): Promise<CutlistItem[]> {
    return await db.select().from(cutlistItems).where(eq(cutlistItems.cutlistId, cutlistId));
  }

  async getCutlistItem(id: string): Promise<CutlistItem | undefined> {
    const [item] = await db.select().from(cutlistItems).where(eq(cutlistItems.id, id));
    return item;
  }

  async createCutlistItem(insertItem: InsertCutlistItem): Promise<CutlistItem> {
    const [item] = await db
      .insert(cutlistItems)
      .values(insertItem)
      .returning();
    return item;
  }

  async updateCutlistItem(id: string, updates: Partial<CutlistItem>): Promise<CutlistItem | undefined> {
    const [item] = await db
      .update(cutlistItems)
      .set(updates)
      .where(eq(cutlistItems.id, id))
      .returning();
    return item;
  }

  async deleteCutlistItem(id: string): Promise<boolean> {
    const result = await db.delete(cutlistItems).where(eq(cutlistItems.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getCutlistItemsByListId(cutlistId: string): Promise<CutlistItem[]> {
    return await db.select().from(cutlistItems).where(eq(cutlistItems.cutlistId, cutlistId));
  }

  // Job photo methods - stub implementations for now
  async getJobPhotos(jobId?: string): Promise<JobPhoto[]> {
    if (jobId) {
      return await db.select().from(jobPhotos).where(eq(jobPhotos.jobId, jobId));
    }
    return await db.select().from(jobPhotos);
  }

  async getJobPhoto(id: string): Promise<JobPhoto | undefined> {
    const [photo] = await db.select().from(jobPhotos).where(eq(jobPhotos.id, id));
    return photo;
  }

  async createJobPhoto(insertPhoto: InsertJobPhoto): Promise<JobPhoto> {
    const [photo] = await db.insert(jobPhotos).values(insertPhoto).returning();
    return photo;
  }

  async updateJobPhoto(id: string, updates: Partial<JobPhoto>): Promise<JobPhoto | undefined> {
    const [photo] = await db
      .update(jobPhotos)
      .set(updates)
      .where(eq(jobPhotos.id, id))
      .returning();
    return photo;
  }

  async deleteJobPhoto(id: string): Promise<boolean> {
    const result = await db.delete(jobPhotos).where(eq(jobPhotos.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Employee schedule methods - stub implementations for now
  async getEmployeeSchedules(employeeId?: string, startDate?: string, endDate?: string): Promise<EmployeeSchedule[]> {
    if (employeeId) {
      return await db.select().from(employeeSchedule).where(eq(employeeSchedule.employeeId, employeeId));
    }
    return await db.select().from(employeeSchedule);
  }

  async getEmployeeSchedule(id: string): Promise<EmployeeSchedule | undefined> {
    const [schedule] = await db.select().from(employeeSchedule).where(eq(employeeSchedule.id, id));
    return schedule;
  }

  async createEmployeeSchedule(insertSchedule: InsertEmployeeSchedule): Promise<EmployeeSchedule> {
    const [schedule] = await db.insert(employeeSchedule).values(insertSchedule).returning();
    return schedule;
  }

  async updateEmployeeSchedule(id: string, updates: Partial<EmployeeSchedule>): Promise<EmployeeSchedule | undefined> {
    const [schedule] = await db
      .update(employeeSchedule)
      .set(updates)
      .where(eq(employeeSchedule.id, id))
      .returning();
    return schedule;
  }

  async deleteEmployeeSchedule(id: string): Promise<boolean> {
    const result = await db.delete(employeeSchedule).where(eq(employeeSchedule.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getJobSchedules(jobId: string): Promise<EmployeeSchedule[]> {
    return await db.select().from(employeeSchedule).where(eq(employeeSchedule.jobId, jobId));
  }

  // Client message methods - stub implementations for now
  async getClientMessages(jobId?: string): Promise<ClientMessage[]> {
    if (jobId) {
      return await db.select().from(clientMessages).where(eq(clientMessages.jobId, jobId));
    }
    return await db.select().from(clientMessages);
  }

  async getClientMessage(id: string): Promise<ClientMessage | undefined> {
    const [message] = await db.select().from(clientMessages).where(eq(clientMessages.id, id));
    return message;
  }

  async createClientMessage(insertMessage: InsertClientMessage): Promise<ClientMessage> {
    const [message] = await db.insert(clientMessages).values(insertMessage).returning();
    return message;
  }

  async updateClientMessage(id: string, updates: Partial<ClientMessage>): Promise<ClientMessage | undefined> {
    const [message] = await db
      .update(clientMessages)
      .set(updates)
      .where(eq(clientMessages.id, id))
      .returning();
    return message;
  }

  async deleteClientMessage(id: string): Promise<boolean> {
    const result = await db.delete(clientMessages).where(eq(clientMessages.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Project status update methods - stub implementations for now
  async getProjectStatusUpdates(jobId?: string): Promise<ProjectStatusUpdate[]> {
    if (jobId) {
      return await db.select().from(projectStatusUpdates).where(eq(projectStatusUpdates.jobId, jobId));
    }
    return await db.select().from(projectStatusUpdates);
  }

  async getProjectStatusUpdate(id: string): Promise<ProjectStatusUpdate | undefined> {
    const [update] = await db.select().from(projectStatusUpdates).where(eq(projectStatusUpdates.id, id));
    return update;
  }

  async createProjectStatusUpdate(insertUpdate: InsertProjectStatusUpdate): Promise<ProjectStatusUpdate> {
    const [update] = await db.insert(projectStatusUpdates).values(insertUpdate).returning();
    return update;
  }

  async updateProjectStatusUpdate(id: string, updates: Partial<ProjectStatusUpdate>): Promise<ProjectStatusUpdate | undefined> {
    const [update] = await db
      .update(projectStatusUpdates)
      .set(updates)
      .where(eq(projectStatusUpdates.id, id))
      .returning();
    return update;
  }

  async deleteProjectStatusUpdate(id: string): Promise<boolean> {
    const result = await db.delete(projectStatusUpdates).where(eq(projectStatusUpdates.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Communication template methods
  async getCommunicationTemplates(category?: string): Promise<CommunicationTemplate[]> {
    if (category) {
      return await db.select().from(communicationTemplates).where(eq(communicationTemplates.category, category));
    }
    return await db.select().from(communicationTemplates);
  }

  async getCommunicationTemplate(id: string): Promise<CommunicationTemplate | undefined> {
    const [template] = await db.select().from(communicationTemplates).where(eq(communicationTemplates.id, id));
    return template;
  }

  async createCommunicationTemplate(insertTemplate: InsertCommunicationTemplate): Promise<CommunicationTemplate> {
    const [template] = await db.insert(communicationTemplates).values(insertTemplate).returning();
    return template;
  }

  async updateCommunicationTemplate(id: string, updates: Partial<CommunicationTemplate>): Promise<CommunicationTemplate | undefined> {
    const [template] = await db
      .update(communicationTemplates)
      .set(updates)
      .where(eq(communicationTemplates.id, id))
      .returning();
    return template;
  }

  async deleteCommunicationTemplate(id: string): Promise<boolean> {
    const result = await db.delete(communicationTemplates).where(eq(communicationTemplates.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Client preferences methods
  async getClientPreferences(jobId: string): Promise<ClientPreferences | undefined> {
    const [preferences] = await db.select().from(clientPreferences).where(eq(clientPreferences.jobId, jobId));
    return preferences;
  }

  async createClientPreferences(insertPreferences: InsertClientPreferences): Promise<ClientPreferences> {
    const [preferences] = await db.insert(clientPreferences).values(insertPreferences).returning();
    return preferences;
  }

  async updateClientPreferences(jobId: string, updates: Partial<ClientPreferences>): Promise<ClientPreferences | undefined> {
    const [preferences] = await db
      .update(clientPreferences)
      .set(updates)
      .where(eq(clientPreferences.jobId, jobId))
      .returning();
    return preferences;
  }

  async deleteClientPreferences(jobId: string): Promise<boolean> {
    const result = await db.delete(clientPreferences).where(eq(clientPreferences.jobId, jobId));
    return (result.rowCount || 0) > 0;
  }

  // Job communication methods
  async getJobCommunications(jobId: string): Promise<JobCommunication[]> {
    return await db.select().from(jobCommunications).where(eq(jobCommunications.jobId, jobId));
  }

  async getJobCommunication(id: string): Promise<JobCommunication | undefined> {
    const [communication] = await db.select().from(jobCommunications).where(eq(jobCommunications.id, id));
    return communication;
  }

  async createJobCommunication(insertCommunication: InsertJobCommunication): Promise<JobCommunication> {
    const [communication] = await db.insert(jobCommunications).values(insertCommunication).returning();
    return communication;
  }

  async updateJobCommunication(id: string, updates: Partial<JobCommunication>): Promise<JobCommunication | undefined> {
    const [communication] = await db
      .update(jobCommunications)
      .set(updates)
      .where(eq(jobCommunications.id, id))
      .returning();
    return communication;
  }

  async deleteJobCommunication(id: string): Promise<boolean> {
    const result = await db.delete(jobCommunications).where(eq(jobCommunications.id, id));
    return (result.rowCount || 0) > 0;
  }

  async markCommunicationAsRead(id: string, employeeId: string): Promise<JobCommunication | undefined> {
    // This would require updating the readBy array field - for now return undefined
    const communication = await this.getJobCommunication(id);
    return communication;
  }

  // Job schedule methods - DatabaseStorage implementations
  async getJobSchedule(jobId: string): Promise<JobSchedule[]> {
    return await db.select().from(jobSchedule)
      .where(eq(jobSchedule.jobId, jobId))
      .orderBy(jobSchedule.scheduledDate);
  }
  
  async createJobScheduleEvent(event: InsertJobSchedule): Promise<JobSchedule> {
    const [scheduleEvent] = await db
      .insert(jobSchedule)
      .values(event)
      .returning();
    return scheduleEvent;
  }
  
  async updateJobScheduleEvent(id: string, event: Partial<JobSchedule>): Promise<JobSchedule | undefined> {
    const [scheduleEvent] = await db
      .update(jobSchedule)
      .set(event)
      .where(eq(jobSchedule.id, id))
      .returning();
    return scheduleEvent;
  }
  
  async deleteJobScheduleEvent(id: string): Promise<boolean> {
    const result = await db
      .delete(jobSchedule)
      .where(eq(jobSchedule.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Workflow recommendation engine methods - DatabaseStorage implementations
  async getWorkflowPatterns(userId: string): Promise<WorkflowPattern[]> {
    return await db.select().from(workflowPatterns)
      .where(eq(workflowPatterns.userId, userId))
      .orderBy(workflowPatterns.lastObserved);
  }

  async createWorkflowPattern(pattern: InsertWorkflowPattern): Promise<WorkflowPattern> {
    const [workflowPattern] = await db
      .insert(workflowPatterns)
      .values(pattern)
      .returning();
    return workflowPattern;
  }

  async updateWorkflowPattern(id: string, pattern: Partial<WorkflowPattern>): Promise<WorkflowPattern | undefined> {
    const [workflowPattern] = await db
      .update(workflowPatterns)
      .set({ ...pattern, updatedAt: new Date() })
      .where(eq(workflowPatterns.id, id))
      .returning();
    return workflowPattern;
  }

  async deleteWorkflowPattern(id: string): Promise<boolean> {
    const result = await db
      .delete(workflowPatterns)
      .where(eq(workflowPatterns.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getWorkflowRecommendations(userId: string, status?: string): Promise<WorkflowRecommendation[]> {
    let query = db.select().from(workflowRecommendations)
      .where(eq(workflowRecommendations.userId, userId));
    
    if (status) {
      query = query.where(eq(workflowRecommendations.status, status));
    }
    
    return await query.orderBy(workflowRecommendations.createdAt);
  }

  async createWorkflowRecommendation(recommendation: InsertWorkflowRecommendation): Promise<WorkflowRecommendation> {
    const [workflowRecommendation] = await db
      .insert(workflowRecommendations)
      .values(recommendation)
      .returning();
    return workflowRecommendation;
  }

  async updateWorkflowRecommendation(id: string, recommendation: Partial<WorkflowRecommendation>): Promise<WorkflowRecommendation | undefined> {
    const [workflowRecommendation] = await db
      .update(workflowRecommendations)
      .set({ ...recommendation, updatedAt: new Date() })
      .where(eq(workflowRecommendations.id, id))
      .returning();
    return workflowRecommendation;
  }

  async deleteWorkflowRecommendation(id: string): Promise<boolean> {
    const result = await db
      .delete(workflowRecommendations)
      .where(eq(workflowRecommendations.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getWorkflowMetrics(userId: string, jobId?: string): Promise<WorkflowMetric[]> {
    let query = db.select().from(workflowMetrics)
      .where(eq(workflowMetrics.userId, userId));
    
    if (jobId) {
      query = query.where(eq(workflowMetrics.jobId, jobId));
    }
    
    return await query.orderBy(workflowMetrics.recordedAt);
  }

  async createWorkflowMetric(metric: InsertWorkflowMetric): Promise<WorkflowMetric> {
    const [workflowMetric] = await db
      .insert(workflowMetrics)
      .values(metric)
      .returning();
    return workflowMetric;
  }

  async getWorkflowOptimizations(userId: string): Promise<WorkflowOptimization[]> {
    return await db.select().from(workflowOptimizations)
      .where(eq(workflowOptimizations.userId, userId))
      .orderBy(workflowOptimizations.createdAt);
  }

  async createWorkflowOptimization(optimization: InsertWorkflowOptimization): Promise<WorkflowOptimization> {
    const [workflowOptimization] = await db
      .insert(workflowOptimizations)
      .values(optimization)
      .returning();
    return workflowOptimization;
  }

  async updateWorkflowOptimization(id: string, optimization: Partial<WorkflowOptimization>): Promise<WorkflowOptimization | undefined> {
    const [workflowOptimization] = await db
      .update(workflowOptimizations)
      .set({ ...optimization, updatedAt: new Date() })
      .where(eq(workflowOptimizations.id, id))
      .returning();
    return workflowOptimization;
  }

  async activateWorkflowOptimization(id: string): Promise<WorkflowOptimization | undefined> {
    const [workflowOptimization] = await db
      .update(workflowOptimizations)
      .set({ isActive: true, activatedAt: new Date(), updatedAt: new Date() })
      .where(eq(workflowOptimizations.id, id))
      .returning();
    return workflowOptimization;
  }

  async deactivateWorkflowOptimization(id: string): Promise<WorkflowOptimization | undefined> {
    const [workflowOptimization] = await db
      .update(workflowOptimizations)
      .set({ isActive: false, deactivatedAt: new Date(), updatedAt: new Date() })
      .where(eq(workflowOptimizations.id, id))
      .returning();
    return workflowOptimization;
  }

  // Gamification milestone rewards system implementations
  async getMilestones(isActive?: boolean): Promise<Milestone[]> {
    let query = db.select().from(milestones);
    if (isActive !== undefined) {
      query = query.where(eq(milestones.isActive, isActive));
    }
    return await query;
  }

  async getMilestone(id: string): Promise<Milestone | undefined> {
    const [milestone] = await db.select().from(milestones).where(eq(milestones.id, id));
    return milestone;
  }

  async createMilestone(milestone: InsertMilestone): Promise<Milestone> {
    const [created] = await db.insert(milestones).values(milestone).returning();
    return created;
  }

  async updateMilestone(id: string, milestone: Partial<Milestone>): Promise<Milestone | undefined> {
    const [updated] = await db
      .update(milestones)
      .set(milestone)
      .where(eq(milestones.id, id))
      .returning();
    return updated;
  }

  async deleteMilestone(id: string): Promise<boolean> {
    const result = await db.delete(milestones).where(eq(milestones.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getEmployeeAchievements(employeeId: string, jobId?: string): Promise<EmployeeAchievement[]> {
    let query = db.select().from(employeeAchievements).where(eq(employeeAchievements.employeeId, employeeId));
    if (jobId) {
      query = query.where(eq(employeeAchievements.jobId, jobId));
    }
    return await query;
  }

  async createEmployeeAchievement(achievement: InsertEmployeeAchievement): Promise<EmployeeAchievement> {
    const [created] = await db.insert(employeeAchievements).values(achievement).returning();
    return created;
  }

  async getAchievementsByMilestone(milestoneId: string): Promise<EmployeeAchievement[]> {
    return await db.select().from(employeeAchievements).where(eq(employeeAchievements.milestoneId, milestoneId));
  }

  async getEmployeeStats(employeeId: string): Promise<EmployeeStats | undefined> {
    const [stats] = await db.select().from(employeeStats).where(eq(employeeStats.employeeId, employeeId));
    return stats;
  }

  async createEmployeeStats(stats: InsertEmployeeStats): Promise<EmployeeStats> {
    const [created] = await db.insert(employeeStats).values(stats).returning();
    return created;
  }

  async updateEmployeeStats(employeeId: string, stats: Partial<EmployeeStats>): Promise<EmployeeStats | undefined> {
    const [updated] = await db
      .update(employeeStats)
      .set({ ...stats, updatedAt: new Date() })
      .where(eq(employeeStats.employeeId, employeeId))
      .returning();
    return updated;
  }

  async incrementEmployeePoints(employeeId: string, points: number): Promise<EmployeeStats | undefined> {
    // First ensure employee stats exist
    let stats = await this.getEmployeeStats(employeeId);
    if (!stats) {
      stats = await this.createEmployeeStats({ employeeId, totalPoints: 0 });
    }

    const [updated] = await db
      .update(employeeStats)
      .set({ 
        totalPoints: stats.totalPoints + points,
        updatedAt: new Date() 
      })
      .where(eq(employeeStats.employeeId, employeeId))
      .returning();
    return updated;
  }

  async getRewards(isAvailable?: boolean): Promise<Reward[]> {
    let query = db.select().from(rewards);
    if (isAvailable !== undefined) {
      query = query.where(eq(rewards.isAvailable, isAvailable));
    }
    return await query;
  }

  async getReward(id: string): Promise<Reward | undefined> {
    const [reward] = await db.select().from(rewards).where(eq(rewards.id, id));
    return reward;
  }

  async createReward(reward: InsertReward): Promise<Reward> {
    const [created] = await db.insert(rewards).values(reward).returning();
    return created;
  }

  async updateReward(id: string, reward: Partial<Reward>): Promise<Reward | undefined> {
    const [updated] = await db
      .update(rewards)
      .set(reward)
      .where(eq(rewards.id, id))
      .returning();
    return updated;
  }

  async deleteReward(id: string): Promise<boolean> {
    const result = await db.delete(rewards).where(eq(rewards.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getRewardRedemptions(employeeId?: string, status?: string): Promise<RewardRedemption[]> {
    let query = db.select().from(rewardRedemptions);
    if (employeeId) {
      query = query.where(eq(rewardRedemptions.employeeId, employeeId));
    }
    if (status) {
      query = query.where(eq(rewardRedemptions.status, status));
    }
    return await query;
  }

  async createRewardRedemption(redemption: InsertRewardRedemption): Promise<RewardRedemption> {
    const [created] = await db.insert(rewardRedemptions).values(redemption).returning();
    return created;
  }

  async updateRewardRedemption(id: string, redemption: Partial<RewardRedemption>): Promise<RewardRedemption | undefined> {
    const [updated] = await db
      .update(rewardRedemptions)
      .set(redemption)
      .where(eq(rewardRedemptions.id, id))
      .returning();
    return updated;
  }

  async approveRewardRedemption(id: string, approvedBy: string): Promise<RewardRedemption | undefined> {
    const [updated] = await db
      .update(rewardRedemptions)
      .set({ 
        status: 'approved',
        approvedBy,
        fulfilledAt: new Date()
      })
      .where(eq(rewardRedemptions.id, id))
      .returning();
    return updated;
  }

  async getLeaderboard(period: string, category: string): Promise<Leaderboard[]> {
    return await db
      .select()
      .from(leaderboards)
      .where(eq(leaderboards.period, period))
      .where(eq(leaderboards.category, category))
      .orderBy(leaderboards.rank);
  }

  async updateLeaderboard(data: InsertLeaderboard[]): Promise<boolean> {
    try {
      await db.insert(leaderboards).values(data);
      return true;
    } catch (error) {
      console.error('Error updating leaderboard:', error);
      return false;
    }
  }

  async calculateLeaderboardRankings(period: string, category: string): Promise<Leaderboard[]> {
    // This method would calculate rankings based on the category
    // For now, return empty array - will implement calculation logic later
    return [];
  }

  // Job contact methods
  async getJobContacts(jobId: string): Promise<JobContact[]> {
    return await db
      .select()
      .from(jobContacts)
      .where(eq(jobContacts.jobId, jobId));
  }

  async createJobContact(insertContact: InsertJobContact): Promise<JobContact> {
    const [contact] = await db
      .insert(jobContacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  async updateJobContact(id: string, updates: Partial<JobContact>): Promise<JobContact | undefined> {
    const [contact] = await db
      .update(jobContacts)
      .set(updates)
      .where(eq(jobContacts.id, id))
      .returning();
    return contact;
  }

  // Job plan methods
  async getJobPlans(jobId: string): Promise<JobPlan[]> {
    return await db
      .select()
      .from(jobPlans)
      .where(eq(jobPlans.jobId, jobId));
  }

  async getAllJobPlans(): Promise<JobPlan[]> {
    return await db
      .select()
      .from(jobPlans)
      .orderBy(desc(jobPlans.createdAt));
  }

  async deleteJobPlan(id: string): Promise<boolean> {
    const result = await db
      .delete(jobPlans)
      .where(eq(jobPlans.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Job task methods
  async getJobTasks(jobId: string): Promise<JobTask[]> {
    return await db
      .select()
      .from(jobTasks)
      .where(eq(jobTasks.jobId, jobId));
  }

  async createJobTask(task: InsertJobTask): Promise<JobTask> {
    const [newTask] = await db
      .insert(jobTasks)
      .values(task)
      .returning();
    return newTask;
  }

  async updateJobTask(id: string, task: Partial<JobTask>): Promise<JobTask | undefined> {
    const [updatedTask] = await db
      .update(jobTasks)
      .set(task)
      .where(eq(jobTasks.id, id))
      .returning();
    return updatedTask;
  }

  // Update extra work method
  async updateExtraWork(id: string, updates: Partial<InsertExtraWork>): Promise<ExtraWork | undefined> {
    const [updated] = await db
      .update(extraWork)
      .set(updates)
      .where(eq(extraWork.id, id))
      .returning();
    return updated;
  }

  async updateMaterialPurchase(id: string, updates: Partial<InsertMaterialPurchase>): Promise<MaterialPurchase | undefined> {
    const [updated] = await db
      .update(materialPurchases)
      .set(updates)
      .where(eq(materialPurchases.id, id))
      .returning();
    return updated;
  }

  // Notification methods
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db
      .insert(notifications)
      .values(notification)
      .returning();
    return newNotification;
  }

  async getEmployeeNotifications(employeeId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.employeeId, employeeId))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationRead(id: string): Promise<void> {
    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, id));
  }

  // Emoji reaction methods
  async addEmojiReaction(communicationId: string, emoji: string, userId: string): Promise<JobCommunication | undefined> {
    try {
      // Get the current communication
      const [communication] = await db
        .select()
        .from(jobCommunications)
        .where(eq(jobCommunications.id, communicationId));

      if (!communication) return undefined;

      // Parse current reactions or initialize empty object
      const reactions = communication.reactions as Record<string, string[]> || {};
      
      // Add the user to the emoji reaction array
      if (!reactions[emoji]) {
        reactions[emoji] = [];
      }
      
      // Add user if not already present
      if (!reactions[emoji].includes(userId)) {
        reactions[emoji].push(userId);
      }

      // Update the communication with new reactions
      const [updated] = await db
        .update(jobCommunications)
        .set({ 
          reactions: reactions,
          updatedAt: new Date()
        })
        .where(eq(jobCommunications.id, communicationId))
        .returning();

      return updated;
    } catch (error) {
      console.error('Error adding emoji reaction:', error);
      return undefined;
    }
  }

  async removeEmojiReaction(communicationId: string, emoji: string, userId: string): Promise<JobCommunication | undefined> {
    try {
      // Get the current communication
      const [communication] = await db
        .select()
        .from(jobCommunications)
        .where(eq(jobCommunications.id, communicationId));

      if (!communication) return undefined;

      // Parse current reactions
      const reactions = communication.reactions as Record<string, string[]> || {};
      
      // Remove the user from the emoji reaction array
      if (reactions[emoji]) {
        reactions[emoji] = reactions[emoji].filter(id => id !== userId);
        
        // Remove the emoji entirely if no users are reacting with it
        if (reactions[emoji].length === 0) {
          delete reactions[emoji];
        }
      }

      // Update the communication with new reactions
      const [updated] = await db
        .update(jobCommunications)
        .set({ 
          reactions: reactions,
          updatedAt: new Date()
        })
        .where(eq(jobCommunications.id, communicationId))
        .returning();

      return updated;
    } catch (error) {
      console.error('Error removing emoji reaction:', error);
      return undefined;
    }
  }

  // Shop material methods
  async getShopMaterials(): Promise<ShopMaterial[]> {
    return await db.select().from(shopMaterials);
  }

  async createShopMaterial(material: InsertShopMaterial): Promise<ShopMaterial> {
    const [created] = await db.insert(shopMaterials).values(material).returning();
    return created;
  }

  async updateShopMaterial(id: string, material: Partial<ShopMaterial>): Promise<ShopMaterial | undefined> {
    const [updated] = await db
      .update(shopMaterials)
      .set(material)
      .where(eq(shopMaterials.id, id))
      .returning();
    return updated;
  }

  // Material request methods
  async getMaterialRequests(): Promise<MaterialRequest[]> {
    return await db.select().from(materialRequests);
  }

  async createMaterialRequest(request: InsertMaterialRequest): Promise<MaterialRequest> {
    const [created] = await db.insert(materialRequests).values(request).returning();
    return created;
  }

  async updateMaterialRequest(id: string, request: Partial<MaterialRequest>): Promise<MaterialRequest | undefined> {
    const [updated] = await db
      .update(materialRequests)
      .set(request)
      .where(eq(materialRequests.id, id))
      .returning();
    return updated;
  }

  // Shop schedule methods
  async getShopSchedule(): Promise<ShopSchedule[]> {
    return await db.select().from(shopSchedule);
  }

  async createShopScheduleItem(item: InsertShopSchedule): Promise<ShopSchedule> {
    const [created] = await db.insert(shopSchedule).values(item).returning();
    return created;
  }

  async getShopScheduleItem(id: string): Promise<ShopSchedule | null> {
    const [item] = await db
      .select()
      .from(shopSchedule)
      .where(eq(shopSchedule.id, id));
    return item || null;
  }

  async updateShopScheduleItem(id: string, item: Partial<ShopSchedule>): Promise<ShopSchedule | undefined> {
    const [updated] = await db
      .update(shopSchedule)
      .set(item)
      .where(eq(shopSchedule.id, id))
      .returning();
    return updated;
  }

  async deleteShopScheduleItem(id: string): Promise<boolean> {
    const result = await db
      .delete(shopSchedule)
      .where(eq(shopSchedule.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Timesheet export methods
  async getTimesheetExports(): Promise<TimesheetExport[]> {
    return await db
      .select()
      .from(timesheetExports)
      .orderBy(desc(timesheetExports.createdAt));
  }

  async createTimesheetExport(export_: InsertTimesheetExport): Promise<TimesheetExport> {
    const [created] = await db.insert(timesheetExports).values(export_).returning();
    return created;
  }

}

export const storage = new DatabaseStorage();
