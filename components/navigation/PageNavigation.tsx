'use client';
import type {ReactNode} from 'react';
import styles from './PageNavigation.module.css';

function Arrow(){return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5m7-7-7 7 7 7"/></svg>;}

export function BackButton({onClick,children='Voltar'}:{onClick:()=>void;children?:ReactNode}){
 return <button type="button" className={styles.back} onClick={onClick}><Arrow/><span>{children}</span></button>;
}

export function BackLink({href,children='Voltar',label}:{href:string;children?:ReactNode;label?:string}){
 return <a className={styles.back} href={href} aria-label={label}><Arrow/><span>{children}</span></a>;
}

export default function PageHeader({title,back,titleClassName}:{title:string;back?:()=>void;titleClassName?:string}){
 return <header className={`topbar ${styles.header}`}><div className={`header-left ${styles.left}`}>
  {back?<BackButton onClick={back}/>:null}
  <a className={styles.brand} href="/app?home=1" aria-label="Ir para a Home do DMP"><img src="/logo-danilo.jpg" alt="Danilo Modesto" className={`header-logo ${styles.logo}`}/></a>
  <strong className={[styles.title,titleClassName].filter(Boolean).join(' ')}>{title}</strong>
 </div></header>;
}
