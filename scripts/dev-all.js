import { spawn } from 'child_process'

console.log('--- Launching Wordpace Frontend & Backend ---')

const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm'

const server = spawn(npmBin, ['run', 'dev'], {
  cwd: './server',
  shell: true,
  stdio: 'inherit',
})

const client = spawn(npmBin, ['run', 'dev'], {
  cwd: '.',
  shell: true,
  stdio: 'inherit',
})

process.on('SIGINT', () => {
  server.kill()
  client.kill()
  process.exit()
})
