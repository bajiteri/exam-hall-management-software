
import type { Express } from "express";
import type { Server } from "http";
import passport from "passport";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { InsertAllocation, InsertDutyAssignment, Student, Room, FEATURES } from "@shared/schema";
import { requireAuth, requireAdmin, requireFeature, hashPassword, comparePasswords } from "./auth";

// Helper to shuffle array (Fisher-Yates)
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === Auth Routes ===
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Login failed" });
      req.logIn(user, (err) => {
        if (err) return next(err);
        const { id, username, role, permissions, displayName, profilePicture } = user;
        return res.json({ id, username, role, permissions, displayName, profilePicture });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Not authenticated" });
    const { id, username, role, permissions, displayName, profilePicture } = req.user!;
    res.json({ id, username, role, permissions, displayName, profilePicture });
  });

  app.patch("/api/auth/profile", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { displayName, profilePicture, currentPassword, newPassword } = req.body;
      const updates: any = {};
      if (displayName !== undefined) updates.displayName = displayName;
      if (profilePicture !== undefined) {
        if (profilePicture && profilePicture.length > 700000) {
          return res.status(400).json({ message: "Profile picture too large (max 500KB)" });
        }
        updates.profilePicture = profilePicture;
      }
      if (newPassword) {
        if (!currentPassword) return res.status(400).json({ message: "Current password is required" });
        const user = await storage.getUser(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        const isValid = await comparePasswords(currentPassword, user.password);
        if (!isValid) return res.status(400).json({ message: "Current password is incorrect" });
        updates.password = await hashPassword(newPassword);
      }
      const user = await storage.updateUser(userId, updates);
      req.user!.displayName = user.displayName;
      req.user!.profilePicture = user.profilePicture;
      res.json({ id: user.id, username: user.username, role: user.role, permissions: user.permissions, displayName: user.displayName, profilePicture: user.profilePicture });
    } catch (err) {
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // === User Management (Admin only) ===
  app.get("/api/users", requireAdmin, async (req, res) => {
    const users = await storage.getUsers();
    res.json(users.map(u => ({ id: u.id, username: u.username, role: u.role, permissions: u.permissions, displayName: u.displayName, profilePicture: u.profilePicture })));
  });

  app.post("/api/users", requireAdmin, async (req, res) => {
    try {
      const { username, password, role, permissions } = req.body;
      if (!username || !password) return res.status(400).json({ message: "Username and password required" });
      const existing = await storage.getUserByUsername(username);
      if (existing) return res.status(400).json({ message: "Username already exists" });
      const hashed = await hashPassword(password);
      const user = await storage.createUser({
        username,
        password: hashed,
        role: role || "user",
        permissions: permissions || [],
      });
      res.status(201).json({ id: user.id, username: user.username, role: user.role, permissions: user.permissions });
    } catch (err) {
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { username, password, role, permissions, displayName, profilePicture } = req.body;
      const updates: any = {};
      if (username) updates.username = username;
      if (password) updates.password = await hashPassword(password);
      if (role) updates.role = role;
      if (permissions !== undefined) updates.permissions = permissions;
      if (displayName !== undefined) updates.displayName = displayName;
      if (profilePicture !== undefined) updates.profilePicture = profilePicture;
      const user = await storage.updateUser(id, updates);
      res.json({ id: user.id, username: user.username, role: user.role, permissions: user.permissions, displayName: user.displayName, profilePicture: user.profilePicture });
    } catch (err) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (req.user?.id === id) return res.status(400).json({ message: "Cannot delete yourself" });
    await storage.deleteUser(id);
    res.status(204).send();
  });

  // === Students ===
  app.get(api.students.list.path, requireAuth, async (req, res) => {
    const students = await storage.getStudents();
    res.json(students);
  });

  app.patch(api.students.update.path, requireFeature("students"), async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.students.update.input.parse(req.body);
      const student = await storage.updateStudent(id, input);
      res.json(student);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.students.create.path, requireFeature("students"), async (req, res) => {
    try {
      const input = api.students.create.input.parse(req.body);
      const student = await storage.createStudent(input);
      res.status(201).json(student);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.post(api.students.bulkCreate.path, requireFeature("students"), async (req, res) => {
    try {
      const input = api.students.bulkCreate.input.parse(req.body);
      const students = await storage.createStudentsBulk(input);
      res.status(201).json({ count: students.length });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.students.deleteOne.path, requireFeature("students"), async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid student ID" });
    await storage.deleteStudent(id);
    res.status(204).send();
  });

  app.delete(api.students.deleteAll.path, requireFeature("students"), async (req, res) => {
    await storage.deleteAllStudents();
    res.status(204).send();
  });

  // === Rooms ===
  app.get(api.rooms.list.path, requireAuth, async (req, res) => {
    const rooms = await storage.getRooms();
    res.json(rooms);
  });

  app.post(api.rooms.create.path, requireFeature("rooms"), async (req, res) => {
    try {
      const input = api.rooms.create.input.parse(req.body);
      const room = await storage.createRoom(input);
      res.status(201).json(room);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.rooms.delete.path, requireFeature("rooms"), async (req, res) => {
    await storage.deleteRoom(Number(req.params.id));
    res.status(204).send();
  });

  // === Allocations ===
  app.get(api.allocations.list.path, requireAuth, async (req, res) => {
    const allocs = await storage.getAllocations();
    res.json(allocs);
  });

  app.delete(api.allocations.clear.path, requireFeature("seating-plan"), async (req, res) => {
    await storage.clearAllocations();
    res.status(204).send();
  });

  app.post(api.allocations.swap.path, requireFeature("seating-plan"), async (req, res) => {
    try {
      const { allocationId, targetRoomId, targetRow, targetSeat } = api.allocations.swap.input.parse(req.body);
      
      const sourceAlloc = (await storage.getAllocations()).find(a => a.id === allocationId);
      if (!sourceAlloc) return res.status(404).json({ message: "Source allocation not found" });

      const targetAlloc = await storage.getAllocationBySeat(targetRoomId, targetRow, targetSeat);
      
      if (targetAlloc) {
        // Swap
        await storage.updateAllocation(sourceAlloc.id, {
          roomId: targetRoomId,
          row: targetRow,
          seat: targetSeat,
          isLocked: true
        });
        await storage.updateAllocation(targetAlloc.id, {
          roomId: sourceAlloc.roomId,
          row: sourceAlloc.row,
          seat: sourceAlloc.seat,
          isLocked: true
        });
      } else {
        // Just Move
        await storage.updateAllocation(sourceAlloc.id, {
          roomId: targetRoomId,
          row: targetRow,
          seat: targetSeat,
          isLocked: true
        });
      }

      res.json({ message: "Swap successful" });
    } catch (err) {
      res.status(400).json({ message: "Swap failed" });
    }
  });

  app.post(api.allocations.assignToRoom.path, requireFeature("seating-plan"), async (req, res) => {
    try {
      const { studentId, roomId } = api.allocations.assignToRoom.input.parse(req.body);
      
      // Remove any existing allocation for this student
      await storage.deleteAllocationByStudent(studentId);
      
      // Find the room to get dimensions
      const allRooms = await storage.getRooms();
      const room = allRooms.find(r => r.id === roomId);
      if (!room) return res.status(400).json({ message: "Room not found" });
      
      // Find first empty seat in the room
      const emptySeat = await storage.getFirstEmptySeat(roomId, room.rows, room.seatsPerRow);
      if (!emptySeat) return res.status(400).json({ message: "Room is full" });
      
      // Create the allocation
      await storage.createAllocation({
        studentId,
        roomId,
        row: emptySeat.row,
        seat: emptySeat.seat,
        isLocked: true
      });
      
      res.json({ message: "Student assigned to room" });
    } catch (err) {
      res.status(400).json({ message: "Assignment failed" });
    }
  });

  app.post(api.allocations.generate.path, requireFeature("seating-plan"), async (req, res) => {
    try {
      const { resetExisting } = req.body;

      // When generating, we keep 'locked' allocations and fill around them
      const existingAllocs = await storage.getAllocations();
      const lockedAllocations = existingAllocs.filter(a => a.isLocked);
      
      if (resetExisting) {
        await storage.clearAllocations(false); // Wipe everything
      } else {
        await storage.clearAllocations(true); // Keep locked
      }

      const allStudents = await storage.getStudents();
      const allRooms = await storage.getRooms();

      if (allStudents.length === 0 || allRooms.length === 0) {
        return res.status(400).json({ message: "No students or rooms available" });
      }

      const newAllocations: InsertAllocation[] = [];
      const assignedStudentIds = new Set<number>();
      const roomOccupancy = new Map<string, boolean>();

      // 1. Re-add locked allocations
      lockedAllocations.forEach(a => {
        newAllocations.push({
          studentId: a.studentId,
          roomId: a.roomId,
          row: a.row,
          seat: a.seat,
          isLocked: true
        });
        assignedStudentIds.add(a.studentId);
        roomOccupancy.set(`${a.roomId}-${a.row}-${a.seat}`, true);
      });

      // 2. Prepare pools
      const remainingStudents = allStudents.filter(s => !assignedStudentIds.has(s.id));
      const class23Students = remainingStudents.filter(s => s.classLevel === 2 || s.classLevel === 3);
      const girlsClass4Plus = remainingStudents.filter(s => s.gender === 'Girl' && s.classLevel >= 4);
      const boysClass4Plus = remainingStudents.filter(s => s.gender === 'Boy' && s.classLevel >= 4);

      const girlsRooms = allRooms.filter(r => r.block === 'Girls');
      const boysRooms = allRooms.filter(r => r.block === 'Boys');

      const class23ExclusiveRoomIds = new Set<number>();

      const getRoomCurrentCount = (roomId: number) => {
        let count = 0;
        newAllocations.forEach(a => { if (a.roomId === roomId) count++; });
        return count;
      };

      const findNextSeat = (roomId: number, room: Room) => {
        for (let r = 1; r <= room.rows; r++) {
          for (let s = 1; s <= room.seatsPerRow; s++) {
            if (!roomOccupancy.has(`${roomId}-${r}-${s}`)) {
              return { row: r, seat: s };
            }
          }
        }
        return null;
      };

      const placeStudent = (student: Student, roomId: number, room: Room) => {
        const seat = findNextSeat(roomId, room);
        if (!seat) return false;
        newAllocations.push({ studentId: student.id, roomId: roomId, row: seat.row, seat: seat.seat, isLocked: false });
        roomOccupancy.set(`${roomId}-${seat.row}-${seat.seat}`, true);
        assignedStudentIds.add(student.id);
        return true;
      };

      // === STEP 1: Place Class 2+3 students (both genders) in exclusive halls ===
      // Mix class 2 and 3 randomly — no other classes in these halls
      const ROOM_TARGET_MIN = 26;
      const ROOM_TARGET_MAX = 28;
      if (class23Students.length > 0) {
        const mixed23 = shuffle([...class23Students]);

        // Determine how many halls needed for class 2+3 (target 26-28 per room)
        let hallsNeeded = Math.ceil(mixed23.length / ROOM_TARGET_MAX);
        if (hallsNeeded < 1) hallsNeeded = 1;
        // Increase halls if average would exceed max
        while (hallsNeeded < girlsRooms.length && Math.ceil(mixed23.length / hallsNeeded) > ROOM_TARGET_MAX) {
          hallsNeeded++;
        }
        const class23Rooms = girlsRooms.slice(0, Math.min(hallsNeeded, girlsRooms.length));

        for (const room of class23Rooms) {
          class23ExclusiveRoomIds.add(room.id);
        }

        // Distribute evenly across the allocated rooms
        const perRoom = Math.floor(mixed23.length / class23Rooms.length);
        const extra = mixed23.length % class23Rooms.length;
        let idx = 0;
        for (let ri = 0; ri < class23Rooms.length; ri++) {
          const room = class23Rooms[ri];
          const count = perRoom + (ri < extra ? 1 : 0);
          for (let j = 0; j < count && idx < mixed23.length; j++) {
            placeStudent(mixed23[idx++], room.id, room);
          }
        }
      }

      // === STEP 2: Place Class 4-10 Girls in remaining Girls halls ===
      const girlsAvailableRooms = girlsRooms.filter(r => !class23ExclusiveRoomIds.has(r.id));
      assignClass4to10(girlsClass4Plus, girlsAvailableRooms);

      // === STEP 3: Place Class 4-10 Boys in Boys halls ===
      assignClass4to10(boysClass4Plus, boysRooms);

      function assignClass4to10(studentPool: Student[], rooms: Room[]) {
        if (rooms.length === 0 || studentPool.length === 0) return;

        const students = studentPool.filter(s => !assignedStudentIds.has(s.id));
        if (students.length === 0) return;

        // Calculate how many rooms to use — target 26-28 per room
        const totalStudents = students.length;
        let numRooms = rooms.length;
        // Reduce rooms only if we can still fit everyone at ROOM_TARGET_MAX
        while (numRooms > 1 && Math.ceil(totalStudents / (numRooms - 1)) <= ROOM_TARGET_MAX) {
          numRooms--;
        }
        // Make sure we don't exceed ROOM_TARGET_MAX per room — add rooms if needed
        while (numRooms < rooms.length && Math.ceil(totalStudents / numRooms) > ROOM_TARGET_MAX) {
          numRooms++;
        }
        const activeRooms = rooms.slice(0, numRooms);
        const perRoom = Math.floor(totalStudents / numRooms);
        const extraRooms = totalStudents % numRooms;
        // Each room gets perRoom students, first extraRooms rooms get +1

        // Group by class+section for anti-cheating distribution
        const sectionGroups = new Map<string, Student[]>();
        for (const s of students) {
          const key = `${s.classLevel}-${s.section || 'none'}`;
          if (!sectionGroups.has(key)) sectionGroups.set(key, []);
          sectionGroups.get(key)!.push(s);
        }
        for (const [key, group] of sectionGroups) {
          sectionGroups.set(key, shuffle(group));
        }

        // Track section counts per room
        const roomSectionCounts = new Map<string, number>();
        const getRoomSectionKey = (roomId: number, classLevel: number, section: string | null) =>
          `${roomId}-${classLevel}-${section || 'none'}`;

        for (const a of lockedAllocations) {
          const student = allStudents.find(s => s.id === a.studentId);
          if (student && rooms.some(r => r.id === a.roomId)) {
            const sKey = getRoomSectionKey(a.roomId, student.classLevel, student.section);
            roomSectionCounts.set(sKey, (roomSectionCounts.get(sKey) || 0) + 1);
          }
        }

        const sectionKeys = shuffle([...sectionGroups.keys()]);
        const sectionQueues = new Map<string, Student[]>();
        for (const key of sectionKeys) {
          sectionQueues.set(key, [...(sectionGroups.get(key) || [])]);
        }

        const hasStudentsLeft = () => {
          for (const [, q] of sectionQueues) { if (q.length > 0) return true; }
          return false;
        };

        const fillRoomToTarget = (room: Room, target: number, maxPerSection: number) => {
          let placedAny = true;
          while (getRoomCurrentCount(room.id) < target && placedAny) {
            placedAny = false;
            for (const key of sectionKeys) {
              if (getRoomCurrentCount(room.id) >= target) break;
              const queue = sectionQueues.get(key);
              if (!queue || queue.length === 0) continue;
              const classLevel = parseInt(key.split('-')[0]);
              const maxForClass = classLevel >= 9 ? Math.min(maxPerSection, 2) : maxPerSection;
              const student = queue[0];
              const sectionKey = getRoomSectionKey(room.id, classLevel, student.section);
              const sectionCount = roomSectionCounts.get(sectionKey) || 0;
              if (sectionCount < maxForClass) {
                if (placeStudent(student, room.id, room)) {
                  queue.shift();
                  roomSectionCounts.set(sectionKey, sectionCount + 1);
                  placedAny = true;
                }
              }
            }
          }
        };

        // Distribute students evenly across active rooms with progressive section limits
        for (let ri = 0; ri < activeRooms.length; ri++) {
          const room = activeRooms[ri];
          if (!hasStudentsLeft()) break;
          const target = perRoom + (ri < extraRooms ? 1 : 0);

          fillRoomToTarget(room, target, 2);
          fillRoomToTarget(room, target, 3);
          fillRoomToTarget(room, target, 4);
          fillRoomToTarget(room, target, 5);
          fillRoomToTarget(room, target, 6);
        }

        // Final sweep: place any remaining — fill rooms with fewest students first
        if (hasStudentsLeft()) {
          const sortedRooms = [...activeRooms].sort((a, b) => getRoomCurrentCount(a.id) - getRoomCurrentCount(b.id));
          for (const room of sortedRooms) {
            if (!hasStudentsLeft()) break;
            fillRoomToTarget(room, ROOM_TARGET_MAX, 50);
          }
        }

        // Emergency sweep: if still students left, force-place them ignoring section limits
        if (hasStudentsLeft()) {
          for (const room of [...activeRooms].sort((a, b) => getRoomCurrentCount(a.id) - getRoomCurrentCount(b.id))) {
            if (!hasStudentsLeft()) break;
            for (const key of sectionKeys) {
              const queue = sectionQueues.get(key);
              if (!queue || queue.length === 0) continue;
              while (queue.length > 0 && getRoomCurrentCount(room.id) < ROOM_TARGET_MAX) {
                const student = queue.shift()!;
                placeStudent(student, room.id, room);
              }
            }
          }
        }
      }

      if (newAllocations.length > 0) {
        await storage.createAllocationsBulk(newAllocations);
      }

      res.status(201).json({ message: "Generated", count: newAllocations.length });
    } catch (err) {
      res.status(500).json({ message: "Generation failed" });
    }
  });

  // === Teachers ===
  app.get(api.teachers.list.path, requireAuth, async (req, res) => {
    const t = await storage.getTeachers();
    res.json(t);
  });

  app.post(api.teachers.create.path, requireFeature("teachers"), async (req, res) => {
    try {
      const input = api.teachers.create.input.parse(req.body);
      const teacher = await storage.createTeacher(input);
      res.status(201).json(teacher);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.post(api.teachers.bulkCreate.path, requireFeature("teachers"), async (req, res) => {
    try {
      const input = api.teachers.bulkCreate.input.parse(req.body);
      const created = await storage.createTeachersBulk(input);
      res.status(201).json({ count: created.length });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete(api.teachers.delete.path, requireFeature("teachers"), async (req, res) => {
    await storage.deleteTeacher(Number(req.params.id));
    res.status(204).send();
  });

  app.delete(api.teachers.deleteAll.path, requireFeature("teachers"), async (req, res) => {
    await storage.deleteAllTeachers();
    res.status(204).send();
  });

  // === Exam Periods ===
  app.get(api.examPeriods.list.path, requireAuth, async (req, res) => {
    const periods = await storage.getExamPeriods();
    res.json(periods);
  });

  app.post(api.examPeriods.create.path, requireFeature("duties"), async (req, res) => {
    try {
      const input = api.examPeriods.create.input.parse(req.body);
      const period = await storage.createExamPeriod(input);
      res.status(201).json(period);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete(api.examPeriods.delete.path, requireFeature("duties"), async (req, res) => {
    await storage.deleteExamPeriod(Number(req.params.id));
    res.status(204).send();
  });

  // === Exam Days ===
  app.get(api.examDays.list.path, requireAuth, async (req, res) => {
    const days = await storage.getExamDays();
    res.json(days);
  });

  app.post(api.examDays.create.path, requireFeature("duties"), async (req, res) => {
    try {
      const input = api.examDays.create.input.parse(req.body);
      const day = await storage.createExamDay(input);
      res.status(201).json(day);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete(api.examDays.delete.path, requireFeature("duties"), async (req, res) => {
    await storage.deleteExamDay(Number(req.params.id));
    res.status(204).send();
  });

  // === Duty Assignments ===
  app.get(api.duties.list.path, requireAuth, async (req, res) => {
    const duties = await storage.getDutyAssignments();
    res.json(duties);
  });

  app.delete(api.duties.clear.path, requireFeature("duties"), async (req, res) => {
    await storage.clearDutyAssignments();
    res.status(204).send();
  });

  app.post(api.duties.generate.path, requireFeature("duties"), async (req, res) => {
    try {
      const { examPeriodId } = api.duties.generate.input.parse(req.body);

      const allTeachers = await storage.getTeachers();
      const allRooms = await storage.getRooms();
      const days = await storage.getExamDaysByPeriod(examPeriodId);

      if (allTeachers.length === 0) return res.status(400).json({ message: "No teachers available" });
      if (allRooms.length === 0) return res.status(400).json({ message: "No rooms available" });
      if (days.length === 0) return res.status(400).json({ message: "No exam days configured for this period" });

      const dayIds = days.map(d => d.id);
      await storage.clearDutyAssignmentsByDays(dayIds);

      const sortedRooms = [...allRooms].sort((a, b) => {
        const numA = parseInt(a.name.replace(/\D/g, '') || '0');
        const numB = parseInt(b.name.replace(/\D/g, '') || '0');
        return numA - numB;
      });

      const boysRooms = sortedRooms.filter(r => r.block === 'Boys');
      const girlsRooms = sortedRooms.filter(r => r.block === 'Girls');
      const totalRooms = sortedRooms.length;
      const totalTeachers = allTeachers.length;
      const totalDays = days.length;

      const assignments: InsertDutyAssignment[] = [];
      const teacherDutyCounts = new Map<number, number>();
      const teacherWingHistory = new Map<number, { boys: number; girls: number }>();
      allTeachers.forEach(t => {
        teacherDutyCounts.set(t.id, 0);
        teacherWingHistory.set(t.id, { boys: 0, girls: 0 });
      });

      for (let dayIdx = 0; dayIdx < days.length; dayIdx++) {
        const day = days[dayIdx];
        const assignedToday = new Set<number>();

        const roomsPerDay = Math.min(totalRooms, totalTeachers);

        const roomOrder = dayIdx % 2 === 0
          ? [...boysRooms, ...girlsRooms]
          : [...girlsRooms, ...boysRooms];

        for (const room of roomOrder) {
          if (assignedToday.size >= roomsPerDay) break;

          const availableTeachers = allTeachers.filter(t => !assignedToday.has(t.id));
          if (availableTeachers.length === 0) break;

          const minCount = Math.min(...availableTeachers.map(t => teacherDutyCounts.get(t.id)!));
          const minCountTeachers = availableTeachers.filter(t => teacherDutyCounts.get(t.id) === minCount);

          let bestTeacher;
          if (room.block === 'Boys') {
            minCountTeachers.sort((a, b) => {
              const aHist = teacherWingHistory.get(a.id)!;
              const bHist = teacherWingHistory.get(b.id)!;
              return (aHist.boys - aHist.girls) - (bHist.boys - bHist.girls);
            });
          } else {
            minCountTeachers.sort((a, b) => {
              const aHist = teacherWingHistory.get(a.id)!;
              const bHist = teacherWingHistory.get(b.id)!;
              return (aHist.girls - aHist.boys) - (bHist.girls - bHist.boys);
            });
          }
          const topCandidates = minCountTeachers.slice(0, Math.max(3, Math.ceil(minCountTeachers.length / 2)));
          bestTeacher = shuffle(topCandidates)[0];

          assignments.push({
            examDayId: day.id,
            roomId: room.id,
            teacherId: bestTeacher.id,
          });
          assignedToday.add(bestTeacher.id);
          teacherDutyCounts.set(bestTeacher.id, (teacherDutyCounts.get(bestTeacher.id) || 0) + 1);
          const hist = teacherWingHistory.get(bestTeacher.id)!;
          if (room.block === 'Boys') hist.boys++;
          else hist.girls++;
        }
      }

      const created = await storage.createDutyAssignmentsBulk(assignments);
      res.status(201).json({ message: "Duties assigned", count: created.length });
    } catch (err) {
      res.status(500).json({ message: "Duty generation failed" });
    }
  });

  // === Class Sections ===
  app.get("/api/class-sections", requireAuth, async (req, res) => {
    const sections = await storage.getClassSections();
    res.json(sections);
  });

  // === Paper Checkers ===
  app.get("/api/paper-checkers/:examPeriodId", requireFeature("paper-tracking"), async (req, res) => {
    const examPeriodId = Number(req.params.examPeriodId);
    const checkers = await storage.getPaperCheckers(examPeriodId);
    res.json(checkers);
  });

  app.post("/api/paper-checkers", requireFeature("paper-tracking"), async (req, res) => {
    try {
      const { examPeriodId, subject, classLevel, checkerName, recheckerName } = req.body;
      if (!examPeriodId || !subject || !classLevel || !checkerName || !recheckerName) {
        return res.status(400).json({ message: "All fields required" });
      }
      const checker = await storage.createPaperChecker({ examPeriodId, subject, classLevel, checkerName, recheckerName });
      res.status(201).json(checker);
    } catch (err) {
      res.status(500).json({ message: "Failed to create checker" });
    }
  });

  app.post("/api/paper-checkers/bulk", requireFeature("paper-tracking"), async (req, res) => {
    try {
      const checkers = req.body;
      if (!Array.isArray(checkers) || checkers.length === 0) {
        return res.status(400).json({ message: "Array of checkers required" });
      }
      const valid = checkers.filter((c: any) =>
        c.examPeriodId && c.subject && c.classLevel && c.checkerName && c.recheckerName
      ).map((c: any) => ({
        examPeriodId: Number(c.examPeriodId),
        subject: String(c.subject).trim(),
        classLevel: Number(c.classLevel),
        checkerName: String(c.checkerName).trim(),
        recheckerName: String(c.recheckerName).trim(),
      }));
      if (valid.length === 0) {
        return res.status(400).json({ message: "No valid checkers in the array" });
      }
      const created = await storage.createPaperCheckersBulk(valid);
      res.status(201).json({ count: created.length });
    } catch (err) {
      res.status(500).json({ message: "Failed to import checkers" });
    }
  });

  app.delete("/api/paper-checkers/:id", requireFeature("paper-tracking"), async (req, res) => {
    await storage.deletePaperChecker(Number(req.params.id));
    res.status(204).send();
  });

  app.delete("/api/paper-checkers/all/:examPeriodId", requireFeature("paper-tracking"), async (req, res) => {
    await storage.deleteAllPaperCheckers(Number(req.params.examPeriodId));
    res.status(204).send();
  });

  // === Paper Tracking ===
  app.get("/api/paper-tracking/:examPeriodId", requireFeature("paper-tracking"), async (req, res) => {
    const examPeriodId = Number(req.params.examPeriodId);
    const tracking = await storage.getPaperTracking(examPeriodId);
    res.json(tracking);
  });

  app.get("/api/paper-tracking-by-day/:examDayId", requireFeature("paper-tracking"), async (req, res) => {
    const examDayId = Number(req.params.examDayId);
    const tracking = await storage.getPaperTrackingByDay(examDayId);
    res.json(tracking);
  });

  app.post("/api/paper-tracking", requireFeature("paper-tracking"), async (req, res) => {
    try {
      const { examDayId, classLevel } = req.body;
      if (!examDayId || classLevel === undefined || classLevel === null) {
        return res.status(400).json({ message: "examDayId and classLevel are required" });
      }
      const tracking = await storage.createPaperTracking({
        examDayId: Number(examDayId),
        classLevel: Number(classLevel),
        section: req.body.section || null,
        subject: req.body.subject || null,
        totalPapers: Number(req.body.totalPapers || 0),
        checkerName: req.body.checkerName || null,
        recheckerName: req.body.recheckerName || null,
        issuedToChecker: !!req.body.issuedToChecker,
        issuedDate: req.body.issuedDate || null,
        returnedFromChecker: !!req.body.returnedFromChecker,
        returnedDate: req.body.returnedDate || null,
        issuedToRechecker: !!req.body.issuedToRechecker,
        reissuedDate: req.body.reissuedDate || null,
        returnedFromRechecker: !!req.body.returnedFromRechecker,
        returnedAfterRecheckDate: req.body.returnedAfterRecheckDate || null,
      });
      res.status(201).json(tracking);
    } catch (err) {
      res.status(500).json({ message: "Failed to create tracking record" });
    }
  });

  app.patch("/api/paper-tracking/:id", requireFeature("paper-tracking"), async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await storage.updatePaperTracking(id, req.body);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to update tracking" });
    }
  });

  return httpServer;
}
