// The control tables agree: what the engine reads (native/src/v2/controls.rs), what the
// score compiler lets through (src/score/controls.ts) and what the methods of a part set
// (src/core/controls.ts).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SOUND_METHODS } from "../src/core/controls.ts";
import {
  ARRAY_CONTROLS,
  CONSUMED,
  DELAY_STATE,
  KNOWN_CONTROLS,
  BUS_DEFAULTS,
  REVERB_STATE,
  SYNC_RATES,
  VOICE_CONTROLS,
  VOICE_DEFAULTS,
  WORD_CONTROLS,
} from "../src/score/controls.ts";
import { validateScore } from "../src/score/validate.ts";
import { compile, songCode } from "./helpers-v2.ts";

/** The engine's table: name → kind, default. */
const engine = new Map<string, { kind: string; value: number }>();
const rust = readFileSync("native/src/v2/controls.rs", "utf8");
for (const line of rust.slice(rust.indexOf("\ncontrols! {")).split("\n")) {
  const m = /^\s+\w+ "(\w+)" (\w+)(?:\([\w:]+\))?, ([^,]+),/.exec(line);
  if (m) engine.set(m[1]!, { kind: m[2]!, value: Number(m[3]) });
}

test("the compiler's list of voice controls is the engine's", () => {
  assert.ok(engine.size > 150, `${engine.size} controls read from the engine`);
  const read = [...engine.keys()].filter((name) => !name.startsWith("_"));
  assert.deepEqual([...VOICE_CONTROLS].sort(), read.sort());
});

test("controls with a list as their value are the engine's", () => {
  const lists = [...engine]
    .filter(([, { kind }]) => ["Array", "Duck", "Pair"].includes(kind))
    .map(([name]) => name);
  assert.deepEqual([...ARRAY_CONTROLS].sort(), lists.sort());
});

test("controls that take a name are the engine's; the rest take numbers only", () => {
  const words = [...engine]
    .filter(([, { kind }]) => kind === "Named" || kind === "Expr")
    .map(([name]) => name);
  assert.deepEqual([...WORD_CONTROLS].sort(), words.sort());
  // A name where it belongs.
  assert.equal(
    compile(songCode(`a: note("c").ftype("ladder").vowel("a")`)).score
      .events[0]!.p!.ftype,
    "ladder",
  );
  // A word where a number belongs is refused, with the method that was called.
  for (const [part, message] of [
    [
      `note("c*2").gain("1 loud")`,
      /Track "a": \.gain\(\) takes a number for "gain", not "loud"/,
    ],
    [
      `note("c").lpf("bright")`,
      /\.lpf\(\) takes a number for "lpf", not "bright"/,
    ],
    [
      `note("c").delay(.5, "long")`,
      /\.delay\(\) takes a number for "delaytime"/,
    ],
    [`note("c").room("big")`, /\.room\(\) takes a number/],
    [
      `note("c").bus("drums")`,
      /\.bus\(\) takes a number for "bus", not "drums"/,
    ],
    [`note("c").tremolosync("fast")`, /\.tremolosync\(\) takes a number/],
    [`note("c").set({ cut: "x" })`, /takes a number for "cut", not "x"/],
    // The colon strings of 0.1.0 say how they are written now.
    [
      `note("c").adsr(".01:.2:.5:.3")`,
      /not "\.01:\.2:\.5:\.3"\. Write several values as separate arguments/,
    ],
    [`note("c").delay(".3:.25:.5")`, /separate arguments/],
  ] as const)
    assert.throws(() => compile(songCode(`a: ${part}`)), message, part);
  // The validator holds a hand-written score to the same rule.
  const { score } = compile(songCode(`a: note("c").lpf(400)`));
  const bad = structuredClone(score);
  bad.events[0]!.p!.lpf = "bright";
  assert.ok(validateScore(bad).some((e) => /p\.lpf: not a number/.test(e)));
});

test("defaults the compiler leaves out are the engine's defaults", () => {
  for (const [name, value] of Object.entries(VOICE_DEFAULTS)) {
    assert.ok(VOICE_CONTROLS.has(name), name);
    assert.equal(engine.get(name)?.value, value, name);
  }
  // Defaults both sides rely on.
  for (const [name, value] of [
    ["gain", 0.8],
    ["spread", 0.6],
    ["detune", 0.2],
    ["density", 0.03],
    ["lpq", 1],
    ["vibmod", 0.5],
  ] as const)
    assert.equal(engine.get(name)?.value, value, name);
});

test("every parameter belongs to exactly one group", () => {
  for (const name of CONSUMED)
    assert.ok(!VOICE_CONTROLS.has(name) || name === "freq", name);
  for (const [sync, target] of Object.entries(SYNC_RATES)) {
    assert.ok(VOICE_CONTROLS.has(target), `${sync} → ${target}`);
    assert.ok(!VOICE_CONTROLS.has(sync), sync);
  }
  for (const name of [...DELAY_STATE, ...REVERB_STATE])
    assert.ok(CONSUMED.has(name), name);
  for (const name of Object.keys(BUS_DEFAULTS))
    assert.ok(
      ([...DELAY_STATE, ...REVERB_STATE] as string[]).includes(name),
      name,
    );
  assert.equal(
    KNOWN_CONTROLS.size,
    new Set([...VOICE_CONTROLS, ...CONSUMED, ...Object.keys(SYNC_RATES)]).size,
  );
});

test("every method of a part sets parameters the compiler knows", () => {
  const methods = [...SOUND_METHODS];
  assert.ok(methods.length > 80, `${methods.length} methods`);
  for (const [method, keys] of methods) {
    assert.ok(method.length > 1, `.${method}() is a one-letter name`);
    assert.ok(keys.length >= 1 && keys.length <= 8, method);
    assert.equal(new Set(keys).size, keys.length, method);
    for (const key of keys)
      assert.ok(KNOWN_CONTROLS.has(key), `.${method}() sets "${key}"`);
  }
  // No parameter of a one-letter name, in a method or in .set().
  for (const name of KNOWN_CONTROLS)
    assert.ok(name.length > 1, `"${name}" is a one-letter parameter`);
});

test("kickdrive uses Score v2 controls without changing pitch or track gain", () => {
  const scoreOf = (effect: string) =>
    compile(songCode(`kick: note("f1").gain(.47)${effect}`)).score;
  const dry = scoreOf("").events[0]!;
  for (const [mode, curve] of [
    ["krach", "diode"],
    ["zaag", "sinefold"],
    ["uptempo", "hard"],
  ]) {
    const score = scoreOf(`.kickdrive("${mode}", .8)`);
    const [event] = score.events;
    assert.deepEqual(validateScore(score), []);
    assert.equal(event!.p?.distorttype, curve);
    assert.equal(event!.p?.gain, dry.p?.gain);
    assert.deepEqual({ ...event, p: undefined }, { ...dry, p: undefined });
  }
  assert.equal(
    scoreOf('.kickdrive("zaag").distort(2, .5, "soft")').events[0]?.p
      ?.distorttype,
    "soft",
  );
  for (const mode of ["krach", "zaag", "uptempo"]) {
    const preset = `.kickdrive("${mode}", 1)`;
    const zero = `.kickdrive("${mode}", 0)`;
    const prior =
      '.shape(.5, .4).distort(3, .5, "soft").triode(.4).krush(.5).kcutoff(800)';
    assert.deepEqual(scoreOf(prior + preset), scoreOf(preset), mode);
    assert.deepEqual(scoreOf(prior + zero), scoreOf(zero), mode);
    assert.deepEqual(scoreOf(preset + preset), scoreOf(preset), mode);
    const switched = scoreOf('.kickdrive("krach")' + preset);
    assert.deepEqual(switched, scoreOf(preset), mode);
    const overridden = scoreOf(preset + ".kcutoff(800)").events[0];
    assert.equal(overridden?.p?.kcutoff, 800);
  }
  assert.throws(
    () => scoreOf('.kickdrive("bad")'),
    /takes "krach", "zaag" or "uptempo"/,
  );
  assert.throws(
    () => scoreOf('.kickdrive("krach", 1.1)'),
    /must be between 0 and 1/,
  );
});
