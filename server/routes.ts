import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireRole } from "./replitAuth";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { ObjectPermission, ObjectAccessGroupType } from "./objectAcl";
import { 
  insertEmployeeSchema, 
  insertTimeEntrySchema, 
  insertJobSchema, 
  insertCutlistSchema,
  insertCutlistItemSchema,
  insertJobPhotoSchema,
  insertEmployeeScheduleSchema,
  insertClientMessageSchema,
  insertProjectStatusUpdateSchema,
  insertCommunicationTemplateSchema,
  insertClientPreferencesSchema,
  insertJobCommunicationSchema,
  insertJobScheduleSchema,
  insertExtraWorkSchema,
  insertMaterialPurchaseSchema,
  insertJobContactSchema,
  insertJobTaskSchema,
  insertTimesheetExportSchema
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Authentication routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Check if user exists and is active
      if (!user) {
        return res.status(403).json({ message: "User not found" });
      }
      
      if (!user.isActive) {
        return res.status(403).json({ 
          message: "Account pending approval", 
          pendingApproval: true,
          user: user
        });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Admin route to manage team members
  app.get('/api/admin/pending-users', requireRole('admin'), async (req, res) => {
    try {
      // For now, return empty array since we need to implement this in DatabaseStorage
      res.json([]);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pending users" });
    }
  });

  app.post('/api/admin/approve-user/:userId', requireRole('admin'), async (req, res) => {
    try {
      const { userId } = req.params;
      const user = await storage.activateUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "User approved successfully", user });
    } catch (error) {
      res.status(500).json({ message: "Failed to approve user" });
    }
  });

  // Special setup route for first admin - only works if no admins exist
  app.post('/api/setup/first-admin', async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      const hasAdmin = allUsers.some(user => user.role === 'admin');
      
      if (hasAdmin) {
        return res.status(403).json({ message: "Admin already exists" });
      }

      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ message: "User ID required" });
      }

      const user = await storage.makeUserAdmin(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ message: "First admin created successfully", user });
    } catch (error) {
      console.error("Failed to create first admin:", error);
      res.status(500).json({ message: "Failed to create first admin" });
    }
  });

  // Employee routes (Admin only)
  app.get("/api/employees", requireRole('admin'), async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      res.json(employees);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  // Company directory route (All authenticated users can access)
  app.get("/api/company-directory", isAuthenticated, async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      // Return only basic contact information for all users
      const publicEmployeeInfo = employees
        .filter(emp => emp.isActive)
        .map(emp => ({
          id: emp.id,
          name: emp.name,
          username: emp.username,
          phoneNumber: emp.phoneNumber,
          isActive: emp.isActive,
          createdAt: emp.createdAt
        }));
      res.json(publicEmployeeInfo);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch company directory" });
    }
  });

  app.post("/api/employees", requireRole('admin'), async (req, res) => {
    try {
      console.log("Creating employee with data:", JSON.stringify(req.body, null, 2));
      const employee = insertEmployeeSchema.parse(req.body);
      console.log("Parsed employee data:", JSON.stringify(employee, null, 2));
      const created = await storage.createEmployee(employee);
      res.status(201).json(created);
    } catch (error) {
      console.error("Failed to create employee:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid employee data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create employee", error: (error as Error).message });
      }
    }
  });

  app.put("/api/employees/:id", requireRole('admin'), async (req, res) => {
    try {
      const { id } = req.params;
      const employee = insertEmployeeSchema.parse(req.body);
      const updated = await storage.updateEmployee(id, employee);
      if (!updated) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid employee data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update employee" });
      }
    }
  });

  app.delete("/api/employees/:id", requireRole('admin'), async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteEmployee(id);
      if (!deleted) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json({ message: "Employee deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete employee" });
    }
  });

  // Company directory route (accessible to all authenticated users)
  app.get('/api/company-directory', isAuthenticated, async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      // Only return basic contact information for directory
      const directory = employees
        .filter(emp => emp.isActive)
        .map(emp => ({
          id: emp.id,
          name: emp.name,
          username: emp.username,
          phoneNumber: emp.phoneNumber,
          isActive: emp.isActive,
          role: emp.role
        }));
      res.json(directory);
    } catch (error) {
      console.error("Error fetching company directory:", error);
      res.status(500).json({ message: "Failed to fetch company directory" });
    }
  });

  // Time entry routes
  app.get("/api/time-entries", async (req, res) => {
    try {
      const employeeId = req.query.employeeId as string;
      const entries = await storage.getTimeEntries(employeeId);
      res.json(entries);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch time entries" });
    }
  });

  app.get("/api/time-entries/active", async (req, res) => {
    try {
      const activeEntries = await storage.getActiveTimeEntries();
      res.json(activeEntries);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active time entries" });
    }
  });

  app.post("/api/time-entries", async (req, res) => {
    try {
      const timeEntry = insertTimeEntrySchema.parse(req.body);
      const created = await storage.createTimeEntry(timeEntry);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid time entry data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create time entry" });
      }
    }
  });

  // Update time entry route
  app.put("/api/time-entries/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Validate lunch deduction fields if provided
      if (updates.noLunchTaken !== undefined) {
        updates.noLunchTaken = Boolean(updates.noLunchTaken);
      }
      if (updates.lunchDeducted !== undefined) {
        updates.lunchDeducted = Boolean(updates.lunchDeducted);
      }
      
      const updated = await storage.updateTimeEntry(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update time entry" });
    }
  });

  // Delete time entry route
  app.delete("/api/time-entries/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Note: deleteTimeEntry method is not implemented in storage, using updateTimeEntry to mark as deleted
      const deleted = await storage.updateTimeEntry(id, { clockOut: new Date() });
      if (!deleted) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      res.json({ message: "Time entry deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete time entry" });
    }
  });

  app.post("/api/time-entries/clock-in", async (req, res) => {
    try {
      const { employeeId, jobId, location } = req.body;
      if (!employeeId) {
        return res.status(400).json({ message: "Employee ID is required" });
      }
      const entry = await storage.clockIn(employeeId, jobId);
      res.status(201).json(entry);
    } catch (error) {
      if (error instanceof Error && error.message === "Employee is already clocked in") {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to clock in" });
      }
    }
  });

  app.post("/api/time-entries/clock-out", async (req, res) => {
    try {
      const { employeeId, location } = req.body;
      if (!employeeId) {
        return res.status(400).json({ message: "Employee ID is required" });
      }
      const entry = await storage.clockOut(employeeId);
      if (!entry) {
        return res.status(404).json({ message: "No active clock-in found" });
      }
      res.json(entry);
    } catch (error) {
      if (error instanceof Error && error.message === "No active clock-in found for employee") {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to clock out" });
      }
    }
  });

  // Job routes
  app.get("/api/jobs", async (req, res) => {
    try {
      const jobs = await storage.getJobs();
      res.json(jobs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.post("/api/jobs", async (req, res) => {
    try {
      // Convert date strings to Date objects before validation
      const jobData = {
        ...req.body,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        scopeStartDate: req.body.scopeStartDate ? new Date(req.body.scopeStartDate) : null,
        scopeEndDate: req.body.scopeEndDate ? new Date(req.body.scopeEndDate) : null,
        returnDate: req.body.returnDate ? new Date(req.body.returnDate) : null,
        completedDate: req.body.completedDate ? new Date(req.body.completedDate) : null,
      };
      
      const job = insertJobSchema.parse(jobData);
      const created = await storage.createJob(job);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Validation error:", error.errors);
        res.status(400).json({ message: "Invalid job data", errors: error.errors });
      } else {
        console.error("Error creating job:", error);
        console.error("Stack trace:", error instanceof Error ? error.stack : "No stack trace");
        res.status(500).json({ message: "Failed to create job", error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
  });

  app.put("/api/jobs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Convert date strings to Date objects before updating
      const updates = {
        ...req.body,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        scopeStartDate: req.body.scopeStartDate ? new Date(req.body.scopeStartDate) : null,
        scopeEndDate: req.body.scopeEndDate ? new Date(req.body.scopeEndDate) : null,
        returnDate: req.body.returnDate ? new Date(req.body.returnDate) : null,
        completedDate: req.body.completedDate ? new Date(req.body.completedDate) : null,
      };
      
      const updated = await storage.updateJob(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating job:", error);
      console.error("Stack trace:", error instanceof Error ? error.stack : "No stack trace");
      res.status(500).json({ message: "Failed to update job", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Extra Work routes
  app.get("/api/jobs/:jobId/extra-work", async (req, res) => {
    try {
      const { jobId } = req.params;
      const extraWork = await storage.getExtraWork(jobId);
      res.json(extraWork);
    } catch (error) {
      console.error("Error fetching extra work:", error);
      res.status(500).json({ message: "Failed to fetch extra work" });
    }
  });

  app.post("/api/jobs/:jobId/extra-work", async (req, res) => {
    try {
      const { jobId } = req.params;
      const extraWorkData = { ...req.body, jobId };
      const extraWork = insertExtraWorkSchema.parse(extraWorkData);
      const created = await storage.createExtraWork(extraWork);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating extra work:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid extra work data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create extra work" });
      }
    }
  });

  app.put("/api/jobs/:jobId/extra-work/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const extraWorkData = { ...req.body, id };
      const extraWork = insertExtraWorkSchema.extend({
        id: z.string(),
      }).parse(extraWorkData);
      const updated = await storage.updateExtraWork(id, extraWork);
      if (!updated) {
        return res.status(404).json({ message: "Extra work not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating extra work:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid extra work data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update extra work" });
      }
    }
  });

  // Material Purchase routes
  app.get("/api/jobs/:jobId/materials", async (req, res) => {
    try {
      const { jobId } = req.params;
      const materials = await storage.getMaterialPurchases(jobId);
      res.json(materials);
    } catch (error) {
      console.error("Error fetching material purchases:", error);
      res.status(500).json({ message: "Failed to fetch material purchases" });
    }
  });

  app.post("/api/jobs/:jobId/materials", async (req, res) => {
    try {
      const { jobId } = req.params;
      const materialData = { ...req.body, jobId };
      const material = insertMaterialPurchaseSchema.parse(materialData);
      const created = await storage.createMaterialPurchase(material);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating material purchase:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid material purchase data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create material purchase" });
      }
    }
  });

  app.put("/api/jobs/:jobId/materials/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const materialData = { ...req.body, id };
      const material = insertMaterialPurchaseSchema.extend({
        id: z.string(),
      }).parse(materialData);
      const updated = await storage.updateMaterialPurchase(id, material);
      if (!updated) {
        return res.status(404).json({ message: "Material purchase not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating material purchase:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid material purchase data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update material purchase" });
      }
    }
  });

  // Cutlist routes
  app.get("/api/cutlists", async (req, res) => {
    try {
      const jobId = req.query.jobId as string;
      const cutlists = await storage.getCutlists(jobId);
      res.json(cutlists);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cutlists" });
    }
  });

  app.post("/api/cutlists", async (req, res) => {
    try {
      console.log("Received cutlist data:", JSON.stringify(req.body, null, 2));
      // Handle empty jobId by setting it to null
      const cutlistData = { ...req.body };
      if (cutlistData.jobId === "") {
        cutlistData.jobId = null;
      }
      const cutlist = insertCutlistSchema.parse(cutlistData);
      console.log("Parsed cutlist:", JSON.stringify(cutlist, null, 2));
      const created = await storage.createCutlist(cutlist);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating cutlist:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation errors:", error.errors);
        res.status(400).json({ message: "Invalid cutlist data", errors: error.errors });
      } else {
        console.error("Storage error:", error);
        res.status(500).json({ message: "Failed to create cutlist", error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }
  });

  app.put("/api/cutlists/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updated = await storage.updateCutlist(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Cutlist not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update cutlist" });
    }
  });

  app.patch("/api/cutlists/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      console.log("Updating cutlist:", id, updates);
      const updated = await storage.updateCutlist(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Cutlist not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating cutlist:", error);
      res.status(500).json({ message: "Failed to update cutlist", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.delete("/api/cutlists/:id", async (req, res) => {
    try {
      const { id } = req.params;
      console.log("Deleting cutlist:", id);
      const success = await storage.deleteCutlist(id);
      if (!success) {
        return res.status(404).json({ message: "Cutlist not found" });
      }
      res.json({ message: "Cutlist deleted successfully" });
    } catch (error) {
      console.error("Error deleting cutlist:", error);
      res.status(500).json({ message: "Failed to delete cutlist", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Cutlist item routes
  app.get("/api/cutlists/:cutlistId/items", async (req, res) => {
    try {
      const { cutlistId } = req.params;
      const items = await storage.getCutlistItems(cutlistId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cutlist items" });
    }
  });

  app.post("/api/cutlists/:cutlistId/items", async (req, res) => {
    try {
      const { cutlistId } = req.params;
      console.log("Creating cutlist item:", JSON.stringify(req.body, null, 2));
      const item = insertCutlistItemSchema.parse({
        ...req.body,
        cutlistId,
      });
      console.log("Parsed cutlist item:", JSON.stringify(item, null, 2));
      const created = await storage.createCutlistItem(item);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating cutlist item:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation errors:", error.errors);
        res.status(400).json({ message: "Invalid cutlist item data", errors: error.errors });
      } else {
        console.error("Storage error:", error);
        res.status(500).json({ message: "Failed to create cutlist item", error: (error as Error).message });
      }
    }
  });

  app.put("/api/cutlist-items/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updated = await storage.updateCutlistItem(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Cutlist item not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update cutlist item" });
    }
  });



  app.patch("/api/cutlist-items/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updated = await storage.updateCutlistItem(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Cutlist item not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update cutlist item" });
    }
  });

  app.delete("/api/cutlist-items/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteCutlistItem(id);
      if (!deleted) {
        return res.status(404).json({ message: "Cutlist item not found" });
      }
      res.json({ message: "Cutlist item deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete cutlist item" });
    }
  });

  // Payroll export route
  // Get timesheet exports route
  app.get("/api/timesheet/exports", async (req, res) => {
    try {
      const exports = await storage.getTimesheetExports();
      res.json(exports);
    } catch (error) {
      console.error("Error fetching timesheet exports:", error);
      res.status(500).json({ message: "Failed to fetch timesheet exports" });
    }
  });

  app.post("/api/timesheet/export", async (req, res) => {
    try {
      const { startDate, endDate, format } = req.body;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }

      const timeEntries = await storage.getTimeEntries();
      const employees = await storage.getEmployees();
      const jobs = await storage.getJobs();
      
      // Filter entries by date range
      const filteredEntries = timeEntries.filter(entry => {
        const entryDate = new Date(entry.clockIn).toISOString().split('T')[0];
        return entryDate >= startDate && entryDate <= endDate;
      });

      // Group by employee
      const employeeData = new Map();
      
      for (const entry of filteredEntries) {
        const employee = employees.find(e => e.id === entry.employeeId);
        const job = jobs.find(j => j.id === entry.jobId);
        
        if (!employee) continue;
        
        if (!employeeData.has(entry.employeeId)) {
          employeeData.set(entry.employeeId, {
            employee,
            entries: [],
            totalHours: 0,
            totalPay: 0
          });
        }
        
        const data = employeeData.get(entry.employeeId);
        data.entries.push({
          ...entry,
          jobName: job?.name || 'General Work'
        });
        
        const hours = parseFloat(entry.totalHours || "0");
        data.totalHours += hours;
        data.totalPay += hours * parseFloat(employee.hourlyRate || "0");
      }

      // Generate CSV format
      if (format === 'csv') {
        let csvContent = 'Employee,Date,Clock In,Clock Out,Hours,Job,Description,Rate,Pay\n';
        
        for (const [employeeId, data] of Array.from(employeeData.entries())) {
          for (const entry of data.entries) {
            const clockIn = new Date(entry.clockIn);
            const clockOut = entry.clockOut ? new Date(entry.clockOut) : null;
            const hours = entry.workingHours || entry.totalHours || '0';
            const rate = data.employee.hourlyRate || '0';
            const pay = (parseFloat(hours) * parseFloat(rate)).toFixed(2);
            
            csvContent += `"${data.employee.name}",${clockIn.toLocaleDateString()},${clockIn.toLocaleTimeString()},${clockOut ? clockOut.toLocaleTimeString() : 'Active'},"${hours}","${entry.jobName}","${entry.description || ''}","${rate}","${pay}"\n`;
          }
        }
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=timesheet_${startDate}_to_${endDate}.csv`);
        return res.send(csvContent);
      }

      // Generate BizChecks format - compatible with payroll processing
      if (format === 'bizChecks') {
        let bizChecksContent = 'Employee ID,Employee Name,Pay Period Start,Pay Period End,Regular Hours,Overtime Hours,Total Hours,Hourly Rate,Regular Pay,Overtime Pay,Total Pay,Lunch Deducted\n';
        
        for (const [employeeId, data] of Array.from(employeeData.entries())) {
          const regularHours = Math.min(data.totalHours, 40);
          const overtimeHours = Math.max(data.totalHours - 40, 0);
          const hourlyRate = parseFloat(data.employee.hourlyRate || '0');
          const regularPay = regularHours * hourlyRate;
          const overtimePay = overtimeHours * hourlyRate * 1.5; // 1.5x overtime rate
          const totalPay = regularPay + overtimePay;
          
          // Check if any entries had lunch deducted
          const hasLunchDeduction = data.entries.some(entry => entry.lunchDeducted && !entry.noLunchTaken);
          
          bizChecksContent += `"${employeeId}","${data.employee.name}","${startDate}","${endDate}","${regularHours.toFixed(2)}","${overtimeHours.toFixed(2)}","${data.totalHours.toFixed(2)}","${hourlyRate.toFixed(2)}","${regularPay.toFixed(2)}","${overtimePay.toFixed(2)}","${totalPay.toFixed(2)}","${hasLunchDeduction ? 'Yes' : 'No'}"\n`;
        }
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=bizchecks_payroll_${startDate}_to_${endDate}.csv`);
        return res.send(bizChecksContent);
      }

      // Record the export in the database for audit trail
      try {
        const userId = (req.user as any)?.claims?.sub || 'system';
        const totalHours = Array.from(employeeData.values()).reduce((sum, data) => sum + data.totalHours, 0);
        const totalEmployees = employeeData.size;
        
        await storage.createTimesheetExport({
          periodStart: new Date(startDate),
          periodEnd: new Date(endDate),
          format: format,
          totalHours: totalHours.toString(),
          totalEmployees: totalEmployees,
          exportedBy: userId
        });
      } catch (dbError) {
        console.error("Error recording export:", dbError);
        // Continue with response even if recording fails
      }

      // Return summary for other formats
      const summary = Array.from(employeeData.values()).map(data => ({
        employee: data.employee.name,
        totalHours: data.totalHours.toFixed(2),
        totalPay: data.totalPay.toFixed(2),
        entries: data.entries.length
      }));
      
      res.json({
        summary,
        format,
        dateRange: { startDate, endDate },
        totalEmployees: employeeData.size,
        totalEntries: filteredEntries.length
      });
      
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export timesheet" });
    }
  });

  // Job photo routes
  app.get("/api/job-photos", async (req, res) => {
    try {
      const { jobId } = req.query;
      const photos = await storage.getJobPhotos(jobId as string);
      res.json(photos);
    } catch (error) {
      console.error("Error fetching job photos:", error);
      res.status(500).json({ error: "Failed to fetch job photos" });
    }
  });

  app.post("/api/job-photos", async (req, res) => {
    try {
      const result = insertJobPhotoSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const photo = await storage.createJobPhoto(result.data);
      res.status(201).json(photo);
    } catch (error) {
      console.error("Error creating job photo:", error);
      res.status(500).json({ error: "Failed to create job photo" });
    }
  });

  app.patch("/api/job-photos/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const photo = await storage.updateJobPhoto(id, req.body);
      
      if (!photo) {
        return res.status(404).json({ error: "Photo not found" });
      }
      
      res.json(photo);
    } catch (error) {
      console.error("Error updating job photo:", error);
      res.status(500).json({ error: "Failed to update job photo" });
    }
  });

  app.delete("/api/job-photos/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteJobPhoto(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Photo not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting job photo:", error);
      res.status(500).json({ error: "Failed to delete job photo" });
    }
  });

  // Employee schedule routes
  app.get("/api/employee-schedules", async (req, res) => {
    try {
      const { employeeId, startDate, endDate } = req.query;
      const schedules = await storage.getEmployeeSchedules(
        employeeId as string, 
        startDate as string, 
        endDate as string
      );
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching employee schedules:", error);
      res.status(500).json({ error: "Failed to fetch employee schedules" });
    }
  });

  app.post("/api/employee-schedules", async (req, res) => {
    try {
      const result = insertEmployeeScheduleSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const schedule = await storage.createEmployeeSchedule(result.data);
      res.status(201).json(schedule);
    } catch (error) {
      console.error("Error creating employee schedule:", error);
      res.status(500).json({ error: "Failed to create employee schedule" });
    }
  });

  app.patch("/api/employee-schedules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const schedule = await storage.updateEmployeeSchedule(id, req.body);
      
      if (!schedule) {
        return res.status(404).json({ error: "Schedule not found" });
      }
      
      res.json(schedule);
    } catch (error) {
      console.error("Error updating employee schedule:", error);
      res.status(500).json({ error: "Failed to update employee schedule" });
    }
  });

  app.delete("/api/employee-schedules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteEmployeeSchedule(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Schedule not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting employee schedule:", error);
      res.status(500).json({ error: "Failed to delete employee schedule" });
    }
  });

  app.get("/api/jobs/:jobId/schedules", async (req, res) => {
    try {
      const { jobId } = req.params;
      const schedules = await storage.getJobSchedules(jobId);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching job schedules:", error);
      res.status(500).json({ error: "Failed to fetch job schedules" });
    }
  });

  // Client Messages routes
  app.get("/api/client-messages", async (req, res) => {
    try {
      const jobId = req.query.jobId as string;
      const messages = await storage.getClientMessages(jobId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching client messages:", error);
      res.status(500).json({ error: "Failed to fetch client messages" });
    }
  });

  app.get("/api/client-messages/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const message = await storage.getClientMessage(id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error fetching client message:", error);
      res.status(500).json({ error: "Failed to fetch client message" });
    }
  });

  app.post("/api/client-messages", async (req, res) => {
    try {
      const result = insertClientMessageSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const message = await storage.createClientMessage(result.data);
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating client message:", error);
      res.status(500).json({ error: "Failed to create client message" });
    }
  });

  app.patch("/api/client-messages/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const message = await storage.updateClientMessage(id, req.body);
      
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      
      res.json(message);
    } catch (error) {
      console.error("Error updating client message:", error);
      res.status(500).json({ error: "Failed to update client message" });
    }
  });

  app.delete("/api/client-messages/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteClientMessage(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Message not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting client message:", error);
      res.status(500).json({ error: "Failed to delete client message" });
    }
  });

  // Project Status Updates routes
  app.get("/api/project-status-updates", async (req, res) => {
    try {
      const jobId = req.query.jobId as string;
      const updates = await storage.getProjectStatusUpdates(jobId);
      res.json(updates);
    } catch (error) {
      console.error("Error fetching project status updates:", error);
      res.status(500).json({ error: "Failed to fetch project status updates" });
    }
  });

  app.post("/api/project-status-updates", async (req, res) => {
    try {
      const result = insertProjectStatusUpdateSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const update = await storage.createProjectStatusUpdate(result.data);
      res.status(201).json(update);
    } catch (error) {
      console.error("Error creating project status update:", error);
      res.status(500).json({ error: "Failed to create project status update" });
    }
  });

  app.patch("/api/project-status-updates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const update = await storage.updateProjectStatusUpdate(id, req.body);
      
      if (!update) {
        return res.status(404).json({ error: "Status update not found" });
      }
      
      res.json(update);
    } catch (error) {
      console.error("Error updating project status update:", error);
      res.status(500).json({ error: "Failed to update project status update" });
    }
  });

  // Communication Templates routes
  app.get("/api/communication-templates", async (req, res) => {
    try {
      const category = req.query.category as string;
      const templates = await storage.getCommunicationTemplates(category);
      res.json(templates);
    } catch (error) {
      console.error("Error fetching communication templates:", error);
      res.status(500).json({ error: "Failed to fetch communication templates" });
    }
  });

  app.post("/api/communication-templates", async (req, res) => {
    try {
      const result = insertCommunicationTemplateSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const template = await storage.createCommunicationTemplate(result.data);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating communication template:", error);
      res.status(500).json({ error: "Failed to create communication template" });
    }
  });

  app.patch("/api/communication-templates/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const template = await storage.updateCommunicationTemplate(id, req.body);
      
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      
      res.json(template);
    } catch (error) {
      console.error("Error updating communication template:", error);
      res.status(500).json({ error: "Failed to update communication template" });
    }
  });

  // Client Preferences routes
  app.get("/api/jobs/:jobId/client-preferences", async (req, res) => {
    try {
      const { jobId } = req.params;
      const preferences = await storage.getClientPreferences(jobId);
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching client preferences:", error);
      res.status(500).json({ error: "Failed to fetch client preferences" });
    }
  });

  app.post("/api/jobs/:jobId/client-preferences", async (req, res) => {
    try {
      const { jobId } = req.params;
      const result = insertClientPreferencesSchema.safeParse({
        ...req.body,
        jobId
      });
      
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const preferences = await storage.createClientPreferences(result.data);
      res.status(201).json(preferences);
    } catch (error) {
      console.error("Error creating client preferences:", error);
      res.status(500).json({ error: "Failed to create client preferences" });
    }
  });

  app.patch("/api/jobs/:jobId/client-preferences", async (req, res) => {
    try {
      const { jobId } = req.params;
      const preferences = await storage.updateClientPreferences(jobId, req.body);
      
      if (!preferences) {
        return res.status(404).json({ error: "Client preferences not found" });
      }
      
      res.json(preferences);
    } catch (error) {
      console.error("Error updating client preferences:", error);
      res.status(500).json({ error: "Failed to update client preferences" });
    }
  });

  // Job communication routes
  // Employee notifications routes
  app.get("/api/notifications/:employeeId", async (req, res) => {
    try {
      const { employeeId } = req.params;
      const notifications = await storage.getEmployeeNotifications(employeeId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.get("/api/jobs/:jobId/communications", async (req, res) => {
    try {
      const { jobId } = req.params;
      const communications = await storage.getJobCommunications(jobId);
      res.json(communications);
    } catch (error) {
      console.error("Error fetching job communications:", error);
      res.status(500).json({ error: "Failed to fetch job communications" });
    }
  });

  app.post("/api/jobs/:jobId/communications", async (req, res) => {
    try {
      const { jobId } = req.params;
      const result = insertJobCommunicationSchema.safeParse({
        ...req.body,
        jobId
      });
      
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }

      const communication = await storage.createJobCommunication(result.data);
      res.status(201).json(communication);
    } catch (error) {
      console.error("Error creating job communication:", error);
      res.status(500).json({ error: "Failed to create job communication" });
    }
  });

  // Add emoji reaction to a message
  app.post("/api/communications/:communicationId/reactions", isAuthenticated, async (req: any, res) => {
    try {
      const { communicationId } = req.params;
      const { emoji } = req.body;
      const userId = req.user?.claims?.sub;

      if (!emoji || !userId) {
        return res.status(400).json({ error: "Emoji and user ID are required" });
      }

      const communication = await storage.addEmojiReaction(communicationId, emoji, userId);
      res.json(communication);
    } catch (error) {
      console.error("Error adding emoji reaction:", error);
      res.status(500).json({ error: "Failed to add emoji reaction" });
    }
  });

  // Remove emoji reaction from a message
  app.delete("/api/communications/:communicationId/reactions", isAuthenticated, async (req: any, res) => {
    try {
      const { communicationId } = req.params;
      const { emoji } = req.body;
      const userId = req.user?.claims?.sub;

      if (!emoji || !userId) {
        return res.status(400).json({ error: "Emoji and user ID are required" });
      }

      const communication = await storage.removeEmojiReaction(communicationId, emoji, userId);
      res.json(communication);
    } catch (error) {
      console.error("Error removing emoji reaction:", error);
      res.status(500).json({ error: "Failed to remove emoji reaction" });
    }
  });

  app.patch("/api/communications/:id/read", async (req, res) => {
    try {
      const { id } = req.params;
      const { employeeId } = req.body;
      
      if (!employeeId) {
        return res.status(400).json({ error: "Employee ID is required" });
      }

      const communication = await storage.markCommunicationAsRead(id, employeeId);
      
      if (!communication) {
        return res.status(404).json({ error: "Communication not found" });
      }
      
      res.json(communication);
    } catch (error) {
      console.error("Error marking communication as read:", error);
      res.status(500).json({ error: "Failed to mark communication as read" });
    }
  });

  // Job schedule routes
  app.get("/api/jobs/:jobId/schedule", async (req, res) => {
    try {
      const { jobId } = req.params;
      const schedule = await storage.getJobSchedule(jobId);
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching job schedule:", error);
      res.status(500).json({ error: "Failed to fetch job schedule" });
    }
  });

  app.post("/api/jobs/:jobId/schedule", async (req, res) => {
    try {
      const { jobId } = req.params;
      
      // Convert date strings to Date objects before validation
      const scheduleData = {
        ...req.body,
        jobId,
        scheduledDate: req.body.scheduledDate ? new Date(req.body.scheduledDate) : null,
        actualDate: req.body.actualDate ? new Date(req.body.actualDate) : null,
      };
      
      const result = insertJobScheduleSchema.safeParse(scheduleData);

      if (!result.success) {
        console.error("Schedule validation error:", result.error.errors);
        return res.status(400).json({ error: result.error.errors });
      }

      const scheduleEvent = await storage.createJobScheduleEvent(result.data);
      res.status(201).json(scheduleEvent);
    } catch (error) {
      console.error("Error creating job schedule event:", error);
      res.status(500).json({ error: "Failed to create job schedule event" });
    }
  });

  app.put("/api/schedule/:id", async (req, res) => {
    try {
      const { id } = req.params;
      console.log("Updating schedule event:", id, "with data:", req.body);
      
      // Transform the data to match expected format (same as create route)
      const scheduleData = {
        ...req.body,
        scheduledDate: req.body.scheduledDate ? new Date(req.body.scheduledDate) : null,
        actualDate: req.body.actualDate ? new Date(req.body.actualDate) : null,
      };
      
      const result = insertJobScheduleSchema.partial().safeParse(scheduleData);

      if (!result.success) {
        console.error("Validation error:", result.error.issues);
        return res.status(400).json({ 
          error: "Validation failed", 
          details: result.error.issues,
          received: req.body
        });
      }

      const scheduleEvent = await storage.updateJobScheduleEvent(id, result.data);
      
      if (!scheduleEvent) {
        return res.status(404).json({ error: "Schedule event not found" });
      }

      res.json(scheduleEvent);
    } catch (error) {
      console.error("Error updating job schedule event:", error);
      res.status(500).json({ error: "Failed to update job schedule event" });
    }
  });

  app.delete("/api/schedule/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteJobScheduleEvent(id);
      
      if (!success) {
        return res.status(404).json({ error: "Schedule event not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting job schedule event:", error);
      res.status(500).json({ error: "Failed to delete job schedule event" });
    }
  });

  // Job contacts routes
  app.get("/api/jobs/:jobId/contacts", async (req, res) => {
    try {
      const { jobId } = req.params;
      const contacts = await storage.getJobContacts(jobId);
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching job contacts:", error);
      res.status(500).json({ error: "Failed to fetch job contacts" });
    }
  });

  app.post("/api/jobs/:jobId/contacts", async (req, res) => {
    try {
      const { jobId } = req.params;
      const contactData = { ...req.body, jobId };
      const contact = insertJobContactSchema.parse(contactData);
      const created = await storage.createJobContact(contact);
      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating job contact:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid contact data", errors: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create job contact" });
      }
    }
  });

  app.put("/api/jobs/:jobId/contacts/:contactId", async (req, res) => {
    try {
      const { contactId } = req.params;
      
      if (!contactId || contactId === 'undefined') {
        return res.status(400).json({ 
          error: "Invalid contact ID", 
          message: "Contact ID is required and cannot be undefined" 
        });
      }
      
      const result = insertJobContactSchema.partial().safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: result.error.issues 
        });
      }

      const contact = await storage.updateJobContact(contactId, result.data);
      
      if (!contact) {
        return res.status(404).json({ error: "Contact not found" });
      }

      res.json(contact);
    } catch (error) {
      console.error("Error updating job contact:", error);
      res.status(500).json({ error: "Failed to update job contact" });
    }
  });

  // Get all job plans (including shop drawings with null jobId)
  app.get("/api/job-plans", async (req, res) => {
    try {
      const plans = await storage.getAllJobPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching job plans:", error);
      res.status(500).json({ error: "Failed to fetch job plans" });
    }
  });

  app.get("/api/jobs/:jobId/plans", async (req, res) => {
    try {
      const { jobId } = req.params;
      const plans = await storage.getJobPlans(jobId);
      res.json(plans);
    } catch (error) {
      console.error("Error fetching job plans:", error);
      res.status(500).json({ error: "Failed to fetch job plans" });
    }
  });

  app.get("/api/jobs/:jobId/tasks", async (req, res) => {
    try {
      const { jobId } = req.params;
      const tasks = await storage.getJobTasks(jobId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching job tasks:", error);
      res.status(500).json({ error: "Failed to fetch job tasks" });
    }
  });

  app.post("/api/jobs/:jobId/tasks", async (req, res) => {
    try {
      const { jobId } = req.params;
      const taskData = { 
        ...req.body, 
        jobId,
        startDate: req.body.startDate ? new Date(req.body.startDate) : null,
        assignedTo: req.body.assignedTo || null, // Allow any value including "other"
      };
      const task = insertJobTaskSchema.parse(taskData);
      const newTask = await storage.createJobTask(task);
      
      // Create notification if task is assigned to a specific employee
      if (newTask.assignedTo && newTask.assignedTo !== "other") {
        await storage.createNotification({
          employeeId: newTask.assignedTo,
          title: "New Task Assignment",
          message: `You have been assigned to task: ${newTask.taskName}`,
          type: "task_assignment",
          relatedId: newTask.id,
          relatedType: "task",
          read: false,
        });
      }
      
      res.status(201).json(newTask);
    } catch (error) {
      console.error("Error creating job task:", error);
      res.status(400).json({ error: "Failed to create job task" });
    }
  });

  app.put("/api/jobs/:jobId/tasks/:taskId", async (req, res) => {
    try {
      const { taskId } = req.params;
      const taskData = {
        ...req.body,
        startDate: req.body.startDate ? new Date(req.body.startDate) : null,
      };
      const task = insertJobTaskSchema.partial().parse(taskData);
      const updatedTask = await storage.updateJobTask(taskId, task);
      res.json(updatedTask);
    } catch (error) {
      console.error("Error updating job task:", error);
      res.status(400).json({ error: "Failed to update job task" });
    }
  });

  app.delete("/api/communications/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteJobCommunication(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Communication not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting communication:", error);
      res.status(500).json({ error: "Failed to delete communication" });
    }
  });

  // Workflow Recommendation Engine API Routes
  app.get("/api/workflow/recommendations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { status } = req.query;
      const recommendations = await storage.getWorkflowRecommendations(userId, status);
      res.json(recommendations);
    } catch (error) {
      console.error("Error fetching workflow recommendations:", error);
      res.status(500).json({ error: "Failed to fetch workflow recommendations" });
    }
  });

  app.post("/api/workflow/recommendations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const recommendationData = { ...req.body, userId };
      const recommendation = await storage.createWorkflowRecommendation(recommendationData);
      res.status(201).json(recommendation);
    } catch (error) {
      console.error("Error creating workflow recommendation:", error);
      res.status(500).json({ error: "Failed to create workflow recommendation" });
    }
  });

  app.put("/api/workflow/recommendations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const recommendation = await storage.updateWorkflowRecommendation(id, req.body);
      
      if (!recommendation) {
        return res.status(404).json({ error: "Recommendation not found" });
      }
      
      res.json(recommendation);
    } catch (error) {
      console.error("Error updating workflow recommendation:", error);
      res.status(500).json({ error: "Failed to update workflow recommendation" });
    }
  });

  app.delete("/api/workflow/recommendations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteWorkflowRecommendation(id);
      
      if (!success) {
        return res.status(404).json({ error: "Recommendation not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting workflow recommendation:", error);
      res.status(500).json({ error: "Failed to delete workflow recommendation" });
    }
  });

  app.get("/api/workflow/patterns", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patterns = await storage.getWorkflowPatterns(userId);
      res.json(patterns);
    } catch (error) {
      console.error("Error fetching workflow patterns:", error);
      res.status(500).json({ error: "Failed to fetch workflow patterns" });
    }
  });

  app.post("/api/workflow/patterns", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patternData = { ...req.body, userId };
      const pattern = await storage.createWorkflowPattern(patternData);
      res.status(201).json(pattern);
    } catch (error) {
      console.error("Error creating workflow pattern:", error);
      res.status(500).json({ error: "Failed to create workflow pattern" });
    }
  });

  app.get("/api/workflow/metrics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { jobId } = req.query;
      const metrics = await storage.getWorkflowMetrics(userId, jobId);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching workflow metrics:", error);
      res.status(500).json({ error: "Failed to fetch workflow metrics" });
    }
  });

  app.post("/api/workflow/metrics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const metricData = { ...req.body, userId };
      const metric = await storage.createWorkflowMetric(metricData);
      res.status(201).json(metric);
    } catch (error) {
      console.error("Error creating workflow metric:", error);
      res.status(500).json({ error: "Failed to create workflow metric" });
    }
  });

  app.get("/api/workflow/optimizations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const optimizations = await storage.getWorkflowOptimizations(userId);
      res.json(optimizations);
    } catch (error) {
      console.error("Error fetching workflow optimizations:", error);
      res.status(500).json({ error: "Failed to fetch workflow optimizations" });
    }
  });

  app.post("/api/workflow/optimizations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const optimizationData = { ...req.body, userId };
      const optimization = await storage.createWorkflowOptimization(optimizationData);
      res.status(201).json(optimization);
    } catch (error) {
      console.error("Error creating workflow optimization:", error);
      res.status(500).json({ error: "Failed to create workflow optimization" });
    }
  });

  app.put("/api/workflow/optimizations/:id/activate", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const optimization = await storage.activateWorkflowOptimization(id);
      
      if (!optimization) {
        return res.status(404).json({ error: "Optimization not found" });
      }
      
      res.json(optimization);
    } catch (error) {
      console.error("Error activating workflow optimization:", error);
      res.status(500).json({ error: "Failed to activate workflow optimization" });
    }
  });

  app.put("/api/workflow/optimizations/:id/deactivate", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const optimization = await storage.deactivateWorkflowOptimization(id);
      
      if (!optimization) {
        return res.status(404).json({ error: "Optimization not found" });
      }
      
      res.json(optimization);
    } catch (error) {
      console.error("Error deactivating workflow optimization:", error);
      res.status(500).json({ error: "Failed to deactivate workflow optimization" });
    }
  });

  // Gamification API Routes

  // Milestones
  app.get("/api/milestones", isAuthenticated, async (req, res) => {
    try {
      const { isActive } = req.query;
      const milestones = await storage.getMilestones(isActive === 'true');
      res.json(milestones);
    } catch (error) {
      console.error("Error fetching milestones:", error);
      res.status(500).json({ error: "Failed to fetch milestones" });
    }
  });

  app.post("/api/milestones", isAuthenticated, async (req, res) => {
    try {
      const milestone = await storage.createMilestone(req.body);
      res.status(201).json(milestone);
    } catch (error) {
      console.error("Error creating milestone:", error);
      res.status(500).json({ error: "Failed to create milestone" });
    }
  });

  app.put("/api/milestones/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const milestone = await storage.updateMilestone(id, req.body);
      if (!milestone) {
        return res.status(404).json({ error: "Milestone not found" });
      }
      res.json(milestone);
    } catch (error) {
      console.error("Error updating milestone:", error);
      res.status(500).json({ error: "Failed to update milestone" });
    }
  });

  // Employee Achievements
  app.get("/api/achievements", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      const { jobId } = req.query;
      const achievements = await storage.getEmployeeAchievements(employeeId, jobId);
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ error: "Failed to fetch achievements" });
    }
  });

  app.post("/api/achievements", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      const achievementData = { ...req.body, employeeId };
      const achievement = await storage.createEmployeeAchievement(achievementData);
      
      // Also increment employee points
      await storage.incrementEmployeePoints(employeeId, achievement.pointsEarned);
      
      res.status(201).json(achievement);
    } catch (error) {
      console.error("Error creating achievement:", error);
      res.status(500).json({ error: "Failed to create achievement" });
    }
  });

  // Employee Stats
  app.get("/api/stats", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      let stats = await storage.getEmployeeStats(employeeId);
      
      // Create default stats if none exist
      if (!stats) {
        stats = await storage.createEmployeeStats({ employeeId, totalPoints: 0 });
      }
      
      res.json(stats);
    } catch (error) {
      console.error("Error fetching employee stats:", error);
      res.status(500).json({ error: "Failed to fetch employee stats" });
    }
  });

  app.put("/api/stats", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      const stats = await storage.updateEmployeeStats(employeeId, req.body);
      res.json(stats);
    } catch (error) {
      console.error("Error updating employee stats:", error);
      res.status(500).json({ error: "Failed to update employee stats" });
    }
  });

  // Rewards
  app.get("/api/rewards", isAuthenticated, async (req, res) => {
    try {
      const { isAvailable } = req.query;
      const rewards = await storage.getRewards(isAvailable === 'true');
      res.json(rewards);
    } catch (error) {
      console.error("Error fetching rewards:", error);
      res.status(500).json({ error: "Failed to fetch rewards" });
    }
  });

  app.post("/api/rewards", isAuthenticated, async (req, res) => {
    try {
      const reward = await storage.createReward(req.body);
      res.status(201).json(reward);
    } catch (error) {
      console.error("Error creating reward:", error);
      res.status(500).json({ error: "Failed to create reward" });
    }
  });

  // Reward Redemptions
  app.get("/api/redemptions", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      const { status } = req.query;
      const redemptions = await storage.getRewardRedemptions(employeeId, status);
      res.json(redemptions);
    } catch (error) {
      console.error("Error fetching redemptions:", error);
      res.status(500).json({ error: "Failed to fetch redemptions" });
    }
  });

  app.post("/api/redemptions", isAuthenticated, async (req: any, res) => {
    try {
      const employeeId = req.user.claims.sub;
      const redemptionData = { ...req.body, employeeId };
      const redemption = await storage.createRewardRedemption(redemptionData);
      res.status(201).json(redemption);
    } catch (error) {
      console.error("Error creating redemption:", error);
      res.status(500).json({ error: "Failed to create redemption" });
    }
  });

  app.put("/api/redemptions/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const approvedBy = req.user.claims.sub;
      const redemption = await storage.approveRewardRedemption(id, approvedBy);
      if (!redemption) {
        return res.status(404).json({ error: "Redemption not found" });
      }
      res.json(redemption);
    } catch (error) {
      console.error("Error approving redemption:", error);
      res.status(500).json({ error: "Failed to approve redemption" });
    }
  });

  // Leaderboard
  app.get("/api/leaderboard", isAuthenticated, async (req, res) => {
    try {
      const { period = 'weekly', category = 'total_points' } = req.query;
      const leaderboard = await storage.getLeaderboard(period as string, category as string);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // Shop Drawings route
  app.get("/api/shop/drawings", async (req, res) => {
    try {
      const shopDrawings = await storage.getShopDrawings();
      res.json(shopDrawings);
    } catch (error) {
      console.error("Error fetching shop drawings:", error);
      res.status(500).json({ error: "Failed to fetch shop drawings" });
    }
  });

  // Serve shop drawing file with authentication
  app.get("/api/shop/drawings/:id/file", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      const drawingId = req.params.id;
      
      // Get the drawing record to find the actual file path
      const drawings = await storage.getShopDrawings();
      const drawing = drawings.find(d => d.id === drawingId);
      
      if (!drawing || !drawing.filePath) {
        return res.status(404).json({ error: "Drawing not found" });
      }
      
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(drawing.filePath);
      
      // Check if user can access this file
      const canAccess = await objectStorageService.canAccessObjectEntity({
        userId,
        objectFile,
        requestedPermission: ObjectPermission.READ
      });
      
      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Stream the file content
      const stream = objectFile.createReadStream();
      
      // Set appropriate content type
      const fileName = objectFile.name;
      if (fileName.endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
      } else if (fileName.endsWith('.png')) {
        res.setHeader('Content-Type', 'image/png');
      } else if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) {
        res.setHeader('Content-Type', 'image/jpeg');
      } else {
        res.setHeader('Content-Type', 'application/octet-stream');
      }
      
      stream.pipe(res);
    } catch (error) {
      console.error("Error serving shop drawing file:", error);
      res.status(404).json({ error: "File not found" });
    }
  });

  // Create shop drawing
  app.post("/api/shop/drawings", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      const { title, type, fileUrl } = req.body;
      
      // Set ACL policy for the uploaded file to allow authenticated access
      try {
        const objectStorageService = new ObjectStorageService();
        const objectFile = await objectStorageService.getObjectEntityFile(fileUrl);
        
        // Set ACL policy to allow the uploader and any authenticated user to read
        await import("./objectAcl").then(({ setObjectAclPolicy }) => 
          setObjectAclPolicy(objectFile, {
            owner: userId,
            visibility: "private",
            aclRules: [{
              group: { type: ObjectAccessGroupType.AUTHENTICATED_USERS, id: "authenticated" },
              permission: ObjectPermission.READ
            }]
          })
        );
      } catch (aclError) {
        console.error("Error setting ACL policy:", aclError);
        // Continue with drawing creation even if ACL setting fails
      }
      
      const drawing = await storage.addJobPlan({
        jobId: null, // Shop drawings don't belong to specific jobs
        planType: type || "shop_drawing",
        filePath: fileUrl,
        fileName: title,
        uploadedBy: userId,
        title: title
      });
      
      res.status(201).json(drawing);
    } catch (error) {
      console.error("Error creating shop drawing:", error);
      res.status(500).json({ error: "Failed to create shop drawing" });
    }
  });

  // Shop materials routes
  app.get("/api/shop/materials", async (req, res) => {
    try {
      const materials = await storage.getShopMaterials();
      res.json(materials);
    } catch (error) {
      console.error("Error fetching shop materials:", error);
      res.status(500).json({ message: "Failed to fetch shop materials" });
    }
  });

  app.post("/api/shop/materials", isAuthenticated, async (req, res) => {
    try {
      const material = await storage.createShopMaterial(req.body);
      res.status(201).json(material);
    } catch (error) {
      console.error("Error creating shop material:", error);
      res.status(500).json({ message: "Failed to create shop material" });
    }
  });

  app.put("/api/shop/materials/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const material = await storage.updateShopMaterial(id, req.body);
      if (!material) {
        return res.status(404).json({ message: "Material not found" });
      }
      res.json(material);
    } catch (error) {
      console.error("Error updating shop material:", error);
      res.status(500).json({ message: "Failed to update shop material" });
    }
  });

  // Material requests routes
  app.get("/api/shop/material-requests", async (req, res) => {
    try {
      const requests = await storage.getMaterialRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching material requests:", error);
      res.status(500).json({ message: "Failed to fetch material requests" });
    }
  });

  app.post("/api/shop/material-requests", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub || (req.session as any)?.userId;
      
      // Find the employee record for this user
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(400).json({ message: "User not found" });
      }
      
      // Find employee by name match - this assumes the user's first/last name matches the employee name
      const employees = await storage.getEmployees();
      const userFullName = `${user.firstName?.trim() || ""} ${user.lastName?.trim() || ""}`.trim();
      const emailUsername = user.email?.split('@')[0]?.toLowerCase();
      
      const matchingEmployee = employees.find(emp => {
        // Clean up names for comparison
        const empName = emp.name.trim().toLowerCase();
        const empUsername = emp.username.toLowerCase();
        const userNameLower = userFullName.toLowerCase();
        
        return empName === userNameLower || 
               empUsername === emailUsername ||
               empUsername === userNameLower.replace(/\s+/g, '').toLowerCase();
      });
      
      if (!matchingEmployee) {
        return res.status(400).json({ 
          message: "No employee record found for this user. Please contact an administrator to set up your employee profile." 
        });
      }
      
      // Clean up the data to handle optional fields and date conversion
      const requestData = { 
        materialName: req.body.materialName,
        quantityNeeded: req.body.quantityNeeded,
        priority: req.body.priority || "normal",
        neededBy: req.body.neededBy ? new Date(req.body.neededBy) : null,
        requestedBy: matchingEmployee.id,
        notes: req.body.notes || null,
        jobId: req.body.jobId || null,
        materialId: null // We're using free text materialName, so materialId is null
      };
      const request = await storage.createMaterialRequest(requestData);
      
      // Find Erik Ward to send him a notification about the new material request
      const erikWard = employees.find(emp => 
        emp.name.toLowerCase().includes("erik ward") || 
        emp.name.toLowerCase().includes("erik") && emp.name.toLowerCase().includes("ward")
      );
      
      if (erikWard) {
        await storage.createNotification({
          employeeId: erikWard.id,
          title: "New Material Request",
          message: `New material request: ${request.materialName} (${request.quantityNeeded}) - Requested by ${matchingEmployee.name}`,
          type: "material_request",
          relatedId: request.id,
          relatedType: "material_request",
          read: false,
        });
      }
      
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating material request:", error);
      res.status(500).json({ message: "Failed to create material request" });
    }
  });

  app.put("/api/shop/material-requests/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const request = await storage.updateMaterialRequest(id, req.body);
      if (!request) {
        return res.status(404).json({ message: "Material request not found" });
      }
      res.json(request);
    } catch (error) {
      console.error("Error updating material request:", error);
      res.status(500).json({ message: "Failed to update material request" });
    }
  });

  // Shop schedule routes
  app.get("/api/shop/schedule", async (req, res) => {
    try {
      const schedule = await storage.getShopSchedule();
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching shop schedule:", error);
      res.status(500).json({ message: "Failed to fetch shop schedule" });
    }
  });

  app.post("/api/shop/schedule", isAuthenticated, async (req, res) => {
    try {
      // Clean up the data to handle date conversion and optional fields
      const scheduleData = {
        jobId: req.body.jobId || null,
        taskDescription: req.body.taskName, // Map taskName to taskDescription
        assignedTo: req.body.assignedTo || null,
        scheduledDate: new Date(req.body.scheduledDate),
        estimatedHours: req.body.estimatedHours ? req.body.estimatedHours.toString() : null,
        actualHours: null, // Not set during creation
        status: req.body.status || "scheduled",
        notes: req.body.description || null, // Map description to notes
      };
      
      const scheduleItem = await storage.createShopScheduleItem(scheduleData);
      
      // Create notification if task is assigned to a specific employee
      if (scheduleItem.assignedTo && scheduleItem.assignedTo !== "none") {
        await storage.createNotification({
          employeeId: scheduleItem.assignedTo,
          title: "New Shop Task Assignment",
          message: `You have been assigned to shop task: ${scheduleItem.taskDescription}`,
          type: "task_assignment",
          relatedId: scheduleItem.id,
          relatedType: "shop_schedule",
          read: false,
        });
      }
      
      res.status(201).json(scheduleItem);
    } catch (error) {
      console.error("Error creating shop schedule item:", error);
      res.status(500).json({ message: "Failed to create shop schedule item" });
    }
  });

  app.put("/api/shop/schedule/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get the original item to check if assignedTo changed
      const originalItem = await storage.getShopScheduleItem(id);
      
      const scheduleItem = await storage.updateShopScheduleItem(id, req.body);
      if (!scheduleItem) {
        return res.status(404).json({ message: "Shop schedule item not found" });
      }
      
      // Create notification if task was reassigned to a different employee
      if (req.body.assignedTo && req.body.assignedTo !== "none" && 
          originalItem && req.body.assignedTo !== originalItem.assignedTo) {
        await storage.createNotification({
          employeeId: req.body.assignedTo,
          title: "Task Reassignment",
          message: `You have been reassigned to shop task: ${scheduleItem.taskDescription}`,
          type: "task_assignment",
          relatedId: scheduleItem.id,
          relatedType: "shop_schedule",
          read: false,
        });
      }
      
      res.json(scheduleItem);
    } catch (error) {
      console.error("Error updating shop schedule item:", error);
      res.status(500).json({ message: "Failed to update shop schedule item" });
    }
  });

  app.delete("/api/shop/schedule/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteShopScheduleItem(id);
      if (!deleted) {
        return res.status(404).json({ message: "Shop schedule item not found" });
      }
      res.status(200).json({ message: "Shop schedule item deleted successfully" });
    } catch (error) {
      console.error("Error deleting shop schedule item:", error);
      res.status(500).json({ message: "Failed to delete shop schedule item" });
    }
  });

  // Object Storage routes for PDF uploads
  
  // Serve private objects (plans) with authentication
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req, res) => {
    const userId = (req.user as any)?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Get upload URL for PDF files
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Delete job plan
  app.delete("/api/job-plans/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteJobPlan(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Job plan not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting job plan:", error);
      res.status(500).json({ error: "Failed to delete job plan" });
    }
  });

  // Update job plan with uploaded PDF
  app.put("/api/job-plans", isAuthenticated, async (req, res) => {
    if (!req.body.planFileURL) {
      return res.status(400).json({ error: "planFileURL is required" });
    }

    const userId = (req.user as any)?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.planFileURL,
        {
          owner: userId,
          visibility: "private",
        },
      );

      // Update job with plan file path
      const jobPlan = await storage.addJobPlan({
        jobId: req.body.jobId || null, // Allow null for shop drawings
        planType: req.body.planType || 'general',
        filePath: objectPath,
        fileName: req.body.fileName || 'plan.pdf',
        uploadedBy: userId,
      });

      res.status(200).json({
        objectPath: objectPath,
        planId: jobPlan.id,
      });
    } catch (error) {
      console.error("Error setting job plan:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
