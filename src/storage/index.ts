import type { TodoRepository } from "../core";
import { createCapacitorDriver, isCapacitorNative } from "./capacitorDriver";
import { createSqlRepository } from "./sqlRepository";
import { createTauriDriver, isTauri } from "./tauriDriver";
import { createWebRepository } from "./webRepository";

export const repository: TodoRepository = isTauri()
  ? createSqlRepository(createTauriDriver())
  : isCapacitorNative()
    ? createSqlRepository(createCapacitorDriver())
    : createWebRepository();
