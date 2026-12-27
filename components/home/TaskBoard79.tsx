import styles from "./TaskBoard79.module.css";

type Task = {id:string; title?:string; text:string; done:boolean; dueDate?:string; dueTime?:string};
type Actions<T extends Task> = {
  busy:boolean; today:string; edit:(note:T)=>void; complete:(note:T)=>void; remove:(note:T)=>void;
  dueLabel:(note:T)=>string; priority:(note:T)=>number;
};

export function taskColumns79<T extends Task>(notes:T[]) {
  const open=notes.filter(note=>!note.done);
  const deadline=(note:T)=>note.dueDate+"T"+(note.dueTime||"23:59");
  return {
    scheduled:open.filter(note=>note.dueDate).sort((a,b)=>deadline(a).localeCompare(deadline(b))),
    inbox:open.filter(note=>!note.dueDate)
  };
}

const symbols={
  calendar:"M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
  inbox:"M3 13l4-9h10l4 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 13h5l2 3h4l2-3h5",
  open:"M14 4h6v6M20 4l-9 9M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4",
  trash:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  edit:"m4 16 13-13 4 4L8 20l-5 1Zm10-10 4 4",
  check:"m5 12 5 5 9-10"
};
function Icon({name}:{name:keyof typeof symbols}){
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[name]}/></svg>;
}

function Title({inbox=false,count}:{inbox?:boolean;count:number}){
  return <div className={styles.title}>
    <span className={styles.symbol}><Icon name={inbox?"inbox":"calendar"}/></span>
    <h2>{inbox?count?"Entrada":"Entrada em dia":"Compromissos"}</h2>
    <span className={styles.count}>{count}</span>
  </div>;
}

export function InboxHead79({count,expanded,toggle}:{count:number;expanded:boolean;toggle:()=>void}){
  return <div className={"todoist-panel-head "+styles.head}>
    <Title inbox count={count}/>
    <div className={styles.actions}>
      <button type="button" className="primary" aria-expanded={expanded} aria-controls="desk-compose" onClick={toggle}>{expanded?"Recolher":"+ Nova tarefa"}</button>
      <a className="secondary todoist-open-link" href="https://app.todoist.com/app/inbox" target="_blank" rel="noreferrer">Abrir Todoist <Icon name="open"/></a>
    </div>
  </div>;
}

export function Commitments79<T extends Task>({items,actions,add}:{items:T[];actions:Actions<T>;add:()=>void}){
  return <section className={styles.scheduled} aria-label="Compromissos com data">
    <div className={"todoist-widget-head "+styles.head}>
      <Title count={items.length}/>
      <button type="button" className={"todoist-widget-add "+styles.add} aria-label="Adicionar tarefa" title="Adicionar tarefa" onClick={add}>+</button>
    </div>
    {items.length?<TaskRows79 items={items} actions={actions}/>:<p className={styles.empty}>Nenhuma tarefa com data</p>}
  </section>;
}

export function TaskRows79<T extends Task>({items,actions:a}:{items:T[];actions:Actions<T>}){
  if(!items.length)return null;
  return <ul className={styles.list}>{items.map(note=>{
    const name=note.title||"Sem título", date=note.dueDate?.slice(0,10), priority=a.priority(note);
    const tone=!date?"inbox":date<a.today?"late":date===a.today?"today":"future";
    return <li key={note.id} className={styles.row} data-due={tone}>
      <button type="button" className={styles.complete} aria-label={"Concluir "+name} title="Concluir tarefa" disabled={a.busy} onClick={()=>a.complete(note)}><Icon name="check"/></button>
      <button type="button" className={styles.copy} aria-label={"Editar "+name} onClick={()=>a.edit(note)}>
        <strong>{name}</strong>
        {note.text&&<small>{note.text}</small>}
        <span className={styles.meta}>
          <span className={styles.date}>{date?<>{tone==="late"?"Atrasada · ":""}{a.dueLabel(note)}</>:<><Icon name="calendar"/>Definir data</>}</span>
          <span title={"Prioridade "+priority}>P{priority}</span>
        </span>
      </button>
      <div className={styles.tools}>
        <button type="button" title="Editar tarefa e data" aria-label={"Editar tarefa e data de "+name} onClick={()=>a.edit(note)}><Icon name="edit"/></button>
        <a href={"https://app.todoist.com/app/task/"+encodeURIComponent(note.id)} target="_blank" rel="noreferrer" title="Abrir tarefa no Todoist" aria-label={"Abrir no Todoist "+name}><Icon name="open"/></a>
        <button type="button" title="Excluir tarefa" aria-label={"Excluir "+name} disabled={a.busy} onClick={()=>a.remove(note)}><Icon name="trash"/></button>
      </div>
    </li>;
  })}</ul>;
}
