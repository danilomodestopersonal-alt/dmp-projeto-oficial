"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon78 } from "./Icon78";
import { todayISO } from "./insightData78";
import ui from "./Insights78.module.css";

export function useToday78() {
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const interval = window.setInterval(() => setToday(todayISO()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  return today;
}

export function Dialog78({heading, children, dismiss, wide}:{
  heading:string; children:ReactNode; dismiss:()=>void; wide?:boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} className={ui.dialog} aria-labelledby={id} data-wide={wide}
    onCancel={e => { e.preventDefault(); dismiss(); }}
    onClick={e => { if(e.target === e.currentTarget) dismiss(); }}>
    <div>
      <header><h2 id={id}>{heading}</h2><button type="button" onClick={dismiss} className={ui.button}><Icon78 name="X" size={17}/>Fechar</button></header>
      <div className={ui.content}>{children}</div>
    </div>
  </dialog>;
}

export function Heading78({icon, title, children}: { icon:string; title:string; children?:ReactNode }) {
  return <div className={ui.heading}>
    <h2><span className={ui.icon}><Icon78 name={icon} size={20}/></span>{title}</h2>{children}
  </div>;
}

export function Row78({label, detail, children}:{label:string; detail?:string; children:ReactNode}) {
  return <div className={ui.row}><span><b>{label}</b>{detail && <small>{detail}</small>}</span><strong>{children}</strong></div>;
}
