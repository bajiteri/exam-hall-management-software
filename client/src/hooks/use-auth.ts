import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest, getQueryFn } from "@/lib/queryClient";

export type AuthUser = {
  id: number;
  username: string;
  role: string;
  permissions: string[];
  displayName: string | null;
  profilePicture: string | null;
};

export function useAuth() {
  const { data: user, isLoading } = useQuery<AuthUser | null>({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    staleTime: Infinity,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", credentials);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.clear();
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const hasFeature = (feature: string): boolean => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return user.permissions.includes(feature);
  };

  const isAdmin = user?.role === "admin";

  return {
    user,
    isLoading,
    isAdmin,
    hasFeature,
    login: loginMutation,
    logout: logoutMutation,
  };
}
