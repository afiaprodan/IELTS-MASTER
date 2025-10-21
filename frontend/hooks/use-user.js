import { fetcher } from "@/lib/api";
import useSWR from "swr";

export default function useUser() {
  const { data, error, isLoading, mutate } = useSWR("/user", fetcher);
  return {
    user: data,
    isLoading,
    isError: error,
    mutate,
  };
}
