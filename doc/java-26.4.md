# Java 26.4 data

The release uses [PrismarineJS/minecraft-data#1358](https://github.com/PrismarineJS/minecraft-data/pull/1358) at `73b9289930682d2f710ff3f84ab0ef37a151e97b` for its generated 26.4 game data. The wire schema builds on the tested 26.3 contributions in [#1348](https://github.com/PrismarineJS/minecraft-data/pull/1348) at `d94e06a1067d6b3c33fe6a70ccd91f60d3e5ff4d` and the player info correction in [#1353](https://github.com/PrismarineJS/minecraft-data/pull/1353).

The official 26.4 server jar and its data generator supplied static registry IDs, block state IDs, item components, command definitions and vanilla recipes. Entity metadata keys follow static field initialization order across each entity's superclass chain. The data uses the Prismarine names for those fields. Loot summaries use the 26.3 extractor changes in [prismarine-loottable#18](https://github.com/PrismarineJS/prismarine-loottable/pull/18).

The `loginPacket.dimensionCodec` entries come from a Paper 26.4 build 58 configuration session with an empty list of client-known packs. Array positions preserve wire registry IDs. The other login fields are sample values.

Run the offline report comparison against the output of Mojang's 26.4 data generator.

```sh
node tools/js/validateJava264.js /path/to/generated/reports
```

The npm binding exposes all 97 static registries as `registries`, the original 2,107 vanilla recipes as `vanillaRecipes`, and the game's default component values on each item's `components` property. The existing numeric crafting lookups continue to use `recipes`. Wire support requires the 26.4 fork of minecraft-protocol, including its `entityDeltaV2` handler.


The packet ID gate compares every phase and both directions with the official
26.4 packets report. Its alias table translates 165 Mojang names to Prismarine
names. The handshaking parser also accepts the legacy 0xfe server-list probe.

```sh
node tools/js/validateJava264Packets.js
node tools/js/validateJava264Packets.js /path/to/generated/reports/packets.json
```

[java-26.4-packet-changes.tsv](java-26.4-packet-changes.tsv) lists the packet
registrations added, removed or renumbered since each baseline. The ID columns
are decimal. Packet schema and referenced schema columns compare ProtoDef
layouts, including changes to shared types reached through nested fields.
The 26.1–26.3 baseline schemas come from the 26.3 contribution pinned above.
Registration identities and IDs come from each version's vanilla PacketReport.
For example, the 26.3 login names hello and login_compression became key and
setup_compression. Their Prismarine names remain encryption_begin and compress.

The protocol fork's java264ReferenceTest exercises vanilla STREAM_CODEC output
for packets, metadata, particles and item components. The registration check
also covers packets with no semantic fixture.
