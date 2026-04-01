const { spawn, execSync } = require('child_process')
const path = require('path')

const ports = [3000, 5173, 5174]

const services = [
  {
    name: 'Server',
    label: 'Backend (port 3000)',
    dir: path.join(__dirname, 'packages', 'server'),
    cmd: 'npx',
    args: ['tsx', 'src/index.ts'],
    color: '\x1b[32m',
  },
  {
    name: 'Customer',
    label: 'Customer (port 5173)',
    dir: path.join(__dirname, 'packages', 'customer'),
    cmd: 'npx',
    args: ['vite'],
    color: '\x1b[36m',
  },
  {
    name: 'Merchant',
    label: 'Merchant (port 5174)',
    dir: path.join(__dirname, 'packages', 'merchant'),
    cmd: 'npx',
    args: ['vite'],
    color: '\x1b[35m',
  },
]

const RESET = '\x1b[0m'
const YELLOW = '\x1b[33m'
const children = []

function log(who, msg) {
  const svc = services.find(s => s.name === who)
  const color = svc ? svc.color : '\x1b[90m'
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  console.log(`${color}[${time}] [${who}]${RESET} ${msg}`)
}

function killPort(port) {
  try {
    const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf-8' })
    const lines = result.trim().split('\n')
    const pids = new Set()
    for (const line of lines) {
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (pid && /^\d+$/.test(pid) && parseInt(pid) !== process.pid) {
        pids.add(pid)
      }
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`, { encoding: 'utf-8', stdio: 'ignore' })
        console.log(`${YELLOW}  Killed PID ${pid} on port ${port}${RESET}`)
      } catch (e) {
        // ignore
      }
    }
  } catch (e) {
    // port not in use, that's fine
  }
}

function startService(svc) {
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.dir,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  })

  child.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean)
    for (const line of lines) {
      log(svc.name, line)
    }
  })

  child.stderr.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean)
    for (const line of lines) {
      log(svc.name, line)
    }
  })

  child.on('error', (err) => {
    log(svc.name, `ERROR: ${err.message}`)
  })

  child.on('close', (code) => {
    log(svc.name, `stopped (code ${code})`)
  })

  children.push({ name: svc.name, child })
  return child
}

function stopAll() {
  console.log(`\n${YELLOW}[Launcher] Stopping all services...${RESET}`)
  for (const { name, child } of children) {
    try {
      if (child && !child.killed) {
        child.kill('SIGTERM')
        log(name, 'SIGTERM sent')
      }
    } catch (e) {
      // ignore
    }
  }
  setTimeout(() => {
    for (const { name, child } of children) {
      try {
        if (child && !child.killed) {
          child.kill('SIGKILL')
        }
      } catch (e) {
        // ignore
      }
    }
    console.log(`${YELLOW}[Launcher] All stopped.${RESET}`)
    process.exit(0)
  }, 3000)
}

// Handle Ctrl+C
process.on('SIGINT', stopAll)
process.on('SIGTERM', stopAll)
process.on('exit', stopAll)

// Startup
console.log('')
console.log(`${YELLOW}\x1b[1m  AI-Delivery Launcher\x1b[0m`)
console.log(`${RESET}  Press Ctrl+C to stop all services`)
console.log('')

// Kill old processes on ports
console.log(`${YELLOW}  Checking ports...${RESET}`)
for (const port of ports) {
  killPort(port)
}

// Wait a moment for ports to be released
setTimeout(() => {
  for (const svc of services) {
    console.log(`  Starting ${svc.label}...`)
    startService(svc)
  }

  console.log('')
  console.log(`${RESET}  ============================================`)
  console.log(`  Customer:  \x1b[36mhttp://localhost:5173\x1b[0m`)
  console.log(`  Merchant:  \x1b[35mhttp://localhost:5174\x1b[0m`)
  console.log(`  Backend:   \x1b[32mhttp://localhost:3000\x1b[0m`)
  console.log(`${RESET}  ============================================`)
  console.log('')
}, 1000)
