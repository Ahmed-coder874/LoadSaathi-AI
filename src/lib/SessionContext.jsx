import { createContext, useContext } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getSession } from "@/lib/server-fns";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const fetchSession = useServerFn(getSession);
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ["session"],
    queryFn: () => fetchSession({ data: {} }),
    staleTime: 20000,
    retry: 1,
  });

  return (
    <SessionContext.Provider value={{ session: data, isLoading, refresh: refetch, error }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext) || { session: null, isLoading: true, refresh: () => {} };
}