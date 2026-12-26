const paths = {
 distance: "M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18h10a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h10",
 minutes: "M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M12 6.5v6l4 2.3",
 elevation: "M1.5 19L9 5.5l4.2 7 3.5-5 6 11.5ZM6.4 10.5l2.6 1.4 2.6-1.6",
 count: "M3 12h4l3-8 5 16 3-8h3",
 flame:"M12 22c-5 0-8-3.7-8-8.2 0-2.9 1.2-5.1 3.9-7.9-.2 2.5.9 3.7 2.1 4.4C12.7 7.7 13 4.2 11.6 2 16.8 4.6 20 10 20 14c0 4.8-3.5 8-8 8ZM12 22c-1.9-.8-3.6-2-3.4-4.3.2-1.5 1.5-3.2 3.3-4.7 1.3 2 3.1 3.3 3.1 5 0 1.6-1.3 3.3-3 4",
 trophy:"M6 3h12v5c0 5-2.8 8-6 8s-6-3-6-8ZM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5M12 16v5M8 21h8",
 list:"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
 next:"M9 5l7 7-7 7",
 info:"M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11v5M12 7v1",
 weight:"M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 8q5-4 10 0l-2.5 4q-2.5-1.5-5 0ZM12 10.8L14 7.8",
 leanMass:"M6 4h12M7 4l1.2 4q.5 2.3-1.6 6Q5.7 16 6 21M17 4l-1.2 4q-.5 2.3 1.6 6 .9 2 .6 7M9 16q3 2 6 0M12 12v.1",
 bodyFatPercent:"M12 2C10 6 4.8 10.7 4.8 14.6a7.2 7.2 0 0 0 14.4 0C19.2 10.7 14 6 12 2ZM8.5 15.1c.1 1.7 1.1 2.8 2.7 3.3",
 muscleMass:"M3 11V13M6 7v10M9 5v14M15 5v14M18 7v10M21 11V13M9 12h6",
 bell:"M18.5 10c0-4.2-2.3-6.8-6.5-6.8S5.5 5.8 5.5 10q0 3.5-2.3 6-.6 1.1 1.3 1.1h15q2 .1 1.3-1.1-2.3-2.5-2.3-6ZM10 20q2 2.8 4 0M12 2v1",
 compare:"M4 7h16l-4-4M20 17H4l4 4",
 history:"M3 12a9 9 0 1 0 2-6L3 8M3 3v5h5M12 7v5l3.5 2"
};
export default function InsightIcon77({name,size=18}:{name:keyof typeof paths, size?:number}) {
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==="muscleMass"?2.6:1.85} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} transform={name==="muscleMass"?"rotate(-38 12 12)":undefined}/></svg>;
}
