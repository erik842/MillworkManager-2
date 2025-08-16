import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, index, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default("employee"), // admin, manager, employee
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  phoneNumber: text("phone_number"), // For SMS notifications
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  jobId: varchar("job_id").references(() => jobs.id),
  clockIn: timestamp("clock_in").notNull(),
  clockOut: timestamp("clock_out"),
  totalHours: decimal("total_hours", { precision: 5, scale: 2 }),
  workingHours: decimal("working_hours", { precision: 5, scale: 2 }), // Hours after lunch deduction
  lunchDeducted: boolean("lunch_deducted").notNull().default(true),
  noLunchTaken: boolean("no_lunch_taken").notNull().default(false),
  description: text("description"),
  // Geolocation tracking fields
  clockInLatitude: decimal("clock_in_latitude", { precision: 10, scale: 8 }),
  clockInLongitude: decimal("clock_in_longitude", { precision: 11, scale: 8 }),
  clockInAddress: text("clock_in_address"),
  clockOutLatitude: decimal("clock_out_latitude", { precision: 10, scale: 8 }),
  clockOutLongitude: decimal("clock_out_longitude", { precision: 11, scale: 8 }),
  clockOutAddress: text("clock_out_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Payroll export tracking table
export const timesheetExports = pgTable("timesheet_exports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  exportedBy: varchar("exported_by").notNull(),
  exportFormat: text("export_format").notNull(), // bizchecks, csv, excel
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  totalEmployees: integer("total_employees").notNull().default(0),
  totalEntries: integer("total_entries").notNull().default(0),
  totalHours: decimal("total_hours", { precision: 10, scale: 2 }).notNull().default("0"),
  fileName: text("file_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobNumber: text("job_number").notNull().unique(),
  name: text("name"),
  client: text("client").notNull(),
  builder: text("builder"),
  status: text("status").notNull().default("active"), // active, completed, on_hold
  budget: decimal("budget", { precision: 12, scale: 2 }),
  actualCost: decimal("actual_cost", { precision: 12, scale: 2 }),
  dueDate: timestamp("due_date"),
  completedDate: timestamp("completed_date"),
  progress: integer("progress").notNull().default(0), // 0-100
  description: text("description"),
  // New scheduling fields
  scopeStartDate: timestamp("scope_start_date"),
  scopeEndDate: timestamp("scope_end_date"),
  returnDate: timestamp("return_date"),
  punchListNotes: text("punch_list_notes"),
  // New address and access fields
  jobAddress: text("job_address"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  geofenceRadius: integer("geofence_radius").default(100), // meters
  lockboxCode: text("lockbox_code"),
  workingHours: text("working_hours"),
  additionalNotes: text("additional_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobContacts = pgTable("job_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  name: text("name").notNull(),
  role: text("role").notNull(), // builder, site_super, architect, etc.
  phone: text("phone"),
  email: text("email"),
  company: text("company"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobPlans = pgTable("job_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id), // Nullable for shop drawings
  planType: text("plan_type").notNull(), // architectural, shop_drawing, general
  title: text("title"),
  fileName: text("file_name"),
  fileUrl: text("file_url"),
  filePath: text("file_path"), // Object storage path
  uploadedBy: varchar("uploaded_by"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const extraWork = pgTable("extra_work", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  description: text("description").notNull(),
  hours: decimal("hours", { precision: 5, scale: 2 }),
  ratePerHour: decimal("rate_per_hour", { precision: 10, scale: 2 }),
  materialCost: decimal("material_cost", { precision: 10, scale: 2 }),
  laborCost: decimal("labor_cost", { precision: 10, scale: 2 }),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }),
  dateAdded: timestamp("date_added").notNull().defaultNow(),
  approvedBy: text("approved_by"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const materialPurchases = pgTable("material_purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  supplier: text("supplier").notNull(),
  description: text("description").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 3 }),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }),
  purchaseDate: timestamp("purchase_date").notNull(),
  deliveryDate: timestamp("delivery_date"),
  invoiceNumber: text("invoice_number"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobTasks = pgTable("job_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  taskName: text("task_name").notNull(),
  projectedHours: decimal("projected_hours", { precision: 5, scale: 2 }),
  actualHours: decimal("actual_hours", { precision: 5, scale: 2 }),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed
  delayReason: text("delay_reason"),
  assignedTo: varchar("assigned_to"), // Can be employee ID or "other"
  startDate: timestamp("start_date"),
  completedDate: timestamp("completed_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobSchedule = pgTable("job_schedule", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  eventName: text("event_name").notNull(), // e.g., "Material Delivery", "Drywall Complete", "Paint Complete"
  scheduledDate: timestamp("scheduled_date"),
  actualDate: timestamp("actual_date"),
  eventType: text("event_type").notNull().default("milestone"), // milestone, delivery, meeting, painting, wood_floors, tile, other_subcontractors
  priority: text("priority").notNull().default("medium"), // low, medium, high, critical
  status: text("status").notNull().default("planned"), // planned, confirmed, completed, delayed, cancelled
  description: text("description"),
  contactPerson: text("contact_person"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cutlists = pgTable("cutlists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id),
  name: text("name").notNull(),
  type: text("type").notNull(), // baseboard, crown_moulding, door_trim, window_trim, wall_paneling, coffered_ceilings, closets
  status: text("status").notNull().default("draft"), // draft, in_progress, completed
  totalPieces: integer("total_pieces").notNull().default(0),
  completedPieces: integer("completed_pieces").notNull().default(0),
  estimatedWaste: decimal("estimated_waste", { precision: 5, scale: 2 }), // percentage
  sheetCount: integer("sheet_count"),
  boardFeet: decimal("board_feet", { precision: 10, scale: 2 }),
  configuration: text("configuration"), // JSON string for storing cutlist-specific configuration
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
  material: text("material"), // Material type/description
  grainDirection: text("grain_direction"), // vertical, horizontal
  notes: text("notes"),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Shop management tables
export const shopMaterials = pgTable("shop_materials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(), // lumber, plywood, hardware, consumable
  currentStock: decimal("current_stock", { precision: 10, scale: 3 }),
  minimumStock: decimal("minimum_stock", { precision: 10, scale: 3 }),
  unit: text("unit").notNull(), // board_feet, sheets, pieces, etc.
  supplier: text("supplier"),
  lastOrderDate: timestamp("last_order_date"),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const materialRequests = pgTable("material_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id),
  materialName: text("material_name").notNull(), // Free text material name instead of foreign key
  materialId: varchar("material_id").references(() => shopMaterials.id), // Optional reference to existing material
  quantityNeeded: decimal("quantity_needed", { precision: 10, scale: 3 }),
  priority: text("priority").notNull().default("normal"), // urgent, high, normal, low
  neededBy: timestamp("needed_by"),
  status: text("status").notNull().default("pending"), // pending, ordered, received
  requestedBy: varchar("requested_by").notNull().references(() => employees.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const shopSchedule = pgTable("shop_schedule", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id),
  taskDescription: text("task_description").notNull(),
  assignedTo: varchar("assigned_to").references(() => employees.id),
  scheduledDate: timestamp("scheduled_date").notNull(),
  estimatedHours: decimal("estimated_hours", { precision: 5, scale: 2 }),
  actualHours: decimal("actual_hours", { precision: 5, scale: 2 }),
  status: text("status").notNull().default("scheduled"), // scheduled, in_progress, completed
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});



// Notifications for employee task assignments and updates
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull().default("task_assignment"), // task_assignment, job_update, system_alert
  relatedId: varchar("related_id"), // ID of related entity (task, job, etc.)
  relatedType: text("related_type"), // task, job, schedule, etc.
  read: boolean("read").notNull().default(false),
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

export const insertJobContactSchema = createInsertSchema(jobContacts).omit({
  id: true,
  createdAt: true,
});

export const insertJobPlanSchema = createInsertSchema(jobPlans).omit({
  id: true,
  createdAt: true,
  uploadedAt: true,
});

export const insertExtraWorkSchema = createInsertSchema(extraWork).omit({
  id: true,
  createdAt: true,
  dateAdded: true,
}).extend({
  hours: z.coerce.string().optional().nullable(),
  ratePerHour: z.coerce.string().optional().nullable(),
  materialCost: z.coerce.string().optional().nullable(),
  laborCost: z.coerce.string().optional().nullable(),
  totalCost: z.coerce.string().optional().nullable(),
});

export const insertMaterialPurchaseSchema = createInsertSchema(materialPurchases).omit({
  id: true,
  createdAt: true,
}).extend({
  quantity: z.union([z.string(), z.number()]).transform(val => val?.toString()).optional().nullable(),
  unitCost: z.union([z.string(), z.number()]).transform(val => val?.toString()).optional().nullable(),
  totalCost: z.union([z.string(), z.number()]).transform(val => val?.toString()).optional().nullable(),
  purchaseDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      if (!val) return new Date();
      const date = new Date(val);
      return isNaN(date.getTime()) ? new Date() : date;
    }
    return val;
  }),
  deliveryDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      if (!val) return null;
      const date = new Date(val);
      return isNaN(date.getTime()) ? null : date;
    }
    return val;
  }).optional().nullable(),
});

export const insertJobTaskSchema = createInsertSchema(jobTasks).omit({
  id: true,
  createdAt: true,
});

export const insertJobScheduleSchema = createInsertSchema(jobSchedule).omit({
  id: true,
  createdAt: true,
});

export const insertShopMaterialSchema = createInsertSchema(shopMaterials).omit({
  id: true,
  createdAt: true,
});

export const insertMaterialRequestSchema = createInsertSchema(materialRequests).omit({
  id: true,
  createdAt: true,
});

export const insertShopScheduleSchema = createInsertSchema(shopSchedule).omit({
  id: true,
  createdAt: true,
});

export const insertTimesheetExportSchema = createInsertSchema(timesheetExports).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

// Job Communication Table for internal team collaboration  
export const jobCommunications = pgTable("job_communications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  authorId: varchar("author_id").notNull().references(() => employees.id),
  message: text("message").notNull(),
  messageType: text("message_type").notNull().default("general"), // general, update, issue, question, note
  priority: text("priority").notNull().default("normal"), // low, normal, high, urgent
  attachments: text("attachments").array().default([]), // file paths/URLs for photos, documents
  reactions: jsonb("reactions").default({}), // {emoji: [employeeId1, employeeId2]} format
  isRead: boolean("is_read").notNull().default(false),
  readBy: text("read_by").array().default([]), // array of employee IDs who have read this message
  replyToId: varchar("reply_to_id"), // for threaded conversations - removed self-reference
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertJobCommunicationSchema = createInsertSchema(jobCommunications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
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

export type JobContact = typeof jobContacts.$inferSelect;
export type InsertJobContact = z.infer<typeof insertJobContactSchema>;

export type JobPlan = typeof jobPlans.$inferSelect;
export type InsertJobPlan = z.infer<typeof insertJobPlanSchema>;

export type ExtraWork = typeof extraWork.$inferSelect;
export type InsertExtraWork = z.infer<typeof insertExtraWorkSchema>;

export type MaterialPurchase = typeof materialPurchases.$inferSelect;
export type InsertMaterialPurchase = z.infer<typeof insertMaterialPurchaseSchema>;

export type JobTask = typeof jobTasks.$inferSelect;
export type InsertJobTask = z.infer<typeof insertJobTaskSchema>;

export type JobSchedule = typeof jobSchedule.$inferSelect;
export type InsertJobSchedule = z.infer<typeof insertJobScheduleSchema>;

export type ShopMaterial = typeof shopMaterials.$inferSelect;
export type InsertShopMaterial = z.infer<typeof insertShopMaterialSchema>;

export type MaterialRequest = typeof materialRequests.$inferSelect;
export type InsertMaterialRequest = z.infer<typeof insertMaterialRequestSchema>;

export type ShopSchedule = typeof shopSchedule.$inferSelect;
export type InsertShopSchedule = z.infer<typeof insertShopScheduleSchema>;

export type TimesheetExport = typeof timesheetExports.$inferSelect;
export type InsertTimesheetExport = z.infer<typeof insertTimesheetExportSchema>;

export type JobCommunication = typeof jobCommunications.$inferSelect;
export type InsertJobCommunication = z.infer<typeof insertJobCommunicationSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

// User and authentication types
export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true
});

export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;

// Workflow Recommendation Engine Tables
export const workflowPatterns = pgTable("workflow_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  patternType: text("pattern_type").notNull(), // 'task_sequence', 'time_preference', 'job_structure', 'material_ordering'
  patternData: jsonb("pattern_data").notNull(), // Flexible JSON structure for pattern details
  frequency: integer("frequency").notNull().default(1), // How often this pattern occurs
  successRate: decimal("success_rate", { precision: 5, scale: 2 }).notNull().default("0"), // 0-100%
  lastObserved: timestamp("last_observed").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const workflowRecommendations = pgTable("workflow_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  recommendationType: text("recommendation_type").notNull(), // 'task_optimization', 'schedule_improvement', 'resource_allocation', 'process_enhancement'
  title: text("title").notNull(),
  description: text("description").notNull(),
  actionableSteps: jsonb("actionable_steps").notNull(), // Array of specific steps
  priority: text("priority").notNull().default("medium"), // low, medium, high, critical
  estimatedImpact: text("estimated_impact").notNull(), // time_savings, cost_reduction, quality_improvement, etc.
  impactMetrics: jsonb("impact_metrics"), // Predicted savings/improvements
  basedOnPatterns: text("based_on_patterns").array(), // Array of pattern IDs this recommendation is based on
  status: text("status").notNull().default("pending"), // pending, accepted, dismissed, implemented
  implementedAt: timestamp("implemented_at"),
  feedbackScore: integer("feedback_score"), // 1-5 rating from user
  feedbackNotes: text("feedback_notes"),
  expiresAt: timestamp("expires_at"), // Some recommendations may have time limits
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const workflowMetrics = pgTable("workflow_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  jobId: varchar("job_id").references(() => jobs.id),
  metricType: text("metric_type").notNull(), // 'task_completion_time', 'schedule_adherence', 'quality_score', 'efficiency_rating'
  metricValue: decimal("metric_value", { precision: 10, scale: 2 }).notNull(),
  contextData: jsonb("context_data"), // Additional context about the metric
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workflowOptimizations = pgTable("workflow_optimizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  optimizationType: text("optimization_type").notNull(), // 'process_reorder', 'time_block_adjustment', 'resource_reallocation'
  originalProcess: jsonb("original_process").notNull(),
  optimizedProcess: jsonb("optimized_process").notNull(),
  performanceGain: decimal("performance_gain", { precision: 5, scale: 2 }), // Percentage improvement
  implementationComplexity: text("implementation_complexity").notNull().default("medium"), // low, medium, high
  isActive: boolean("is_active").notNull().default(false),
  activatedAt: timestamp("activated_at"),
  deactivatedAt: timestamp("deactivated_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Zod schemas for workflow recommendation engine
export const insertWorkflowPatternSchema = createInsertSchema(workflowPatterns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkflowRecommendationSchema = createInsertSchema(workflowRecommendations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkflowMetricSchema = createInsertSchema(workflowMetrics).omit({
  id: true,
  createdAt: true,
});

export const insertWorkflowOptimizationSchema = createInsertSchema(workflowOptimizations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types for workflow recommendation engine
export type WorkflowPattern = typeof workflowPatterns.$inferSelect;
export type InsertWorkflowPattern = z.infer<typeof insertWorkflowPatternSchema>;

export type WorkflowRecommendation = typeof workflowRecommendations.$inferSelect;
export type InsertWorkflowRecommendation = z.infer<typeof insertWorkflowRecommendationSchema>;

export type WorkflowMetric = typeof workflowMetrics.$inferSelect;
export type InsertWorkflowMetric = z.infer<typeof insertWorkflowMetricSchema>;

export type WorkflowOptimization = typeof workflowOptimizations.$inferSelect;
export type InsertWorkflowOptimization = z.infer<typeof insertWorkflowOptimizationSchema>;

// Client Communication Tables
export const clientMessages = pgTable("client_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  messageType: text("message_type").notNull(), // 'status_update', 'general', 'issue', 'completion'
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  sentBy: text("sent_by").notNull(), // admin/employee name
  sentTo: text("sent_to"), // client contact info
  status: text("status").notNull().default("draft"), // draft, sent, delivered, read
  priority: text("priority").notNull().default("normal"), // low, normal, high, urgent
  attachments: text("attachments").array(), // file paths/URLs
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  responseReceived: boolean("response_received").notNull().default(false),
  clientResponse: text("client_response"),
  responseReceivedAt: timestamp("response_received_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const projectStatusUpdates = pgTable("project_status_updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  updateType: text("update_type").notNull(), // 'progress', 'milestone', 'delay', 'completion', 'issue'
  title: text("title").notNull(),
  description: text("description").notNull(),
  previousProgress: integer("previous_progress"), // 0-100
  newProgress: integer("new_progress"), // 0-100
  milestoneName: text("milestone_name"),
  expectedDate: timestamp("expected_date"),
  actualDate: timestamp("actual_date"),
  delayReason: text("delay_reason"),
  impactDescription: text("impact_description"),
  nextSteps: text("next_steps"),
  updatedBy: text("updated_by").notNull(),
  clientNotified: boolean("client_notified").notNull().default(false),
  clientNotificationSent: timestamp("client_notification_sent"),
  photos: text("photos").array(), // photo URLs/paths
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const communicationTemplates = pgTable("communication_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(), // 'status_update', 'delay', 'completion', 'issue', 'milestone'
  subject: text("subject").notNull(),
  messageTemplate: text("message_template").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  useFrequency: integer("use_frequency").notNull().default(0),
  createdBy: text("created_by").notNull(),
  lastUsed: timestamp("last_used"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clientPreferences = pgTable("client_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  primaryContactName: text("primary_contact_name").notNull(),
  primaryContactEmail: text("primary_contact_email"),
  primaryContactPhone: text("primary_contact_phone"),
  communicationMethod: text("communication_method").notNull().default("email"), // email, sms, phone, app
  updateFrequency: text("update_frequency").notNull().default("weekly"), // daily, weekly, biweekly, monthly, as_needed
  preferredTimeOfDay: text("preferred_time_of_day"), // morning, afternoon, evening
  includePhotos: boolean("include_photos").notNull().default(true),
  detailLevel: text("detail_level").notNull().default("standard"), // brief, standard, detailed
  autoNotifications: boolean("auto_notifications").notNull().default(true),
  milestoneNotifications: boolean("milestone_notifications").notNull().default(true),
  delayNotifications: boolean("delay_notifications").notNull().default(true),
  completionNotifications: boolean("completion_notifications").notNull().default(true),
  language: text("language").notNull().default("en"), // en, pt
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas for client communication
export const insertClientMessageSchema = createInsertSchema(clientMessages).omit({
  id: true,
  createdAt: true,
});

export const insertProjectStatusUpdateSchema = createInsertSchema(projectStatusUpdates).omit({
  id: true,
  createdAt: true,
});

export const insertCommunicationTemplateSchema = createInsertSchema(communicationTemplates).omit({
  id: true,
  createdAt: true,
});

export const insertClientPreferencesSchema = createInsertSchema(clientPreferences).omit({
  id: true,
  createdAt: true,
});

// Types for client communication
export type ClientMessage = typeof clientMessages.$inferSelect;
export type InsertClientMessage = z.infer<typeof insertClientMessageSchema>;

export type ProjectStatusUpdate = typeof projectStatusUpdates.$inferSelect;
export type InsertProjectStatusUpdate = z.infer<typeof insertProjectStatusUpdateSchema>;

export type CommunicationTemplate = typeof communicationTemplates.$inferSelect;
export type InsertCommunicationTemplate = z.infer<typeof insertCommunicationTemplateSchema>;

export type ClientPreferences = typeof clientPreferences.$inferSelect;
export type InsertClientPreferences = z.infer<typeof insertClientPreferencesSchema>;

// Job Photos for work progress documentation
export const jobPhotos = pgTable("job_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  photoUrl: text("photo_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  description: text("description"),
  category: text("category").notNull().default("progress"), // 'before', 'progress', 'completed', 'detail'
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  location: text("location"), // GPS coordinates where photo was taken
  isPublic: boolean("is_public").notNull().default(false), // Can be used for social media
  socialMediaPosted: boolean("social_media_posted").notNull().default(false),
  likes: integer("likes").notNull().default(0),
  tags: text("tags"), // JSON string of hashtags and categories
});

export const insertJobPhotoSchema = createInsertSchema(jobPhotos).omit({ 
  id: true, 
  uploadedAt: true 
});

export type JobPhoto = typeof jobPhotos.$inferSelect;
export type InsertJobPhoto = z.infer<typeof insertJobPhotoSchema>;

// Employee Schedule for planning and coordination
export const employeeSchedule = pgTable("employee_schedule", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  scheduleDate: timestamp("schedule_date").notNull(),
  startTime: text("start_time").notNull(), // HH:MM format
  endTime: text("end_time").notNull(), // HH:MM format
  estimatedHours: decimal("estimated_hours", { precision: 5, scale: 2 }),
  taskDescription: text("task_description"),
  priority: text("priority").notNull().default("normal"), // urgent, high, normal, low
  status: text("status").notNull().default("scheduled"), // scheduled, confirmed, in_progress, completed, cancelled
  notes: text("notes"),
  createdBy: varchar("created_by").notNull().references(() => employees.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertEmployeeScheduleSchema = createInsertSchema(employeeSchedule).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});

export type EmployeeSchedule = typeof employeeSchedule.$inferSelect;
export type InsertEmployeeSchedule = z.infer<typeof insertEmployeeScheduleSchema>;

// Gamification Tables for Milestone Rewards System
export const milestones = pgTable("milestones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // project_completion, time_based, task_completion, quality_achievement
  targetValue: decimal("target_value", { precision: 10, scale: 2 }), // target metric value
  points: integer("points").notNull().default(0), // points awarded for completing milestone
  badge: text("badge"), // badge icon/image identifier
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const employeeAchievements = pgTable("employee_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  milestoneId: varchar("milestone_id").notNull().references(() => milestones.id),
  jobId: varchar("job_id").references(() => jobs.id), // optional - job-specific achievements
  achievedValue: decimal("achieved_value", { precision: 10, scale: 2 }), // actual metric achieved
  pointsEarned: integer("points_earned").notNull(),
  achievedAt: timestamp("achieved_at").notNull().defaultNow(),
  notes: text("notes"),
});

export const employeeStats = pgTable("employee_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id).unique(),
  totalPoints: integer("total_points").notNull().default(0),
  currentLevel: integer("current_level").notNull().default(1),
  totalAchievements: integer("total_achievements").notNull().default(0),
  projectsCompleted: integer("projects_completed").notNull().default(0),
  onTimeCompletions: integer("on_time_completions").notNull().default(0),
  qualityScore: decimal("quality_score", { precision: 5, scale: 2 }).default('0.00'), // average quality rating
  streak: integer("streak").notNull().default(0), // consecutive achievements or days
  lastActivityDate: timestamp("last_activity_date"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const rewards = pgTable("rewards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // monetary, time_off, recognition, gift_card, equipment
  value: decimal("value", { precision: 10, scale: 2 }), // monetary value or equivalent
  pointsCost: integer("points_cost").notNull(), // points required to redeem
  isAvailable: boolean("is_available").notNull().default(true),
  maxRedemptions: integer("max_redemptions"), // null for unlimited
  currentRedemptions: integer("current_redemptions").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const rewardRedemptions = pgTable("reward_redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  rewardId: varchar("reward_id").notNull().references(() => rewards.id),
  pointsSpent: integer("points_spent").notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, fulfilled, cancelled
  redeemedAt: timestamp("redeemed_at").notNull().defaultNow(),
  fulfilledAt: timestamp("fulfilled_at"),
  approvedBy: varchar("approved_by").references(() => employees.id),
  notes: text("notes"),
});

export const leaderboards = pgTable("leaderboards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  period: text("period").notNull(), // weekly, monthly, quarterly, yearly, all_time
  category: text("category").notNull(), // total_points, achievements, projects_completed, quality_score
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  rank: integer("rank").notNull(),
  score: decimal("score", { precision: 10, scale: 2 }).notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas for gamification tables
export const insertMilestoneSchema = createInsertSchema(milestones).omit({
  id: true,
  createdAt: true,
});

export const insertEmployeeAchievementSchema = createInsertSchema(employeeAchievements).omit({
  id: true,
  achievedAt: true,
});

export const insertEmployeeStatsSchema = createInsertSchema(employeeStats).omit({
  id: true,
  updatedAt: true,
});

export const insertRewardSchema = createInsertSchema(rewards).omit({
  id: true,
  createdAt: true,
});

export const insertRewardRedemptionSchema = createInsertSchema(rewardRedemptions).omit({
  id: true,
  redeemedAt: true,
});

export const insertLeaderboardSchema = createInsertSchema(leaderboards).omit({
  id: true,
  createdAt: true,
});

// Gamification types
export type Milestone = typeof milestones.$inferSelect;
export type InsertMilestone = z.infer<typeof insertMilestoneSchema>;

export type EmployeeAchievement = typeof employeeAchievements.$inferSelect;
export type InsertEmployeeAchievement = z.infer<typeof insertEmployeeAchievementSchema>;

export type EmployeeStats = typeof employeeStats.$inferSelect;
export type InsertEmployeeStats = z.infer<typeof insertEmployeeStatsSchema>;

export type Reward = typeof rewards.$inferSelect;
export type InsertReward = z.infer<typeof insertRewardSchema>;

export type RewardRedemption = typeof rewardRedemptions.$inferSelect;
export type InsertRewardRedemption = z.infer<typeof insertRewardRedemptionSchema>;

export type Leaderboard = typeof leaderboards.$inferSelect;
export type InsertLeaderboard = z.infer<typeof insertLeaderboardSchema>;

// User types removed - already defined above
