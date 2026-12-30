import type { StudentStatus } from "@/types/models";
import { ageBands, quickFilters, type AgeBand, type DirectoryFilter, type directoryCounts } from "./directory74";
import styles from "./Directory74.module.css";

type Props = {
  counts: ReturnType<typeof directoryCounts>;
  status: StudentStatus;
  filter: DirectoryFilter;
  search: string;
  compact: boolean;
  results: number;
  onSearch: (query: string) => void;
  onStatus: (status: StudentStatus) => void;
  onFilter: (filter: DirectoryFilter) => void;
  onCreate: () => void;
  createLabel: string;
  schedule?: React.ReactNode;
};

function Mark({ selected }: { selected: boolean }) {
  return <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2">
    <path d={selected ? "m4 12 5 5L20 6" : "m9 6 6 6-6 6"} />
  </svg>;
}

export default function DirectoryToolbar74({counts, status, filter, search, compact, results, onSearch, onStatus, onFilter, onCreate, createLabel, schedule}: Props) {
  const active = status === "ACTIVE";
  const maximum = Math.max(1, ...Object.values(counts.ages));
  const toggle = (key: DirectoryFilter) => onFilter(key === filter ? null : key);
  const filtered = !!search.trim() || !!filter;
  return <div id={styles.toolbar} data-student-directory>
    <div id={styles.head} className="student-toolbar">
      <h1>Alunos</h1>
      <label className={styles.find}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
          <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>
        </svg>
        <input type="search" aria-label="Buscar por nome, telefone ou objetivo" placeholder={compact ? "Buscar aluno" : "Buscar por nome, telefone ou objetivo"} value={search} onChange={event => onSearch(event.target.value)} />
      </label>
      {schedule}
      <button type="button" className="primary" onClick={onCreate}>{createLabel}</button>
    </div>
    <div className={styles.strip}>
      <div className="student-filters" id={styles.status} role="group" aria-label="Situação do cadastro">
        {(["ACTIVE","ARCHIVED"] as const).map(key =>
          <button type="button" key={key} data-status={key} aria-pressed={status === key} onClick={() => onStatus(key)}>
            <span>{key === "ACTIVE" ? "Ativos" : "Inativos"}</span>
            <strong>{counts[key]}</strong><Mark selected={status === key} />
          </button>
        )}
      </div>
      <div className={styles.gender} role="group" aria-label="Sexo dos alunos ativos">
        {(["MALE","FEMALE"] as const).map(key =>
          <button type="button" key={key} data-filter={key} aria-pressed={filter === key} disabled={!active} onClick={() => toggle(key)}>
            <span>{key === "MALE" ? "Homens" : "Mulheres"}</span>
            <strong>{active ? counts[key] : "—"}</strong><Mark selected={filter === key} />
          </button>
        )}
      </div>
      <div className={styles.ages} role="group" aria-label="Faixa etária dos alunos ativos">
        {(Object.keys(ageBands) as AgeBand[]).map(key =>
          <button type="button" key={key} data-filter={key} aria-pressed={filter === key} disabled={!active} onClick={() => toggle(key)}>
            <span>{ageBands[key]}</span>
            <strong>{active ? counts.ages[key] : "—"}</strong>
            <i aria-hidden="true"><i style={{width: (active ? 100 * counts.ages[key] / maximum : 0) + "%"}} /></i>
          </button>
        )}
      </div>
    </div>
    <div className={styles.quick}>
      {active ? <>
        <span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M2 5h11m5 0h4M2 12h4m5 0h11M2 19h11m5 0h4M15 2v6m-7 1v6m7 1v6"/>
          </svg>
          Filtros rápidos
        </span>
        {(Object.keys(quickFilters) as (keyof typeof quickFilters)[]).map(key =>
          <button type="button" key={key} data-filter={key} aria-pressed={filter === key} onClick={() => toggle(key)}>{quickFilters[key]}</button>
        )}
      </> : <span>Alunos inativos</span>}
      {filtered && <button type="button" className={styles.clear} onClick={() => {onFilter(null); onSearch("");}}>× Limpar</button>}
    </div>
    <div className={styles.feedback} role="status">
      {results ? (filtered ? results + (results === 1 ? " aluno encontrado" : " alunos encontrados") : "") : "Nenhum aluno encontrado."}
    </div>
  </div>;
}
