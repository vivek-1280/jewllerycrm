import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCRM } from '../../contexts/CRMContext';
import { CustomersTab } from './CustomersTab';
import { ProductsTab } from './ProductsTab';
import { TransactionsTab } from './TransactionsTab';
import { DebtsTab } from './DebtsTab';
import { AnalyticsTab } from './AnalyticsTab';
import { SettingsTab } from './SettingsTab';

type TabType = 'analytics' | 'customers' | 'products' | 'transactions' | 'debts' | 'settings';

export function CRMDashboard() {
  const { user, logout } = useAuth();
  const { isInitialized, loading } = useCRM();
  const [activeTab, setActiveTab] = useState<TabType>('analytics');

  if (!isInitialized || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your CRM...</p>
        </div>
      </div>
    );
  }

  const tabs: { id: TabType; name: string; icon: string }[] = [
    { id: 'analytics', name: 'Analytics', icon: '📊' },
    { id: 'customers', name: 'Customers', icon: '👥' },
    { id: 'products', name: 'Products', icon: '💎' },
    { id: 'transactions', name: 'Sales', icon: '💰' },
    { id: 'debts', name: 'Debts', icon: '📋' },
    { id: 'settings', name: 'Settings', icon: '⚙️' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'analytics':
        return <AnalyticsTab />;
      case 'customers':
        return <CustomersTab />;
      case 'products':
        return <ProductsTab />;
      case 'transactions':
        return <TransactionsTab />;
      case 'debts':
        return <DebtsTab />;
      case 'settings':
        return <SettingsTab />;
      default:
        return <AnalyticsTab />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                {user?.shopName || 'Jewelry CRM'}
              </h1>
              <div className="ml-4 px-2 py-1 bg-indigo-100 text-indigo-800 text-xs font-medium rounded-full">
                {user?.subscription.plan.toUpperCase()}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={logout}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 bg-white rounded-lg shadow-sm border border-gray-200 h-fit">
            <nav className="p-4">
              <ul className="space-y-2">
                {tabs.map((tab) => (
                  <li key={tab.id}>
                    <button
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center px-3 py-2 text-left text-sm font-medium rounded-md transition-colors ${
                        activeTab === tab.id
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-3 text-lg">{tab.icon}</span>
                      {tab.name}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Main content */}
          <div className="flex-1 ml-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}