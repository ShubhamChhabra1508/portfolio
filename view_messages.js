const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.sqlite');

console.log('Connecting to SQLite database at:', DB_FILE);

const db = new sqlite3.Database(DB_FILE, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
});

db.serialize(() => {
  db.all('SELECT * FROM contacts ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) {
      console.error('Error querying table:', err.message);
      db.close();
      return;
    }

    console.log('\n--- CONTACT SUBMISSIONS DATABASE RECORDS ---\n');
    if (rows.length === 0) {
      console.log('No submissions found in contacts table.');
    } else {
      rows.forEach((row) => {
        console.log(`ID: ${row.id}`);
        console.log(`Date: ${row.timestamp}`);
        console.log(`Name: ${row.name}`);
        console.log(`Email: ${row.email}`);
        console.log(`Subject: ${row.subject}`);
        console.log(`Message: ${row.message}`);
        console.log('--------------------------------------------------');
      });
      console.log(`Total Records: ${rows.length}`);
    }
    console.log();
  });
});

db.close();
