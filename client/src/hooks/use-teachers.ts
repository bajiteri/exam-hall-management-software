import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { InsertTeacher } from "@shared/schema";

export function useTeachers() {
  return useQuery({
    queryKey: [api.teachers.list.path],
    queryFn: async () => {
      const res = await fetch(api.teachers.list.path);
      if (!res.ok) throw new Error("Failed to fetch teachers");
      return res.json();
    },
  });
}

export function useCreateTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTeacher) => {
      const res = await fetch(api.teachers.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create teacher");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.teachers.list.path] }),
  });
}

export function useBulkCreateTeachers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTeacher[]) => {
      const res = await fetch(api.teachers.bulkCreate.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to bulk create teachers");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.teachers.list.path] }),
  });
}

export function useDeleteTeacher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/teachers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete teacher");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.teachers.list.path] }),
  });
}

export function useDeleteAllTeachers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.teachers.deleteAll.path, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete teachers");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.teachers.list.path] }),
  });
}
