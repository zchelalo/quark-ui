import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface Step {
  command: string
  result: string
}

export function sha256(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex')
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

export function createRunner(stagingDir: string, steps: Step[]) {
  return function run(
    command: string,
    args: string[],
    options: { cwd?: string; allowFailure?: boolean } = {},
  ): { status: number; output: string } {
    const result = spawnSync(command, args, {
      cwd: options.cwd ?? stagingDir,
      encoding: 'utf8',
      env: { ...process.env, CI: '1' },
    })
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
    steps.push({
      command: [command, ...args].join(' '),
      result: output.split('\n').slice(-12).join('\n'),
    })

    if (!options.allowFailure && result.status !== 0) {
      throw new Error(
        `Falló (${result.status}): ${command} ${args.join(' ')}\n${output}`,
      )
    }

    return { status: result.status ?? 1, output }
  }
}

export function copyFixture(fixtureDir: string, destination: string): void {
  cpSync(fixtureDir, destination, {
    recursive: true,
    filter: (source) => {
      const name = source.split('/').pop() ?? ''
      return !['node_modules', 'dist', 'package-lock.json'].includes(name)
    },
  })
}

export function listFiles(directory: string, prefix = ''): string[] {
  const output: string[] = []

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (
      [
        'node_modules',
        'dist',
        '.git',
        'playwright-report',
        'test-results',
      ].includes(entry.name)
    ) {
      continue
    }

    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
    const absolutePath = join(directory, entry.name)

    if (entry.isDirectory()) {
      output.push(...listFiles(absolutePath, relativePath))
    } else if (entry.isFile()) {
      output.push(relativePath)
    }
  }

  return output.sort()
}

export function snapshot(directory: string): Record<string, string> {
  const files: Record<string, string> = {}
  for (const file of listFiles(directory)) {
    files[file] = sha256(readFileSync(join(directory, file)))
  }
  return files
}
