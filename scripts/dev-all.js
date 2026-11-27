import { spawn } from 'child_process'

console.log('--- Launching Wordpace Frontend & Backend ---')

const server = spawn('npm.cmd', ['run', 'dev'], {
  cwd: './server',
  shell: true,
  stdio: 'inherit',
})

const client = spawn('npm.cmd', ['run', 'dev'], {
  cwd: '.',
  shell: true,
  stdio: 'inherit',
})

process.on('SIGINT', () => {
  server.kill()
  client.kill()
  process.exit()
})
