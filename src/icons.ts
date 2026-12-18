// Original pixel sprites for the HUD. Each letter is one square of the palette.
const patterns: Record<string, string> = {
  shield: `
...........ggg...........
........gggyyyggg........
.....gggyyywwwyyyggg.....
..gggyyywwwwwwwwwyyyggg..
.gyyywwwyyyyyyyyywwwyyyg.
.gywwyybbbbbbbbbbbyywwyg.
.gwybbbbbbaaaaabbbbbbbyg.
.gwybbbbbaacccaabbbbbbyg.
.gwybbbbacccwcccabbbbbyg.
.gwybbbacccwwwcccabbbbyg.
.gwybbacccwwwwwcccabbbyg.
.gwybbacccwwwwwcccabbbyg.
.grybbbaaccwwwccaabbbbyg.
..gybbbbaaccwccaabbbbyg..
..grgbbbbaacccaabbbbgyg..
...gygbbbbaacaabbbbgyg...
...grygbbbbaaabbbbgyyg...
....grygbbbbbbbbbgyyg....
.....gryygbbbbbgyyyg.....
......grryygggyyyyg......
........grryyyyyg........
..........gryyg..........
............g............`,
  rack: `
.sssssssssss.
swwwwwwwwwwwh
sbbbbbbbbbbbh
sbcccccbbmmbh
sbbaaaabbbbbh
shhhhhhhhhhhh
sbbbbbbbbbbbh
sbcccccbbmmbh
sbbaaaabbbbbh
shhhhhhhhhhhh
sbbbbbbbbbbbh
sbcccccbbmmbh
sbbaaaabbbbbh
.hhhhhhhhhhh.
..hh.....hh..`,
  skull: `
..hhhhh..
.hwwwwwh.
hwwwwwwwh
hwwwwwwwh
hwbbwb bwh
hwbbwb bwh
.hhwbwhh.
..hwwwh..
..h.h.h..`,
  flag: `
.yy........
.wwggg...gg
.wwyyygggyg
.hgyyyyyyyg
.hgyyyyyyyg
.hggggyyyrg
.h....gggg.
.h.........
.h.........
hhh........`,
  chip: `
..c.c.c..
.aaaaaaa.
cawwwwwac
.awaaawa.
cawacawac
.awaaawa.
cawwwwwac
.aaaaaaa.
..c.c.c..`,
  bug: `
.....r.....
..r..p..r..
...rpppr...
..rpppppr..
..ppppppp..
rppbbpbbppr
..pbbpbbp..
..rpppppr..
...rpppr...
..r..p..r..
.....r.....`,
  fast: `
.......f..
..f..fff..
...fffff.f
.fffbfbff.
..ffbfbff.
.fffffffff
...fffff..
.ff...f...`,
  tank: `
...vvv...
..vlllv..
.vlllllv.
vllvvvllv
vlbbbbb lv
vlbwbwblv
vllvvvllv
.vlllllv.
..vvvvv..`,
  play: `
bb......
bbbb....
bbbbbb..
bbbbbbbb
bbbbbb..
bbbb....
bb......`,
  book: `
.wwww...wwww.
whhhhwwwhhhhw
whhhhbwbhhhhw
whhhhbwbhhhhw
whhhhbwbhhhhw
whhhhbwbhhhhw
whhhhbwbhhhhw
wwwwwbwbwwwww
.....www.....`,
  reset: `
...wwww...
..ww..ww..
.ws....ww.
www.......
wwww......
..........
.ww....ww.
..ww..ww..
...wwww...`,
  sound: `
.....w...w..
....ww....w.
...www..w..w
wwwwww...w.w
wwwwww...w.w
wwwwww...w.w
...www..w..w
....ww....w.
.....w...w..`,
  mute: `
.....w......
....ww......
...www.w...w
wwwwww..w.w.
wwwwww...w..
wwwwww..w.w.
...www.w...w
....ww......
.....w......`,
  pause: `
www..www
www..www
www..www
www..www
www..www
www..www
www..www
www..www`,
};
const palette: Record<string, string> = {
  g: '#ae5a26',
  y: '#ffbd42',
  w: '#fff5cf',
  b: '#14192f',
  h: '#9baac0',
  s: '#dbdfed',
  a: '#128db1',
  c: '#54f2ff',
  m: '#72ffbd',
  p: '#ff4d62',
  r: '#a32143',
  f: '#ff72d1',
  v: '#8453d4',
  l: '#c694ff',
};
const cache = new Map<string, string>();
export function icon(name: string) {
  const found = cache.get(name);
  if (found) return found;
  const lines = patterns[name]!.trim().replaceAll(' ', '').split('\n');
  const rows = lines
    .map((row, y) =>
      Array.from(row, (p, x) =>
        p === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[p]}"/>`,
      ).join(''),
    )
    .join('');
  const result = `<svg class="icon ${name}" viewBox="0 0 ${lines[0]!.length} ${lines.length}" shape-rendering="crispEdges" aria-hidden="true">${rows}</svg>`;
  cache.set(name, result);
  return result;
}
