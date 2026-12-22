// Shared Upstash Redis client. Env vars:
//   UPSTASH_REDIS_REST_URL
//   UPSTASH_REDIS_REST_TOKEN
// Keys live under the `brandayPlanning:` prefix so this app can share the same
// Upstash database as the Studio Workload without colliding.
import { Redis } from "@upstash/redis";

let client: Redis | null = null;
export function redis(): Redis {
  if (!client) client = Redis.fromEnv();
  return client;
}

export const PLANNING_KEY = "brandayPlanning:state";
