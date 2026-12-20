"use client"
import {useEffect,useState} from "react"
import type {KidsClass,KidsData,KidsCategory,Plan68,KidsStudent} from "@/types/kids"
import {checkPlan68} from "@/lib/kids/semesters"
import {matches68} from "@/lib/kids/directory68"
import {enroll,isMember,members,occupiedSlot,rosterPeople,seats,startRoster,tuition} from "@/lib/kids/roster69"
import {capacity70,filter70,levels70,load70,type Filter70} from "@/lib/kids/capacity70"
import css from "./Term69.module.css"

const colors={WHITE:"Branca",PURPLE:"Roxa",RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",YELLOW:"Amarela"}
const paint={WHITE:"#fafafa",PURPLE:"#955ac4",RED:"#da4c58",ORANGE:"#f78c24",GREEN:"#47aa5c",YELLOW:"#f8d34b"}
const days=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"]
const date=(d:string)=>d.split("-").reverse().join("/")
const bySlot=(a:KidsClass,b:KidsClass)=>Number(b.active)-Number(a.active)||
  ((a.weekday+6)%7-(b.weekday+6)%7)||a.startTime.localeCompare(b.startTime)||a.name.localeCompare(b.name,"pt-BR")
const byName=(a:KidsStudent,b:KidsStudent)=>a.name.localeCompare(b.name,"pt-BR")
const label=(g:KidsClass)=>days[g.weekday]+" às "+g.startTime+" · "+(custom(g)||"Bola "+colors[g.category])
const automatic=(g:KidsClass)=>"Bola "+colors[g.category]+" — "+days[g.weekday].toLocaleLowerCase("pt-BR")+", "+Number(g.startTime.slice(0,2))+"h"+(g.startTime.slice(3)==="00"?"":g.startTime.slice(3))
const custom=(g:KidsClass)=>g.name===automatic(g)||g.name==="Bola "+colors[g.category]?"":g.name
const total=(groups:KidsClass[])=>new Set(groups.filter(g=>g.active).flatMap(g=>members(g).map(s=>s.id))).size
const count=(n:number,noun:string)=>n+" "+noun+(n===1?"":"s")

// Keep the slots in timetable order. A second enrolment adds a slot, never another row.
function pupilRows(groups:KidsClass[],query:string){
  const rows=new Map<string,{student:KidsStudent;slots:Map<string,KidsClass>}>()
  for(const group of groups){
    for(const student of members(group)){
      const row=rows.get(student.id)??{student,slots:new Map<string,KidsClass>()}
      row.slots.set(group.id,group)
      rows.set(student.id,row)
    }
  }
  return Array.from(rows.values()).filter(r=>matches68(r.student.name,query)).sort((a,b)=>byName(a.student,b.student))
}
const overviewLabels={pupils:"Alunos",classes:"Turmas",occupancy:"Ocupação",free:"Vagas livres"}
const summaryIcons={
  pupils:<><circle cx="9" cy="7" r="4"/><path d="M2 21v-2q0-4 5-4h4q5 0 5 4v2M16 3a4 4 0 0 1 0 8M19 15q3 1 3 4v2"/></>,
  classes:<>{[2,14].map(x=>[2,14].map(y=><rect key={x+"-"+y} x={x} y={y} width="8" height="8" rx="2"/>))}</>,
  occupancy:<><circle cx="12" cy="12" r="10"/><path d="M12 2v10l7 7M2 12h10"/></>,
  free:<><circle cx="8" cy="7" r="4"/><path d="M1 21v-2q0-4 5-4h4q5 0 5 4v2M19 7v8M15 11h8"/></>
}
function ball(c:KidsCategory){
  return <svg aria-hidden="true" className={css.ball} viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="13" fill={paint[c]} stroke={c==="WHITE"?"#96aaaf":"#0002"}/>
    <path d="M1.5 17.5C10 20 18 10 16 1.2M26.5 10C18 9 10 18 12 27" stroke={c==="WHITE"?"#96aaaf":"white"} fill="none" strokeWidth="1.6"/>
  </svg>
}
type Props={data:KidsData;save:(d:KidsData,msg:string)=>Promise<boolean>;focus?:string;back:()=>void}

export function PlanView68({data,save,focus="",back}:Props){
  const [original]=useState(()=>startRoster(data))
  const [p,set]=useState(original)
  const [query,search]=useState("")
  const [filter,filterBy]=useState<Filter70|null>(null)
  const [pupil,choosePupil]=useState("")
  const [opened,expand]=useState(()=>focus?original.classes.find(g=>g.active&&isMember(g,focus))?.id||"":"")
  const [onlyFocus,showFocus]=useState(!!focus)
  const [editor,edit]=useState("")
  const [to,destination]=useState("")
  const [price,amount]=useState("")
  const [msg,note]=useState("")
  const [error,warn]=useState("")
  const [busy,wait]=useState(false)
  const [undo,remember]=useState<Plan68|null>(null)
  const groups=p.classes.slice().sort(bySlot)
  const active=groups.filter(g=>g.active)
  const people=new Map([...rosterPeople(data.classes),...rosterPeople(p.classes)])
  const outside=Array.from(people.values()).filter(s=>data.classes.some(g=>g.active&&isMember(g,s.id))&&!active.some(g=>isMember(g,s.id))).sort(byName)
  const focused=people.get(focus)
  const focusedOnly=onlyFocus&&!!focused
  const summary=capacity70(groups)
  const values={pupils:summary.pupils,classes:summary.groups.length,occupancy:summary.percent+"%",free:summary.free}
  const selected=filter?capacity70(groups,filter.level):summary
  const matching=filter70(groups,filter)
  const listing=filter?.mode==="pupils"
  const shown=listing?active.filter(g=>!!pupil&&isMember(g,pupil)):
    matching.filter(g=>(!focusedOnly||isMember(g,focus))&&
      matches68([label(g),g.name,g.teacher,...members(g).map(s=>s.name)].join(" "),query))
  const modified=JSON.stringify(original)!==JSON.stringify(p)

  useEffect(()=>{
    if(!modified||busy)return
    const leave=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
    const period=(e:Event)=>{
      if(e.target instanceof HTMLSelectElement && e.target.closest('[aria-label="Consulta de semestres"]') &&
        !confirm("Sair sem salvar as alterações da próxima grade?")){
        e.target.value=data.semesterStart
        e.stopPropagation()
      }
    }
    const navigate=(e:MouseEvent)=>{
      const t=e.target
      if(!(t instanceof Element)||t.closest("[data-term69]")||!t.closest("a,button"))return
      if(!confirm("Sair sem salvar as alterações da próxima grade?")){e.preventDefault();e.stopPropagation()}
    }
    window.addEventListener("beforeunload",leave)
    document.addEventListener("click",navigate,true)
    document.addEventListener("change",period,true)
    return ()=>{window.removeEventListener("beforeunload",leave);document.removeEventListener("click",navigate,true);document.removeEventListener("change",period,true)}
  },[modified,busy,data.semesterStart])

  function select(op=""){edit(op);destination("");warn("")}
  function resetFilters(){filterBy(null);search("");showFocus(false);choosePupil("")}
  function scrollResults(returnTo=""){
    if(typeof window!=="undefined")window.requestAnimationFrame(()=>{
      const view=document.querySelector<HTMLElement>("[data-term69] [data-results70]")
      if(!view)return
      if(returnTo){
        const button=Array.from(document.querySelectorAll<HTMLButtonElement>("[data-term69] [data-pupil71]")).find(b=>b.dataset.pupil71===returnTo)
        if(button){button.focus({preventScroll:true});button.scrollIntoView({block:"center"});return}
      }
      view.focus({preventScroll:true})
      const rect=view.getBoundingClientRect()
      if(rect.top<70||rect.bottom>window.innerHeight-130)view.scrollIntoView({block:"start"})
    })
  }
  function applyFilter(next:Filter70|null){
    resetFilters();filterBy(next);expand("");select()
    if(next)scrollResults()
  }
  function schedule(id:string){
    choosePupil(id);expand("");select();scrollResults(id?"":pupil)
  }
  function change(next:Plan68,message=""){
    remember(p);set(next);note(message);warn("")
  }
  function update(g:KidsClass,d:Partial<KidsClass>,message=""){
    const group={...g,...d}
    // Keep the open editor visible even if the change invalidates a filter.
    if(filter||query||focusedOnly)resetFilters()
    if(!custom(g)&&d.name===undefined&&(d.category||d.weekday!==undefined||d.startTime!==undefined)){
      group.name=automatic(group)
    }
    change({...p,classes:p.classes.map(x=>x.id===g.id?group:x)},message)
  }
  function move(s:KidsStudent,target:string,from?:KidsClass){
    const g=groups.find(x=>x.id===target)
    if(!g)return
    if(members(g).length>=seats(g)&&!confirm("Essa turma já está lotada. Incluir mesmo assim?"))return
    try{
      change(enroll(p,s,target,from?.id),s.name+" · "+(from?"Transferência para ":"Matrícula em ")+label(g))
      select();resetFilters();expand(g.id)
    }catch(e){warn((e as Error).message)}
  }
  async function store(ready:boolean){
    const plan={...p,ready}
    try{
      checkPlan68(data,plan)
      if(ready&&!confirm("Programar "+active.length+" turmas com "+total(active)+" alunos para "+date(p.start)+"? A grade atual continua até a virada."+(outside.length?" Sem turma no próximo semestre: "+outside.map(s=>s.name).join(", ")+".":"")))return
      if(!ready&&original.ready&&!confirm("Salvar como rascunho cancela a programação desta grade. Continuar?"))return
      wait(true)
      if(await save({...data,plan68:plan},ready?"Turmas programadas para "+date(p.start):"Rascunho salvo."))back()
      else warn("Gravação não confirmada. Confira o aviso antes de tentar novamente.")
    }catch(e){warn((e as Error).message)}finally{wait(false)}
  }
  function targets(s:KidsStudent,from?:KidsClass){
    return active.filter(g=>!isMember(g,s.id)&&!occupiedSlot(p,s.id,g,from?.id))
  }
  function picker(s:KidsStudent,from?:KidsClass){
    const list=targets(s,from)
    return <div className={css.tools}>
      <select aria-label="Turma de destino" value={to} onChange={e=>destination(e.target.value)}>
        <option value="">{list.length?"Escolha a turma de destino":"Nenhum outro horário disponível"}</option>
        {list.map(g=><option key={g.id} value={g.id}>{label(g)} · {g.teacher} · {members(g).length}/{seats(g)}</option>)}
      </select>
      <button type="button" disabled={!to} className={css.primary} onClick={()=>move(s,to,from)}>{from?"Confirmar troca":"Incluir"}</button>
      <button type="button" onClick={()=>select()}>Cancelar</button>
    </div>
  }
  function studentLine(g:KidsClass,s:KidsStudent){
    const action=(prefix:string)=>prefix+":"+g.id+":"+s.id
    const moving=editor===action("move"),editing=editor===action("fee")
    return <div key={s.id} className={css.student} data-focus={(pupil||focus)===s.id||undefined}>
      <div className={css.line}>
        <strong>{s.name}</strong>
        <div className={css.tools}>
          <button type="button" onClick={()=>select(moving?"":action("move"))} disabled={!g.active}>Transferir</button>
          <button type="button" onClick={()=>{amount(s.monthlyAmount?.toString()??"");select(editing?"":action("fee"))}}>Mensalidade</button>
          <button type="button" onClick={()=>{
            if(confirm("Retirar "+s.name+" apenas de "+label(g)+" no próximo semestre?")){
              update(g,{students:g.students.map(x=>x.id===s.id?{...x,active:false}:x)},s.name+" saiu da turma na próxima grade.");select()
            }
          }}>Retirar</button>
        </div>
      </div>
      {moving&&picker(s,g)}
      {editing&&<div className={css.tools}>
        <label>Valor mensal total (R$)<input type="number" min="0" step="0.01" value={price} onChange={e=>amount(e.target.value)}/></label>
        <button type="button" className={css.primary} disabled={!price||Number(price)<0||!Number.isFinite(+price)||Math.abs(+price*100-Math.round(+price*100))>0.000001} onClick={()=>{
          change(tuition(p,s.id,+price),"Valor mensal atualizado na próxima grade de "+s.name+".");select()
        }}>Aplicar valor</button>
        <button type="button" onClick={()=>select()}>Cancelar</button>
      </div>}
    </div>
  }
  function card(g:KidsClass){
    const children=members(g).sort(byName)
    const load=load70(g)
    const open=opened===g.id
    const options=!open||editor!=="add"?[]:Array.from(people.values()).filter(s=>!isMember(g,s.id)&&!occupiedSlot(p,s.id,g)).sort(byName)
    return <div key={g.id} className={css.card}>
      <button type="button" className={css.group} data-group70={g.id} data-category70={g.category} data-load={g.active?load.tone:"inactive"} aria-expanded={open} onClick={()=>{expand(open?"":g.id);select()}}>
        <span className={css.day}>{days[g.weekday]}{g.weekday>0&&g.weekday<6&&<span>-feira</span>}</span>
        <span className={css.hour}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 5v7l5 3"/></svg>
          {g.startTime}<span> – {g.endTime}</span>
        </span>
        <span className={css.level}>
          {ball(g.category)}Bola {colors[g.category]}{custom(g)&&<small> · {g.name}</small>}
          {g.active&&!listing&&(!filter||query)&&<span className={css.roster}>{children.map(s=>s.name.split(" ")[0]).join(", ")||"Sem alunos"}</span>}
        </span>
        {g.active?<><span className={css.meter} data-meter70={load.tone}>
          <span>{load.used}/{load.capacity}</span>
          <span className={css.track} aria-hidden="true"><span style={{width:Math.min(100,load.percent)+"%"}}/></span>
          <strong>{load.percent}%</strong>
        </span>
        <span className={css.vacancy} data-free70={load.free}>{count(load.free,"vaga")}</span></>:<span className={css.inactive}>Turma inativa</span>}
        <span className={css.arrow} aria-hidden="true"/>
      </button>
      {open&&<div className={css.content}>
        <div className={css.line}><span>{g.teacher} · {g.startTime} – {g.endTime}</span>
          <div className={css.tools}>
            <button type="button" onClick={()=>select(editor==="group"?"":"group")}>Editar turma</button>
            <button type="button" onClick={()=>select(editor==="add"?"":"add")} disabled={!g.active}>+ Incluir aluno</button>
          </div>
        </div>
        {editor==="group"&&<div className={css.tools}>
          {(["name","teacher","startTime","endTime"] as const).map((k,i)=><label key={k}>{["Nome da turma","Professor","Início","Fim"][i]}<input type={i>1?"time":"text"} value={g[k]} onChange={e=>update(g,{[k]:e.target.value})}/></label>)}
          <label>Dia<select value={g.weekday} onChange={e=>update(g,{weekday:+e.target.value})}>{days.map((v,i)=><option value={i} key={v}>{v}</option>)}</select></label>
          <label>Nível<select value={g.category} onChange={e=>update(g,{category:e.target.value as KidsCategory})}>{(Object.keys(colors) as KidsCategory[]).map(l=><option key={l} value={l}>{colors[l]}</option>)}</select></label>
          <button type="button" onClick={()=>{if(!g.active||confirm("Desativar a turma apenas na próxima grade?"))update(g,{active:!g.active})}}>{g.active?"Desativar":"Ativar"}</button>
          {!children.length&&!g.students.length&&<button type="button" onClick={()=>{change({...p,classes:p.classes.filter(x=>x.id!==g.id)},"Turma vazia removida.");expand("");select()}}>Remover turma vazia</button>}
          <button type="button" onClick={()=>select()}>Concluir</button>
        </div>}
        {editor==="add"&&<div className={css.tools}>
          <select aria-label="Aluno para incluir" value={to} onChange={e=>destination(e.target.value)}>
            <option value="">Escolha um aluno</option>
            {options.map(s=><option key={s.id} value={s.id}>{s.name}{s.active?"":" (inativo)"}</option>)}
          </select>
          <button type="button" disabled={!to} className={css.primary} onClick={()=>{const s=people.get(to);if(s)move(s,g.id)}}>Incluir nesta turma</button>
          <button type="button" onClick={()=>select()}>Cancelar</button>
        </div>}
        {children.map(s=>studentLine(g,s))}
      </div>}
    </div>
  }
  function directory(level:Filter70["level"]){
    const rows=pupilRows(matching,query)
    const split=rows.length>8?Math.ceil(rows.length/2):rows.length
    const halves=split<rows.length?[rows.slice(0,split),rows.slice(split)]:[rows]
    return <div data-pupils71="">
      <div className={css.listTools} data-results70="" tabIndex={-1}>
        <h3 aria-live="polite">{level==="ALL"?"Alunos da Branca à Verde":<>{ball(level)}Alunos da Bola {colors[level]}</>}
          <span>{query.trim()?rows.length+" de "+selected.pupils:rows.length}</span>
        </h3>
        <div className={css.controls}>
          <label className={css.find}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input type="search" aria-label="Buscar aluno" placeholder="Buscar aluno" value={query} onChange={e=>search(e.target.value)}/>
          </label>
          <button type="button" data-filter70="clear" onClick={()=>applyFilter(null)}>← Voltar à grade</button>
        </div>
      </div>
      {rows.length?<>
        <div className={css.lists}>
          {halves.map((half,i)=><div key={i} className={css.half}>
            <div className={css.listHead} aria-hidden="true"><span>Aluno</span><span>Dia e horário</span></div>
            {half.map(({student,slots},j)=>
              <button type="button" key={student.id} data-pupil71={student.id} className={css.person} onClick={()=>schedule(student.id)}>
                <span className={css.index} aria-hidden="true">{String(i*split+j+1).padStart(2,"0")}</span>
                <strong>{student.name}</strong>
                <span className={css.hours}>{Array.from(slots.values()).map(g=>
                  <span key={g.id} data-slot71={g.id}>{days[g.weekday].slice(0,3)} · {g.startTime}{level==="ALL"&&" · "+colors[g.category]}</span>)}</span>
                <span aria-hidden="true" className={css.arrow}/>
              </button>)}
          </div>)}
        </div>
        <p className={css.hint}>Cada aluno aparece uma vez. Clique no nome para ver seus horários.</p>
      </>:<p>{query?"Nenhum aluno encontrado.":"Nenhum aluno matriculado neste filtro."}</p>}
    </div>
  }
  const saved=original.ready?"Programado para "+date(original.start):data.plan68?"Rascunho salvo":"Grade atual mantida"
  return <section className={css.term} data-term69="">
    <fieldset disabled={busy}>
      <div className={css.dates}>
        <h2>Preparar próximo semestre</h2>
        <span>Início em {date(p.start)}</span>
        <button type="button" aria-expanded={editor==="dates"} onClick={()=>select(editor==="dates"?"":"dates")}>Datas do semestre</button>
        <button type="button" onClick={()=>{if(!modified||confirm("Sair sem salvar as alterações?"))back()}}>← Voltar</button>
      </div>
      {editor==="dates"&&<div className={css.tools}>
        {(["start","end","deadline"] as const).map((key,i)=><label key={key}>{["Início das aulas","Última aula regular","Reposições até"][i]}<input type="date" value={p[key]} onChange={e=>change({...p,[key]:e.target.value})}/></label>)}
      </div>}
      <div className={css.overview} role="group" aria-label="Da Bola Branca à Verde">
        {(Object.keys(overviewLabels) as Filter70["mode"][]).map(mode=>
          <button key={mode} type="button" aria-pressed={filter?.level==="ALL"&&filter.mode===mode} data-filter70={"ALL-"+mode}
            onClick={()=>applyFilter({level:"ALL",mode})}>
            <svg aria-hidden="true" viewBox="0 0 24 24">{summaryIcons[mode]}</svg>
            <strong>{values[mode]}</strong><span>{overviewLabels[mode]}</span>
          </button>)}
      </div>
      <div className={css.levels} role="group" aria-label="Alunos, turmas e vagas por bola">
        {levels70.map(level=>{
          const stats=capacity70(groups,level),chosen=filter?.level===level
          const title="Bola "+colors[level]
          return <div key={level} className={css.tile} data-chosen={chosen} data-empty={!stats.groups.length}>
            <span className={css.name}>{ball(level)}{title}</span>
            {(["pupils","classes","free"] as const).map(mode=>{
              const n=mode==="pupils"?stats.pupils:mode==="classes"?stats.groups.length:stats.free
              const unit=mode==="pupils"?"aluno":mode==="classes"?"turma":"vaga"
              return <button key={mode} className={css.bottom} type="button" data-filter70={level+"-"+mode} aria-pressed={chosen&&filter.mode===mode}
                aria-label={title+", "+count(n,unit)} onClick={()=>applyFilter({level,mode})}>
                <strong>{n}</strong> <span>{unit}{n!==1&&"s"}</span>
              </button>
            })}
          </div>
        })}
      </div>
      {!listing&&<>
      <div className={css.line}>
        <input aria-label="Buscar turma ou aluno" type="search" placeholder="Buscar turma ou aluno" value={query} onChange={e=>{search(e.target.value);showFocus(false);select()}}/>
        <button type="button" onClick={()=>{
          const id=crypto.randomUUID()
          change({...p,classes:[...p.classes,{id,category:"RED",name:"Nova turma",active:true,teacher:"",weekday:1,startTime:"08:00",endTime:"09:00",updatedAt:new Date().toISOString(),students:[]}]})
          resetFilters();expand(id);select("group")
        }}>+ Nova turma</button>
      </div>
      {outside.length>0&&<details className={css.unassigned}>
        <summary>{outside.length} {outside.length===1?"aluno atual sem turma":"alunos atuais sem turma"} na próxima grade</summary>
        {outside.map(s=><div key={s.id} className={css.line}><strong>{s.name}</strong>
          <button type="button" onClick={()=>select("assign:"+s.id)}>Escolher turma</button>
          {editor==="assign:"+s.id&&picker(s)}
        </div>)}
      </details>}
      {focusedOnly&&<div className={css.tools}>
        <strong>{focused.name}</strong>
        <button type="button" onClick={()=>{showFocus(false);select()}}>Ver todas as turmas</button>
        <button type="button" onClick={()=>select("extra")}>Incluir em outra turma</button>
        {editor==="extra"&&picker(focused)}
      </div>}
      </>}
      {listing&&!pupil?directory(filter.level):<>
      <div className={css.results} data-results70="" tabIndex={-1}>
        <div className={css.heading} aria-live="polite">
          <strong>{listing?"Horários de "+people.get(pupil)?.name:filter&&filter.level!=="ALL"?<>{ball(filter.level)}Bola {colors[filter.level]}</>:
            filter?.mode==="free"?"Vagas disponíveis":filter?.mode==="occupancy"?"Ocupação por turma":filter?"Branca à Verde":"Todas as turmas"}</strong>
          <span>{listing||query||focusedOnly||!filter?count(shown.length,"turma"):filter.mode==="occupancy"?
            count(summary.used,"matrícula")+" em "+summary.capacity+" lugares":
            filter.mode==="free"?count(selected.free,"vaga")+" em "+count(matching.length,"turma"):
            count(selected.pupils,"aluno")+" em "+count(matching.length,"turma")}</span>
        </div>
        {shown.length>0&&<div className={css.legend}><span>Com vagas</span><span>Lotada</span><span>Acima do limite</span></div>}
        {listing?<button type="button" data-back71="" onClick={()=>schedule("")}>← Voltar aos alunos</button>:
          (filter||query||focusedOnly)&&<button type="button" onClick={()=>applyFilter(null)} data-filter70="clear">× Limpar filtro</button>}
      </div>
      {shown.length>0&&<div aria-hidden="true" className={css.columns}><span>Dia</span><span>Horário</span><span>Nível</span><span>Ocupação</span><span>Vagas livres</span></div>}
      {shown.length?shown.map(card):<p>{focusedOnly?"Sem matrícula na próxima grade.":query?"Nenhuma turma encontrada.":
        !selected.groups.length?"Nenhuma turma ativa neste nível.":filter?.mode==="free"?"Todas as turmas deste filtro estão lotadas.":
        "Nenhuma turma encontrada."}</p>}
      </>}
    </fieldset>
    <div className={css.actions}>
      {error&&<p role="alert">{error}</p>}
      <div className={css.line}>
        <div className={css.tools} role="status">
          <b>{modified?"Alterações não salvas":saved}</b>
          {msg&&<span>{msg}</span>}
          {undo&&<button type="button" disabled={busy} onClick={()=>{set(undo);remember(null);note("");resetFilters();select()}}>Desfazer</button>}
        </div>
        <div className={css.tools}>
          <button type="button" disabled={busy} onClick={()=>store(false)}>Salvar rascunho</button>
          <button type="button" disabled={busy} className={css.primary} onClick={()=>store(true)}>Programar para {date(p.start)}</button>
        </div>
      </div>
    </div>
  </section>
}
