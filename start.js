const { spawn, execSync } = require('child_process')
const path = require('path')
const net = require('net')

const RESET = '\x1b[0m'
const BOLD = '\x1b[1m'
const GREEN = '\x1b[32m'
const CYAN = '\x1b[36m'
const MAGENTA = '\x1b[35m'
const YELLOW = '\x1b[33m'
const RED = '\x1b[31m'
const DIM = '\x1b[90m'

// ========== Config ==========
const MYSQL_EXE = 'E:\\MySQL\\bin\\mysqld.exe'
const MYSQL_INI = 'E:\\MySQL\\my.ini'
const MYSQL_PORT = 3306
const SERVER_PORT = 3000
const CUSTOMER_PORT = 5173
const MERCHANT_PORT = 5174
const ADMIN_PORT = 5175

const services = [
  {
    name: 'Server',
    label: `Backend (port ${SERVER_PORT})`,
    dir: path.join(__dirname, 'packages', 'server'),
    cmd: 'npx',
    args: ['tsx', 'src/index.ts'],
    color: GREEN,
    port: SERVER_PORT,
  },
  {
    name: 'Customer',
    label: `Customer (port ${CUSTOMER_PORT})`,
    dir: path.join(__dirname, 'packages', 'customer'),
    cmd: 'npx',
    args: ['vite'],
    color: CYAN,
    port: CUSTOMER_PORT,
  },
  {
    name: 'Merchant',
    label: `Merchant (port ${MERCHANT_PORT})`,
    dir: path.join(__dirname, 'packages', 'merchant'),
    cmd: 'npx',
    args: ['vite'],
    color: MAGENTA,
    port: MERCHANT_PORT,
  },
  {
    name: 'Admin',
    label: `Admin (port ${ADMIN_PORT})`,
    dir: path.join(__dirname, 'packages', 'admin'),
    cmd: 'npx',
    args: ['vite'],
    color: YELLOW,
    port: ADMIN_PORT,
  },
]

const children = []
let mysqlProc = null

// ========== Helpers ==========
function log(who, msg) {
  const svc = services.find(s => s.name === who)
  const color = svc ? svc.color : DIM
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  console.log(`${color}[${time}] [${who}]${RESET} ${msg}`)
}

function logHeader(msg) {
  console.log(`${YELLOW}${BOLD}  ${msg}${RESET}`)
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function portInUse(port) {
  return new Promise(resolve => {
    const server = net.createServer()
    server.once('error', () => resolve(true))
    server.once('listening', () => { server.close(); resolve(false) })
    server.listen(port, '127.0.0.1')
  })
}

function killProcessesOnPort(port) {
  try {
    const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf-8' })
    const pids = new Set()
    for (const line of result.trim().split('\n')) {
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (pid && /^\d+$/.test(pid) && parseInt(pid) !== process.pid) {
        pids.add(pid)
      }
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`, { encoding: 'utf-8', stdio: 'ignore' })
        console.log(`  ${DIM}Killed PID ${pid} on port ${port}${RESET}`)
      } catch (_) {}
    }
    return pids.size
  } catch (_) {
    return 0
  }
}

// ========== MySQL ==========
function isMysqlRunning() {
  try {
    const result = execSync('E:\\MySQL\\bin\\mysql.exe -u root -e "SELECT 1"', {
      encoding: 'utf-8',
      timeout: 3000,
      stdio: 'pipe',
    })
    return result.includes('1')
  } catch (_) {
    return false
  }
}

async function startMysql() {
  if (isMysqlRunning()) {
    logHeader('MySQL already running')
    return true
  }

  logHeader('Starting MySQL...')
  try {
    mysqlProc = spawn(MYSQL_EXE, [`--defaults-file=${MYSQL_INI}`, '--console'], {
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    // Wait for MySQL to be ready (up to 15 seconds)
    for (let i = 0; i < 15; i++) {
      await wait(1000)
      if (isMysqlRunning()) {
        log('MySQL', 'Ready')
        return true
      }
    }
    console.log(`  ${RED}MySQL failed to start within 15 seconds${RESET}`)
    return false
  } catch (err) {
    console.log(`  ${RED}MySQL start failed: ${err.message}${RESET}`)
    return false
  }
}

function stopMysql() {
  if (mysqlProc && !mysqlProc.killed) {
    mysqlProc.kill()
    log('MySQL', 'Stopped')
  }
}

// ========== Seed ==========
function runSeed() {
  logHeader('Running seed data...')
  try {
    const result = execSync('npx tsx src/seed.ts', {
      cwd: path.join(__dirname, 'packages', 'server'),
      encoding: 'utf-8',
      stdio: 'pipe',
      timeout: 30000,
      env: { ...process.env, PATH: process.env.PATH },
    })
    const lines = result.trim().split('\n').filter(Boolean)
    for (const line of lines) {
      log('Seed', line)
    }
    return true
  } catch (err) {
    console.log(`  ${YELLOW}Seed skipped or failed (may already be seeded)${RESET}`)
    return true // non-blocking
  }
}

// ========== Services ==========
function startService(svc) {
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.dir,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PATH: process.env.PATH },
  })

  child.stdout.on('data', (data) => {
    for (const line of data.toString().split('\n').filter(Boolean)) {
      log(svc.name, line)
    }
  })

  child.stderr.on('data', (data) => {
    for (const line of data.toString().split('\n').filter(Boolean)) {
      log(svc.name, line)
    }
  })

  child.on('error', (err) => log(svc.name, `ERROR: ${err.message}`))
  child.on('close', (code) => log(svc.name, `stopped (code ${code})`))

  children.push({ name: svc.name, child })
  return child
}

function stopAllServices() {
  for (const { name, child } of children) {
    try {
      if (child && !child.killed) child.kill('SIGTERM')
    } catch (_) {}
  }
  setTimeout(() => {
    for (const { child } of children) {
      try { if (child && !child.killed) child.kill('SIGKILL') } catch (_) {}
    }
    stopMysql()
    console.log(`\n${YELLOW}[Launcher] All services stopped.${RESET}`)
    process.exit(0)
  }, 2000)
}

// ========== Main ==========
async function main() {
  console.log('')
  console.log(`${BOLD}${CYAN}  AI-Delivery${RESET}`)
  console.log(`${DIM}  Enterprise Edition${RESET}`)
  console.log('')

  // Step 1: Kill old processes
  logHeader('Cleaning up old processes...')
  for (const svc of services) {
    killProcessesOnPort(svc.port)
  }
  if (killProcessesOnPort(MYSQL_PORT) > 0) {
    await wait(1500)
  }

  // Step 2: Start MySQL
  const mysqlOk = await startMysql()
  if (!mysqlOk) {
    console.log(`\n  ${RED}Cannot start without MySQL. Please check E:\\MySQL${RESET}`)
    process.exit(1)
  }

  // Step 3: Seed
  runSeed()

  // Step 4: Start services
  await wait(500)
  logHeader('Starting services...')
  for (const svc of services) {
    startService(svc)
    await wait(300)
  }

  // Step 5: Show status
  console.log('')
  console.log(`  ${BOLD}============================================${RESET}`)
  console.log(`  Customer  ${CYAN}http://localhost:${CUSTOMER_PORT}${RESET}`)
  console.log(`  Merchant  ${MAGENTA}http://localhost:${MERCHANT_PORT}${RESET}`)
  console.log(`  Admin     ${YELLOW}http://localhost:${ADMIN_PORT}${RESET}`)
  console.log(`  Backend   ${GREEN}http://localhost:${SERVER_PORT}${RESET}`)
  console.log(`  Swagger   ${GREEN}http://localhost:${SERVER_PORT}/api-docs${RESET}`)
  console.log(`  ${BOLD}============================================${RESET}`)
  console.log('')
  console.log(`  Test accounts:`)
  console.log(`    User:     any phone + code ${CYAN}1234${RESET}`)
  console.log(`    Merchant: ${CYAN}13800001111${RESET} / ${CYAN}123456${RESET}`)
  console.log(`    Admin:    ${YELLOW}admin${RESET} / ${YELLOW}admin123${RESET}`)
  console.log('')
  console.log(`  Press ${BOLD}Ctrl+C${RESET} to stop all services`)
  console.log('')
}

// Handle Ctrl+C
process.on('SIGINT', stopAllServices)
process.on('SIGTERM', stopAllServices)

main().catch(err => {
  console.error(`  ${RED}Fatal: ${err.message}${RESET}`)
  process.exit(1)
})
