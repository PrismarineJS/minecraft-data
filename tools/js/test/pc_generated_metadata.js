/* eslint-env mocha */
const assert = require('assert')
const fs = require('fs')
const { tmpdir } = require('os')
const { join } = require('path')
const { convert, validate } = require('../compileProtocol')

// Minecraft assigns serializer IDs at runtime. The generated JSON maps those IDs
// to names, while proto.yml defines how to decode each named payload.
describe('PC entity metadata serializers', () => {
  const version = 'test-serializers'
  const cwd = process.cwd()
  let dir

  beforeEach(() => {
    dir = fs.mkdtempSync(join(tmpdir(), 'mc-serializers-'))
    fs.mkdirSync(join(dir, 'latest'))
    fs.mkdirSync(join(dir, version, 'metadata'), { recursive: true })
    fs.writeFileSync(join(dir, 'latest/proto.yml'), `!version: ${version}
^types:
   entityMetadataEntry:
      key: u8
      type: varint
      value: type ?
         if byte: i8
         if int: varint
`)
  })

  afterEach(() => {
    // Both compiler entry points change the working directory.
    process.chdir(cwd)
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('rejects serializer arrays even when their indices match the payloads', () => {
    fs.writeFileSync(join(dir, version, 'metadata', 'entityMetadataSerializers.json'), JSON.stringify(['int', 'byte']))
    assert.throws(() => convert('pc', version, join(dir, 'latest')), /Invalid PC .* serializer metadata/)
  })

  it('uses version-local metadata without dataPaths for both compilation and validation', () => {
    // Reverse the YAML order so inferring IDs from the payload list would fail.
    const mappings = { 0: 'int', 1: 'byte' }
    fs.writeFileSync(join(dir, version, 'metadata', 'entityMetadataSerializers.json'), JSON.stringify(mappings))
    convert('pc', version, join(dir, 'latest'))
    const protocol = JSON.parse(fs.readFileSync(join(dir, version, 'protocol.json')))
    const fields = protocol.types.entityMetadataEntry[1]
    assert.deepStrictEqual(fields[1].type, ['mapper', { type: 'varint', mappings }])
    assert.strictEqual(fields[2].type[1].fields.int, 'varint')
    validate('pc', version, join(dir, 'latest'))
  })
})
