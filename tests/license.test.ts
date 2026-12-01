import { generateKeyPairSync, sign } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { verifyLicenseDocument } from '../src/main/license'

const { privateKey, publicKey } = generateKeyPairSync('ed25519')
const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString()

function signPayload(payload: object): { payload: string; signature: string } {
  const bytes = Buffer.from(JSON.stringify(payload))
  return {
    payload: bytes.toString('base64url'),
    signature: sign(null, bytes, privateKey).toString('base64url'),
  }
}

describe('verifyLicenseDocument', () => {
  it('verifies a valid signed offline license', () => {
    const document = signPayload({
      product: 'omnidesk',
      licenseId: 'test-license',
      issuedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2027-01-01T00:00:00.000Z',
    })
    expect(verifyLicenseDocument(document, publicKeyPem, new Date('2026-12-01'))).toMatchObject({
      valid: true,
      license: { licenseId: 'test-license' },
    })
  })

  it('rejects tampering, expiry and an unconfigured release key', () => {
    const valid = signPayload({
      product: 'omnidesk',
      licenseId: 'test-license',
      issuedAt: '2025-01-01T00:00:00.000Z',
      expiresAt: '2025-12-31T00:00:00.000Z',
    })
    expect(verifyLicenseDocument({ ...valid, payload: `${valid.payload}x` }, publicKeyPem).valid).toBe(false)
    expect(verifyLicenseDocument(valid, publicKeyPem, new Date('2026-01-01'))).toMatchObject({
      valid: false,
      reason: 'This license has expired.',
    })
    expect(verifyLicenseDocument(valid)).toMatchObject({
      valid: false,
      reason: 'License verification is not configured for this build.',
    })
  })
})
