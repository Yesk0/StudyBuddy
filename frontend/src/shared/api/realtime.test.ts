import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectRealtime } from './realtime'

class FakeSocket {
  static last: FakeSocket
  readonly sent: string[] = []
  onopen: (() => void) | null = null
  onmessage: ((message: { data: string }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  readonly url: string

  constructor(url: string) {
    this.url = url
    FakeSocket.last = this
  }

  send(data: string) {
    this.sent.push(data)
  }

  close() {}
}

describe('connectRealtime', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends the token in the first frame, never in the URL', () => {
    vi.stubGlobal('WebSocket', FakeSocket)
    const onEvent = vi.fn()
    const stop = connectRealtime('secret-token', onEvent)
    const socket = FakeSocket.last

    expect(socket.url).toMatch(/\/api\/ws$/)
    expect(socket.url).not.toContain('secret-token')

    socket.onopen?.()
    expect(JSON.parse(socket.sent[0])).toEqual({ type: 'auth', token: 'secret-token' })

    socket.onmessage?.({ data: JSON.stringify({ type: 'ready', payload: null }) })
    socket.onmessage?.({ data: JSON.stringify({ type: 'message.created', payload: { id: 1 } }) })
    expect(onEvent).toHaveBeenCalledTimes(1)
    expect(onEvent).toHaveBeenCalledWith({ type: 'message.created', payload: { id: 1 } })
    stop()
  })
})
