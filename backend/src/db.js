import pg from 'pg';import {readFileSync} from 'node:fs';import {join} from 'node:path';
import {config} from './config.js';
export const pool=new pg.Pool({connectionString:config.databaseUrl,max:10});
export const q=(text,params)=>pool.query(text,params);
/* create / update tables (idempotent) */
export async function migrate(){
  await q(readFileSync(join(config.schemaDir,'schema.sql'),'utf8'));
  await q(readFileSync(join(config.schemaDir,'views.sql'),'utf8'));
}
export async function tx(fn){const c=await pool.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}}
