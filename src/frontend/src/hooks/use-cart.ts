import type { CartItemWithProduct } from "@/backend";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";

export function useCart() {
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated } = useAuth();

  const query = useQuery<CartItemWithProduct[]>({
    queryKey: ["cart"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCart();
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  const cartCount =
    query.data?.reduce((sum, item) => sum + Number(item.quantity), 0) ?? 0;

  return {
    ...query,
    cartCount,
  };
}
