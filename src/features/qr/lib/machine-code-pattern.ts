/** Matches machine codes allowed in forms and QR payloads. */
export const MACHINE_CODE_PATTERN =
  /^[A-Za-z0-9][A-Za-z0-9._-]{2,31}$/

export function isValidMachineCode(value: string): boolean {
  return MACHINE_CODE_PATTERN.test(value.trim())
}

export function normalizeMachineCodeInput(value: string): string {
  return value.trim()
}