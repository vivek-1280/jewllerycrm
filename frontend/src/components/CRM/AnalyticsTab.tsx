import React from 'react';
import { useCRM } from '../../contexts/CRMContext';
import { useAuth } from '../../contexts/AuthContext';

export function AnalyticsTab() {
  const { analytics } = useCRM();
  const { user } = useAuth();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: user?.settings.currency || 'USD',
    }).format(amount);
  };

  const stats = [
    {
      name: 'Total Customers',
      value: analytics.customers?.total || 0,
      icon: '👥',
      color: 'bg-blue-500',
    },
    {
      name: 'Total Products',
      value: analytics.products?.total || 0,
      icon: '💎',
      color: 'bg-purple-500',
    },
    {
      name: 'Total Sales',
      value: formatCurrency(analytics.sales?.total || 0),
      icon: '💰',
      color: 'bg-green-500',
    },
    {
      name: 'Outstanding Debts',
      value: formatCurrency(analytics.debts?.total || 0),
      icon: '📋',
      color: 'bg-red-500',
    },
    {
      name: 'Stock Value',
      value: formatCurrency(analytics.products?.stockValue || 0),
      icon: '📦',
      color: 'bg-yellow-500',
    },
    {
      name: 'Total Stock Items',
      value: analytics.products?.totalStock || 0,
      icon: '📊',
      color: 'bg-indigo-500',
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Analytics Overview</h2>
        <p className="text-gray-600">Track your jewelry business performance</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center">
              <div className={`${stat.color} p-3 rounded-lg text-white text-2xl mr-4`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">Recent Activity</h3>
          <p className="text-blue-700 mb-4">
            You've made {analytics.sales?.transactions || 0} sales transactions
          </p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-blue-600">Total Revenue:</span>
              <span className="font-medium text-blue-900">
                {formatCurrency(analytics.sales?.total || 0)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-blue-600">Customer Purchases:</span>
              <span className="font-medium text-blue-900">
                {formatCurrency(analytics.customers?.totalPurchases || 0)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-lg border border-green-200">
          <h3 className="text-lg font-semibold text-green-900 mb-2">Inventory Status</h3>
          <p className="text-green-700 mb-4">
            {analytics.products?.total || 0} products in your catalog
          </p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-green-600">Stock Items:</span>
              <span className="font-medium text-green-900">
                {analytics.products?.totalStock || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-green-600">Stock Value:</span>
              <span className="font-medium text-green-900">
                {formatCurrency(analytics.products?.stockValue || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Debt Overview */}
      {(analytics.debts?.total || 0) > 0 && (
        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-red-900 mb-2">Debt Management</h3>
          <p className="text-red-700 mb-4">
            You have {analytics.debts?.count || 0} outstanding debt records
          </p>
          <div className="flex justify-between items-center">
            <span className="text-red-600">Total Outstanding:</span>
            <span className="font-semibold text-red-900 text-lg">
              {formatCurrency(analytics.debts?.total || 0)}
            </span>
          </div>
        </div>
      )}

      {/* Subscription Info */}
      <div className="mt-6 bg-indigo-50 border border-indigo-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-indigo-900 mb-2">Your Subscription</h3>
        <div className="flex justify-between items-center">
          <div>
            <p className="text-indigo-700">
              Current Plan: <span className="font-semibold">{user?.subscription.plan.toUpperCase()}</span>
            </p>
            <p className="text-indigo-600 text-sm">
              Status: {user?.subscription.status}
            </p>
          </div>
          {user?.subscription.plan === 'free' && (
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium">
              Upgrade Plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}