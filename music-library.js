// Durations are rounded seconds so listing the album never preloads the tracks.
// Alternate the original arrangements with contrasting recordings in the full mix.
export const tracks = [
  {file:"flight.mp3", name:"Inventing Flight", group:"古典与配乐", style:"电影配乐 · Bryan Teoh", seconds:142, scene:"seaside"},
  {file:"mountains.mp3", name:"山河入梦", group:"山水", style:"筝 · 笛 · 钢琴", seconds:133, scene:"summer"},
  {file:"crazy-glue.mp3", name:"Crazy Glue", group:"人声", style:"流行 · Josh Woodward", seconds:165, scene:"shanghai"},
  {file:"spring.mp3", name:"春水初生", group:"山水", style:"竹笛 · 吉他", seconds:106, scene:"spring"},
  {file:"funkeriffic.mp3", name:"Funkeriffic", group:"律动", style:"放克 · Kevin MacLeod", seconds:210, scene:"seaside"},
  {file:"farewell.mp3", name:"送别", group:"古典与配乐", style:"钢琴 · 长笛", seconds:149, scene:"scroll-away"},
  {file:"exotica.mp3", name:"Exotica", group:"律动", style:"拉丁风情 · Juanitos", seconds:225, scene:"summer"},
  {file:"pine.mp3", name:"月下听松", group:"山水", style:"古琴 · 筝", seconds:155, scene:"jiuhua"},
  {file:"birthday.mp3", name:"It's Your Birthday!", group:"人声", style:"独立流行 · The Blank Tapes", seconds:52, scene:"spring"},
  {file:"clouds.mp3", name:"云深不知处", group:"山水", style:"竹笛 · 电钢琴", seconds:144, scene:"home-jiuhua"},
  {file:"starcourt.mp3", name:"Soundtrack From the Starcourt Mall", group:"律动", style:"复古电子 · Bryan Teoh", seconds:218, scene:"shanghai"},
  {file:"canon.mp3", name:"D大调卡农", group:"古典与配乐", style:"钢琴 · 弦乐", seconds:130, scene:"scroll-origin"},
  {file:"boogie.mp3", name:"Downtown Boogie", group:"律动", style:"布吉舞曲 · Bryan Teoh", seconds:147, scene:"seaside"},
  {file:"evening.mp3", name:"秋山晚照", group:"山水", style:"吉他 · 轻鼓", seconds:124, scene:"autumn"},
  {file:"isolation-waltz.mp3", name:"Isolation Waltz", group:"古典与配乐", style:"圆舞曲 · Bryan Teoh", seconds:205, scene:"wolonggang"},
  {file:"snow.mp3", name:"雪落长安", group:"山水", style:"钢琴 · 钢片琴", seconds:162, scene:"winter"}
];

export function nextIndex(current, mode, direction = 1, count = tracks.length) {
  if (direction === 1 && mode === "shuffle" && count > 1) {
    return (current + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }
  return (current + direction + count) % count;
}
