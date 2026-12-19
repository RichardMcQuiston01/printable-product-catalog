import type { CatalogError } from '../result.js';

/** Collects problems while validating so one pass can report all of them. */
export interface Issues {
  errors: CatalogError[];
  warnings: string[];
}

export function createIssues(): Issues {
  return { errors: [], warnings: [] };
}

export function addError(
  issues: Issues,
  code: string,
  path: string,
  message: string
): void {
  issues.errors.push({ code, path, message });
}

export function addWarning(
  issues: Issues,
  path: string,
  message: string
): void {
  issues.warnings.push(`${path}: ${message}`);
}

export type JsonObject = Record<string, unknown>;

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads a trimmed string field; reports a missing or mistyped value. */
export function readString(
  source: JsonObject,
  key: string,
  path: string,
  issues: Issues,
  required: boolean
): string | undefined {
  const value = source[key];
  const fieldPath = path === '' ? key : `${path}.${key}`;
  if (value === undefined || value === null) {
    if (required) {
      addError(
        issues,
        'missing-field',
        fieldPath,
        `"${fieldPath}" is required.`
      );
    }
    return undefined;
  }
  if (typeof value !== 'string') {
    addError(
      issues,
      'invalid-type',
      fieldPath,
      `"${fieldPath}" must be a string but was ${typeof value}.`
    );
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    if (required) {
      addError(
        issues,
        'missing-field',
        fieldPath,
        `"${fieldPath}" must not be empty.`
      );
    }
    return undefined;
  }
  return trimmed;
}

/** Reads an optional array field; reports a mistyped value. */
export function readArray(
  source: JsonObject,
  key: string,
  path: string,
  issues: Issues
): unknown[] {
  const value = source[key];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    const fieldPath = path === '' ? key : `${path}.${key}`;
    addError(
      issues,
      'invalid-type',
      fieldPath,
      `"${fieldPath}" must be an array but was ${typeof value}.`
    );
    return [];
  }
  return value;
}
