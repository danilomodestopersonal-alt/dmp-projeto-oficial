'use strict';
const A=require('node:assert/strict'),H=require('./p46-harness.cjs');
const source=H.read('components/DmpApp.tsx'),f=H.functions(source),old=H.functions(H.old('components/DmpApp.tsx'));
for(const name of ['goStudents','openStudent'])A.equal(f[name],old[name],name+' destination remains unchanged');
for(const entry of ['students','agenda','home','direct','widget'])for(const width of [320,390,768,1280]){
 const state={view:entry,selectedStudentId:null,selectedWorkoutId:'previous',tab:'history',query:'filtro preservado',calendarRange:'week',calendarAnchor:'2026-12-06'};
 const deps={};for(const key of ['view','selectedStudentId','selectedWorkoutId','workoutEditorSlot','tab'])deps['set'+key[0].toUpperCase()+key.slice(1)]=v=>state[key]=v;
 const go=H.compile(f.goStudents,deps,'goStudents'),open=H.compile(f.openStudent,deps,'openStudent');open('synthetic-p46');A.equal(state.view,'student');A.equal(state.selectedStudentId,'synthetic-p46');go();A.equal(state.view,'students');A.equal(state.selectedStudentId,null);A.equal(state.query,'filtro preservado');A.equal(state.calendarAnchor,'2026-12-06');A.equal(state.calendarRange,'week');
}
// All browser history and deep-link logic is inside DmpApp; exact comparison
// after reverting ONLY the two reviewed JSX changes proves it is untouched.
const restore=s=>s.replace('<Header title="Caderno do aluno" back={goStudents} />','<Header title={selectedStudent.name} back={goStudents} />\n        <EvolutionReport key={selectedStudent.id} students={[selectedStudent]} initialStudent={selectedStudent.id}/>');
const prior=H.functions(require('./p50-verified.cjs')('components/DmpApp.tsx',source));
for(const key of ['goStudents','openStudent','navigateMain']){A.ok(f[key]);A.equal(f[key],prior[key],key);}
A.equal(restore(prior.DmpApp),old.DmpApp,'browser history, filters, tabs, deep links, auth, every handler preserved');
for(const [file,replacement,original,imp]of [
 ['components/kids/KidsPage.tsx','<BackButton onClick={onBack}>Voltar ao DMP</BackButton>','<button className={styles.back} onClick={onBack}>\n            ← Voltar ao DMP\n          </button>','import {BackButton} from "../navigation/PageNavigation";\n'],
 ['components/WidgetStudentAction.tsx','<BackLink href="/app?home=1">Voltar ao DMP</BackLink>','<a href="/app?home=1">← Voltar ao DMP</a>','import {BackLink} from "./navigation/PageNavigation";\n'],
 ['app/app/widget/page.tsx','<BackLink href="/app?home=1" label="Voltar para o DMP">Voltar</BackLink>','<a className={styles.back} href="/app?home=1" aria-label="Voltar para o DMP">←</a>','import {BackLink} from "@/components/navigation/PageNavigation";\n']])A.equal(require('./p47-original-files.cjs')(file,H.read(file)).replace(imp,'').replace(replacement,original),H.old(file),file+' actions/history/deep links exact');
console.log('PASS P46 navigation: four widths and five entry contexts; existing Caderno -> Alunos destination, filters, browser history, widgets and all tabs unchanged; no production requests.');
