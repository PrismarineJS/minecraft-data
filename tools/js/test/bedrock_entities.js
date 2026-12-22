/* eslint-env mocha */
const assert = require('assert')
const path = require('path')

const dataRoot = path.join(__dirname, '../../../data')
const bedrockPaths = require(path.join(dataRoot, 'dataPaths.json')).bedrock

// Spawn eggs named otherwise than the entity they spawn
const EGG_OF = {
  evoker: 'evocation_illager',
  tropical_fish: 'tropicalfish',
  villager: 'villager_v2',
  zombie_villager: 'zombie_villager_v2'
}

// Never left its experiment, and was taken out of the game again
const DROPPED = ['firefly']

function load (paths, key) {
  return require(path.join(dataRoot, paths[key], `${key}.json`))
}

// 0.14 to 1.0 have no dedicated server to read either from
const versions = Object.entries(bedrockPaths).filter(([, paths]) => paths.blockStates && paths.items)

describe('bedrock entities and effects', () => {
  versions.forEach(([version, paths], i) => {
    it(`${version} lists every mob it has a spawn egg for`, () => {
      const names = versions.slice(i).map(([, later]) => new Set(load(later, 'entities').map(entity => entity.name)))
      const eggs = load(paths, 'items').filter(item => item.name.endsWith('_spawn_egg')).map(item => item.name.replace('_spawn_egg', ''))
      // A mob still behind an experiment has its egg among the items, and is sent to nobody: a later version has it
      const missing = eggs.map(egg => EGG_OF[egg] ?? egg).filter(name => !names.some(set => set.has(name)) && !DROPPED.includes(name))
      assert.deepStrictEqual(missing, [])
    })

    it(`${version} numbers the effects as Bedrock does`, () => {
      const ids = Object.fromEntries(load(paths, 'effects').map(effect => [effect.name, effect.id]))
      // Java has Glowing at 24 and these further on
      assert.strictEqual(ids.Levitation, 24)
      assert.strictEqual(ids.ConduitPower, 26)
      assert.strictEqual(ids.SlowFalling, 27)
    })
  })

  it('1.26.70 has the mobs and the effect that came with it', () => {
    const entity = Object.fromEntries(load(bedrockPaths['1.26.70'], 'entities').map(entity => [entity.name, entity]))
    for (const name of ['bogged', 'breeze', 'creaking', 'frostbite', 'parched', 'warden']) {
      assert.strictEqual(entity[name]?.type, 'hostile', name)
      assert(entity[name].width > 0 && entity[name].height > 0, name)
    }
    assert.strictEqual(load(bedrockPaths['1.26.70'], 'effects').find(effect => effect.name === 'Freezing')?.id, 38)
  })
})
