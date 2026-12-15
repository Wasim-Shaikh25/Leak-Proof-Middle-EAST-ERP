/* Dump every collection to a JSON file: npm run export -- [file.json] */
import {writeFileSync} from 'node:fs';import {q,pool} from '../src/db.js';import {COLLECTIONS} from '../src/config.js';import {memberOut} from '../src/auth.js';
const out={exportedAt:new Date().toISOString(),collections:{}};
for(const c of COLLECTIONS)out.collections[c]=(await q(`SELECT id,data FROM ${c}`)).rows;
out.collections.members=(await q('SELECT * FROM members')).rows.map(m=>({id:m.id,data:memberOut(m)}));
const f=process.argv[2]||`leak-proof-export-${new Date().toISOString().slice(0,10)}.json`;writeFileSync(f,JSON.stringify(out));console.log('Saved',f);await pool.end();
