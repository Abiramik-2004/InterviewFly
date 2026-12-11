
/** Best-effort removal of emails and phone numbers. Always review the result yourself. */
export function redactContact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, (m) => {
      const digits = m.replace(/\D/g, '').length

      return digits >= 10 && digits <= 15
        ? '[phone]'
        : m
    })
}
