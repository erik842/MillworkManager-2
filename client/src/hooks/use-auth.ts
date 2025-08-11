import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: response, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  // Handle different response states
  const isAuthenticated = !!response && !response.pendingApproval;
  const isPendingApproval = !!response?.pendingApproval;
  const user = response?.user || response;

  return {
    user,
    isLoading,
    isAuthenticated,
    isPendingApproval,
    error,
  };
}