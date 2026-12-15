"use strict";
const amapKey="ec6d4321b0504f824b8238b106dc994a";
let amapPromise;
function loadAMap(){if(window.AMap)return Promise.resolve(window.AMap);if(amapPromise)return amapPromise;amapPromise=new Promise((resolve,reject)=>{const tag=document.createElement("script");const timer=setTimeout(()=>{tag.remove();amapPromise=null;reject(Error("地图加载超时"))},15000);tag.src="https://webapi.amap.com/maps?v=2.0&key="+encodeURIComponent(amapKey);tag.onload=()=>{clearTimeout(timer);if(window.AMap)resolve(window.AMap);else{amapPromise=null;reject(Error("地图未初始化"))}};tag.onerror=()=>{clearTimeout(timer);amapPromise=null;reject(Error("地图加载失败"))};document.head.append(tag)});return amapPromise}
