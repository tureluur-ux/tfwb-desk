import { verify } from 'node:crypto'

export interface LicensePayload {
  product: 'omnidesk'
  licenseId: string
  issuedAt: string
  expiresAt?: string
  email?: string
}

export interface SignedLicense {
  payload: string
  signature: string
}

export type LicenseResult =
  | { valid: true; license: LicensePayload }
  | { valid: false; reason: string }

// Release builds must replace this with the vendor's existing public key. No issuer key is generated here.
export const LICENSE_PUBLIC_KEY_PEM = ''

export function verifyLicenseDocument(
  document: unknown,
  publicKey = LICENSE_PUBLIC_KEY_PEM,
  now = new Date(),
): LicenseResult {
  if (!publicKey.trim()) return { valid: false, reason: 'License verification is not configured for this build.' }
  if (!document || typeof document !== 'object') return { valid: false, reason: 'Invalid license document.' }

  const candidate = document as Partial<SignedLicense>
  if (typeof candidate.payload !== 'string' || typeof candidate.signature !== 'string') {
    return { valid: false, reason: 'Invalid license document.' }
  }

  try {
    const payloadBytes = Buffer.from(candidate.payload, 'base64url')
    const signature = Buffer.from(candidate.signature, 'base64url')
    if (payloadBytes.length === 0 || signature.length === 0) {
      return { valid: false, reason: 'Invalid license document.' }
    }
    if (!verify(null, payloadBytes, publicKey, signature)) {
      return { valid: false, reason: 'License signature is invalid.' }
    }

    const license = JSON.parse(payloadBytes.toString('utf8')) as Partial<LicensePayload>
    if (
      license.product !== 'omnidesk' ||
      typeof license.licenseId !== 'string' ||
      !license.licenseId.trim() ||
      typeof license.issuedAt !== 'string' ||
      Number.isNaN(Date.parse(license.issuedAt)) ||
      (license.expiresAt !== undefined &&
        (typeof license.expiresAt !== 'string' || Number.isNaN(Date.parse(license.expiresAt))))
    ) {
      return { valid: false, reason: 'License details are invalid.' }
    }
    if (Date.parse(license.issuedAt) > now.getTime()) {
      return { valid: false, reason: 'This license is not valid yet.' }
    }
    if (license.expiresAt && Date.parse(license.expiresAt) < now.getTime()) {
      return { valid: false, reason: 'This license has expired.' }
    }
    return { valid: true, license: license as LicensePayload }
  } catch {
    return { valid: false, reason: 'License signature or document could not be verified.' }
  }
}
