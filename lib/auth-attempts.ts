import {pool} from "@/lib/db";
// Single-owner application: bounded global quota, no IP header trusted and
// no per-email rows an attacker could create. Denied requests never extend a window.
let ready:Promise<void>|undefined;
async function prepare(){
  if(!ready)ready=pool.query(`CREATE TABLE IF NOT EXISTS dmp_auth_attempts (
    scope TEXT PRIMARY KEY, attempts INTEGER NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
  )`).then(()=>{}).catch(error=>{ready=undefined;throw error;});
  await ready;
}
export async function reserveAuthAttempt(scope:"login"|"change-access"|"revoke-sessions"|"key-start93"|"key-login93"|"key-admin93"|"push-test94"){
  await prepare();
  const result=await pool.query(`INSERT INTO dmp_auth_attempts(scope,attempts,expires_at)
    VALUES($1,1,NOW()+INTERVAL '60 seconds')
    ON CONFLICT(scope) DO UPDATE SET
      attempts=CASE WHEN dmp_auth_attempts.expires_at<=NOW() THEN 1 ELSE dmp_auth_attempts.attempts+1 END,
      expires_at=CASE WHEN dmp_auth_attempts.expires_at<=NOW() THEN NOW()+INTERVAL '60 seconds' ELSE dmp_auth_attempts.expires_at END
    WHERE dmp_auth_attempts.expires_at<=NOW() OR dmp_auth_attempts.attempts<8
    RETURNING attempts`,[scope]);
  return result.rows.length===1;
}
