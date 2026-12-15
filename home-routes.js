// Public landmarks only. AMap's keyword search resolves the visitor centres.
// Station references are GCJ-02 points, distinct from the scenic destinations.
const zhangjiang = {name:"张江高科地铁站",city:"上海市",point:[121.58772,31.20183]};
const hongqiao = {name:"上海虹桥站",city:"上海市",point:[121.320713,31.194014],code:"AOH"};

export const destinations = {
  jiuhua:{
    name:"九华山",region:"安徽",city:"池州市",
    station:{name:"九华山站",city:"池州市",point:[117.85658,30.595624],code:"JSU"},
    arrival:{name:"九华山风景区游客服务中心",city:"池州市"},
    drive:["湖州","宣城","青阳"], rail:["南京南","芜湖"]
  },
  wolong:{
    name:"卧龙岗",region:"河南",city:"南阳市",
    station:{name:"南阳东站",city:"南阳市",point:[112.661691,32.950645],code:"NOF"},
    arrival:{name:"卧龙岗文化园游客服务中心",city:"南阳市"},
    drive:["南京","合肥","信阳"], rail:["徐州东","郑州东"]
  }
};

export function routeFor(key,mode) {
  const target=destinations[key];
  const rail=mode==="rail";
  // These positions divide the illustration into storytelling beats, not actual distances.
  const labels=rail ? ["张江高科","上海虹桥",...target.rail,target.station.name,target.name]
                    : ["张江高科",...target.drive,target.name];
  const positions=rail ? [0,.16,.37,.62,.84,1] : [0,.25,.5,.75,1];
  const stops=labels.map((name,i)=>({name,at:positions[i]}));
  const legs=rail ? [
    {name:"去车站",from:zhangjiang,to:hongqiao,start:0},
    {name:"乘高铁",from:hongqiao,to:target.station,start:1,train:true},
    {name:"到站接驳",from:target.station,to:target.arrival,start:stops.length-2}
  ] : [{name:"全程自驾",from:zhangjiang,to:target.arrival,start:0}];
  return {key,mode,target,stops,legs};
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
