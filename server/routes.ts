import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertEmployeeSchema, 
  insertTimeEntrySchema, 
  insertJobSchema, 
  insertCutlistSchema,
  insertCutlistItemSchema 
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

  app.post("/api/time-entries/clock-in", async (req, res) => {
    try {
      const { employeeId, jobId } = req.body;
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
      const { employeeId } = req.body;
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

  const httpServer = createServer(app);
  return httpServer;
}
