/**
 * A deep copy of plain JSON data, for tests that change a generated file's contents without touching the import
 * (2026-11-27: the registry and model-ability tests each carried their own copy of this).
 */
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
