#!/usr/bin/env node
// Capture data/pc/<version>/loginPacket.json from a vanilla server: the play login packet it sends to an offline-mode
// client, with the registry data from the configuration phase as dimensionCodec.
// Usage: node captureLoginPacket.js [version], the latest pc version by default.
// Needs java, plus minecraft-protocol and minecraft-wrap installed, with minecraft-protocol loading this checkout's data.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { promisify } = require('util')
const mc = require('minecraft-protocol')
const { Wrap, LauncherDownload } = require('minecraft-wrap')

const root = path.join(__dirname, '../..')
const version = process.argv[2] ?? require(path.join(root, 'data/pc/common/versions.json')).at(-1)
const port = 25569

async function capture (serverDir) {
  const jar = path.join(serverDir, 'server.jar')
  await new LauncherDownload(serverDir).getServer(version, jar)
  const wrap = new Wrap(jar, path.join(serverDir, 'server'))
  wrap.on('line', line => console.log(line))
  await promisify(wrap.startServer.bind(wrap))({ 'online-mode': 'false', 'server-port': port, 'level-type': 'flat' })
  try {
    const client = mc.createClient({ username: 'Player', version, port, auth: 'offline' })
    const registries = {}
    client.on('registry_data', packet => { registries[packet.id] = packet })
    const login = await new Promise((resolve, reject) => {
      client.once('login', resolve)
      client.once('error', reject)
      client.once('end', reason => reject(new Error(`Disconnected before login: ${reason}`)))
    })
    client.end()
    return { ...login, dimensionCodec: registries }
  } finally {
    await promisify(wrap.stopServer.bind(wrap))()
  }
}

async function main () {
  const serverDir = fs.mkdtempSync(path.join(os.tmpdir(), `mc-${version}-`))
  const loginPacket = await capture(serverDir)
  fs.writeFileSync(path.join(root, `data/pc/${version}/loginPacket.json`), JSON.stringify(loginPacket, null, 2))

  const dataPathsFile = path.join(root, 'data/dataPaths.json')
  const dataPaths = require(dataPathsFile)
  dataPaths.pc[version].loginPacket = `pc/${version}`
  fs.writeFileSync(dataPathsFile, JSON.stringify(dataPaths, null, 2) + '\n')
  console.log(`Wrote data/pc/${version}/loginPacket.json`)
}

main().then(() => process.exit(0), err => {
  console.error(err)
  process.exit(1)
})
