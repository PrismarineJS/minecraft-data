/* eslint-env mocha */
const assert = require('assert')

// openedWith holds registry ids, which shift between versions
const openers = {
  EntityHorse: 'horse',
  'minecraft:beacon': 'beacon',
  'minecraft:brewing_stand': 'brewing_stand'
}

for (const version of ['26.4', '26.4.1']) {
  describe(`pc/${version} window openers`, () => {
    const paths = require('../../../data/dataPaths.json').pc[version]
    const load = kind => require(`../../../data/${paths[kind]}/${kind}.json`)
    for (const [id, name] of Object.entries(openers)) {
      it(`${id} is opened with ${name}`, () => {
        const names = load('windows').find(w => w.id === id).openedWith.map(({ type, id }) =>
          load({ entity: 'entities', block: 'blocks' }[type]).find(e => e.id === id)?.name)
        assert.deepStrictEqual(names, [name])
      })
    }
  })
}
