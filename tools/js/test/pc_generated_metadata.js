/* eslint-env mocha */
const assert = require('assert')
const fs = require('fs')
const { tmpdir } = require('os')
const { join, relative } = require('path')
const { convert, validate } = require('../compileProtocol')
const { pc } = require('../../../data/dataPaths.json')

// Minecraft assigns serializer IDs at runtime. The generated JSON maps those IDs
// to names, while proto.yml defines how to decode each named payload.
describe('PC entity metadata serializers', () => {
  const version = 'test-serializers'
  const cwd = process.cwd()
  let dir

  beforeEach(() => {
    // Register a temporary version so the real compiler and validator both
    // resolve the generated dataset through dataPaths without changing game data.
    dir = fs.mkdtempSync(join(tmpdir(), 'mc-serializers-'))
    fs.mkdirSync(join(dir, 'latest'))
    fs.writeFileSync(join(dir, 'latest/proto.yml'), `!version: ${version}
^types:
   entityMetadataEntry:
      key: u8
      type: varint
      value: type ?
         if byte: i8
         if int: varint
`)
    pc[version] = { entityMetadataSerializers: relative(join(__dirname, '../../../data'), dir) }
  })

  afterEach(() => {
    // Both compiler entry points change the working directory.
    process.chdir(cwd)
    delete pc[version]
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('uses dataPaths for both compilation and validation', () => {
    // Reverse the YAML order so inferring IDs from the payload list would fail.
    const mappings = { 0: 'int', 1: 'byte' }
    fs.writeFileSync(join(dir, 'entityMetadataSerializers.json'), JSON.stringify(mappings))
    convert('pc', version, join(dir, 'latest'))
    const protocol = JSON.parse(fs.readFileSync(join(dir, version, 'protocol.json')))
    const fields = protocol.types.entityMetadataEntry[1]
    assert.deepStrictEqual(fields[1].type, ['mapper', { type: 'varint', mappings }])
    assert.strictEqual(fields[2].type[1].fields.int, 'varint')
    validate('pc', version, join(dir, 'latest'))
  })

  it('rejects missing wire IDs and unknown payloads', () => {
    // IDs must start at zero, and every mapped name needs a decoder in the YAML.
    for (const mappings of [{ 1: 'byte' }, { 0: 'unknown' }]) {
      fs.writeFileSync(join(dir, 'entityMetadataSerializers.json'), JSON.stringify(mappings))
      assert.throws(() => convert('pc', version, join(dir, 'latest')), /Invalid entity metadata/)
    }
  })
})
