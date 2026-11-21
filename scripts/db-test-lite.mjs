// Runs supabase/tests/database/*.test.sql in PGlite (Postgres in WebAssembly), no Docker needed.
// Each test file gets a fresh database: shim, migrations, seeds, minimal pgTAP, then the file.
// Usage: npm run db:test:lite [name-filter]    LITE_SKIP_MIGRATION=000004 leaves one migration out.
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const sb = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase')
const only = process.argv[2]
const skip = process.env.LITE_SKIP_MIGRATION
const read = (...p) => readFileSync(join(sb, ...p), 'utf8')
const sqlFiles = (dir) => readdirSync(join(sb, dir)).filter((f) => f.endsWith('.sql')).sort()

async function freshDb() {
  const db = new PGlite({ extensions: { btree_gist, pgcrypto } })
  await db.exec(read('tests', 'lite', 'shim-pre.sql'))
  for (const m of sqlFiles('migrations')) if (!skip || !m.includes(skip)) await db.exec(read('migrations', m))
  await db.exec(read('seed.sql'))
  await db.exec(read('seed-dev.sql'))
  await db.exec(read('tests', 'lite', 'shim-tap.sql'))
  return db
}

let failed = 0
let passed = 0
for (const file of sqlFiles(join('tests', 'database'))) {
  if (only && !file.includes(only)) continue
  const db = await freshDb()
  let results
  try {
    results = await db.exec(read('tests', 'database', file))
  } catch (e) {
    console.log(`${file}: CRASH ${e.message}`)
    failed++
    continue
  }
  const lines = results
    .flatMap((r) => r.rows.map((row) => Object.values(row)[0]))
    .filter((t) => typeof t === 'string' && /^(not )?ok/.test(t))
  const bad = lines.filter((t) => t.startsWith('not ok'))
  passed += lines.length - bad.length
  failed += bad.length
  console.log(`${file}: ${lines.length - bad.length}/${lines.length} ok`)
  for (const t of bad) console.log(`   ${t}`)
}
console.log(failed ? `FAILED: ${failed}` : `ALL OK: ${passed} checks`)
process.exit(failed ? 1 : 0)
