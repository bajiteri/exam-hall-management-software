
import { z } from 'zod';
import { insertStudentSchema, insertRoomSchema, insertTeacherSchema, insertExamPeriodSchema, insertExamDaySchema, students, rooms, allocations, teachers, examPeriods, examDays, dutyAssignments } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  students: {
    list: {
      method: 'GET' as const,
      path: '/api/students',
      responses: {
        200: z.array(z.custom<typeof students.$inferSelect>()),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/students/:id',
      input: insertStudentSchema.partial(),
      responses: {
        200: z.custom<typeof students.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/students',
      input: insertStudentSchema,
      responses: {
        201: z.custom<typeof students.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    bulkCreate: {
      method: 'POST' as const,
      path: '/api/students/bulk',
      input: z.array(insertStudentSchema),
      responses: {
        201: z.object({ count: z.number() }),
        400: errorSchemas.validation,
      },
    },
    deleteOne: {
      method: 'DELETE' as const,
      path: '/api/students/:id',
      responses: {
        204: z.void(),
      },
    },
    deleteAll: {
      method: 'DELETE' as const,
      path: '/api/students',
      responses: {
        204: z.void(),
      },
    },
  },
  rooms: {
    list: {
      method: 'GET' as const,
      path: '/api/rooms',
      responses: {
        200: z.array(z.custom<typeof rooms.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/rooms',
      input: insertRoomSchema,
      responses: {
        201: z.custom<typeof rooms.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/rooms/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  allocations: {
    list: {
      method: 'GET' as const,
      path: '/api/allocations',
      responses: {
        200: z.array(z.custom<typeof allocations.$inferSelect & { student: typeof students.$inferSelect, room: typeof rooms.$inferSelect }>()),
      },
    },
    generate: {
      method: 'POST' as const,
      path: '/api/allocations/generate',
      input: z.object({ resetExisting: z.boolean() }),
      responses: {
        201: z.object({ message: z.string(), count: z.number() }),
        400: z.object({ message: z.string() }),
      },
    },
    swap: {
      method: 'POST' as const,
      path: '/api/allocations/swap',
      input: z.object({
        allocationId: z.number(),
        targetRoomId: z.number(),
        targetRow: z.number(),
        targetSeat: z.number(),
      }),
      responses: {
        200: z.object({ message: z.string() }),
        400: z.object({ message: z.string() }),
      },
    },
    clear: {
      method: 'DELETE' as const,
      path: '/api/allocations',
      responses: {
        204: z.void(),
      },
    },
    assignToRoom: {
      method: 'POST' as const,
      path: '/api/allocations/assign',
      input: z.object({
        studentId: z.number(),
        roomId: z.number(),
      }),
      responses: {
        200: z.object({ message: z.string() }),
        400: z.object({ message: z.string() }),
      },
    },
  },
  teachers: {
    list: {
      method: 'GET' as const,
      path: '/api/teachers',
      responses: {
        200: z.array(z.custom<typeof teachers.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/teachers',
      input: insertTeacherSchema,
      responses: {
        201: z.custom<typeof teachers.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    bulkCreate: {
      method: 'POST' as const,
      path: '/api/teachers/bulk',
      input: z.array(insertTeacherSchema),
      responses: {
        201: z.object({ count: z.number() }),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/teachers/:id',
      responses: {
        204: z.void(),
      },
    },
    deleteAll: {
      method: 'DELETE' as const,
      path: '/api/teachers',
      responses: {
        204: z.void(),
      },
    },
  },
  examPeriods: {
    list: {
      method: 'GET' as const,
      path: '/api/exam-periods',
      responses: {
        200: z.array(z.custom<typeof examPeriods.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exam-periods',
      input: insertExamPeriodSchema,
      responses: {
        201: z.custom<typeof examPeriods.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/exam-periods/:id',
      responses: {
        204: z.void(),
      },
    },
  },
  examDays: {
    list: {
      method: 'GET' as const,
      path: '/api/exam-days',
      responses: {
        200: z.array(z.custom<typeof examDays.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exam-days',
      input: insertExamDaySchema,
      responses: {
        201: z.custom<typeof examDays.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/exam-days/:id',
      responses: {
        204: z.void(),
      },
    },
  },
  duties: {
    list: {
      method: 'GET' as const,
      path: '/api/duties',
      responses: {
        200: z.array(z.custom<typeof dutyAssignments.$inferSelect & { teacher: typeof teachers.$inferSelect, room: typeof rooms.$inferSelect, examDay: typeof examDays.$inferSelect }>()),
      },
    },
    generate: {
      method: 'POST' as const,
      path: '/api/duties/generate',
      input: z.object({ examPeriodId: z.number() }),
      responses: {
        201: z.object({ message: z.string(), count: z.number() }),
        400: z.object({ message: z.string() }),
      },
    },
    clear: {
      method: 'DELETE' as const,
      path: '/api/duties',
      responses: {
        204: z.void(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type { 
  Student, InsertStudent, 
  Room, InsertRoom, 
  Allocation, InsertAllocation, 
  AllocationWithDetails,
  Teacher, InsertTeacher,
  ExamPeriod, InsertExamPeriod,
  ExamDay, InsertExamDay,
  DutyAssignment, InsertDutyAssignment,
  DutyAssignmentWithDetails,
  GeneratePlanRequest,
  SwapAllocationRequest
} from './schema';
