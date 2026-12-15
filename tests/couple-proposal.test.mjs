import test from "node:test";
import assert from "node:assert/strict";
import {caption,chapters,choreography,duration} from "../couple-proposal.js";

test("the ring opens before the question and the audience celebrates the answer",()=>{
  const scene=choreography(12);
  assert.equal(scene.kneel,1);
  assert.equal(scene.open,1);
  assert.equal(scene.ring,1);
  assert.equal(scene.joy,0);
  assert.equal(caption(12,"小棠").text,"小棠，你愿意嫁给我吗？");
  assert.equal(caption(12).text,"你愿意嫁给我吗？");
  assert.equal(caption(15).speaker,"小兔");
  assert.match(caption(15).text,/我愿意/);
  assert.equal(choreography(15).joy,1);
});

test("chapter jumps, two kisses in an embrace and two complete turns",()=>{
  for(const {at} of chapters) assert.equal(caption(at).at,at);
  const frames=Array.from({length:duration*30+1},(_,i)=>choreography(i/30));
  let kisses=0;
  for (const [i,s] of frames.entries()) {
    for(const v of Object.values(s)) assert.ok(Number.isFinite(v));
    if (s.kiss) {
      if (!frames[i-1].kiss) kisses++;
      assert.equal(s.embrace,1);
      assert.equal(s.lift,0);
    }
    if (s.angle) {
      assert.equal(s.lift,1);
      assert.ok(s.angle>=frames[i-1].angle);
    }
  }
  assert.equal(kisses,2);
  assert.equal(frames.at(-1).angle,4*Math.PI);
  assert.equal(frames.at(-1).ring,0);
});
