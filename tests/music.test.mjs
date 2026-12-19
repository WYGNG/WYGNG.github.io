import test from "node:test";
import assert from "node:assert/strict";
import {access, readdir, readFile} from "node:fs/promises";
import {tracks, groups, playlistFor, matchesTrack, lyricAt, nextIndex} from "../music-library.js";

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

test("分类歌单在各自的范围内循环，混合歌单穿插不同风格", () => {
  assert.deepEqual(new Set(tracks.map(t => t.group)), new Set(["华语","英文","律动","山水","古典与配乐"]));
  assert.equal(playlistFor("全部"), tracks);
  assert.deepEqual(playlistFor("人声"), tracks.filter(t => ["华语","英文"].includes(t.group)));
  for (const group of groups) {
    const list = playlistFor(group);
    const count = list.length;
    assert.ok(count > 0);
    if (!["全部", "人声"].includes(group)) assert.ok(list.every(t => t.group === group));
    assert.equal(nextIndex(count-1, "order", 1, count), 0);
    assert.equal(nextIndex(0, "order", -1, count), count-1);
    assert.ok(nextIndex(0, "shuffle", 1, count) < count);
  }
  for (let i=0; i<tracks.length; i++) assert.notEqual(tracks.at(i-1).group, tracks[i].group);
});

test("搜索支持多关键词、歌手和曲风，保留原始曲目对象", () => {
  assert.equal(tracks.filter(t => matchesTrack(t, "  ")).length, tracks.length);
  const matches = query => tracks.filter(t => matchesTrack(t, query)).map(t => t.name);
  assert.deepEqual(matches("  sEaN    钢琴 "), ["Falling For You (Piano Version)"]);
  assert.deepEqual(matches("春晓 孟浩然"), ["春晓"]);
  assert.deepEqual(matches("不存在的歌名"), []);
  assert.ok(playlistFor("英文").length >= 30);
  assert.ok(playlistFor("华语").length >= 10);
});

test("华语同步歌词时间递增，回拖能定位对应的句子与间奏", () => {
  assert.equal(lyricAt({}, 5), "");
  for (const song of playlistFor("华语")) {
    assert.ok(song.lyrics.some(([, text]) => text));
    let previous = -1;
    for (const [time, line] of song.lyrics) {
      assert.ok(time > previous && time < song.seconds, song.name);
      assert.equal(lyricAt(song, time), line);
      previous = time;
    }
    assert.equal(lyricAt(song, 0), "");
  }
  const song = tracks.find(t => t.name === "相思");
  assert.equal(lyricAt(song, 55), "");
  assert.equal(lyricAt(song, 11), "红豆生南国");
});
