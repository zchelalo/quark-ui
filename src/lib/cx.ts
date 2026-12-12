export type ClassValue = string | false | null | undefined

/**
 * Joins truthy class names. Kept in the registry so copied components have no
 * runtime dependency on clsx or any other helper package.
 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ')
}
