// Durations are rounded seconds so listing the album never preloads the tracks.
// Alternate the original arrangements with contrasting recordings in the full mix.
export const tracks = [
  {file:"flight.mp3", name:"Inventing Flight", group:"古典与配乐", style:"电影配乐 · Bryan Teoh", seconds:142, scene:"seaside"},
  {file:"falling.mp3", name:"Falling For You (Piano Version)", group:"英文", style:"钢琴情歌 · Sean Fournier", seconds:204, scene:"autumn"},
  {file:"postcard.mp3", name:"寄一张夏天", group:"华语", style:"轻快流行 · 原创 · 虚拟演唱", seconds:98, scene:"seaside",
    lyrics:[
      [0.0,""],[8.54,"我把海风折成信"],[12.79,"邮票是一片树荫"],[17.04,"那辆单车的铃声"],
      [21.28,"还在老街上穿行"],[25.53,"寄一张夏天给你"],[29.78,"让雨停在屋檐里"],[34.03,"等你拆开那片蓝"],
      [38.28,"我就坐在你隔壁"],[42.48,""],[51.02,"我把海风折成信"],[55.27,"邮票是一片树荫"],
      [59.51,"那辆单车的铃声"],[63.76,"还在老街上穿行"],[68.01,"寄一张夏天给你"],[72.26,"让雨停在屋檐里"],
      [76.51,"等你拆开那片蓝"],[80.75,"我就坐在你隔壁"],[84.96,""]
    ]
  },
  {file:"thousand-years.mp3", name:"A Thousand Years", group:"英文", style:"木吉他流行 · Josh Woodward", seconds:211, scene:"spring"},
  {file:"red-bean.mp3", name:"相思", group:"华语", style:"南风波萨 · 王维 · 虚拟演唱", seconds:97, scene:"summer",
    lyrics:[
      [0.0,""],[10.26,"红豆生南国"],[15.36,"春来发几枝"],[20.47,"愿君多采撷"],
      [25.58,"此物最相思"],[30.68,"红豆生南国"],[35.79,"春来发几枝"],[40.9,"愿君多采撷"],
      [46.0,"此物最相思"],[51.06,""],[61.32,"红豆生南国"],[66.43,"春来发几枝"],
      [71.53,"愿君多采撷"],[76.64,"此物最相思"],[81.7,""]
    ]
  },
  {file:"summer-disco.mp3", name:"Summer Static", group:"英文", style:"迪斯科 · AI 生成 · Angelware Research", seconds:191, scene:"shanghai"},
  {file:"mountains.mp3", name:"山河入梦", group:"山水", style:"筝 · 笛 · 钢琴", seconds:133, scene:"summer"},
  {file:"circles.mp3", name:"Circles", group:"英文", style:"独立民谣 · Josh Woodward", seconds:202, scene:"summer"},
  {file:"opensource.mp3", name:"开源人之歌", group:"华语", style:"流行 · 林旅强", seconds:217, scene:"seaside",
    lyrics:[
      [0,""],[33.733,"我自娱自乐，荣辱不惊"],[36.966,"事了拂衣去，深藏功名"],[41.066,"以梦为码，仗键横行"],
      [43.833,"痛快Hacking，激情Coding"],[47.7,"有朋自远方来，不亦乐乎"],[51.366,"志同道合，吾道不孤"],[54.733,"面对屏幕，遥想当初"],
      [58.166,"少年志气，咬牙不服输"],[64.166,"Open code, open world"],[67.633,"Open code makes  an open world"],[71.066,"Open code and open source"],
      [74.266,"Collaboration  for a better world"],[81.9,"我呼朋唤友，畅快悠游"],[84.966,"黑客的天性，就爱自由"],[89.033,"软件的free不是免费啤酒"],
      [91.866,"是进步创新的自由！"],[95.9,"对酒当歌，人生几何？"],[99.333,"志同道合，我们难分难舍"],[102.766,"社区团聚，尽情分享"],
      [106.2,"开源之夜，欢声笑语多"],[112.133,"Just for fun, we inspire"],[115.633,"Fork the project"],[117.133,"and make it right"],
      [118.833,"Submit the changes"],[120.7,"and patch the night"],[122.533,"Talk is cheap"],[123.733,"let's code in light"],
      [129.733,"无论 Richard Stallman"],[133.166,"还是 Linus Torvalds"],[136.6,"带领着我们，自由与开源"],[140.033,"我们心里发着光！"],
      [146.466,"Open code, open world"],[149.933,"Open code makes  an open world"],[153.333,"Open code and open source"],[156.533,"Collaboration  for a better world"],
      [160.233,"Open code, open world"],[163.6,"Open code makes  an open world"],[167.066,"Open code and open source"],[170.233,"Collaboration  for a better world"],
      [175.566,"Just for fun, we inspire"],[179.033,"Fork the project"],[180.466,"and make it right"],[182.233,"Submit the changes"],
      [183.966,"and patch the night"],[185.9,"Talk is cheap"],[187.166,"let's code in light"],[192.566,""],
      [195.933,"OPEN CODE OPEN WORLD OPEN CODE MAKES AN OPEN WORLD"],[202.1,"OPEN CODE OPEN SOURCE COLLABORATION FOR A BETTER WORLD"],[209.0,"开源人之歌 献给 天下开源人"],[215.466,""]
    ]
  },
  {file:"rooftop.mp3", name:"Rooftop", group:"英文", style:"独立摇滚 · The New Valleys", seconds:181, scene:"autumn"},
  {file:"sleeves.mp3", name:"绿袖子", group:"古典与配乐", style:"长笛 · 筝 · 英格兰传统民歌", seconds:143, scene:"jiuhua"},
  {file:"golden.mp3", name:"Golden Sunrise", group:"英文", style:"民谣 · Josh Woodward", seconds:252, scene:"jiuhua"},
  {file:"spring-dawn.mp3", name:"春晓", group:"华语", style:"花间小调 · 孟浩然 · 虚拟演唱", seconds:76, scene:"spring",
    lyrics:[
      [0.0,""],[6.53,"春眠不觉晓"],[9.77,"处处闻啼鸟"],[13.02,"夜来风雨声"],
      [16.26,"花落知多少"],[19.5,"春眠不觉晓"],[22.75,"处处闻啼鸟"],[25.99,"夜来风雨声"],
      [29.23,"花落知多少"],[32.43,""],[38.96,"春眠不觉晓"],[42.21,"处处闻啼鸟"],
      [45.45,"夜来风雨声"],[48.69,"花落知多少"],[51.94,"春眠不觉晓"],[55.18,"处处闻啼鸟"],
      [58.42,"夜来风雨声"],[61.67,"花落知多少"],[64.86,""]
    ]
  },
  {file:"low-tide.mp3", name:"Low Tide", group:"英文", style:"波萨诺瓦 · AI 生成 · Angelware Research", seconds:192, scene:"seaside"},
  {file:"spring.mp3", name:"春水初生", group:"山水", style:"竹笛 · 吉他", seconds:106, scene:"spring"},
  {file:"willow.mp3", name:"Willow, Willow", group:"英文", style:"原声民谣 · Josh Woodward", seconds:184, scene:"spring"},
  {file:"station.mp3", name:"站台的风", group:"华语", style:"城市民谣 · 原创 · 虚拟演唱", seconds:111, scene:"shanghai",
    lyrics:[
      [0.0,""],[11.75,"末班车开过长街"],[17.61,"玻璃上映着明月"],[23.46,"我把耳机分一边"],
      [29.31,"留给迟来的夏夜"],[35.17,"风从站台那头来"],[41.02,"一盏一盏灯醒来"],[46.87,"就算明天要出发"],
      [52.73,"也把今晚慢下来"],[58.54,""],[70.29,"风从站台那头来"],[76.14,"一盏一盏灯醒来"],
      [82.0,"就算明天要出发"],[87.85,"也把今晚慢下来"],[93.66,""]
    ]
  },
  {file:"youre-not-going-anywhere.mp3", name:"You're Not Going Anywhere", group:"英文", style:"独立流行 · Brad Sucks", seconds:218, scene:"winter"},
  {file:"arpent.mp3", name:"Arpent", group:"律动", style:"电子琶音 · Kevin MacLeod", seconds:162, scene:"seaside"},
  {file:"truly.mp3", name:"Truly", group:"英文", style:"清新民谣 · Josh Woodward", seconds:160, scene:"jiuhua"},
  {file:"light.mp3", name:"借一盏灯", group:"华语", style:"摇摆小夜曲 · 原创 · 虚拟演唱", seconds:86, scene:"jiuhua",
    lyrics:[
      [0.0,""],[7.39,"向月亮借一盏灯"],[11.07,"照亮山间的小城"],[14.74,"巷口卖花的阿婆"],
      [18.41,"正把春天装进盆"],[22.09,"晚风敲门请进来"],[25.76,"窗台一朵一朵开"],[29.43,"天边星星数不清"],
      [33.11,"我只数你那一排"],[36.73,""],[44.13,"向月亮借一盏灯"],[47.8,"照亮山间的小城"],
      [51.47,"巷口卖花的阿婆"],[55.15,"正把春天装进盆"],[58.82,"晚风敲门请进来"],[62.49,"窗台一朵一朵开"],
      [66.17,"天边星星数不清"],[69.84,"我只数你那一排"],[73.47,""]
    ]
  },
  {file:"wild.mp3", name:"Wild Garden", group:"英文", style:"摇摆爵士 · AI 生成 · Angelware Research", seconds:190, scene:"wolonggang"},
  {file:"canon.mp3", name:"D大调卡农", group:"古典与配乐", style:"钢琴 · 弦乐", seconds:130, scene:"scroll-origin"},
  {file:"past.mp3", name:"Time for the Past", group:"英文", style:"独立流行 · Josh Woodward", seconds:211, scene:"summer"},
  {file:"moon.mp3", name:"静夜思", group:"华语", style:"月夜钢琴 · 李白 · 虚拟演唱", seconds:100, scene:"winter",
    lyrics:[
      [0.0,""],[13.57,"床前明月光"],[20.33,"疑是地上霜"],[27.09,"举头望明月"],
      [33.85,"低头思故乡"],[40.56,""],[54.13,"床前明月光"],[60.89,"疑是地上霜"],
      [67.65,"举头望明月"],[74.41,"低头思故乡"],[81.13,""]
    ]
  },
  {file:"reggae.mp3", name:"Old Photographs", group:"英文", style:"雷鬼 · AI 生成 · Angelware Research", seconds:180, scene:"summer"},
  {file:"boogie.mp3", name:"Downtown Boogie", group:"律动", style:"布吉舞曲 · Bryan Teoh", seconds:147, scene:"seaside"},
  {file:"crazy-glue.mp3", name:"Crazy Glue", group:"英文", style:"流行 · Josh Woodward", seconds:165, scene:"shanghai"},
  {file:"last-bus.mp3", name:"末班", group:"古典与配乐", style:"冬夜钢琴 · AI 协作 · ricedebucat-glitch", seconds:140, scene:"winter"},
  {file:"nightbell.mp3", name:"枫桥夜泊", group:"华语", style:"古风弦乐 · 张继 · 虚拟演唱", seconds:97, scene:"autumn",
    lyrics:[
      [0.0,""],[13.02,"月落乌啼霜满天"],[19.5,"江枫渔火对愁眠"],[25.99,"姑苏城外寒山寺"],
      [32.48,"夜半钟声到客船"],[38.92,""],[51.94,"月落乌啼霜满天"],[58.42,"江枫渔火对愁眠"],
      [64.91,"姑苏城外寒山寺"],[71.4,"夜半钟声到客船"],[77.84,""]
    ]
  },
  {file:"breakdown.mp3", name:"Total Breakdown", group:"英文", style:"另类摇滚 · Brad Sucks", seconds:139, scene:"shanghai"},
  {file:"snow.mp3", name:"雪落长安", group:"山水", style:"钢琴 · 钢片琴", seconds:162, scene:"winter"},
  {file:"creek.mp3", name:"Water in the Creek", group:"英文", style:"民谣 · Josh Woodward", seconds:184, scene:"summer"},
  {file:"maple.mp3", name:"山行", group:"华语", style:"山野民谣 · 杜牧 · 虚拟演唱", seconds:88, scene:"wolonggang",
    lyrics:[
      [0.0,""],[9.28,"远上寒山石径斜"],[13.89,"白云生处有人家"],[18.51,"停车坐爱枫林晚"],
      [23.12,"霜叶红于二月花"],[27.69,""],[36.97,"远上寒山石径斜"],[41.58,"白云生处有人家"],
      [46.2,"停车坐爱枫林晚"],[50.81,"霜叶红于二月花"],[55.43,"远上寒山石径斜"],[60.04,"白云生处有人家"],
      [64.66,"停车坐爱枫林晚"],[69.28,"霜叶红于二月花"],[73.85,""]
    ]
  },
  {file:"blue-hour.mp3", name:"Blue Hour", group:"英文", style:"R&B · AI 生成 · Angelware Research", seconds:250, scene:"winter"},
  {file:"joy.mp3", name:"欢乐颂", group:"古典与配乐", style:"钢琴 · 弦乐 · 贝多芬", seconds:94, scene:"scroll-origin"},
  {file:"mallory.mp3", name:"Oh Mallory", group:"英文", style:"独立流行 · Josh Woodward", seconds:196, scene:"spring"},
  {file:"river-snow.mp3", name:"江雪", group:"华语", style:"冷调电子 · 柳宗元 · 虚拟演唱", seconds:106, scene:"winter",
    lyrics:[
      [0.0,""],[11.21,"千山鸟飞绝"],[16.79,"万径人踪灭"],[22.37,"孤舟蓑笠翁"],
      [27.95,"独钓寒江雪"],[33.53,"千山鸟飞绝"],[39.11,"万径人踪灭"],[44.7,"孤舟蓑笠翁"],
      [50.28,"独钓寒江雪"],[55.81,""],[67.02,"千山鸟飞绝"],[72.6,"万径人踪灭"],
      [78.18,"孤舟蓑笠翁"],[83.77,"独钓寒江雪"],[89.3,""]
    ]
  },
  {file:"afterglow.mp3", name:"Afterglow", group:"英文", style:"乡村 · AI 生成 · Angelware Research", seconds:220, scene:"autumn"},
  {file:"lucky-break.mp3", name:"Lucky Break", group:"古典与配乐", style:"爵士萨克斯 · Bryan Teoh / Nicklas Waroff", seconds:286, scene:"shanghai"},
  {file:"let-me-down.mp3", name:"I Will Not Let You Let Me Down", group:"英文", style:"流行民谣 · Josh Woodward", seconds:182, scene:"seaside"},
  {file:"pine.mp3", name:"月下听松", group:"山水", style:"古琴 · 筝", seconds:155, scene:"jiuhua"},
  {file:"vienna.mp3", name:"Whatever Comes My Way", group:"英文", style:"独立流行 · Vienna Ditto", seconds:180, scene:"scroll-away"},
  {file:"windy.mp3", name:"Windy Old Weather", group:"古典与配乐", style:"手风琴 · Kevin MacLeod", seconds:91, scene:"autumn"},
  {file:"everything.mp3", name:"This Is Everything", group:"英文", style:"流行民谣 · Josh Woodward", seconds:207, scene:"shanghai"},
  {file:"keep-moving.mp3", name:"Gotta Keep On Movin’", group:"律动", style:"明快节拍 · Bryan Teoh", seconds:144, scene:"summer"},
  {file:"silent.mp3", name:"平安夜", group:"古典与配乐", style:"钢片琴 · 钢琴 · Franz Xaver Gruber", seconds:127, scene:"winter"},
  {file:"no-regrets.mp3", name:"Almost No Regrets", group:"英文", style:"创作民谣 · Josh Woodward", seconds:265, scene:"wolonggang"},
  {file:"clouds.mp3", name:"云深不知处", group:"山水", style:"竹笛 · 电钢琴", seconds:144, scene:"home-jiuhua"},
  {file:"certain-death.mp3", name:"Certain Death", group:"英文", style:"独立摇滚 · Brad Sucks", seconds:231, scene:"shanghai"},
  {file:"starcourt.mp3", name:"Soundtrack From the Starcourt Mall", group:"律动", style:"复古电子 · Bryan Teoh", seconds:218, scene:"shanghai"},
  {file:"im-letting-go.mp3", name:"I'm Letting Go", group:"英文", style:"原声民谣 · Josh Woodward", seconds:190, scene:"seaside"},
  {file:"farewell.mp3", name:"送别", group:"古典与配乐", style:"钢琴 · 长笛", seconds:149, scene:"scroll-away"},
  {file:"lantern.mp3", name:"Lantern Weather", group:"英文", style:"独立流行 · AI 生成 · Angelware Research", seconds:194, scene:"spring"},
  {file:"rainbows.mp3", name:"Connecting Rainbows", group:"山水", style:"世界音乐 · Kevin MacLeod", seconds:116, scene:"jiuhua"},
  {file:"invisible-light.mp3", name:"Invisible Light", group:"英文", style:"创作民谣 · Josh Woodward", seconds:251, scene:"winter"},
  {file:"isolation-waltz.mp3", name:"Isolation Waltz", group:"古典与配乐", style:"圆舞曲 · Bryan Teoh", seconds:205, scene:"wolonggang"},
  {file:"exotica.mp3", name:"Exotica", group:"律动", style:"拉丁风情 · Juanitos", seconds:225, scene:"summer"},
  {file:"birthday.mp3", name:"It's Your Birthday!", group:"英文", style:"独立流行 · The Blank Tapes", seconds:52, scene:"spring"},
  {file:"practice.mp3", name:"From Page to Practice", group:"古典与配乐", style:"轻快配乐 · Bryan Teoh", seconds:137, scene:"seaside"},
  {file:"evening.mp3", name:"秋山晚照", group:"山水", style:"吉他 · 轻鼓", seconds:124, scene:"autumn"},
  {file:"wade.mp3", name:"Wade", group:"英文", style:"创作民谣 · Josh Woodward", seconds:185, scene:"winter"},
  {file:"just-like-that.mp3", name:"And Just Like That", group:"古典与配乐", style:"轻快配乐 · Bryan Teoh", seconds:114, scene:"spring"},
  {file:"funkeriffic.mp3", name:"Funkeriffic", group:"律动", style:"放克 · Kevin MacLeod", seconds:210, scene:"seaside"},
  {file:"auld.mp3", name:"友谊地久天长", group:"古典与配乐", style:"木吉他 · 笛 · 苏格兰传统民歌", seconds:122, scene:"autumn"},
  {file:"hollow-grove.mp3", name:"Hollow Grove", group:"英文", style:"木吉他民谣 · Josh Woodward", seconds:235, scene:"autumn"}
];

export const groups = ["全部", "华语", "英文", "人声", "律动", "山水", "古典与配乐"];

export function playlistFor(group) {
  if (group === "全部") return tracks;
  if (group === "人声") return tracks.filter(t => ["华语", "英文"].includes(t.group));
  return tracks.filter(t => t.group === group);
}

export function matchesTrack(track, query) {
  const label = [track.name, track.style, track.group].join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => label.includes(word));
}

export function lyricAt(track, seconds) {
  if (!track.lyrics) return "";
  for (let i = track.lyrics.length - 1; i >= 0; i--) {
    const [time, text] = track.lyrics[i];
    if (time <= seconds) return text;
  }
  return "";
}

export function nextIndex(current, mode, direction = 1, count = tracks.length) {
  if (direction === 1 && mode === "shuffle" && count > 1) {
    return (current + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }
  return (current + direction + count) % count;
}
