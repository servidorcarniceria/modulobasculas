import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db;

export async function initializeUserDb() {
  if (db) return db;

  db = await open({
    filename: path.join(__dirname, 'users.db'),
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT DEFAULT 'cliente' NOT NULL -- Nuevo campo 'role' con valor por defecto
    );
  `);
  console.log('Base de datos de usuarios inicializada y tabla creada.');

  try {
    await db.run("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'cliente' NOT NULL");
    console.log("Columna 'role' añadida a la tabla 'users'.");
  } catch (error) {
    if (error.message.includes('duplicate column name: role')) {
    } else {
      console.error("Error al añadir la columna 'role':", error);
    }
  }


  db.get('SELECT COUNT(*) AS count FROM users', async (err, row) => {
    if (err) {
      console.error("Error al contar usuarios:", err);
      return;
    }
    if (row.count === 0) {
      console.log('No hay usuarios, insertando usuarios iniciales...');
      const initialUsers = [
        { username: 'admin', email: 'admin@example.com', password: 'adminpassword', role: 'administrador' },
        { username: 'empleado', email: 'empleado@example.com', password: 'empleadopass', role: 'empleado' },
        { username: 'cliente1', email: 'cliente1@example.com', password: 'clientepass', role: 'cliente' },
      ];

      for (const user of initialUsers) {
        const passwordHash = await bcrypt.hash(user.password, 10);
        await db.run(
          'INSERT INTO users (username, email, passwordHash, role) VALUES (?, ?, ?, ?)',
          user.username,
          user.email,
          passwordHash,
          user.role
        );
      }
      console.log('Usuarios iniciales insertados con roles.');
    }
  });


  return db;
}

export async function findUserByUsername(username) {
  await initializeUserDb();
  return db.get('SELECT id, username, email, role, passwordHash FROM users WHERE username = ?', username);
}

export async function createUser({ username, email, password, role = 'cliente' }) {
  await initializeUserDb();
  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  try {
    const result = await db.run(
      'INSERT INTO users (username, email, passwordHash, role) VALUES (?, ?, ?, ?)',
      username,
      email,
      passwordHash,
      role
    );
    return { id: result.lastID, username, email, role };
  } catch (error) {
    if (error.message.includes('SQLITE_CONSTRAINT_UNIQUE')) {
      throw new Error('El nombre de usuario o el email ya están registrados.');
    }
    throw error;
  }
}

export const comparePassword = async (plainPassword, passwordHash) => {
  return await bcrypt.compare(plainPassword, passwordHash);
};

export async function getAllUsers() {
  await initializeUserDb();
  return db.all('SELECT id, username, email, role FROM users');
}

export async function updateUser(id, userData) {
  await initializeUserDb();
  let queryParts = [];
  let params = [];
  if (userData.username) { queryParts.push('username = ?'); params.push(userData.username); }
  if (userData.email) { queryParts.push('email = ?'); params.push(userData.email); }
  if (userData.password) {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    queryParts.push('passwordHash = ?'); params.push(hashedPassword);
  }
  if (userData.role) { queryParts.push('role = ?'); params.push(userData.role); }


  if (queryParts.length === 0) return null;

  params.push(id);
  const result = await db.run(
    `UPDATE users SET ${queryParts.join(', ')} WHERE id = ?`,
    ...params
  );
  return result.changes > 0 ? findUserById(id) : null;
}

export async function deleteUser(id) {
  await initializeUserDb();
  const result = await db.run('DELETE FROM users WHERE id = ?', id);
  return result.changes > 0;
}

export async function findUserById(id) {
  await initializeUserDb();
  return db.get('SELECT id, username, email, role FROM users WHERE id = ?', id);
}