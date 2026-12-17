import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { PageHeader } from '../components/CommonComponents';
import { Users, UserPlus, Shield, Trash2, Mail, CheckCircle2, AlertCircle } from 'lucide-react';

export function TeamManagementPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('SALES_REP');
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/organizations/members');
      if (res.data.success) {
        setMembers(res.data.members);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviteMsg('');
    setErrorMsg('');
    setInviteToken('');
    try {
      const res = await api.post('/organizations/invite', { email, role });
      if (res.data.success) {
        setInviteMsg(`Invitation sent successfully to ${email}`);
        if (res.data.invitationToken) {
          setInviteToken(res.data.invitationToken);
        }
        setEmail('');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send invitation');
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    try {
      const res = await api.put(`/organizations/members/${memberId}/role`, { role: newRole });
      if (res.data.success) {
        fetchMembers();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleRemove = async (memberId) => {
    if (!window.confirm('Are you sure you want to remove this member from the organization?')) return;
    try {
      const res = await api.delete(`/organizations/members/${memberId}`);
      if (res.data.success) {
        fetchMembers();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    }
  };

  return (
    <div>
      <PageHeader 
        title="Team & Organization Management" 
        description="Manage members, role-based permissions (RBAC), and team invitations." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm lg:col-span-1">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <UserPlus size={20} className="text-indigo-600" />
            <span>Invite Team Member</span>
          </h3>

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center space-x-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {inviteMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg space-y-2">
              <div className="flex items-center space-x-2 font-semibold">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>{inviteMsg}</span>
              </div>
              {inviteToken && (
                <div>
                  <p className="text-slate-600">Dev Invitation Token:</p>
                  <code className="bg-white p-1 border rounded block break-all font-mono text-indigo-600 text-[10px]">{inviteToken}</code>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Email Address</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Role Permissions</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                <option value="ORG_ADMIN">ORG_ADMIN (Full Org Admin)</option>
                <option value="SALES_MANAGER">SALES_MANAGER</option>
                <option value="SALES_REP">SALES_REP</option>
                <option value="VIEWER">VIEWER (Read-only)</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm shadow-sm transition-colors">
              Send Invitation
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <Users size={20} className="text-indigo-600" />
            <span>Organization Members ({members.length})</span>
          </h3>

          {loading ? (
            <p className="text-sm text-slate-500">Loading members...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="py-3 px-4">Name & Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((member) => (
                    <tr key={member._id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{member.name}</div>
                        <div className="text-xs text-slate-500">{member.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select 
                          value={member.role} 
                          onChange={(e) => handleRoleChange(member._id, e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="ORG_ADMIN">ORG_ADMIN</option>
                          <option value="SALES_MANAGER">SALES_MANAGER</option>
                          <option value="SALES_REP">SALES_REP</option>
                          <option value="VIEWER">VIEWER</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${member.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {member.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button onClick={() => handleRemove(member._id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors" title="Remove Member">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
