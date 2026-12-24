import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const db=new PGlite()
try{
 await db.exec("create role anon; create role authenticated")
 await db.exec(readFileSync('supabase/migrations/202612230001_label_data.sql','utf8'))
 for(const scope of ['ovr_label','ovr_review']){
  const other=scope==='ovr_review'?'ovr_label':'ovr_review'
  await db.exec('set role '+scope)
  await db.exec("insert into "+scope+".chart_votes (voter,week,song_id) values ('sample','week','cut')")
  await assert.rejects(db.exec("select * from "+other+".chart_votes"),/permission denied/)
  await assert.rejects(db.exec('delete from '+scope+'.chart_votes'),/permission denied/)
  await db.exec('reset role')
 }
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role)
  await assert.rejects(db.exec('select * from ovr_label.artist_applications'),/permission denied/)
  await db.exec('reset role')
 }
 console.log('PASS private label and review schema isolation')
}finally{await db.close()}
