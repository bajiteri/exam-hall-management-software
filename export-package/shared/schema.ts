
import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const FEATURES = [
  "dashboard",
  "students",
  "rooms",
  "seating-plan",
  "reports",
  "teachers",
  "duties",
  "paper-tracking",
] as const;

export type Feature = typeof FEATURES[number];

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"),
  permissions: text("permissions").array().notNull().default([]),
  displayName: text("display_name"),
  profilePicture: text("profile_picture"),
});

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  rollNumber: text("roll_number").notNull(),
  classLevel: integer("class_level").notNull(),
  gender: text("gender").notNull(),
  section: text("section"),
});

export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  block: text("block").notNull(),
  rows: integer("rows").notNull().default(5),
  seatsPerRow: integer("seats_per_row").notNull().default(6),
  capacity: integer("capacity").notNull(),
  maxStrength: integer("max_strength"),
});

export const allocations = pgTable("allocations", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  roomId: integer("room_id").notNull().references(() => rooms.id),
  row: integer("row").notNull(),
  seat: integer("seat").notNull(),
  isLocked: boolean("is_locked").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const teachers = pgTable("teachers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const examPeriods = pgTable("exam_periods", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
});

export const examDays = pgTable("exam_days", {
  id: serial("id").primaryKey(),
  examPeriodId: integer("exam_period_id").notNull().references(() => examPeriods.id),
  date: text("date").notNull(),
  label: text("label"),
});

export const dutyAssignments = pgTable("duty_assignments", {
  id: serial("id").primaryKey(),
  examDayId: integer("exam_day_id").notNull().references(() => examDays.id),
  roomId: integer("room_id").notNull().references(() => rooms.id),
  teacherId: integer("teacher_id").notNull().references(() => teachers.id),
});

export const paperCheckers = pgTable("paper_checkers", {
  id: serial("id").primaryKey(),
  examPeriodId: integer("exam_period_id").notNull().references(() => examPeriods.id),
  subject: text("subject").notNull(),
  classLevel: integer("class_level").notNull(),
  checkerName: text("checker_name").notNull(),
  recheckerName: text("rechecker_name").notNull(),
});

export const paperTracking = pgTable("paper_tracking", {
  id: serial("id").primaryKey(),
  examDayId: integer("exam_day_id").notNull().references(() => examDays.id),
  classLevel: integer("class_level").notNull(),
  section: text("section"),
  subject: text("subject"),
  totalPapers: integer("total_papers").notNull().default(0),
  checkerName: text("checker_name"),
  recheckerName: text("rechecker_name"),
  issuedToChecker: boolean("issued_to_checker").default(false),
  issuedDate: text("issued_date"),
  returnedFromChecker: boolean("returned_from_checker").default(false),
  returnedDate: text("returned_date"),
  issuedToRechecker: boolean("issued_to_rechecker").default(false),
  reissuedDate: text("reissued_date"),
  returnedFromRechecker: boolean("returned_from_rechecker").default(false),
  returnedAfterRecheckDate: text("returned_after_recheck_date"),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true });
export const insertRoomSchema = createInsertSchema(rooms).omit({ id: true });
export const insertAllocationSchema = createInsertSchema(allocations).omit({ id: true, createdAt: true });
export const insertTeacherSchema = createInsertSchema(teachers).omit({ id: true });
export const insertExamPeriodSchema = createInsertSchema(examPeriods).omit({ id: true });
export const insertExamDaySchema = createInsertSchema(examDays).omit({ id: true });
export const insertDutyAssignmentSchema = createInsertSchema(dutyAssignments).omit({ id: true });
export const insertPaperCheckerSchema = createInsertSchema(paperCheckers).omit({ id: true });
export const insertPaperTrackingSchema = createInsertSchema(paperTracking).omit({ id: true });

// === EXPLICIT API TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;

export type Room = typeof rooms.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;

export type Allocation = typeof allocations.$inferSelect;
export type InsertAllocation = z.infer<typeof insertAllocationSchema>;

export type Teacher = typeof teachers.$inferSelect;
export type InsertTeacher = z.infer<typeof insertTeacherSchema>;

export type ExamPeriod = typeof examPeriods.$inferSelect;
export type InsertExamPeriod = z.infer<typeof insertExamPeriodSchema>;

export type ExamDay = typeof examDays.$inferSelect;
export type InsertExamDay = z.infer<typeof insertExamDaySchema>;

export type DutyAssignment = typeof dutyAssignments.$inferSelect;
export type InsertDutyAssignment = z.infer<typeof insertDutyAssignmentSchema>;

export type PaperChecker = typeof paperCheckers.$inferSelect;
export type InsertPaperChecker = z.infer<typeof insertPaperCheckerSchema>;

export type PaperTracking = typeof paperTracking.$inferSelect;
export type InsertPaperTracking = z.infer<typeof insertPaperTrackingSchema>;

export type PaperTrackingWithDetails = PaperTracking & {
  examDay: ExamDay;
};

export type AllocationWithDetails = Allocation & {
  student: Student;
  room: Room;
};

export type DutyAssignmentWithDetails = DutyAssignment & {
  teacher: Teacher;
  room: Room;
  examDay: ExamDay;
};

// API Request Types
export type BulkImportRequest = InsertStudent[];

export type GeneratePlanRequest = {
  resetExisting: boolean;
};

export type SwapAllocationRequest = {
  allocationId: number;
  targetRoomId: number;
  targetRow: number;
  targetSeat: number;
};
