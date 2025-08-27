import React, { createContext, useContext, useEffect, useState } from 'react';
import { dbService, Customer, Product, Transaction, DebtRecord, Payment } from '../services/indexedDB';

interface CRMContextType {
  // Database state
  isInitialized: boolean;
  
  // Customers
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Customer>;
  updateCustomer: (customer: Customer) => Promise<Customer>;
  deleteCustomer: (id: string) => Promise<void>;
  searchCustomers: (term: string) => Promise<Customer[]>;
  
  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Product>;
  updateProduct: (product: Product) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  
  // Transactions
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Transaction>;
  
  // Debts
  debts: DebtRecord[];
  addDebt: (debt: Omit<DebtRecord, 'id' | 'createdAt' | 'updatedAt'>) => Promise<DebtRecord>;
  updateDebt: (debt: DebtRecord) => Promise<DebtRecord>;
  
  // Analytics
  analytics: any;
  refreshAnalytics: () => Promise<void>;
  
  // Data management
  exportData: () => Promise<string>;
  importData: (data: string) => Promise<void>;
  
  // Loading states
  loading: boolean;
  refreshData: () => Promise<void>;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export function useCRM() {
  const context = useContext(CRMContext);
  if (context === undefined) {
    throw new Error('useCRM must be used within a CRMProvider');
  }
  return context;
}

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [analytics, setAnalytics] = useState<any>({});

  // Initialize database on mount
  useEffect(() => {
    initializeDatabase();
  }, []);

  const initializeDatabase = async () => {
    try {
      await dbService.init();
      setIsInitialized(true);
      await refreshData();
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }
  };

  const refreshData = async () => {
    if (!isInitialized) return;
    
    setLoading(true);
    try {
      const [customersData, productsData, transactionsData, debtsData, analyticsData] = await Promise.all([
        dbService.getAllCustomers(),
        dbService.getAllProducts(),
        dbService.getAllTransactions(),
        dbService.getAllDebts(),
        dbService.getAnalytics()
      ]);

      setCustomers(customersData);
      setProducts(productsData);
      setTransactions(transactionsData);
      setDebts(debtsData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to refresh data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshAnalytics = async () => {
    try {
      const analyticsData = await dbService.getAnalytics();
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to refresh analytics:', error);
    }
  };

  // Customer methods
  const addCustomer = async (customerData: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> => {
    try {
      const customer = await dbService.addCustomer(customerData);
      setCustomers(prev => [...prev, customer]);
      await refreshAnalytics();
      return customer;
    } catch (error) {
      console.error('Failed to add customer:', error);
      throw error;
    }
  };

  const updateCustomer = async (customer: Customer): Promise<Customer> => {
    try {
      const updatedCustomer = await dbService.updateCustomer(customer);
      setCustomers(prev => prev.map(c => c.id === customer.id ? updatedCustomer : c));
      await refreshAnalytics();
      return updatedCustomer;
    } catch (error) {
      console.error('Failed to update customer:', error);
      throw error;
    }
  };

  const deleteCustomer = async (id: string): Promise<void> => {
    try {
      await dbService.delete('customers', id);
      setCustomers(prev => prev.filter(c => c.id !== id));
      await refreshAnalytics();
    } catch (error) {
      console.error('Failed to delete customer:', error);
      throw error;
    }
  };

  const searchCustomers = async (term: string): Promise<Customer[]> => {
    try {
      return await dbService.searchCustomers(term);
    } catch (error) {
      console.error('Failed to search customers:', error);
      throw error;
    }
  };

  // Product methods
  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> => {
    try {
      const product = await dbService.addProduct(productData);
      setProducts(prev => [...prev, product]);
      await refreshAnalytics();
      return product;
    } catch (error) {
      console.error('Failed to add product:', error);
      throw error;
    }
  };

  const updateProduct = async (product: Product): Promise<Product> => {
    try {
      const updatedProduct = await dbService.updateProduct(product);
      setProducts(prev => prev.map(p => p.id === product.id ? updatedProduct : p));
      await refreshAnalytics();
      return updatedProduct;
    } catch (error) {
      console.error('Failed to update product:', error);
      throw error;
    }
  };

  const deleteProduct = async (id: string): Promise<void> => {
    try {
      await dbService.delete('products', id);
      setProducts(prev => prev.filter(p => p.id !== id));
      await refreshAnalytics();
    } catch (error) {
      console.error('Failed to delete product:', error);
      throw error;
    }
  };

  // Transaction methods
  const addTransaction = async (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> => {
    try {
      const transaction = await dbService.addTransaction(transactionData);
      setTransactions(prev => [...prev, transaction]);
      
      // Update product stock for sales
      if (transaction.type === 'sale') {
        for (const item of transaction.items) {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            product.stock -= item.quantity;
            await updateProduct(product);
          }
        }
      }
      
      await refreshData(); // Refresh to update customer totals
      return transaction;
    } catch (error) {
      console.error('Failed to add transaction:', error);
      throw error;
    }
  };

  // Debt methods
  const addDebt = async (debtData: Omit<DebtRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<DebtRecord> => {
    try {
      const debt = await dbService.addDebt(debtData);
      setDebts(prev => [...prev, debt]);
      await refreshData(); // Refresh to update customer totals
      return debt;
    } catch (error) {
      console.error('Failed to add debt:', error);
      throw error;
    }
  };

  const updateDebt = async (debt: DebtRecord): Promise<DebtRecord> => {
    try {
      const updatedDebt = await dbService.updateDebt(debt);
      setDebts(prev => prev.map(d => d.id === debt.id ? updatedDebt : d));
      await refreshAnalytics();
      return updatedDebt;
    } catch (error) {
      console.error('Failed to update debt:', error);
      throw error;
    }
  };

  // Data management methods
  const exportData = async (): Promise<string> => {
    try {
      return await dbService.exportData();
    } catch (error) {
      console.error('Failed to export data:', error);
      throw error;
    }
  };

  const importData = async (data: string): Promise<void> => {
    try {
      await dbService.importData(data);
      await refreshData();
    } catch (error) {
      console.error('Failed to import data:', error);
      throw error;
    }
  };

  const value: CRMContextType = {
    isInitialized,
    customers,
    products,
    transactions,
    debts,
    analytics,
    
    addCustomer,
    updateCustomer,
    deleteCustomer,
    searchCustomers,
    
    addProduct,
    updateProduct,
    deleteProduct,
    
    addTransaction,
    
    addDebt,
    updateDebt,
    
    refreshAnalytics,
    exportData,
    importData,
    
    loading,
    refreshData,
  };

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
}