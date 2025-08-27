import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCRM } from '../../contexts/CRMContext';

export function SettingsTab() {
  const { user, updateProfile } = useAuth();
  const { exportData, importData } = useCRM();
  const [activeSection, setActiveSection] = useState<'profile' | 'data' | 'subscription'>('profile');
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    shopName: user?.shopName || '',
    email: user?.email || '',
    phone: user?.profile.phone || '',
    address: user?.profile.address || '',
    currency: user?.settings.currency || 'USD',
  });
  const [updating, setUpdating] = useState(false);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await updateProfile({
        name: profileData.name,
        shopName: profileData.shopName,
        profile: {
          ...user?.profile,
          phone: profileData.phone,
          address: profileData.address,
        },
        settings: {
          ...user?.settings,
          currency: profileData.currency,
        },
      });
      alert('Profile updated successfully!');
    } catch (error) {
      alert('Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jewelry-crm-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert('Export failed');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      await importData(text);
      alert('Data imported successfully!');
    } catch (error) {
      alert('Import failed. Please check your file format.');
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Settings</h2>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 mb-6">
        {[
          { id: 'profile', name: 'Profile', icon: '👤' },
          { id: 'data', name: 'Data Management', icon: '💾' },
          { id: 'subscription', name: 'Subscription', icon: '💳' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id as any)}
            className={`flex items-center px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeSection === tab.id
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.name}
          </button>
        ))}
      </div>

      {/* Profile Section */}
      {activeSection === 'profile' && (
        <div className="max-w-2xl">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h3>
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Shop Name</label>
                <input
                  type="text"
                  value={profileData.shopName}
                  onChange={(e) => setProfileData({ ...profileData, shopName: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={profileData.email}
                disabled
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <textarea
                value={profileData.address}
                onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                rows={3}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Currency</label>
              <select
                value={profileData.currency}
                onChange={(e) => setProfileData({ ...profileData, currency: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
                <option value="INR">INR - Indian Rupee</option>
                <option value="CAD">CAD - Canadian Dollar</option>
                <option value="AUD">AUD - Australian Dollar</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={updating}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            >
              {updating ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>
      )}

      {/* Data Management Section */}
      {activeSection === 'data' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Management</h3>
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Export Data</h4>
              <p className="text-blue-700 text-sm mb-3">
                Download all your CRM data as a JSON file for backup or migration.
              </p>
              <button
                onClick={handleExport}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Export All Data
              </button>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-medium text-yellow-900 mb-2">Import Data</h4>
              <p className="text-yellow-700 text-sm mb-3">
                Import previously exported CRM data. This will merge with existing data.
              </p>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-yellow-600 file:text-white hover:file:bg-yellow-700"
              />
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-900 mb-2">Data Security</h4>
              <p className="text-red-700 text-sm mb-3">
                All your business data is stored locally in your browser and never sent to our servers.
                Your data remains completely private and secure.
              </p>
              <ul className="text-sm text-red-600 space-y-1">
                <li>• Customer information stays on your device</li>
                <li>• Product data is stored locally</li>
                <li>• Transaction history never leaves your browser</li>
                <li>• Regular backups are recommended</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Section */}
      {activeSection === 'subscription' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscription Plan</h3>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="font-semibold text-gray-900">
                  Current Plan: {user?.subscription.plan.toUpperCase()}
                </h4>
                <p className="text-gray-600">Status: {user?.subscription.status}</p>
                {user?.subscription.currentPeriodEnd && (
                  <p className="text-sm text-gray-500">
                    {user.subscription.plan !== 'free' && 
                      `Renews: ${new Date(user.subscription.currentPeriodEnd).toLocaleDateString()}`
                    }
                  </p>
                )}
              </div>
              {user?.subscription.plan === 'free' && (
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium">
                  Upgrade Plan
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Free Plan</h5>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Up to 100 customers</li>
                  <li>• 50 products</li>
                  <li>• 500 transactions</li>
                  <li>• Local data storage</li>
                </ul>
              </div>
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Basic Plan - $29/mo</h5>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Up to 1,000 customers</li>
                  <li>• 500 products</li>
                  <li>• 5,000 transactions</li>
                  <li>• Advanced reporting</li>
                  <li>• Priority support</li>
                </ul>
              </div>
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Pro Plan - $79/mo</h5>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Unlimited customers</li>
                  <li>• Unlimited products</li>
                  <li>• Unlimited transactions</li>
                  <li>• Custom reports</li>
                  <li>• Phone support</li>
                  <li>• API access</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}