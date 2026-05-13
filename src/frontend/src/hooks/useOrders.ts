import type { Order } from "@/backend";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";

export function useOrders() {
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated } = useAuth();

  return useQuery<Order[]>({
    queryKey: ["orders"],
    queryFn: async () => {
      if (!actor) return [];
      const orders = await actor.getOrders();
      return [...orders].sort(
        (a, b) => Number(b.createdAt) - Number(a.createdAt),
      );
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });
}

export function useOrder(orderId: bigint) {
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated } = useAuth();

  return useQuery<Order | null>({
    queryKey: ["orders", orderId.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getOrder(orderId);
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });
}
