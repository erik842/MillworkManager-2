import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertEmployeeSchema, 
  insertTimeEntrySchema, 
  insertJobSchema, 
  insertCutlistSchema,
  insertCutlistItemSchema,
  insertJobPhotoSchema,
  insertEmployeeScheduleSchema
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Employee routes
  app.get("/api/employees", async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      res.json(employees);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  app.post("/api/employees", async (req, res) => {
    try {
      const employee = insertEmployeeSchema.parse(req.body);
      const created = await storage.createEmployee(employee);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid employee data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create employee" });
      }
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
      const deleted = await storage.deleteTimeEntry(id);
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
      const entry = await storage.clockIn(employeeId, jobId, location);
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
      const entry = await storage.clockOut(employeeId, location);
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
      const job = insertJobSchema.parse(req.body);
      const created = await storage.createJob(job);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid job data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create job" });
      }
    }
  });

  app.put("/api/jobs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updated = await storage.updateJob(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update job" });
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
      const cutlist = insertCutlistSchema.parse(req.body);
      const created = await storage.createCutlist(cutlist);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid cutlist data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create cutlist" });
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
      const item = insertCutlistItemSchema.parse({
        ...req.body,
        cutlistId,
      });
      const created = await storage.createCutlistItem(item);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid cutlist item data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create cutlist item" });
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

  // Payroll export route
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
        
        for (const [employeeId, data] of employeeData) {
          for (const entry of data.entries) {
            const clockIn = new Date(entry.clockIn);
            const clockOut = entry.clockOut ? new Date(entry.clockOut) : null;
            const hours = entry.totalHours || '0';
            const rate = data.employee.hourlyRate || '0';
            const pay = (parseFloat(hours) * parseFloat(rate)).toFixed(2);
            
            csvContent += `"${data.employee.name}",${clockIn.toLocaleDateString()},${clockIn.toLocaleTimeString()},${clockOut ? clockOut.toLocaleTimeString() : 'Active'},"${hours}","${entry.jobName}","${entry.description || ''}","${rate}","${pay}"\n`;
          }
        }
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=timesheet_${startDate}_to_${endDate}.csv`);
        return res.send(csvContent);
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

  const httpServer = createServer(app);
  return httpServer;
}
