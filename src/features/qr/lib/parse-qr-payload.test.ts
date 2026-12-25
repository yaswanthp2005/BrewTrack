import { describe, expect, it } from 'vitest'

import { parseMachineCodeFromQrPayload } from '@/features/qr/lib/parse-qr-payload'

describe('parseMachineCodeFromQrPayload', () => {
  it('accepts a plain machine code', () => {
    expect(parseMachineCodeFromQrPayload('BT-ABC12345')).toBe('BT-ABC12345')
  })

  it('accepts a relative scan path', () => {
    expect(parseMachineCodeFromQrPayload('/scan/BT-ABC12345')).toBe('BT-ABC12345')
  })

  it('rejects arbitrary URLs', () => {
    expect(
      parseMachineCodeFromQrPayload('https://evil.example/scan/BT-ABC12345'),
    ).toBeNull()
  })

  it('rejects non-scan paths on allowed origin', () => {
    expect(
      parseMachineCodeFromQrPayload('https://your-domain.com/machines/1'),
    ).toBeNull()
  })
})