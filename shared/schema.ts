import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  jobId: varchar("job_id").references(() => jobs.id),
  clockIn: timestamp("clock_in").notNull(),
  clockOut: timestamp("clock_out"),
  totalHours: decimal("total_hours", { precision: 5, scale: 2 }),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobNumber: text("job_number").notNull().unique(),
  name: text("name").notNull(),
  client: text("client").notNull(),
  status: text("status").notNull().default("active"), // active, completed, on_hold
  budget: decimal("budget", { precision: 12, scale: 2 }),
  actualCost: decimal("actual_cost", { precision: 12, scale: 2 }),
  dueDate: timestamp("due_date"),
  completedDate: timestamp("completed_date"),
  progress: integer("progress").notNull().default(0), // 0-100
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cutlists = pgTable("cutlists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  name: text("name").notNull(),
  material: text("material").notNull(),
  status: text("status").notNull().default("draft"), // draft, in_progress, completed
  totalPieces: integer("total_pieces").notNull().default(0),
  completedPieces: integer("completed_pieces").notNull().default(0),
  estimatedWaste: decimal("estimated_waste", { precision: 5, scale: 2 }), // percentage
  sheetCount: integer("sheet_count"),
  boardFeet: decimal("board_feet", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cutlistItems = pgTable("cutlist_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cutlistId: varchar("cutlist_id").notNull().references(() => cutlists.id),
  quantity: integer("quantity").notNull(),
  description: text("description").notNull(),
  length: decimal("length", { precision: 10, scale: 3 }),
  width: decimal("width", { precision: 10, scale: 3 }),
  thickness: decimal("thickness", { precision: 10, scale: 3 }),
  grainDirection: text("grain_direction"), // vertical, horizontal
  notes: text("notes"),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas
export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
});

export const insertTimeEntrySchema = createInsertSchema(timeEntries).omit({
  id: true,
  createdAt: true,
  totalHours: true,
});

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  jobNumber: true,
});

export const insertCutlistSchema = createInsertSchema(cutlists).omit({
  id: true,
  createdAt: true,
});

export const insertCutlistItemSchema = createInsertSchema(cutlistItems).omit({
  id: true,
  createdAt: true,
});

// Types
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;

export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;

export type Job = typeof jobs.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;

export type Cutlist = typeof cutlists.$inferSelect;
export type InsertCutlist = z.infer<typeof insertCutlistSchema>;

export type CutlistItem = typeof cutlistItems.$inferSelect;
export type InsertCutlistItem = z.infer<typeof insertCutlistItemSchema>;
