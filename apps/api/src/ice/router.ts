import { createHmac } from 'node:crypto'
import express from 'express'
import type { IceServer, IceServersResponse } from '@ndi-2026/shared'

export interface IceOptions {
  /** Public STUN servers, always given. */
  stunUrls: readonly string[]
  /** TURN servers (coturn); given only with a secret. */
  turnUrls: readonly string[]
  /** coturn's static-auth-secret: never sent, only used to sign temporary credentials. */
  turnSecret?: string | undefined
  /** Validity of the credentials, in seconds. */
  ttlSeconds: number
}

/**
 * Temporary TURN credentials (coturn's "TURN REST API", use-auth-secret): the username is the
 * expiry time, the password its HMAC-SHA1 with the shared secret. coturn checks both.
 */
export function turnCredentials(
  secret: string,
  ttlSeconds: number,
  now = Date.now(),
): { username: string; credential: string } {
  const username = String(Math.floor(now / 1000) + ttlSeconds)
  const credential = createHmac('sha1', secret).update(username).digest('base64')
  return { username, credential }
}

export function iceServers(options: IceOptions, now = Date.now()): IceServersResponse {
  const servers: IceServer[] = []
  if (options.stunUrls.length) servers.push({ urls: [...options.stunUrls] })
  if (!options.turnSecret || !options.turnUrls.length) return { iceServers: servers, ttlSeconds: 0 }
  servers.push({
    urls: [...options.turnUrls],
    ...turnCredentials(options.turnSecret, options.ttlSeconds, now),
  })
  return { iceServers: servers, ttlSeconds: options.ttlSeconds }
}

export function createIceRouter(options: IceOptions): express.Router {
  const router = express.Router()
  router.get('/', (_req, res) => {
    // Fresh credentials on every call: never cached by a browser or a proxy
    res.set('Cache-Control', 'no-store')
    res.json(iceServers(options))
  })
  return router
}
