require("dotenv").config();
const bcrypt = require("bcryptjs");
const pg = require("pg");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
async function main() {
  const usersRes = await pool.query('SELECT id_usuario, nombre_usuario, contrasena_hash FROM "t_usuarios" ORDER BY id_usuario');
  
  // Try all possible combinations based on SIGIREC pattern
  const baseWords = [
    "Sigirec", "sigirec", "SIGIREC",
    "Admin", "admin", "ADMIN",
    "Comunero", "comunero",
    "SanAntonio", "San_Antonio", "sanantonio",
    "Desarrollo", "desarrollo",
    "Prueba", "prueba",
    "Sistema", "sistema",
  ];
  const suffixes = [
    "", "1", "12", "123", "1234", "12345",
    "!", "@", "#",
    "2024", "2025", "2026",
    ".", "_"
  ];
  
  const candidates = [];
  for (const word of baseWords) {
    for (const suffix of suffixes) {
      candidates.push(word + suffix);
    }
  }
  
  // Add single common password
  candidates.push("S1g1r3c");
  candidates.push("s1g1r3c");
  candidates.push("S1g1r3c2025");
  candidates.push("P@ssw0rd");
  candidates.push("p@ssw0rd");
  
  for (const user of usersRes.rows) {
    for (const candidate of candidates) {
      try {
        if (await bcrypt.compare(candidate, user.contrasena_hash)) {
          console.log(`FOUND: ${user.nombre_usuario} / ${candidate}`);
        }
      } catch(e) {}
    }
  }
  console.log("Done");
  await pool.end();
}
main().catch(e => { console.error("ERROR:", e.message); process.exit(1); });
