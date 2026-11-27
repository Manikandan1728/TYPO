import crypto from 'crypto'

/**
 * Generates human-friendly 6-character room codes.
 * Omits ambiguous characters: 0, O, 1, I, L.
 * Character set: 31 unambiguous alphanumeric characters.
 */
const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function generateRoomCode(): string {
  const bytes = crypto.randomBytes(6)
  let code = ''
  for (let i = 0; i < 6; i++) {
    const idx = bytes[i] % ROOM_CODE_ALPHABET.length
    code += ROOM_CODE_ALPHABET[idx]
  }
  return code
}

/**
 * Normalizes user-input room code (trim, uppercase, strip dashes/spaces).
 */
export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase().replace(/[\s-]/g, '')
}
