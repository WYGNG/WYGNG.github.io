// Only public station coordinates live here. Home POIs arrive after sign-in.
const hongqiao = {name:"上海虹桥站",city:"上海市",point:[121.320713,31.194014],code:"AOH"};

export const destinations = {
  jiuhua:{
    name:"青阳",region:"安徽",city:"池州市",
    station:{name:"九华山站",city:"池州市",point:[117.85658,30.595624],code:"JSU"},
    drive:["湖州","宣城"], rail:["南京南","芜湖"]
  },
  wolong:{
    name:"南阳",region:"河南",city:"南阳市",
    station:{name:"南阳东站",city:"南阳市",point:[112.661691,32.950645],code:"NOF"},
    drive:["南京","合肥","信阳"], rail:["徐州东","郑州东"]
  }
};

// Explicit projection keeps unit numbers out of legs, links and map messages.
function poi({name,city}) {
  if (!name || !city || typeof name!=="string" || typeof city!=="string") throw Error("地点不完整");
  return {name,city};
}

export function routeFor(key,mode,places,reverse=false) {
  const target=destinations[key];
  const rail=mode==="rail";
  const from=poi(places[reverse?key:"start"]),to=poi(places[reverse?"start":key]);
  const [depart,arrive]=reverse ? [target.station,hongqiao] : [hongqiao,target.station];
  const labels=rail ? ["上海","上海虹桥",...target.rail,target.station.name,target.name]
                    : ["上海",...target.drive,target.name];
  if (reverse) labels.reverse();
  // Animation beats are illustrative, independent of driving distance.
  const stops=labels.map((name,i)=>({name,at:rail?[0,.16,.37,.62,.84,1][i]:i/(labels.length-1)}));
  const legs=rail ? [
    {name:"去车站",from,to:depart,start:0},
    {name:"乘高铁",from:depart,to:arrive,start:1,train:true},
    {name:"到站接驳",from:arrive,to,start:stops.length-2}
  ] : [{name:"全程自驾",from,to,start:0}];
  return {key,mode,target,stops,legs,reverse};
}

export function journeyAt(route,progress) {
  const {legs,stops}=route;
  const index=stops.findLastIndex(stop=>stop.at<=progress);
  const leg=legs.findLastIndex(item=>index>=item.start);
  return {index,leg,train:!!legs[leg].train,arrived:index===stops.length-1};
}

export function chinaToday(now=new Date()) {
  return new Date(now.getTime()+8*3600000).toISOString().slice(0,10);
}

export function trainLink(leg,date) {
  const url=new URL("https://kyfw.12306.cn/otn/leftTicket/init");
  const code=station=>station.name.replace(/站$/,"")+","+station.code;
  url.search=new URLSearchParams({linktypeid:"dc",fs:code(leg.from),ts:code(leg.to),date,flag:"N,N,Y"});
  return url.href;
}

export function navigationLink(leg,points=[]) {
  const place=(p,i)=>[...(points[i] || p.point || ["",""]),p.point?p.name:p.city+p.name].join(",");
  const url=new URL("https://uri.amap.com/navigation");
  url.search=new URLSearchParams({
    from:place(leg.from,0),to:place(leg.to,1),mode:"car",coordinate:"gaode",src:"yugang",callnative:"1"
  });
  return url.href;
}
