import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
export const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
/* tiny .env loader (no dependency). Quoted values keep their quotes stripped from both ends. */
export function parseEnvAssignment(line){
  const m=/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if(!m||line.trim().startsWith('#'))return null;
  let v=m[2].trim();
  if(v.length>=2&&((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'"))))v=v.slice(1,-1);
  return [m[1],v];
}
const envFile=resolve(ROOT,'.env');
if(existsSync(envFile))for(const line of readFileSync(envFile,'utf8').split(/\r?\n/)){const p=parseEnvAssignment(line);if(p&&!(p[0] in process.env))process.env[p[0]]=p[1]}
const E=process.env;
/* The running version is backend/package.json. The front end reads it from the API. */
const appVersion=JSON.parse(readFileSync(resolve(ROOT,'package.json'),'utf8')).version;
if(typeof appVersion!=='string'||!/^\d+\.\d+\.\d+/.test(appVersion))throw new Error('backend/package.json version must look like 1.2.3');
export const config={
  version:appVersion,
  databaseUrl:E.DATABASE_URL||'postgres://leakproof:leakproof@localhost:5432/leakproof',
  port:+(E.PORT||8080),
  filesDir:resolve(ROOT,E.FILES_DIR||'./data/files'),
  frontendDir:resolve(ROOT,E.FRONTEND_DIR||'../frontend/dist/server'),
  schemaDir:resolve(ROOT,E.SCHEMA_DIR||'../database'),
  maxUploadMb:+(E.MAX_UPLOAD_MB||60),
  cookieSecure:/^(1|true|yes)$/i.test(E.COOKIE_SECURE||''),
  sessionDaysKeep:30, sessionHoursShort:12
};
/* collections the app reads and writes; each one is a table with (id, data jsonb, …) */
export const COLLECTIONS=['jobs','enquiries','equotes','orders','visits','stock','stockmoves','pos','prs','suppliers','dns','invoices','customers','settings','numbers'];
