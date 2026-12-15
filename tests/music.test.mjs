import test from "node:test";
import assert from "node:assert/strict";
import {access, readdir, readFile} from "node:fs/promises";
import {tracks, nextIndex} from "../music-library.js";

test("每首曲目对应站内 MP3 和可用的风景图", async () => {
  const music = new URL("../assets/music/", import.meta.url);
  const files = (await readdir(music)).filter(f => f.endsWith(".mp3"));
  assert.ok(files.length > 0);
  assert.deepEqual(tracks.map(t => t.file).sort(), files.sort());
  for (const t of tracks) {
    assert.match(t.file, /^[a-z0-9-]+\.mp3$/);
    await access(new URL("../"+t.scene+".webp", music));
    const bytes = await readFile(new URL(t.file, music));
    // Skip any ID3v2 tag and verify an MPEG-1 Layer III audio frame.
    const start = bytes.toString("ascii",0,3) === "ID3"
      ? 10 + bytes.subarray(6,10).reduce((n,v) => n * 128 + v, 0) : 0;
    assert.equal(bytes.readUInt16BE(start) & 0xfffe, 0xfffa);
    assert.ok(Number.isInteger(t.seconds) && t.seconds > 0);
  }
});

test("手动切歌可首尾衔接，随机模式不连播同一首", () => {
  const last = tracks.length - 1;
  assert.equal(nextIndex(0, "order", -1), last);
  assert.equal(nextIndex(last, "order"), 0);
  assert.equal(nextIndex(last, "single"), 0);
  for (let i = 0; i < tracks.length; i++) {
    const j = nextIndex(i, "shuffle");
    assert.ok(tracks[j]);
    if (tracks.length > 1) assert.notEqual(i, j);
  }
});
