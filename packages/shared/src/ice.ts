// WebRTC servers for the spectator mode, as served by GET /api/ice-servers.

/** Same shape as the DOM's RTCIceServer, without depending on the DOM types. */
export interface IceServer {
  urls: string | string[]
  username?: string
  credential?: string
}

export interface IceServersResponse {
  iceServers: IceServer[]
  /** How long the TURN credentials stay valid, in seconds (0: no TURN server configured). */
  ttlSeconds: number
}
