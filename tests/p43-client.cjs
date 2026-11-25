const H=require('./p43-harness.cjs'),A=H.A;
(async()=>H.clock(H.at,async()=>{
for(const failure of [false,true]){
 const env=H.environment(),h=H.hooks();let people=H.people(),posts=0,refreshes=0;
 const fetch=async(url,opt={})=>{A.equal(url,'/api/google/absence');if(!opt.method)return Response.json({operations:[]});posts++;if(failure)throw Error('Conexão indisponível. Confira antes de repetir.');const b=JSON.parse(opt.body),r=await env.post(b.event,b.studentId,b);return Response.json(r.body,{status:r.status})};
 const Hook=H.loader({'react':h},fetch)('components/calendar/useAbsenceRemoval.ts').useAbsenceRemoval;
 const render=()=>h.render(()=>Hook(v=>{people=typeof v==='function'?v(people):v},async()=>{refreshes++}));let current=render();h.flush();await new Promise(r=>setImmediate(r));current=render();const event=H.snapshot(H.fixture()),student=people[0];
 const first=current.register(student,event),second=current.register(student,event);A.equal(render().busy,true);await Promise.all([first,second]);current=render();A.equal(current.busy,false);A.equal(posts,1);
 if(failure){A.match(current.error,/Conexão/);A.equal(people[0].sessions.length,0);A.equal(refreshes,0)}else{A.equal(current.error,'');A.equal(people[0].sessions.length,1);A.equal(people[0].sessions[0].absenceMode,'KEEP_OCCURRENCE');A.equal(refreshes,1);A.equal(current.operations.length,0)}
}
const policy=H.loader()('lib/calendar/absence-policy.ts'),W=H.loader()('lib/widget/student-action.ts'),people=H.people(),event=H.snapshot(H.fixture()),target={kind:'student-action',id:event.id,date:H.date,time:'10:00',studentId:'s0',action:'absence'},saved=W.prepareStudentAction(people,[event],target,'widget-test');A.equal(saved.session.absenceMode,'KEEP_OCCURRENCE');A.equal(policy.operationalSession(saved.session),true);A.equal(W.prepareStudentAction(saved.students,[event],target,'widget-test').already,true);A.deepEqual(H.loader()('lib/calendar/absence-pending.ts').visibleAbsencePending([],saved.students,H.loader()('lib/widget/home-source.ts').matchCalendarEvents([event],saved.students),H.date),[]);
console.log('PASS P43 real hook: duplicate click serialized, success only after save, error visible without false absence; widget uses existing session, no false Google pending, repeat idempotent.');
}))().catch(e=>{console.error(e);process.exitCode=1});
