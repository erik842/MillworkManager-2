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
  type InsertEmployeeSchedule
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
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

  // Cutlist methods
  getCutlists(jobId?: string): Promise<Cutlist[]>;
  getCutlist(id: string): Promise<Cutlist | undefined>;
  createCutlist(cutlist: InsertCutlist): Promise<Cutlist>;
  updateCutlist(id: string, cutlist: Partial<Cutlist>): Promise<Cutlist | undefined>;

  // Cutlist item methods
  getCutlistItems(cutlistId: string): Promise<CutlistItem[]>;
  createCutlistItem(item: InsertCutlistItem): Promise<CutlistItem>;
  updateCutlistItem(id: string, item: Partial<CutlistItem>): Promise<CutlistItem | undefined>;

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
}

export class MemStorage implements IStorage {
  private employees: Map<string, Employee>;
  private timeEntries: Map<string, TimeEntry>;
  private jobs: Map<string, Job>;
  private cutlists: Map<string, Cutlist>;
  private cutlistItems: Map<string, CutlistItem>;
  private jobPhotos: Map<string, JobPhoto>;
  private employeeSchedules: Map<string, EmployeeSchedule>;
  private jobCounter: number;

  constructor() {
    this.employees = new Map();
    this.timeEntries = new Map();
    this.jobs = new Map();
    this.cutlists = new Map();
    this.cutlistItems = new Map();
    this.jobPhotos = new Map();
    this.employeeSchedules = new Map();
    this.jobCounter = 1;

    // Initialize with some default employees
    this.seedData();
  }

  private async seedData() {
    const defaultEmployees = [
      { name: "Mike Johnson", username: "mjohnson", isActive: true, hourlyRate: "25.00" },
      { name: "Sarah Williams", username: "swilliams", isActive: true, hourlyRate: "28.00" },
      { name: "David Brown", username: "dbrown", isActive: true, hourlyRate: "30.00" },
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
}

export const storage = new MemStorage();
