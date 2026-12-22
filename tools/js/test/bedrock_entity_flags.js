/* eslint-env mocha */
const assert = require('assert')
const fs = require('fs')
const path = require('path')

const dataRoot = path.join(__dirname, '../../../data')
const bedrockPaths = require(path.join(dataRoot, 'dataPaths.json')).bedrock

const GROUPS = ['MetadataFlags1', 'MetadataFlags2', 'MetadataFlags3']

// The number of each entity flag, as Mojang's protocol changelogs give it: from the protocol version, the number.
// https://github.com/Mojang/bedrock-protocol-docs/tree/main/legacy_changelogs ("ActorFlags")
const NUMBERS = {
  can_power_jump: { 0: 45 },
  can_dash: { 560: 46 },
  linger: { 0: 46, 560: 47 },
  laying_down: { 0: 63, 560: 64 },
  sneezing: { 0: 64, 560: 65 },
  avoiding_block: { 0: 86, 560: 87 },
  facing_target_to_range_attack: { 0: 87, 560: 88 },
  admiring: { 0: 93, 560: 94 },
  celebrating_special: { 0: 94, 560: 95 },
  ram_attack: { 0: 96, 560: 97 },
  playing_dead: { 0: 97, 560: 98 },
  scenting: { 575: 110 },
  searching: { 575: 113 },
  crawling: { 594: 114 },
  timer_flag_1: { 622: 115 },
  body_rotation_blocked: { 671: 118 },
  render_when_invisible: { 776: 119 },
  collidable: { 785: 121 },
  does_server_auth_only_dismount: { 800: 123 },
  body_rotation_always_follows_head: { 818: 124 },
  rotation_locked_to_vehicle: { 865: 126 },
  uses_legacy_friction: { 975: 127 },
  uses_uniform_air_drag: { 975: 128 },
  nameplate_depth_tested: { 975: 129 },
  // Mojang gives this one no number: it is the only flag protocol 2168 adds, after 129
  not_pickable_from_inside: { 2168: 130 }
}

function numberIn (since, protocol) {
  const from = Object.keys(since).map(Number).filter(v => v <= protocol)
  return from.length ? since[Math.max(...from)] : undefined
}

describe('bedrock entity flags', () => {
  for (const [version, paths] of Object.entries(bedrockPaths)) {
    const file = path.join(dataRoot, paths.protocol ?? '', 'protocol.json')
    if (!paths.protocol || !fs.existsSync(file)) continue
    const { types } = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!types?.MetadataFlags1) continue

    it(`${version} names each flag at its own bit`, () => {
      const protocol = require(path.join(dataRoot, paths.version, 'version.json')).version
      const numbers = {}
      GROUPS.forEach((group, i) => {
        const flags = types[group]?.[1].flags ?? []
        assert(flags.length <= 64, `${group} names ${flags.length} flags, and holds 64`)
        flags.forEach((flag, bit) => { numbers[flag] = i * 64 + bit })
      })
      for (const [flag, since] of Object.entries(NUMBERS)) {
        if (flag in numbers) assert.strictEqual(numbers[flag], numberIn(since, protocol), flag)
      }

      // The third group comes under metadata key 139, which protocol 975 added
      const [key, , value] = types.MetadataDictionary[1].type[1].filter(field => field.name !== 'legacy_type')
      const third = protocol >= 975
      assert.strictEqual(key.type[1].mappings[139], third ? 'flags_extended_2' : undefined, 'metadata key 139')
      assert.strictEqual(value.type[1].fields.flags_extended_2, third ? 'MetadataFlags3' : undefined, 'flags_extended_2')
    })
  }
})
