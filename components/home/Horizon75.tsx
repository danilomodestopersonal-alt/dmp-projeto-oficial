import {useEffect, useState} from "react";

type Sky = "sun" | "clouds" | "overcast" | "rain" | "storm" | "night";
type Reading = {scene:Sky; description:string; temperature:number; wind:number|null; rain:number|null};
type Forecast = {
  current?:{temperature_2m?:number|null;weather_code?:number|null;wind_speed_10m?:number|null;is_day?:number};
  hourly?:{time?:(number|string)[];precipitation_probability?:(number|null)[]};
};
const numberValue=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value);

export function sky75(code:number,day:boolean):[Sky,string] {
  if([95,96,99].includes(code))return ["storm","Tempestade"];
  if([71,73,75,77,85,86].includes(code))return ["overcast","Neve"];
  if([80,81,82].includes(code))return ["rain","Pancadas"];
  if([51,53,55,56,57].includes(code))return ["rain","Garoa"];
  if([61,63,65,66,67].includes(code))return ["rain","Chuva"];
  if(code===45||code===48)return ["overcast","Neblina"];
  if(code===3)return ["overcast","Nublado"];
  if(code===1||code===2)return [day?"clouds":"night",day?"Sol entre nuvens":"Lua entre nuvens"];
  if(code===0)return [day?"sun":"night",day?"Céu limpo":"Noite clara"];
  return ["overcast","Tempo local"];
}

export function reading75(data:Forecast,now:number):Reading {
  const {temperature_2m:t,weather_code:code,wind_speed_10m:wind,is_day}=data.current||{};
  if(!numberValue(t)||!numberValue(code))throw new Error("Previsão indisponível");
  const hour=new Date(now).getHours();
  const [scene,description]=sky75(code,is_day===0?false:is_day===1?true:hour>=6&&hour<18);
  // A resposta em segundos evita confundir o fuso do local com o do computador.
  const rainValues=(data.hourly?.time||[]).map((time,i)=>({
    at:typeof time==="number"?time*1000:Date.parse(time),value:data.hourly?.precipitation_probability?.[i]
  })).filter(({at})=>at>=now-1800000&&at<now+4*3600000).slice(0,4)
    .map(({value})=>value).filter(numberValue).filter(v=>v>=0&&v<=100);
  return {scene,description,temperature:Math.round(t),wind:numberValue(wind)&&wind>=0?Math.round(wind):null,
    rain:rainValues.length?Math.round(Math.max(...rainValues)):null};
}

export function Horizon75({onOpen}:{onOpen:()=>void}) {
  const [value,setValue]=useState<Reading|string>("Carregando clima…");
  useEffect(()=>{
    let ended=false,busy=false,next=0,request:AbortController|undefined;
    const failed=(text:string)=>{busy=false;if(!ended)setValue(text)};
    const refresh=()=>{
      if(ended||busy||document.hidden||Date.now()<next)return;
      if(!navigator.geolocation){failed("Previsão indisponível");return}
      busy=true;next=Date.now()+15*60000;
      navigator.geolocation.getCurrentPosition(async({coords:{latitude,longitude}})=>{
        if(ended)return;
        request=new AbortController();
        const timer=window.setTimeout(()=>request?.abort(),12000);
        try {
          const url=`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m,is_day&hourly=precipitation_probability&forecast_days=2&timezone=auto&timeformat=unixtime`;
          const response=await fetch(url,{signal:request.signal});
          if(!response.ok)throw new Error("clima");
          const current=reading75(await response.json(),Date.now());
          if(!ended)setValue(current);
        }catch{failed("Previsão indisponível")}
        finally{window.clearTimeout(timer);busy=false}
      },error=>{
        if(error?.code===1){next=Infinity;failed("Permita a localização para ver o clima")}
        else failed("Previsão indisponível");
      },{enableHighAccuracy:false,timeout:8000,maximumAge:30*60*1000});
    };
    refresh();
    const interval=window.setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{ended=true;request?.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",refresh)};
  },[]);
  const reading=typeof value==="string"?null:value;
  const rain=reading?.rain==null?"—":reading.rain+"%";
  const wind=reading?.wind==null?"—":reading.wind+" km/h";
  const title="Abrir previsão completa";
  return <section className="header-weather horizon75" role="button" tabIndex={0} onClick={onOpen}
    onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpen()}}} title={title}
    aria-label={reading?`${title}. ${reading.temperature}°C, ${reading.description}. Chuva ${rain}. Vento ${wind}.`:`${title}. ${value}`}>
    <span aria-hidden="true" className="header-weather-icon" data-sky={reading?.scene||"pending"}/>
    {reading?<div>
      <div className="header-weather-main"><b>{reading.temperature}°C</b><span>{reading.description}</span></div>
      <div className="header-weather-meta">
        <span title="Probabilidade de chuva nas próximas horas">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/></svg>{rain}
        </span>
        <span className="wind64" title="Vento">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3"/></svg>{wind}
        </span>
      </div>
    </div>:<small>{String(value)}</small>}
  </section>;
}
