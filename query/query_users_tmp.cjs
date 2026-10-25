const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const pg = require("pg");
require("dotenv").config();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const p = new PrismaClient({ adapter });
async function main() {
  const users = await p.usuario.findMany({ take: 50, select: { id_usuario: true, nombre_usuario: true, estado: true, id_comunero: true } });
  console.log("USERS:", JSON.stringify(users, null, 2));
  const comuneros = await p.comunero.findMany({ take: 30, select: { id_comunero: true, nombres: true, apellidos: true, cedula: true, estado: true } });
  console.log("COMUNEROS:", JSON.stringify(comuneros, null, 2));
  const roles = await p.rol.findMany();
  console.log("ROLES:", JSON.stringify(roles, null, 2));
  const userRoles = await p.usuarioRol.findMany({ take: 50, include: { rol: { select: { nombre_rol: true } }, usuario: { select: { nombre_usuario: true } } } });
  console.log("USER_ROLES:", JSON.stringify(userRoles, null, 2));
  await p.$disconnect();
}
main().catch(e => { console.error("ERROR:", e.message); process.exit(1); });