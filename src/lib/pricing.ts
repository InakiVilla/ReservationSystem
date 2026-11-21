export type UserRole = 'student' | 'staff' | 'board' | 'admin'

export const ROLE_DISCOUNT: Record<UserRole, number> = {
  student: 0,
  staff: 0.2,
  board: 1,
  admin: 1,
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Display mirror of the SQL pricing in create_reservation. The server is the authority. */
export function priceQuote(items: { ratePhp: number | null }[], role: UserRole) {
  const subtotal = round2(items.reduce((sum, i) => sum + (i.ratePhp ?? 0), 0))
  const discount = round2(subtotal * ROLE_DISCOUNT[role])
  return { subtotal, discount, total: round2(subtotal - discount) }
}
