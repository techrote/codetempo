// Glass Centipede: a clean low fundamental lives under a long folding bass-kick.
import { note, saw, song, sound, stack } from "walzerjs";

const pitch = "<e1 g1 b1 f1 e1 g1 d2 a1>";
const stride = "<x*4 x*4 x*4 [x x [x ~] x]>";
const tail = note(pitch).struct(stride).sound("triangle")
  .penv(19).pdecay(.039).pcurve(1.6).fm(.78, 2)
  .adsr(.0025, .14, .69, .018).gate(.91).cut(1)
  .kickdrive("zaag", .97).gain(.64);
const sub = note(pitch).struct(stride).sound("sine")
  .penv(13).pdecay(.031).adsr(.002, .18, .33, .017)
  .gate(.89).cut(2).gain(.58);
const nose = note("e2").struct(stride).sound("sine").penv(35).pdecay(.022)
  .adsr(.001, .043, 0, .013).gate(.37)
  .kickdrive("uptempo", .68).gain(.39);
const kick = stack(nose, tail, sub).during("4-12 16-24");

const prism = note("<[e5 ~ b4 c5 ~ f#5] [g5 ~ d5 ~ b4 a4] [f5 c5 ~ a4 ~ b4] [d5 ~ ab4 ~ g4 ~]>")
  .sound("sine").fm(1.32, 2.71).fmdecay(.09).fmsustain(.1)
  .adsr(.003, .14, .12, .14).hpf(360).delay(.23, .163, .27)
  .room(.32, 2).duck(.52, .12).gain(.23).during("0-8 12-24");
const haze = note("<[e3,b3,f#4] [g3,d4,a4] [f3,c4,g4] [d3,a3,eb4]>")
  .sound("supersaw").unison(3).detune(.09).spread(.7)
  .adsr(.18, .2, .54, .14).hpf(200).lpf(saw.slow(4).range(830, 2650))
  .gain(.15).during("0-4 12-16");
const ticks = sound("[~ oh]*4").hpf(5200).gate(.5).gain(.15).during("6-12 16-24");
const fill = sound("<sd*4 sd*8>").hpf(630).gate(.54).gain(.19).during("14-16");

export default song(
  { title: "Glass Centipede", bpm: 210, bars: 24, seed: 618, master: { gain: .72, ceiling: -1 } },
  { kick, prism, haze, ticks, fill },
);
