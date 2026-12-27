/* eslint-env mocha */
const assert = require('node:assert/strict')
const { ProtoDef } = require('protodef')
const { types } = require('../../../data/pc/26.4/protocol.json')

const proto = new ProtoDef(false)
for (const name of ['string', 'position', 'GlobalPos', 'entityMetadataEntry']) {
  proto.addType(name, types[name])
}

describe('Java 26.4 entity metadata', () => {
  // EntityDataSerializers registers these in a separate pass after static initialization.
  it('uses the wire IDs assigned by registerSerializer', () => {
    const registered = [
      'byte', 'int', 'long', 'float',
      'string', 'component', 'optional_component', 'item_stack',
      'boolean', 'rotations', 'block_pos', 'optional_block_pos',
      'direction', 'optional_living_entity_reference', 'block_state', 'optional_block_state',
      'particle', 'particles', 'villager_data', 'optional_unsigned_int',
      'pose', 'cat_variant', 'cat_sound_variant', 'cow_variant',
      'cow_sound_variant', 'wolf_variant', 'wolf_sound_variant', 'frog_variant',
      'pig_variant', 'pig_sound_variant', 'chicken_variant', 'chicken_sound_variant',
      'zombie_nautilus_variant', 'optional_global_pos', 'painting_variant', 'sniffer_state',
      'armadillo_state', 'copper_golem_state', 'weathering_copper_state', 'vector3',
      'quaternion', 'resolvable_profile', 'humanoid_arm', 'dye_color'
    ]
    assert.deepEqual(Object.values(types.entityMetadataEntry[1][1].type[1].mappings), registered)
  })

  it('reads all entries and the terminator from a captured villager packet', () => {
    const frame = Buffer.from('668003090341a000001512020401160801ff', 'hex')
    assert.equal(proto.read(frame, 0, 'varint').value, 0x66)
    const entity = proto.read(frame, 1, 'varint')
    assert.equal(entity.value, 384)
    let offset = 1 + entity.size
    for (const entry of [
      { key: 9, type: 'float', value: 20 },
      { key: 21, type: 'villager_data', value: { villagerType: 2, villagerProfession: 4, level: 1 } },
      { key: 22, type: 'boolean', value: true }
    ]) {
      const { value, size } = proto.read(frame, offset, 'entityMetadataEntry')
      assert.deepEqual(value, entry)
      assert.deepEqual(proto.createPacketBuffer('entityMetadataEntry', value), frame.subarray(offset, offset + size))
      offset += size
    }
    assert.deepEqual(frame.subarray(offset), Buffer.from([0xff]))
  })

  it('reads a present and absent optional GlobalPos at serializer ID 33', () => {
    for (const [hex, value] of [
      ['0c2100', undefined],
      ['0c2101136d696e6563726166743a6f766572776f726c640000007fffffe040', {
        dimensionName: 'minecraft:overworld', location: { x: 1, y: 64, z: -2 }
      }]
    ]) {
      const bytes = Buffer.from(hex, 'hex')
      const parsed = proto.parsePacketBuffer('entityMetadataEntry', bytes)
      assert.equal(parsed.metadata.size, bytes.length)
      assert.deepEqual(parsed.data, { key: 12, type: 'optional_global_pos', value })
      assert.deepEqual(proto.createPacketBuffer('entityMetadataEntry', parsed.data), bytes)
    }
  })
})
