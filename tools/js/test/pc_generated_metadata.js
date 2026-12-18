/* eslint-env mocha */
const assert = require('assert')
const fs = require('fs')
const { tmpdir } = require('os')
const { join } = require('path')
const { applyPcEntityMetadata, serializerFile } = require('../applyPcEntityMetadata')

describe('generated PC entity metadata', () => {
  let dir
  const write = (file, data) => fs.writeFileSync(join(dir, file), JSON.stringify(data))
  const read = file => fs.readFileSync(join(dir, file), 'utf8')
  const apply = (fallback = assert.fail) => applyPcEntityMetadata(dir, dir, dir, '26.4', fallback)

  beforeEach(() => { dir = fs.mkdtempSync(join(tmpdir(), 'pc-metadata-')) })
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('uses the legacy extractor only for artifacts without the serializer file', () => {
    let calls = 0
    apply(() => { calls++ })
    assert.strictEqual(calls, 1)
    write(serializerFile, { 0: 'byte' })
    write('entities.json', [{ metadataKeys: ['shared_flags'] }])
    apply()
  })

  it('rejects missing keys instead of overwriting them with source extraction', () => {
    write(serializerFile, { 0: 'byte' })
    write('entities.json', [{ metadataKeys: [] }])
    assert.throws(() => apply(), /incomplete/)
  })

  it('keeps the protocol source and JSON in sync without modifying generated entities', () => {
    const entities = [{ metadataKeys: ['shared_flags', 'air_supply'] }]
    const mappings = { 0: 'byte', 1: 'int' }
    write('entities.json', entities)
    write(serializerFile, mappings)
    const field = { name: 'type', type: ['mapper', { mappings: { 0: 'int', 1: 'byte' } }] }
    write('protocol.json', { types: { entityMetadataEntry: ['container', [field]] } })
    fs.writeFileSync(join(dir, 'proto.yml'), `!version: 26.4
^types:
   entityMetadataEntry:
      key: u8
      type: varint =>
      - int
      - byte
      value: type ?
         if byte: i8
         if int: varint
`)
    apply()
    assert.deepStrictEqual(JSON.parse(read('entities.json')), entities)
    assert.deepStrictEqual(JSON.parse(read('protocol.json')).types.entityMetadataEntry[1][0].type[1].mappings, mappings)
    assert.ok(read('proto.yml').includes('      - byte\n      - int\n      value: type ?'))
  })
})
