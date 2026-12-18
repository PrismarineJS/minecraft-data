/* eslint-env mocha */
const assert = require('assert')
const { updateSerializerList } = require('../compileProtocol')

describe('generated PC entity metadata', () => {
  const yaml = `!version: 26.4
^types:
   entityMetadataEntry:
      key: u8
      type: varint =>
      - int
      - byte
      value: type ?
         if byte: i8
         if int: varint
`
  const mappings = { 0: 'byte', 1: 'int' }

  it('updates only the serializer order and is idempotent', () => {
    const updated = updateSerializerList(yaml, '26.4', mappings)
    assert.strictEqual(updated, yaml.replace('- int\n      - byte', '- byte\n      - int'))
    assert.strictEqual(updateSerializerList(updated, '26.4', mappings), updated)
  })

  it('rejects missing wire IDs and mismatched protocols', () => {
    assert.throws(() => updateSerializerList(yaml, '26.4', { 1: 'int' }), /Invalid/)
    assert.throws(() => updateSerializerList(yaml, '26.5', mappings), /Unexpected/)
    assert.throws(() => updateSerializerList(yaml.replace('value:', 'other:'), '26.4', mappings), /Unexpected/)
  })
})
