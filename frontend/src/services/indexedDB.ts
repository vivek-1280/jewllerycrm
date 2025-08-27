export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  totalPurchases: number;
  totalDebt: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  images: string[];
  sku: string;
  weight?: number;
  material?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  customerId: string;
  type: 'sale' | 'purchase' | 'payment' | 'refund';
  items: TransactionItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'check' | 'bank_transfer' | 'partial';
  status: 'completed' | 'pending' | 'cancelled';
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TransactionItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Payment {
  id: string;
  customerId: string;
  transactionId?: string;
  amount: number;
  method: 'cash' | 'card' | 'check' | 'bank_transfer';
  status: 'completed' | 'pending' | 'failed';
  notes: string;
  createdAt: Date;
}

export interface DebtRecord {
  id: string;
  customerId: string;
  amount: number;
  reason: string;
  dueDate?: Date;
  status: 'active' | 'paid' | 'partially_paid';
  payments: DebtPayment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DebtPayment {
  id: string;
  amount: number;
  method: string;
  date: Date;
  notes: string;
}

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private dbName = 'JewelryCRM';
  private dbVersion = 1;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        reject(new Error('Failed to open database'));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Customers store
        if (!db.objectStoreNames.contains('customers')) {
          const customerStore = db.createObjectStore('customers', { keyPath: 'id' });
          customerStore.createIndex('name', 'name', { unique: false });
          customerStore.createIndex('email', 'email', { unique: false });
          customerStore.createIndex('phone', 'phone', { unique: false });
        }

        // Products store
        if (!db.objectStoreNames.contains('products')) {
          const productStore = db.createObjectStore('products', { keyPath: 'id' });
          productStore.createIndex('name', 'name', { unique: false });
          productStore.createIndex('category', 'category', { unique: false });
          productStore.createIndex('sku', 'sku', { unique: true });
        }

        // Transactions store
        if (!db.objectStoreNames.contains('transactions')) {
          const transactionStore = db.createObjectStore('transactions', { keyPath: 'id' });
          transactionStore.createIndex('customerId', 'customerId', { unique: false });
          transactionStore.createIndex('type', 'type', { unique: false });
          transactionStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Payments store
        if (!db.objectStoreNames.contains('payments')) {
          const paymentStore = db.createObjectStore('payments', { keyPath: 'id' });
          paymentStore.createIndex('customerId', 'customerId', { unique: false });
          paymentStore.createIndex('transactionId', 'transactionId', { unique: false });
          paymentStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Debt records store
        if (!db.objectStoreNames.contains('debts')) {
          const debtStore = db.createObjectStore('debts', { keyPath: 'id' });
          debtStore.createIndex('customerId', 'customerId', { unique: false });
          debtStore.createIndex('status', 'status', { unique: false });
          debtStore.createIndex('dueDate', 'dueDate', { unique: false });
        }
      };
    });
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Generic CRUD operations
  async add<T>(storeName: string, data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T> {
    if (!this.db) throw new Error('Database not initialized');

    const id = this.generateId();
    const now = new Date();
    const item = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now
    } as T;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(item);

      request.onsuccess = () => resolve(item);
      request.onerror = () => reject(new Error(`Failed to add ${storeName}`));
    });
  }

  async update<T extends { id: string }>(storeName: string, item: T): Promise<T> {
    if (!this.db) throw new Error('Database not initialized');

    const updatedItem = {
      ...item,
      updatedAt: new Date()
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(updatedItem);

      request.onsuccess = () => resolve(updatedItem);
      request.onerror = () => reject(new Error(`Failed to update ${storeName}`));
    });
  }

  async get<T>(storeName: string, id: string): Promise<T | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error(`Failed to get ${storeName}`));
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`Failed to get all ${storeName}`));
    });
  }

  async delete(storeName: string, id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error(`Failed to delete ${storeName}`));
    });
  }

  async search<T>(storeName: string, indexName: string, query: any): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(query);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`Failed to search ${storeName}`));
    });
  }

  // Customer-specific methods
  async addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
    return this.add<Customer>('customers', customer);
  }

  async updateCustomer(customer: Customer): Promise<Customer> {
    return this.update('customers', customer);
  }

  async getCustomer(id: string): Promise<Customer | null> {
    return this.get<Customer>('customers', id);
  }

  async getAllCustomers(): Promise<Customer[]> {
    return this.getAll<Customer>('customers');
  }

  async searchCustomers(term: string): Promise<Customer[]> {
    const customers = await this.getAllCustomers();
    const searchTerm = term.toLowerCase();
    return customers.filter(customer => 
      customer.name.toLowerCase().includes(searchTerm) ||
      customer.email.toLowerCase().includes(searchTerm) ||
      customer.phone.includes(searchTerm)
    );
  }

  // Product-specific methods
  async addProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    return this.add<Product>('products', product);
  }

  async updateProduct(product: Product): Promise<Product> {
    return this.update('products', product);
  }

  async getProduct(id: string): Promise<Product | null> {
    return this.get<Product>('products', id);
  }

  async getAllProducts(): Promise<Product[]> {
    return this.getAll<Product>('products');
  }

  // Transaction-specific methods
  async addTransaction(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const result = await this.add<Transaction>('transactions', transaction);
    
    // Update customer's total purchases
    if (transaction.type === 'sale') {
      const customer = await this.getCustomer(transaction.customerId);
      if (customer) {
        customer.totalPurchases += transaction.total;
        await this.updateCustomer(customer);
      }
    }
    
    return result;
  }

  async getCustomerTransactions(customerId: string): Promise<Transaction[]> {
    return this.search<Transaction>('transactions', 'customerId', customerId);
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return this.getAll<Transaction>('transactions');
  }

  // Payment-specific methods
  async addPayment(payment: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> {
    return this.add<Payment>('payments', payment);
  }

  async getCustomerPayments(customerId: string): Promise<Payment[]> {
    return this.search<Payment>('payments', 'customerId', customerId);
  }

  // Debt-specific methods
  async addDebt(debt: Omit<DebtRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<DebtRecord> {
    const result = await this.add<DebtRecord>('debts', debt);
    
    // Update customer's total debt
    const customer = await this.getCustomer(debt.customerId);
    if (customer) {
      customer.totalDebt += debt.amount;
      await this.updateCustomer(customer);
    }
    
    return result;
  }

  async updateDebt(debt: DebtRecord): Promise<DebtRecord> {
    return this.update('debts', debt);
  }

  async getCustomerDebts(customerId: string): Promise<DebtRecord[]> {
    return this.search<DebtRecord>('debts', 'customerId', customerId);
  }

  async getAllDebts(): Promise<DebtRecord[]> {
    return this.getAll<DebtRecord>('debts');
  }

  // Analytics methods
  async getAnalytics() {
    const [customers, products, transactions, debts] = await Promise.all([
      this.getAllCustomers(),
      this.getAllProducts(),
      this.getAllTransactions(),
      this.getAllDebts()
    ]);

    const totalSales = transactions
      .filter(t => t.type === 'sale')
      .reduce((sum, t) => sum + t.total, 0);

    const totalDebts = debts
      .filter(d => d.status === 'active')
      .reduce((sum, d) => sum + d.amount, 0);

    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const stockValue = products.reduce((sum, p) => sum + (p.stock * p.costPrice), 0);

    return {
      customers: {
        total: customers.length,
        totalPurchases: customers.reduce((sum, c) => sum + c.totalPurchases, 0)
      },
      products: {
        total: products.length,
        totalStock,
        stockValue
      },
      sales: {
        total: totalSales,
        transactions: transactions.filter(t => t.type === 'sale').length
      },
      debts: {
        total: totalDebts,
        count: debts.filter(d => d.status === 'active').length
      }
    };
  }

  // Data export/import methods
  async exportData(): Promise<string> {
    const [customers, products, transactions, payments, debts] = await Promise.all([
      this.getAllCustomers(),
      this.getAllProducts(),
      this.getAllTransactions(),
      this.getAll<Payment>('payments'),
      this.getAllDebts()
    ]);

    const exportData = {
      version: '1.0',
      exportDate: new Date(),
      data: {
        customers,
        products,
        transactions,
        payments,
        debts
      }
    };

    return JSON.stringify(exportData, null, 2);
  }

  async importData(jsonData: string): Promise<void> {
    try {
      const importData = JSON.parse(jsonData);
      
      if (!importData.data) {
        throw new Error('Invalid import data format');
      }

      const { customers, products, transactions, payments, debts } = importData.data;

      // Clear existing data (optional - you might want to merge instead)
      // await this.clearAllData();

      // Import all data
      if (customers) {
        for (const customer of customers) {
          await this.add('customers', customer);
        }
      }

      if (products) {
        for (const product of products) {
          await this.add('products', product);
        }
      }

      if (transactions) {
        for (const transaction of transactions) {
          await this.add('transactions', transaction);
        }
      }

      if (payments) {
        for (const payment of payments) {
          await this.add('payments', payment);
        }
      }

      if (debts) {
        for (const debt of debts) {
          await this.add('debts', debt);
        }
      }

    } catch (error) {
      throw new Error(`Import failed: ${error}`);
    }
  }

  async clearAllData(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const storeNames = ['customers', 'products', 'transactions', 'payments', 'debts'];
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(storeNames, 'readwrite');
      
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(new Error('Failed to clear data'));
      
      storeNames.forEach(storeName => {
        const store = transaction.objectStore(storeName);
        store.clear();
      });
    });
  }
}

export const dbService = new IndexedDBService();