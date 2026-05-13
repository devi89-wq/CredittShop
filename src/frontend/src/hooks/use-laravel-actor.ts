import { createActor } from "@/backend";

const actor = createActor();

export function useLaravelActor() {
  return {
    actor,
    isFetching: false,
  };
}
