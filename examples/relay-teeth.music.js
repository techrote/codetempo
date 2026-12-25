// Relay Teeth: cracked krach punches and an antiphonal machine-room drop.
import { note, song, sound, stack, tri } from "walzerjs";

const beat = "<x*4 x*4 [x x ~ x] [x x x [x x]]>";
const roots = "<f1 f1 gb1 eb1>";
const body = note(roots).struct(beat).sound("sine")
  .adsr(.001, .21, .19, .024).penv(30).pdecay(.036).pcurve(2)
  .fm(2.2, 3).fmdecay(.045).fmsustain(.12).gate(.77)
  .kickdrive("krach", .94).gain(.58);
const weight = note(roots).struct(beat).sound("sine")
  .adsr(.003, .16, .17, .02).penv(16).pdecay(.024).gate(.77).gain(.53);
const click = sound("<rim*4 rim*4 [rim rim ~ rim] [rim rim rim [rim rim]]>")
  .hpf(1480).gate(.24).gain(.17);
const kick = stack(body, weight, click).during("4-10 12-20");

const relay = note("<[f4 ~ gb4 c4 ~ f4 ~ eb4] [~ f4 ~ c4 gb4 ~ d4 ~]>")
  .sound("pulse").pw(.19).adsr(.003, .043, .06, .025)
  .hpf(360).lpf(2400, 2).pan(tri.range(.24, .76)).gain(.16)
  .duck(.46, .09).during("0-4 8-16");
const sparks = sound("<[[~ hh]*4] [[~ hh hh ~]*2] [[~ hh]*4] [hh*6 ~]>")
  .hpf(5100).gain(.22).during("2-10 12-20");
const alarm = note("<[c5 ~ gb5 ~] [~ d5 ~ f5]>").sound("triangle")
  .fm(3.2, 1.41).fmdecay(.045).adsr(.004, .1, .12, .11)
  .hpf(530).room(.2, 1.1).gain(.22).during("0-4 10-12 16-20");
const fill = sound("<sd*4 sd*8>").gate(.45).hpf(480)
  .kickdrive("krach", .32).gain(.16).during("2-4 10-12");

export default song(
  { title: "Relay Teeth", bpm: 205, bars: 20, seed: 103, master: { gain: .76, ceiling: -1 } },
  { kick, relay, sparks, alarm, fill },
);
