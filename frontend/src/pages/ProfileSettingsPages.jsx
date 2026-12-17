import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { PageHeader } from '../components/CommonComponents';
import { updateUserProfile, updateOrgSettings } from '../redux/store';
import { User, Lock, Building2, Save, CheckCircle2, AlertCircle } from 'lucide-react';

export function UserProfilePage() {
  const user = useSelector((state) => state.auth.user);
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [profileMsg, setProfileMsg] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const dispatch = useDispatch();

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setErrorMsg('');
    try {
      const res = await api.put('/auth/profile', { name, avatar });
      if (res.data.success) {
        dispatch(updateUserProfile({ name: res.data.user.name, avatar: res.data.user.avatar }));
        setProfileMsg('Profile updated successfully.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMsg('');
    setErrorMsg('');
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      if (res.data.success) {
        setPassMsg('Password changed successfully.');
        setCurrentPassword('');
        setNewPassword('');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to change password.');
    }
  };

  return (
    <div>
      <PageHeader title="User Profile & Security" description="Manage your personal profile information and authentication credentials." />

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl flex items-center space-x-2">
          <AlertCircle size={18} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <User size={20} className="text-indigo-600" />
            <span>Profile Information</span>
          </h3>

          {profileMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center space-x-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Full Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Email Address (Read-only)</label>
              <input type="email" disabled value={user?.email || ''} className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Role</label>
              <input type="text" disabled value={user?.role || ''} className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed uppercase font-semibold" />
            </div>
            <button type="submit" className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm shadow-sm transition-colors flex items-center space-x-2">
              <Save size={16} />
              <span>Save Changes</span>
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <Lock size={20} className="text-indigo-600" />
            <span>Change Password</span>
          </h3>

          {passMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center space-x-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{passMsg}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Current Password</label>
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">New Password (Min 6 chars)</label>
              <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <button type="submit" className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm shadow-sm transition-colors flex items-center space-x-2">
              <Lock size={16} />
              <span>Update Password</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const org = useSelector((state) => state.auth.organization);
  const [orgName, setOrgName] = useState(org?.name || '');
  const [timezone, setTimezone] = useState(org?.settings?.timezone || 'UTC');
  const [currency, setCurrency] = useState(org?.settings?.currency || 'USD');
  const [leadAssignmentMode, setLeadAssignmentMode] = useState(org?.settings?.leadAssignmentMode || 'round_robin');
  
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const dispatch = useDispatch();

  const handleUpdateOrg = async (e) => {
    e.preventDefault();
    setMsg('');
    setErrorMsg('');
    try {
      const res = await api.put('/organizations/settings', {
        name: orgName,
        settings: { timezone, currency, leadAssignmentMode }
      });
      if (res.data.success) {
        dispatch(updateOrgSettings(res.data.organization));
        setMsg('Organization settings updated successfully.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update organization settings.');
    }
  };

  return (
    <div>
      <PageHeader title="Organization Settings" description="Configure multi-tenant workspace preferences, currency, timezone, and routing." />

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl flex items-center space-x-2">
          <AlertCircle size={18} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {msg && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl flex items-center space-x-2">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm max-w-2xl">
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
          <Building2 size={20} className="text-indigo-600" />
          <span>Workspace Configuration</span>
        </h3>

        <form onSubmit={handleUpdateOrg} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Organization Name</label>
            <input type="text" required value={orgName} onChange={(e) => setOrgName(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Timezone</label>
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Lead Assignment Mode</label>
            <select value={leadAssignmentMode} onChange={(e) => setLeadAssignmentMode(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
              <option value="round_robin">Round Robin (Automatic)</option>
              <option value="ai_match">AI Matching (Smart Assignment)</option>
              <option value="manual">Manual Assignment</option>
            </select>
          </div>
          <button type="submit" className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm shadow-sm transition-colors flex items-center space-x-2">
            <Save size={16} />
            <span>Save Organization Settings</span>
          </button>
        </form>
      </div>
    </div>
  );
}
