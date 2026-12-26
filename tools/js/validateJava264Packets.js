const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const schemas = ['26.4', '26.4.1'].map(version => require('../../data/pc/' + version + '/protocol.json'))
const aliases = require('./test/fixtures/java264/aliases.json')
const report = process.argv[2]
  ? JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8'))
  : require('./test/fixtures/java264/packets.json')
// 26.4.1 kept every 26.4 packet ID, so one report covers both.
for (const schema of schemas) {
  let count = 0
  assert.deepEqual(Object.keys(schema).filter(k => k !== 'types').sort(), Object.keys(report).map(k => k === 'handshake' ? 'handshaking' : k).sort())
  for (const [state, directions] of Object.entries(report)) {
    for (const [flow, side] of [['serverbound', 'toServer'], ['clientbound', 'toClient']]) {
      const local = schema[state === 'handshake' ? 'handshaking' : state][side].types
      const [name, params] = local.packet[1]
      const expected = {}
      for (const [key, { protocol_id: id }] of Object.entries(directions[flow] || {})) {
        const vanilla = key.slice('minecraft:'.length)
        assert.equal(key, 'minecraft:' + vanilla)
        expected['0x' + id.toString(16).padStart(2, '0')] = aliases[state + '/' + flow]?.[vanilla] ?? vanilla
        count++
      }
      // The old, unframed 0xfe server-list probe has no Mojang protocol registration.
      if (state === 'handshake' && flow === 'serverbound') expected['0xfe'] = 'legacy_server_list_ping'
      const label = state + '/' + flow
      assert.deepEqual(name.type[1].mappings, expected, label)
      const fields = params.type[1].fields
      assert.deepEqual(Object.keys(fields).sort(), Object.values(expected).sort(), label)
      for (const type of Object.values(fields)) assert.ok(type in local || type in schema.types, label + '/' + type)
    }
  }
  assert.equal(count, 264)
}
console.log('Matched all 264 Mojang packet registrations and payload dispatch entries.')
