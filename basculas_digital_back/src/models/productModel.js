import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db;

export async function initializeProductDb() {
  if (db) return db;

  // Abrir la base de datos
  db = await open({
    filename: path.join(__dirname, 'products.db'),
    driver: sqlite3.Database
  });

  // Crear la tabla si no existe
  await db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      priceRetail INTEGER NOT NULL,
      priceSupplier INTEGER,
      priceEmployee INTEGER,
      imageUrl TEXT,
      availableForDelivery INTEGER, -- SQLite usa INTEGER para BOOLEAN (0 o 1)
      stock INTEGER NOT NULL,
      category TEXT,
      brand TEXT
    );
  `);
  console.log('Base de datos de productos inicializada y tabla creada.');

  // Contar los productos para ver si se necesita insertar los datos iniciales
  const countRow = await db.get('SELECT COUNT(*) AS count FROM products');
  if (countRow.count === 0) {
    console.log('No hay productos, insertando productos iniciales...');
    const initialProducts = [
      {
        "id": "prod-001",
        "name": "Carnes Premium Angus",
        "description": "Lomo liso y cortes seleccionados de Carne Angus, ideal para parrillas.",
        "priceRetail": 799,
        "priceSupplier": 650,
        "priceEmployee": 700,
        "imageUrl": "src/assets/img/Cabecera.jpg",
        "availableForDelivery": 1,
        "stock": 150,
        "category": "Carnes Rojas",
        "brand": "Angus Select"
      },
      {
        "id": "prod-002",
        "name": "Truto Entero de Pollo",
        "description": "Truto de pollo fresco, de la marca Super Pollo, ideal para asados o guisos.",
        "priceRetail": 1499,
        "priceSupplier": 1200,
        "priceEmployee": 1300,
        "imageUrl": "src/assets/img/truto.png",
        "availableForDelivery": 1,
        "stock": 300,
        "category": "Aves",
        "brand": "Super Pollo"
      },
      {
        "id": "prod-003",
        "name": "Queso Fresco de Cabra Santa Emilia",
        "description": "Queso fresco artesanal de cabra, suave y cremoso, perfecto para ensaladas o picoteos.",
        "priceRetail": 129,
        "priceSupplier": 100,
        "priceEmployee": 110,
        "imageUrl": "src/assets/img/queso.png",
        "availableForDelivery": 0,
        "stock": 80,
        "category": "Lácteos",
        "brand": "Santa Emilia"
      },
      {
        "id": "prod-004",
        "name": "Pan Amasado Artesanal",
        "description": "Pan fresco, horneado diariamente, con receta tradicional.",
        "priceRetail": 850,
        "priceSupplier": 700,
        "priceEmployee": 750,
        "imageUrl": "src/assets/img/pan.png",
        "availableForDelivery": 1,
        "stock": 200,
        "category": "Panadería",
        "brand": "La Panera"
      },
      {
        "id": "prod-005",
        "name": "Leche Descremada Loncoleche",
        "description": "Leche descremada UHT, enriquecida con vitaminas A y D.",
        "priceRetail": 990,
        "priceSupplier": 850,
        "priceEmployee": 900,
        "imageUrl": "src/assets/img/leche.png",
        "availableForDelivery": 1,
        "stock": 500,
        "category": "Lácteos",
        "brand": "Loncoleche"
      }
    ];

    const insertStmt = await db.prepare(`
      INSERT INTO products (id, name, description, priceRetail, priceSupplier, priceEmployee, imageUrl, availableForDelivery, stock, category, brand)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const product of initialProducts) {
      await insertStmt.run(
        product.id,
        product.name,
        product.description,
        product.priceRetail,
        product.priceSupplier,
        product.priceEmployee,
        product.imageUrl,
        product.availableForDelivery,
        product.stock,
        product.category,
        product.brand
      );
    }
    await insertStmt.finalize();
    console.log('Productos iniciales insertados.');
  }

  return db;
}

export const getAllProductsDb = async () => {
  await initializeProductDb();
  return db.all('SELECT * FROM products');
};

export const getProductByIdDb = async (id) => {
  await initializeProductDb();
  return db.get('SELECT * FROM products WHERE id = ?', id);
};

export const createProductDb = async (productData) => {
  await initializeProductDb();
  const {
    id, name, description, priceRetail, priceSupplier, priceEmployee,
    imageUrl, availableForDelivery, stock, category, brand
  } = productData;

  const deliveryStatus = availableForDelivery ? 1 : 0;

  try {
    const result = await db.run(
      `INSERT INTO products (id, name, description, priceRetail, priceSupplier, priceEmployee, imageUrl, availableForDelivery, stock, category, brand)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, name, description, priceRetail, priceSupplier, priceEmployee,
      imageUrl, deliveryStatus, stock, category, brand
    );

    return { ...productData, availableForDelivery: !!deliveryStatus };
  } catch (error) {
    if (error.message.includes('SQLITE_CONSTRAINT_PRIMARYKEY')) {
      throw new Error('El ID del producto ya existe.');
    }
    throw error;
  }
};

export const updateProductDb = async (id, updatedData) => {
  await initializeProductDb();
  let queryParts = [];
  let params = [];

  for (const key in updatedData) {
    if (updatedData.hasOwnProperty(key) && key !== 'id') {
      queryParts.push(`${key} = ?`);
      if (key === 'availableForDelivery') {
        params.push(updatedData[key] ? 1 : 0);
      } else {
        params.push(updatedData[key]);
      }
    }
  }

  if (queryParts.length === 0) return null;

  params.push(id);

  const result = await db.run(
    `UPDATE products SET ${queryParts.join(', ')} WHERE id = ?`,
    ...params
  );

  return result.changes > 0 ? getProductByIdDb(id) : null;
};

export const deleteProductDb = async (id) => {
  await initializeProductDb();
  const result = await db.run('DELETE FROM products WHERE id = ?', id);
  return result.changes > 0;
};