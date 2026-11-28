import { randomInt } from 'node:crypto'

export const validLoyaltyCode = (value: unknown): value is string =>
  typeof value === 'string' && (/^\d{6}$/.test(value) || /^(?:reward:)?[A-Za-z0-9_-]{43}$/.test(value))

export const makeManualCode = (random: (max: number) => number = randomInt) =>
  String(random(1_000_000)).padStart(6, '0')
