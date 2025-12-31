import * as SQLite from 'expo-sqlite';

// Types
export interface ShoppingList {
  id: number;
  name: string;
  date: string;
  created_at: string;
  item_count?: number;
  total_amount?: number;
}

export interface ShoppingItem {
  id: number;
  list_id: number;
  barcode: string | null;
  name: string;
  price: number;
  quantity: number;
  created_at: string;
}

let db: SQLite.SQLiteDatabase | null = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;

// Initialize database with singleton pattern
export async function initDatabase(): Promise<void> {
  // If already initialized, return
  if (db) {
    return;
  }

  // If currently initializing, wait for that to complete
  if (isInitializing && initPromise) {
    return initPromise;
  }

  isInitializing = true;
  initPromise = (async () => {
    try {
      db = await SQLite.openDatabaseAsync('shopbill.db');

      // Enable foreign keys and create tables
      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS lists (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          date TEXT NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          list_id INTEGER NOT NULL,
          barcode TEXT,
          name TEXT NOT NULL,
          price REAL NOT NULL,
          quantity INTEGER DEFAULT 1,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE
        );
      `);
      
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization error:', error);
      db = null;
      throw error;
    } finally {
      isInitializing = false;
    }
  })();

  return initPromise;
}

// Ensure database is ready before any operation
async function ensureDbReady(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    await initDatabase();
  }
  if (!db) {
    throw new Error('Database failed to initialize');
  }
  return db;
}

// ==================== LIST OPERATIONS ====================

// Create a new shopping list
export async function createList(name: string, date: string): Promise<number> {
  const database = await ensureDbReady();
  const result = await database.runAsync(
    'INSERT INTO lists (name, date) VALUES (?, ?)',
    [name, date]
  );
  return result.lastInsertRowId;
}

// Get all lists with item count and total amount
export async function getLists(): Promise<ShoppingList[]> {
  const database = await ensureDbReady();
  const lists = await database.getAllAsync<ShoppingList>(`
    SELECT 
      l.id,
      l.name,
      l.date,
      l.created_at,
      COALESCE(COUNT(i.id), 0) as item_count,
      COALESCE(SUM(i.price * i.quantity), 0) as total_amount
    FROM lists l
    LEFT JOIN items i ON l.id = i.list_id
    GROUP BY l.id
    ORDER BY l.created_at DESC
  `);
  return lists;
}

// Get a single list by ID
export async function getListById(id: number): Promise<ShoppingList | null> {
  const database = await ensureDbReady();
  const list = await database.getFirstAsync<ShoppingList>(`
    SELECT 
      l.id,
      l.name,
      l.date,
      l.created_at,
      COALESCE(COUNT(i.id), 0) as item_count,
      COALESCE(SUM(i.price * i.quantity), 0) as total_amount
    FROM lists l
    LEFT JOIN items i ON l.id = i.list_id
    WHERE l.id = ?
    GROUP BY l.id
  `, [id]);
  return list;
}

// Update a list
export async function updateList(id: number, name: string, date: string): Promise<void> {
  const database = await ensureDbReady();
  await database.runAsync(
    'UPDATE lists SET name = ?, date = ? WHERE id = ?',
    [name, date, id]
  );
}

// Delete a list and all its items (CASCADE)
export async function deleteList(id: number): Promise<void> {
  const database = await ensureDbReady();
  await database.runAsync('DELETE FROM lists WHERE id = ?', [id]);
}

// ==================== ITEM OPERATIONS ====================

// Add an item to a list, or increment quantity if same barcode exists
export async function addItem(
  listId: number,
  name: string,
  price: number,
  barcode: string | null = null
): Promise<number> {
  const database = await ensureDbReady();

  // Check if item with same barcode already exists in this list
  if (barcode) {
    const existingItem = await database.getFirstAsync<ShoppingItem>(
      'SELECT * FROM items WHERE list_id = ? AND barcode = ?',
      [listId, barcode]
    );

    if (existingItem) {
      // Increment quantity
      await database.runAsync(
        'UPDATE items SET quantity = quantity + 1 WHERE id = ?',
        [existingItem.id]
      );
      return existingItem.id;
    }
  }

  // Check if item with same name exists (for manual entries)
  const existingByName = await database.getFirstAsync<ShoppingItem>(
    'SELECT * FROM items WHERE list_id = ? AND name = ? AND barcode IS NULL',
    [listId, name]
  );

  if (existingByName && !barcode) {
    // Increment quantity for manual entry with same name
    await database.runAsync(
      'UPDATE items SET quantity = quantity + 1 WHERE id = ?',
      [existingByName.id]
    );
    return existingByName.id;
  }

  // Insert new item
  const result = await database.runAsync(
    'INSERT INTO items (list_id, barcode, name, price, quantity) VALUES (?, ?, ?, ?, 1)',
    [listId, barcode, name, price]
  );
  return result.lastInsertRowId;
}

// Get all items in a list
export async function getItems(listId: number): Promise<ShoppingItem[]> {
  const database = await ensureDbReady();
  const items = await database.getAllAsync<ShoppingItem>(
    'SELECT * FROM items WHERE list_id = ? ORDER BY created_at DESC',
    [listId]
  );
  return items;
}

// Update an item
export async function updateItem(
  id: number,
  name: string,
  price: number,
  quantity: number
): Promise<void> {
  const database = await ensureDbReady();
  await database.runAsync(
    'UPDATE items SET name = ?, price = ?, quantity = ? WHERE id = ?',
    [name, price, quantity, id]
  );
}

// Update item quantity only
export async function updateItemQuantity(id: number, quantity: number): Promise<void> {
  const database = await ensureDbReady();
  if (quantity <= 0) {
    await deleteItem(id);
  } else {
    await database.runAsync(
      'UPDATE items SET quantity = ? WHERE id = ?',
      [quantity, id]
    );
  }
}

// Delete an item
export async function deleteItem(id: number): Promise<void> {
  const database = await ensureDbReady();
  await database.runAsync('DELETE FROM items WHERE id = ?', [id]);
}

// Get total amount for a list
export async function getListTotal(listId: number): Promise<number> {
  const database = await ensureDbReady();
  const result = await database.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(price * quantity), 0) as total FROM items WHERE list_id = ?',
    [listId]
  );
  return result?.total ?? 0;
}
