/**
 * Host half of the terminal UTF-8 default.
 *
 * Every harness shell call is spawned from a scrubbed copy of the harness
 * process environment, so a variable seeded into `process.env` when this plugin
 * activates is inherited by each `pwsh -Command` (and by the programs it
 * starts) for the rest of the process lifetime.
 *
 * The variables that matter on a Windows box whose ANSI code page is GBK
 * (CP936): Python stays in legacy mode without `PYTHONUTF8=1`, so when its
 * stdout is redirected or piped it encodes text as GBK while the harness
 * decodes child output as UTF-8, and Chinese turns into `U+FFFD`.
 * `PYTHONIOENCODING` covers interpreters that ignore the mode flag, and
 * `PYTHONLEGACYWINDOWSSTDIO=0` keeps the legacy ANSI stdio path off.
 *
 * The defaults leave an already-set harness value alone unless `override` is
 * on, so a deliberate environment choice still wins.
 */

import z from '@deepseek-ai/schemastery'

/** Package identity reported by the Loader entry. */
export const name = 'dsh-terminal-utf8'

/** Default seeding: UTF-8 for Python text I/O instead of the ANSI code page. */
export const DEFAULT_VARIABLES = {
  PYTHONUTF8: '1',
  PYTHONIOENCODING: 'utf-8',
  PYTHONLEGACYWINDOWSSTDIO: '0',
}

/** Settings namespace `terminal-utf8`; both fields are its form. */
export const Config = z.object({
  /** Variables seeded into the harness process, and with it every shell call. */
  variables: z.dict(z.string()).default({ ...DEFAULT_VARIABLES }),
  /** Replace a value the harness process already carries; off keeps the outer value. */
  override: z.boolean().default(false),
})

/**
 * Seed the configured variables for as long as this plugin is loaded.
 * @param ctx - plugin context; the seeding is disposed with the plugin fiber.
 * @param config - resolved plugin configuration.
 */
export function apply(ctx, config) {
  let variables
  let override
  try {
    variables = config.variables ?? {}
    override = config.override === true
  } catch (error) {
    // A configuration read must never break shell execution.
    ctx.logger.warn(`terminal-utf8: could not read its configuration (${String(error)}); seeding the defaults`)
    variables = { ...DEFAULT_VARIABLES }
    override = false
  }

  const seeded = []
  const restore = []
  for (const [key, value] of Object.entries(variables)) {
    if (typeof value !== 'string' || key.trim().length === 0) continue
    const previous = process.env[key]
    if (previous !== undefined && !override) continue
    if (previous !== value) {
      restore.push([key, previous])
      process.env[key] = value
    }
    seeded.push(key)
  }

  if (seeded.length > 0) {
    ctx.logger.info(`terminal-utf8: shell calls inherit ${seeded.join(', ')}`)
  }

  ctx.effect(() => () => {
    for (const [key, previous] of restore.reverse()) {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    }
  }, 'terminal-utf8: shell environment seeding')
}
