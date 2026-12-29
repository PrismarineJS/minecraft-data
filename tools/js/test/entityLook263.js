/* eslint-env mocha */
const assert = require('node:assert/strict')
const { types } = require('../../../data/pc/26.3/protocol.json').play.toClient

describe('Java 26.3 entity look', () => {
  // ClientboundMoveEntityPacket.Rot writes the entity id, whether it is on the ground, then yaw and pitch.
  it('has whether it is on the ground before yaw and pitch', () => {
    const [, fields] = types.packet_entity_look
    assert.deepEqual(fields.map(field => field.name), ['entityId', 'onGround', 'yaw', 'pitch'])
  })
})
