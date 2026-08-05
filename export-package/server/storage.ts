
import { db } from "./db";
import {
  users, students, rooms, allocations, teachers, examPeriods, examDays, dutyAssignments,
  paperCheckers, paperTracking,
  type User, type InsertUser,
  type Student, type InsertStudent,
  type Room, type InsertRoom,
  type Allocation, type InsertAllocation,
  type AllocationWithDetails,
  type Teacher, type InsertTeacher,
  type ExamPeriod, type InsertExamPeriod,
  type ExamDay, type InsertExamDay,
  type DutyAssignment, type InsertDutyAssignment,
  type DutyAssignmentWithDetails,
  type PaperChecker, type InsertPaperChecker,
  type PaperTracking, type InsertPaperTracking,
  type PaperTrackingWithDetails
} from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;

  getStudents(): Promise<Student[]>;
  updateStudent(id: number, updates: Partial<InsertStudent>): Promise<Student>;
  createStudent(student: InsertStudent): Promise<Student>;
  createStudentsBulk(studentsData: InsertStudent[]): Promise<Student[]>;
  deleteStudent(id: number): Promise<void>;
  deleteAllStudents(): Promise<void>;

  getRooms(): Promise<Room[]>;
  createRoom(room: InsertRoom): Promise<Room>;
  deleteRoom(id: number): Promise<void>;

  getAllocations(): Promise<AllocationWithDetails[]>;
  createAllocation(allocation: InsertAllocation): Promise<Allocation>;
  updateAllocation(id: number, updates: Partial<Allocation>): Promise<Allocation>;
  createAllocationsBulk(allocationsData: InsertAllocation[]): Promise<Allocation[]>;
  clearAllocations(keepLocked?: boolean): Promise<void>;
  getAllocationBySeat(roomId: number, row: number, seat: number): Promise<Allocation | undefined>;
  deleteAllocationByStudent(studentId: number): Promise<void>;
  getFirstEmptySeat(roomId: number, rows: number, seatsPerRow: number): Promise<{ row: number, seat: number } | null>;

  getTeachers(): Promise<Teacher[]>;
  createTeacher(teacher: InsertTeacher): Promise<Teacher>;
  createTeachersBulk(teachersData: InsertTeacher[]): Promise<Teacher[]>;
  deleteTeacher(id: number): Promise<void>;
  deleteAllTeachers(): Promise<void>;

  getExamPeriods(): Promise<ExamPeriod[]>;
  createExamPeriod(period: InsertExamPeriod): Promise<ExamPeriod>;
  deleteExamPeriod(id: number): Promise<void>;

  getExamDays(): Promise<ExamDay[]>;
  getExamDaysByPeriod(examPeriodId: number): Promise<ExamDay[]>;
  createExamDay(day: InsertExamDay): Promise<ExamDay>;
  deleteExamDay(id: number): Promise<void>;

  getDutyAssignments(): Promise<DutyAssignmentWithDetails[]>;
  getDutyAssignmentsByPeriod(examPeriodId: number): Promise<DutyAssignmentWithDetails[]>;
  createDutyAssignmentsBulk(assignments: InsertDutyAssignment[]): Promise<DutyAssignment[]>;
  clearDutyAssignments(): Promise<void>;
  clearDutyAssignmentsByDays(dayIds: number[]): Promise<void>;

  getClassSections(): Promise<{ classLevel: number; section: string | null }[]>;

  getPaperCheckers(examPeriodId: number): Promise<PaperChecker[]>;
  createPaperChecker(checker: InsertPaperChecker): Promise<PaperChecker>;
  createPaperCheckersBulk(checkers: InsertPaperChecker[]): Promise<PaperChecker[]>;
  deletePaperChecker(id: number): Promise<void>;
  deleteAllPaperCheckers(examPeriodId: number): Promise<void>;

  getPaperTracking(examPeriodId: number): Promise<PaperTrackingWithDetails[]>;
  getPaperTrackingByDay(examDayId: number): Promise<PaperTracking[]>;
  createPaperTracking(tracking: InsertPaperTracking): Promise<PaperTracking>;
  updatePaperTracking(id: number, updates: Partial<PaperTracking>): Promise<PaperTracking>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User> {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return updated;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getStudents(): Promise<Student[]> {
    return await db.select().from(students);
  }

  async updateStudent(id: number, updates: Partial<InsertStudent>): Promise<Student> {
    const [updated] = await db.update(students).set(updates).where(eq(students.id, id)).returning();
    return updated;
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    const [newStudent] = await db.insert(students).values(student).returning();
    return newStudent;
  }

  async createStudentsBulk(studentsData: InsertStudent[]): Promise<Student[]> {
    if (studentsData.length === 0) return [];
    return await db.insert(students).values(studentsData).returning();
  }

  async deleteStudent(id: number): Promise<void> {
    await db.delete(allocations).where(eq(allocations.studentId, id));
    await db.delete(students).where(eq(students.id, id));
  }

  async deleteAllStudents(): Promise<void> {
    await db.delete(allocations);
    await db.delete(students);
  }

  async getRooms(): Promise<Room[]> {
    return await db.select().from(rooms);
  }

  async createRoom(room: InsertRoom): Promise<Room> {
    const [newRoom] = await db.insert(rooms).values(room).returning();
    return newRoom;
  }

  async deleteRoom(id: number): Promise<void> {
    await db.delete(rooms).where(eq(rooms.id, id));
  }

  async getAllocations(): Promise<AllocationWithDetails[]> {
    const results = await db.select().from(allocations)
      .innerJoin(students, eq(allocations.studentId, students.id))
      .innerJoin(rooms, eq(allocations.roomId, rooms.id));
    
    return results.map(row => ({
      ...row.allocations,
      student: row.students,
      room: row.rooms
    }));
  }

  async createAllocation(allocation: InsertAllocation): Promise<Allocation> {
    const [newAllocation] = await db.insert(allocations).values(allocation).returning();
    return newAllocation;
  }

  async updateAllocation(id: number, updates: Partial<Allocation>): Promise<Allocation> {
    const [updated] = await db.update(allocations).set(updates).where(eq(allocations.id, id)).returning();
    return updated;
  }

  async getAllocationBySeat(roomId: number, row: number, seat: number): Promise<Allocation | undefined> {
    const [alloc] = await db.select().from(allocations).where(
      and(eq(allocations.roomId, roomId), eq(allocations.row, row), eq(allocations.seat, seat))
    );
    return alloc;
  }

  async createAllocationsBulk(allocationsData: InsertAllocation[]): Promise<Allocation[]> {
    if (allocationsData.length === 0) return [];
    const chunkSize = 1000;
    const result: Allocation[] = [];
    
    for (let i = 0; i < allocationsData.length; i += chunkSize) {
      const chunk = allocationsData.slice(i, i + chunkSize);
      const inserted = await db.insert(allocations).values(chunk).returning();
      result.push(...inserted);
    }
    return result;
  }

  async clearAllocations(keepLocked: boolean = false): Promise<void> {
    if (keepLocked) {
      await db.delete(allocations).where(eq(allocations.isLocked, false));
    } else {
      await db.delete(allocations);
    }
  }

  async deleteAllocationByStudent(studentId: number): Promise<void> {
    await db.delete(allocations).where(eq(allocations.studentId, studentId));
  }

  async getFirstEmptySeat(roomId: number, rows: number, seatsPerRow: number): Promise<{ row: number, seat: number } | null> {
    const existing = await db.select().from(allocations).where(eq(allocations.roomId, roomId));
    const occupied = new Set(existing.map(a => `${a.row}-${a.seat}`));
    
    for (let r = 1; r <= rows; r++) {
      for (let s = 1; s <= seatsPerRow; s++) {
        if (!occupied.has(`${r}-${s}`)) {
          return { row: r, seat: s };
        }
      }
    }
    return null;
  }

  async getTeachers(): Promise<Teacher[]> {
    return await db.select().from(teachers);
  }

  async createTeacher(teacher: InsertTeacher): Promise<Teacher> {
    const [newTeacher] = await db.insert(teachers).values(teacher).returning();
    return newTeacher;
  }

  async createTeachersBulk(teachersData: InsertTeacher[]): Promise<Teacher[]> {
    if (teachersData.length === 0) return [];
    return await db.insert(teachers).values(teachersData).returning();
  }

  async deleteTeacher(id: number): Promise<void> {
    await db.delete(dutyAssignments).where(eq(dutyAssignments.teacherId, id));
    await db.delete(teachers).where(eq(teachers.id, id));
  }

  async deleteAllTeachers(): Promise<void> {
    await db.delete(dutyAssignments);
    await db.delete(teachers);
  }

  async getExamPeriods(): Promise<ExamPeriod[]> {
    return await db.select().from(examPeriods);
  }

  async createExamPeriod(period: InsertExamPeriod): Promise<ExamPeriod> {
    const [newPeriod] = await db.insert(examPeriods).values(period).returning();
    return newPeriod;
  }

  async deleteExamPeriod(id: number): Promise<void> {
    // Cascade: delete duty assignments for this period's days first
    const days = await this.getExamDaysByPeriod(id);
    const dayIds = days.map(d => d.id);
    if (dayIds.length > 0) {
      await this.clearDutyAssignmentsByDays(dayIds);
    }
    await db.delete(examDays).where(eq(examDays.examPeriodId, id));
    await db.delete(examPeriods).where(eq(examPeriods.id, id));
  }

  async getExamDays(): Promise<ExamDay[]> {
    return await db.select().from(examDays);
  }

  async getExamDaysByPeriod(examPeriodId: number): Promise<ExamDay[]> {
    return await db.select().from(examDays).where(eq(examDays.examPeriodId, examPeriodId));
  }

  async createExamDay(day: InsertExamDay): Promise<ExamDay> {
    const [newDay] = await db.insert(examDays).values(day).returning();
    return newDay;
  }

  async deleteExamDay(id: number): Promise<void> {
    await db.delete(dutyAssignments).where(eq(dutyAssignments.examDayId, id));
    await db.delete(examDays).where(eq(examDays.id, id));
  }

  async getDutyAssignments(): Promise<DutyAssignmentWithDetails[]> {
    const results = await db.select().from(dutyAssignments)
      .innerJoin(teachers, eq(dutyAssignments.teacherId, teachers.id))
      .innerJoin(rooms, eq(dutyAssignments.roomId, rooms.id))
      .innerJoin(examDays, eq(dutyAssignments.examDayId, examDays.id));

    return results.map(row => ({
      ...row.duty_assignments,
      teacher: row.teachers,
      room: row.rooms,
      examDay: row.exam_days
    }));
  }

  async getDutyAssignmentsByPeriod(examPeriodId: number): Promise<DutyAssignmentWithDetails[]> {
    const days = await this.getExamDaysByPeriod(examPeriodId);
    const dayIds = days.map(d => d.id);
    if (dayIds.length === 0) return [];

    const all = await this.getDutyAssignments();
    return all.filter(a => dayIds.includes(a.examDayId));
  }

  async createDutyAssignmentsBulk(assignments: InsertDutyAssignment[]): Promise<DutyAssignment[]> {
    if (assignments.length === 0) return [];
    return await db.insert(dutyAssignments).values(assignments).returning();
  }

  async clearDutyAssignments(): Promise<void> {
    await db.delete(dutyAssignments);
  }

  async clearDutyAssignmentsByDays(dayIds: number[]): Promise<void> {
    for (const dayId of dayIds) {
      await db.delete(dutyAssignments).where(eq(dutyAssignments.examDayId, dayId));
    }
  }

  async getClassSections(): Promise<{ classLevel: number; section: string | null }[]> {
    const results = await db
      .selectDistinct({ classLevel: students.classLevel, section: students.section })
      .from(students)
      .orderBy(students.classLevel, students.section);
    return results;
  }

  async getPaperCheckers(examPeriodId: number): Promise<PaperChecker[]> {
    return await db.select().from(paperCheckers).where(eq(paperCheckers.examPeriodId, examPeriodId));
  }

  async createPaperChecker(checker: InsertPaperChecker): Promise<PaperChecker> {
    const [newChecker] = await db.insert(paperCheckers).values(checker).returning();
    return newChecker;
  }

  async createPaperCheckersBulk(checkers: InsertPaperChecker[]): Promise<PaperChecker[]> {
    if (checkers.length === 0) return [];
    return await db.insert(paperCheckers).values(checkers).returning();
  }

  async deletePaperChecker(id: number): Promise<void> {
    await db.delete(paperCheckers).where(eq(paperCheckers.id, id));
  }

  async deleteAllPaperCheckers(examPeriodId: number): Promise<void> {
    await db.delete(paperCheckers).where(eq(paperCheckers.examPeriodId, examPeriodId));
  }

  async getPaperTracking(examPeriodId: number): Promise<PaperTrackingWithDetails[]> {
    const days = await this.getExamDaysByPeriod(examPeriodId);
    const dayIds = days.map(d => d.id);
    if (dayIds.length === 0) return [];

    const results = await db.select().from(paperTracking)
      .innerJoin(examDays, eq(paperTracking.examDayId, examDays.id))
      .where(inArray(paperTracking.examDayId, dayIds));

    return results.map(row => ({
      ...row.paper_tracking,
      examDay: row.exam_days,
    }));
  }

  async getPaperTrackingByDay(examDayId: number): Promise<PaperTracking[]> {
    return await db.select().from(paperTracking).where(eq(paperTracking.examDayId, examDayId));
  }

  async createPaperTracking(tracking: InsertPaperTracking): Promise<PaperTracking> {
    const [newTracking] = await db.insert(paperTracking).values(tracking).returning();
    return newTracking;
  }

  async updatePaperTracking(id: number, updates: Partial<PaperTracking>): Promise<PaperTracking> {
    const [updated] = await db.update(paperTracking).set(updates).where(eq(paperTracking.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
