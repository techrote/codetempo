// Overspeed Circuit: short kicks, a clear front edge, then a three-way drive switch.
import { note, song, sound, stack } from "walzerjs";

const strides = "<x*4 [[x x] x x x] [x [x ~] x [x x]] x*4>";
const base = note("<g1 bb1 f1 db2>").struct(strides).sound("sine")
  .penv(33).pdecay(.028).pcurve(1.8).adsr(.001, .13, .31, .018)
  .fm(1.42, 2).fmdecay(.041).gate(.68).cut(3);
const main = base.kickdrive("uptempo", .91).gain(.71).during("4-12 16-20");
const brittle = base.kickdrive("krach", .86).gain(.69).during("12-14 20-22");
const folded = base.kickdrive("zaag", .84).gain(.66).during("14-16 22-24");
const knock = sound("kickSoft").struct(strides).hpf(330)
  .gate(.29).transient(.29).gain(.23).during("4-24");
const kick = stack(main, brittle, folded, knock);
const rotor = note("<[g3 ~ db4 ab3] [~ f4 c4 ~] [bb3 ~ e4 ~] [a3 c4 ~ db4]>")
  .sound("sawtooth").adsr(.006, .061, .12, .025)
  .lpf(1330, 3.2).lpenv(1.65).lpdecay(.033).hpf(330)
  .kickdrive("uptempo", .22).gain(.16).duck(.52, .08)
  .during("0-4 8-12 16-20");
const choke = sound("<[~ cp ~ cp] [~ cp cp ~]>")
  .hpf(1100).room(.16, 1).gain(.19).during("6-22");
const hats = sound("<hh*8 [[hh hh ~ hh]*2]>").hpf(5700)
  .accent("1 .42 .68 .46").gate(.6).gain(.18).during("4-24");
const beacon = note("<[~ eb5 g5 ~] [d5 ~ ab4 ~]>").sound("pulse").pw(.25)
  .adsr(.003, .085, .12, .065).pan(.66).delay(.16, .097, .26)
  .gain(.13).during("0-4 12-16 22-24");

export default song(
  { title: "Overspeed Circuit", bpm: 220, bars: 24, seed: 220, master: { gain: .78, ceiling: -1 } },
  { kick, rotor, choke, hats, beacon },
);
