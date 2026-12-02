import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AppRole = "admin" | "lab_manager" | "member";

export function useRoles() {
  const { user, loading: authLoading } = useAuth();

  const query = useQuery({
    queryKey: ["user-roles", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<AppRole[]> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []).map((r) => r.role as AppRole);
    },
  });

  const roles: AppRole[] = user ? (query.data ?? []) : [];
  const isAdmin = roles.includes("admin");
  const isFaculty = roles.includes("lab_manager");
  const isManager = isAdmin || isFaculty;

  return {
    roles,
    loading: authLoading || (!!user && query.isLoading),
    isAdmin,
    isFaculty,
    isManager,
  };
}
