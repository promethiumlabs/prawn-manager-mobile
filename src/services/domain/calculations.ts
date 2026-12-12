export {
  sumFeed,
  doc,
  cumulative,
  calculateLiveCumulative,
} from "../../shared";

import type { Account } from "../../shared";

/**
 * Validates tenant and actor authorization boundaries for mobile local store.
 */
export function authorized(actor: Account, tenantId: string, farmerId?: string): boolean {
  return (
    actor.active &&
    (actor.role === "SUPER_ADMIN" ||
      (actor.tenantId === tenantId && (actor.role === "MASTER" || actor.id === farmerId)))
  );
}
