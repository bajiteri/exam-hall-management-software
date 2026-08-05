import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type GeneratePlanRequest, type SwapAllocationRequest } from "@shared/routes";

export function useAllocations() {
  return useQuery({
    queryKey: [api.allocations.list.path],
    queryFn: async () => {
      const res = await fetch(api.allocations.list.path);
      if (!res.ok) throw new Error("Failed to fetch allocations");
      return api.allocations.list.responses[200].parse(await res.json());
    },
  });
}

export function useGenerateAllocations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ resetExisting }: { resetExisting: boolean }) => {
      const res = await fetch(api.allocations.generate.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetExisting }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate plan");
      }
      return api.allocations.generate.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.allocations.list.path] });
    },
  });
}

export function useSwapAllocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SwapAllocationRequest) => {
      const res = await fetch(api.allocations.swap.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to swap");
      }
      return api.allocations.swap.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.allocations.list.path] });
    },
  });
}

export function useClearAllocations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.allocations.clear.path, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to clear allocations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.allocations.list.path] });
    },
  });
}

export function useAssignStudentToRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ studentId, roomId }: { studentId: number, roomId: number }) => {
      const res = await fetch(api.allocations.assignToRoom.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, roomId }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to assign");
      }
      return api.allocations.assignToRoom.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.allocations.list.path] });
    },
  });
}
