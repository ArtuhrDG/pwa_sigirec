require("dotenv").config();
const pg = require("pg");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
async function main() {
  // Get all users
  const usersRes = await pool.query('SELECT id_usuario, nombre_usuario, estado, id_comunero FROM "t_usuarios" ORDER BY id_usuario');
  console.log("=== USERS ===");
  console.log(JSON.stringify(usersRes.rows, null, 2));
  // Get all comuneros
  const comRes = await pool.query('SELECT id_comunero, nombres, apellidos, cedula, estado FROM "t_comuneros" ORDER BY id_comunero');
  console.log("=== COMUNEROS ===");
  console.log(JSON.stringify(comRes.rows, null, 2));
  // Get all roles
  const rolRes = await pool.query('SELECT * FROM "t_roles" ORDER BY id_rol');
  console.log("=== ROLES ===");
  console.log(JSON.stringify(rolRes.rows, null, 2));
  // Get user roles
  const urRes = await pool.query('SELECT ur.id_usuario, ur.id_rol, ur.activo, u.nombre_usuario, r.nombre_rol FROM "t_usuarios_roles" ur JOIN "t_usuarios" u ON ur.id_usuario = u.id_usuario JOIN "t_roles" r ON ur.id_rol = r.id_rol ORDER BY ur.id_usuario, ur.id_rol');
  console.log("=== USER ROLES ===");
  console.log(JSON.stringify(urRes.rows, null, 2));
  // Count
  const cntRes = await pool.query('SELECT COUNT(*) as total FROM "t_usuarios"');
  console.log("=== TOTAL USERS ===");
  console.log(cntRes.rows[0].total);
  await pool.end();
}
main().catch(e => { console.error("ERROR:", e.message); process.exit(1); });