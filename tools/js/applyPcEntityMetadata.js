const fs = require('fs')
const { join } = require('path')

const serializerFile = 'entityMetadataSerializers.json'

function applyPcEntityMetadata (artifacts, dest, protoDir, version, extractLegacy) {
  const serializers = join(artifacts, serializerFile)
  if (!fs.existsSync(serializers)) return extractLegacy()

  const entities = JSON.parse(fs.readFileSync(join(artifacts, 'entities.json'), 'utf8'))
  if (!entities.length || entities.some(e => !Array.isArray(e.metadataKeys) || !e.metadataKeys.length)) {
    throw new Error('Generated entity metadata keys are incomplete')
  }

  // A new version can receive its first artifacts before it has a protocol.
  const protocolPath = join(dest, 'protocol.json')
  if (!fs.existsSync(protocolPath)) return

  const mappings = JSON.parse(fs.readFileSync(serializers, 'utf8'))
  const names = Object.values(mappings)
  if (!names.length || names.some((name, id) => mappings[id] !== name || !/^[a-z0-9_]+$/.test(name))) {
    throw new Error('Invalid entity metadata serializer mappings')
  }

  const protocol = JSON.parse(fs.readFileSync(protocolPath, 'utf8'))
  const fields = protocol.types.entityMetadataEntry[1]
  const [, mapper] = fields.find(field => field.name === 'type').type
  if (JSON.stringify(mapper.mappings) === JSON.stringify(mappings)) return

  // Update only the existing mapper list. The YAML also defines each serializer's payload.
  const yamlPath = join(protoDir, 'proto.yml')
  const yaml = fs.readFileSync(yamlPath, 'utf8')
  const header = '   entityMetadataEntry:\n      key: u8\n      type: varint =>\n'
  const list = values => header + values.map(name => `      - ${name}\n`).join('')
  const oldList = list(Object.values(mapper.mappings))
  if (!yaml.startsWith(`!version: ${version}\n`) || !yaml.includes(oldList + '      value: type ?')) {
    throw new Error(`Entity metadata mapper in ${yamlPath} does not match ${protocolPath}`)
  }
  mapper.mappings = mappings
  fs.writeFileSync(yamlPath, yaml.replace(oldList, list(names)))
  fs.writeFileSync(protocolPath, JSON.stringify(protocol, null, 2))
}

module.exports = { serializerFile, applyPcEntityMetadata }
