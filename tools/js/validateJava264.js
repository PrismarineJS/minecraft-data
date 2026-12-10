// Run with the reports directory produced by the vanilla 26.4 data generator.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const reports = process.argv[2]
if (!reports) throw Error('Usage: node validateJava264.js <generated/reports>')
const version = path.join(__dirname, '../../data/pc/26.4')
const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, file + '.json')))
const registries = read(reports, 'registries')
assert.deepEqual(read(version, 'registries'), registries)

for (const [file, name] of Object.entries({ blocks: 'block', items: 'item', entities: 'entity_type', particles: 'particle_type', sounds: 'sound_event', mapIcons: 'map_decoration_type' })) {
  const rows = read(version, file)
  const entries = registries['minecraft:' + name].entries
  assert.equal(rows.length, Object.keys(entries).length, name)
  for (const row of rows) assert.equal(row.id, entries['minecraft:' + row.name].protocol_id, row.name)
}

const blocks = read(reports, 'blocks')
const shapes = read(version, 'blockCollisionShapes')
let stateCount = 0
for (const block of read(version, 'blocks')) {
  const report = blocks['minecraft:' + block.name]
  const states = report.states
  assert.equal(block.minStateId, states[0].id)
  assert.equal(block.maxStateId, states.at(-1).id)
  assert.equal(block.defaultState, states.find(state => state.default).id)
  const shape = shapes.blocks[block.name]
  if (Array.isArray(shape)) assert.equal(shape.length, states.length)
  for (const id of [].concat(shape)) assert.ok(shapes.shapes[id], block.name)
  for (const [i, state] of states.entries()) {
    let offset = 0
    for (const prop of block.states) {
      const values = report.properties[prop.name]
      assert.equal(prop.num_values, values.length)
      const index = values.indexOf(state.properties[prop.name])
      assert.ok(index >= 0)
      offset = offset * values.length + index
    }
    assert.equal(block.minStateId + offset, state.id, block.name)
    assert.equal(offset, i)
  }
  stateCount += states.length
}

for (const item of read(version, 'items')) {
  const { components } = read(reports, 'minecraft/components/item/' + item.name)
  assert.deepEqual(item.components, components, item.name)
  assert.equal(item.stackSize, components['minecraft:max_stack_size'])
}

const { dimensionCodec } = read(version, 'loginPacket')
for (const [file, registry] of [['biomes', 'worldgen/biome'], ['enchantments', 'enchantment']]) {
  const rows = read(version, file)
  const { entries } = dimensionCodec['minecraft:' + registry]
  assert.equal(rows.length, entries.length)
  for (const row of rows) assert.equal(entries[row.id].key, 'minecraft:' + row.name)
}
console.log('Verified ' + stateCount + ' block states and ' + Object.keys(registries).length + ' static registries.')

