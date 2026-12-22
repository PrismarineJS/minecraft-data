/* eslint-env mocha */

const assert = require('assert')

const blocks = require('../../../data/pc/1.16.2/blocks.json')
const unbreakable = [
  'bedrock', 'moving_piston', 'nether_portal', 'end_portal', 'end_portal_frame',
  'command_block', 'barrier', 'end_gateway', 'repeating_command_block',
  'chain_command_block', 'structure_block', 'jigsaw'
]

describe('PC 1.16.2 block hardness', () => {
  it('represents blocks that cannot be mined with hardness -1', () => {
    const byName = new Map(blocks.map(block => [block.name, block]))
    const failures = unbreakable.filter(name => {
      const block = byName.get(name)
      return block?.hardness !== -1 || block.diggable !== false
    })
    assert.deepStrictEqual(failures, [])
  })
})
