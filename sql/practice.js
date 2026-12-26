// One fresh in-memory SQLite database per run. The page owns and terminates this worker.
// No query text leaves this worker. Only the bundled public files are read.
importScripts('./sql-wasm-browser.js')
self.onmessage = async ({ data }) => {
  let db, statement
  try {
    const sql = String(data).trim().replace(/;$/, '').trim()
    if (!/^(SELECT|WITH)\b/i.test(sql) || sql.includes(';') || sql.length > 16000)
      throw new Error('SINGLE_SELECT')
    const [lib, file] = await Promise.all([
      initSqlJs({ locateFile: name => new URL(name, self.location.href).href }),
      fetch(new URL('./course.sqlite', self.location.href))
    ])
    if (!file.ok) throw new Error('NO_DATABASE')
    db = new lib.Database(new Uint8Array(await file.arrayBuffer()))
    db.run('PRAGMA query_only=ON; PRAGMA temp_store=MEMORY;')
    statement = db.prepare('SELECT * FROM (\n'+sql+'\n) AS exercise LIMIT 151')
    const names = statement.getColumnNames()
    if (names.length > 28) throw new Error('COLUMN_LIMIT')
    const rows = []
    let cut = false
    while (statement.step()) {
      if (rows.length === 150) { cut=true; break }
      rows.push(statement.get().map(v => v instanceof Uint8Array ? '[binary]' :
        typeof v === 'string' && v.length>400 ? v.slice(0,400)+'…' : v))
    }
    self.postMessage({names,rows,cut})
  } catch (error) {
    self.postMessage({error: String(error.message || error).slice(0,320)})
  } finally {
    if (statement) statement.free()
    if (db) db.close()
  }
}
