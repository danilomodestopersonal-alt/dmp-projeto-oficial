export async function register(){
  // Only the production start launcher opts in. Build/dev/Windows validation cannot run jobs.
  if(process.env.NEXT_RUNTIME==='nodejs'&&process.env.DMP_KIDS_SCHEDULER==='1'&&process.env.NODE_ENV==='production'){
    const {startAutomaticAttendanceWorker}=await import('./lib/kids/automatic-attendance-worker');
    startAutomaticAttendanceWorker();
    if (process.env.DATABASE_URL && process.env.GOOGLE_CLIENT_SECRET) {
      try {
        const {start94} = await import("./lib/notifications94/worker");
        start94();
      } catch {
        console.error("DMP P94 • Não foi possível iniciar os avisos.");
      }
    }
  }
}
