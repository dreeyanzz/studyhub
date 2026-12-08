import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  readCachedViewer,
  writeCachedViewer,
  type ResolvedViewer,
} from './top-bar-viewer-cache'

const host: ResolvedViewer = {
  status: 'host',
  displayName: 'Rosa Villanueva',
  email: 'rosa.host@example.test',
  avatarUrl: null,
  notifications: [],
}

function setCookie(value: string) {
  vi.stubGlobal('document', { cookie: value })
}

describe('top bar viewer cache', () => {
  beforeEach(() => writeCachedViewer(null))
  afterEach(() => {
    writeCachedViewer(null)
    vi.unstubAllGlobals()
  })

  it('returns the primed Host while the session cookie is present', () => {
    setCookie('theme=light; sb-abcdefgh-auth-token=base64-eyJ')
    writeCachedViewer(host)
    expect(readCachedViewer()).toEqual(host)
  })

  it('accepts a chunked session cookie', () => {
    setCookie('sb-abcdefgh-auth-token.0=base64-eyJ; sb-abcdefgh-auth-token.1=xyz')
    writeCachedViewer(host)
    expect(readCachedViewer()).toEqual(host)
  })

  it('drops a cached Host once Log out has deleted the session cookie', () => {
    setCookie('theme=light')
    writeCachedViewer(host)
    expect(readCachedViewer()).toBeNull()
    // Cleared, not only hidden: a later cookie does not bring the old identity back.
    setCookie('sb-abcdefgh-auth-token=base64-eyJ')
    expect(readCachedViewer()).toBeNull()
  })

  it('never returns a signed-in viewer on the server, where there is no document', () => {
    writeCachedViewer(host)
    expect(readCachedViewer()).toBeNull()
  })

  it('keeps a cached guest without a session cookie', () => {
    setCookie('')
    writeCachedViewer({ status: 'guest' })
    expect(readCachedViewer()).toEqual({ status: 'guest' })
  })
})
