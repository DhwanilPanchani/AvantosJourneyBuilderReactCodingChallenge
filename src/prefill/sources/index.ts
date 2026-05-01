import { registerDataSource } from "../dataSource";
import {
  directDependencySource,
  transitiveDependencySource,
} from "./formFieldSource";
import { globalDataSource } from "./globalSource";

let registered = false;

/**
 * Registers the built-in data sources exactly once. Call this at app boot
 * (or at the top of a test that needs them). Adding a new source means:
 *   1. Implement `PrefillDataSource` in a new file under `sources/`.
 *   2. Add one `registerDataSource(...)` line below.
 * Nothing else in the app changes.
 */
export function registerBuiltInDataSources(): void {
  if (registered) return;
  registered = true;
  registerDataSource(directDependencySource);
  registerDataSource(transitiveDependencySource);
  registerDataSource(globalDataSource);
}
