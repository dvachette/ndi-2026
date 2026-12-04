// zod, configured before any schema is built: zod reads the setting when a schema is created,
// so every module of this package imports z from here, never from 'zod' directly.
import { z } from 'zod'

// No code generation: zod would otherwise probe `new Function`, which the web app's CSP blocks
// (and reports in the console). Parsing stays fast enough for these small payloads.
z.config({ jitless: true })

export { z }
