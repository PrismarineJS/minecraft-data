/* eslint-env mocha */
const assert = require('node:assert/strict')
const { ProtoDef } = require('protodef')
const { types } = require('../../../data/pc/26.4/protocol.json').play.toClient

describe('Java 26.4 entity look', () => {
  // ClientboundMoveEntityPacket.Rot writes the entity id, whether it is on the ground, then yaw and pitch.
  // The bytes are a player who looks at yaw 216.9, pitch 12.6 (a byte is 360/256 of a degree).
  it('reads whether it is on the ground before yaw and pitch', () => {
    const proto = new ProtoDef(false)
    proto.addType('packet', types.packet_entity_look)
    const { data, metadata } = proto.parsePacketBuffer('packet', Buffer.from([2, 1, 0x9a, 8]))
    assert.deepEqual(data, { entityId: 2, onGround: true, yaw: -102, pitch: 8 })
    assert.equal(metadata.size, 4)
  })
})
