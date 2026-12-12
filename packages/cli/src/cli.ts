#!/usr/bin/env node
import { runCli } from './commands.js'

const exitCode = runCli(process.argv.slice(2))

if (exitCode !== 0) {
  process.exitCode = exitCode
}
