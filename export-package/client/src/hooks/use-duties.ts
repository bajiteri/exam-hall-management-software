import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { InsertExamPeriod, InsertExamDay } from "@shared/schema";

export function useExamPeriods() {
  return useQuery({
    queryKey: [api.examPeriods.list.path],
    queryFn: async () => {
      const res = await fetch(api.examPeriods.list.path);
      if (!res.ok) throw new Error("Failed to fetch exam periods");
      return res.json();
    },
  });
}

export function useCreateExamPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertExamPeriod) => {
      const res = await fetch(api.examPeriods.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create exam period");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.examPeriods.list.path] }),
  });
}

export function useDeleteExamPeriod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/exam-periods/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete exam period");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.examPeriods.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.examDays.list.path] });
    },
  });
}

export function useExamDays() {
  return useQuery({
    queryKey: [api.examDays.list.path],
    queryFn: async () => {
      const res = await fetch(api.examDays.list.path);
      if (!res.ok) throw new Error("Failed to fetch exam days");
      return res.json();
    },
  });
}

export function useCreateExamDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertExamDay) => {
      const res = await fetch(api.examDays.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create exam day");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.examDays.list.path] }),
  });
}

export function useDeleteExamDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/exam-days/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete exam day");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.examDays.list.path] }),
  });
}

export function useDutyAssignments() {
  return useQuery({
    queryKey: [api.duties.list.path],
    queryFn: async () => {
      const res = await fetch(api.duties.list.path);
      if (!res.ok) throw new Error("Failed to fetch duties");
      return res.json();
    },
  });
}

export function useGenerateDuties() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ examPeriodId }: { examPeriodId: number }) => {
      const res = await fetch(api.duties.generate.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examPeriodId }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate duties");
      }
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.duties.list.path] }),
  });
}

export function useClearDuties() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.duties.clear.path, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to clear duties");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.duties.list.path] }),
  });
}
