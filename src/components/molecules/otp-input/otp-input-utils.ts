export function defaultCellLabel(
  position: number,
  total: number,
  mode: 'numeric' | 'text',
): string {
  return `${mode === 'numeric' ? 'Dígito' : 'Carácter'} ${position} de ${total}`
}

export function sanitizeOtpValue(
  raw: string,
  length: number,
  mode: 'numeric' | 'text',
): string {
  const cleaned =
    mode === 'numeric' ? raw.replace(/\D/g, '') : raw.replace(/\s/g, '')
  return cleaned.slice(0, length)
}

export function toDraft(value: string, length: number): string[] {
  return Array.from({ length }, (_, index) => value[index] ?? '')
}
