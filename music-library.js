// Durations are rounded seconds so listing the album never preloads eight files.
export const tracks = [
  {file:"mountains.mp3", name:"山河入梦", style:"筝 · 笛 · 钢琴", seconds:133, scene:"summer"},
  {file:"spring.mp3", name:"春水初生", style:"竹笛 · 吉他", seconds:106, scene:"spring"},
  {file:"farewell.mp3", name:"送别", style:"钢琴 · 长笛", seconds:149, scene:"scroll-away"},
  {file:"pine.mp3", name:"月下听松", style:"古琴 · 筝", seconds:155, scene:"jiuhua"},
  {file:"clouds.mp3", name:"云深不知处", style:"竹笛 · 电钢琴", seconds:144, scene:"home-jiuhua"},
  {file:"canon.mp3", name:"D大调卡农", style:"钢琴 · 弦乐", seconds:130, scene:"scroll-origin"},
  {file:"evening.mp3", name:"秋山晚照", style:"吉他 · 轻鼓", seconds:124, scene:"autumn"},
  {file:"snow.mp3", name:"雪落长安", style:"钢琴 · 钢片琴", seconds:162, scene:"winter"}
];

export function nextIndex(current, mode, direction = 1) {
  const count = tracks.length;
  if (direction === 1 && mode === "shuffle" && count > 1) {
    return (current + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }
  return (current + direction + count) % count;
}
