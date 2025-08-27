import React from 'react';
import { useCRM } from '../../contexts/CRMContext';
import { useAuth } from '../../contexts/AuthContext';

export function DebtsTab() {
  const { debts } = useCRM();
  const { user } = useAuth();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: user?.settings.currency || 'USD',
    }).format(amount);
  };

  const activeDebts = debts.filter(debt => debt.status === 'active');
  const totalOutstanding = activeDebts.reduce((sum, debt) => sum + debt.amount, 0);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Debt Management</h2>
          <p className="text-gray-600">Track customer debts and payments</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600">Total Outstanding</p>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(totalOutstanding)}</p>
        </div>
      </div>

      {activeDebts.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-lg font-medium mb-2">No Outstanding Debts</h3>
          <p>All your customers are up to date with their payments!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeDebts.map((debt) => (
            <div key={debt.id} className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Customer ID: {debt.customerId.slice(-8)}
                  </h3>
                  <p className="text-gray-600 mb-2">{debt.reason}</p>
                  {debt.dueDate && (
                    <p className="text-sm text-gray-500 mb-2">
                      Due: {new Date(debt.dueDate).toLocaleDateString()}
                    </p>
                  )}
                  <p className="text-sm text-gray-500">
                    Created: {new Date(debt.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-red-600 mb-2">
                    {formatCurrency(debt.amount)}
                  </p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    debt.status === 'active' ? 'bg-red-100 text-red-800' :
                    debt.status === 'paid' ? 'bg-green-100 text-green-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {debt.status.toUpperCase()}
                  </span>
                </div>
              </div>
              
              {debt.payments && debt.payments.length > 0 && (
                <div className="mt-4 border-t pt-4">
                  <h4 className="font-medium text-gray-900 mb-2">Payment History</h4>
                  <div className="space-y-2">
                    {debt.payments.map((payment) => (
                      <div key={payment.id} className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          {new Date(payment.date).toLocaleDateString()} - {payment.method}
                        </span>
                        <span className="font-medium text-green-600">
                          {formatCurrency(payment.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="mt-4 flex justify-end space-x-2">
                <button className="text-sm text-indigo-600 hover:text-indigo-500">
                  Record Payment
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-500">
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}