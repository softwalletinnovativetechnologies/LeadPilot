import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  CheckCircle2, Clock, AlertCircle, Plus, Calendar as CalendarIcon, 
  List, Phone, Mail, Users, FileText, Bell, Check, Trash2, 
  Edit3, CalendarDays, ChevronRight, X, UserCheck
} from 'lucide-react';
import api from '../services/api';
import { PageHeader } from '../components/CommonComponents';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';

export function TaskDashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [viewMode, setViewMode] = useState('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [leads, setLeads] = useState([]);
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    taskType: 'Follow-up',
    relatedLead: '',
    assignedTo: '',
    priority: 'medium',
    dueDate: '',
    reminderDate: ''
  });

  const [meetingData, setMeetingData] = useState({
    title: '',
    description: '',
    relatedLead: '',
    assignedTo: '',
    dueDate: '',
    location: 'Zoom / Google Meet',
    meetingUrl: '',
    durationMinutes: 30
  });

  const [noteData, setNoteData] = useState({
    content: '',
    noteType: 'call_note'
  });

  const currentUser = useSelector((state) => {
    const user = state.auth.user;
    if (user && !user._id && user.id) {
      return { ...user, _id: user.id };
    }
    return user;
  });
  const organization = useSelector((state) => state.auth.organization);

  useEffect(() => {
    fetchTasks();
    fetchTeamAndLeads();
    fetchNotifications();

    const socket = io(SOCKET_URL, { withCredentials: true });
    if (organization?._id || currentUser?.organizationId) {
      socket.emit('join_organization', organization?._id || currentUser?.organizationId);
    }

    socket.on('task_created', (newTask) => {
      setTasks(prev => [newTask, ...prev]);
    });

    socket.on('task_updated', (updatedTask) => {
      setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
    });

    socket.on('task_deleted', ({ taskId }) => {
      setTasks(prev => prev.filter(t => t._id !== taskId));
    });

    socket.on('notification_new', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(prev => prev + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, [activeTab]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/tasks?view=${activeTab}`);
      setTasks(res.data.data || []);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamAndLeads = async () => {
    try {
      const [teamRes, leadRes] = await Promise.all([
        api.get('/organizations/team'),
        api.get('/leads')
      ]);
      setTeamMembers(teamRes.data.data || teamRes.data || []);
      setLeads(leadRes.data.data || leadRes.data || []);
    } catch (err) {
      console.error('Error fetching team or leads:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/tasks/notifications');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        ...formData,
        assignedTo: formData.assignedTo || currentUser?._id
      });
      setIsModalOpen(false);
      setFormData({
        title: '',
        description: '',
        taskType: 'Follow-up',
        relatedLead: '',
        assignedTo: '',
        priority: 'medium',
        dueDate: '',
        reminderDate: ''
      });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating task');
    }
  };

  const handleScheduleMeeting = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        title: meetingData.title,
        description: meetingData.description,
        taskType: 'Meeting',
        relatedLead: meetingData.relatedLead,
        assignedTo: meetingData.assignedTo || currentUser?._id,
        dueDate: meetingData.dueDate,
        priority: 'high',
        meetingDetails: {
          location: meetingData.location,
          meetingUrl: meetingData.meetingUrl,
          durationMinutes: Number(meetingData.durationMinutes)
        }
      });
      setIsMeetingModalOpen(false);
      setMeetingData({
        title: '',
        description: '',
        relatedLead: '',
        assignedTo: '',
        dueDate: '',
        location: 'Zoom / Google Meet',
        meetingUrl: '',
        durationMinutes: 30
      });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Error scheduling meeting');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      await api.post(`/tasks/${selectedTask._id}/notes`, noteData);
      setIsNoteModalOpen(false);
      setNoteData({ content: '', noteType: 'call_note' });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding note');
    }
  };

  const markComplete = async (id) => {
    try {
      await api.patch(`/tasks/${id}/complete`);
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTask = async (id) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(t => t._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.patch('/tasks/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const getTaskIcon = (type) => {
    switch (type) {
      case 'Call': return <Phone size={16} className="text-blue-600" />;
      case 'Email': return <Mail size={16} className="text-amber-600" />;
      case 'Meeting': return <Users size={16} className="text-purple-600" />;
      case 'Follow-up': return <Clock size={16} className="text-indigo-600" />;
      default: return <FileText size={16} className="text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <PageHeader 
          title="Task & Follow-up Management" 
          description="Schedule meetings, track follow-ups, and log call/meeting notes connected to leads." 
        />
        
        <div className="flex items-center space-x-3">
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-700 shadow-sm transition-colors"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 text-sm">Notifications Center</h4>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllNotificationsRead}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-sm">No notifications yet</div>
                  ) : (
                    notifications.map((n, i) => (
                      <div key={n._id || i} className={`p-4 text-xs ${n.isRead ? 'bg-white' : 'bg-indigo-50/50'}`}>
                        <p className="font-bold text-slate-800 mb-1">{n.title}</p>
                        <p className="text-slate-600">{n.message}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={() => setIsMeetingModalOpen(true)}
            className="flex items-center space-x-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <CalendarDays size={18} className="text-indigo-600" />
            <span>Schedule Meeting</span>
          </button>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus size={18} />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'upcoming', label: 'Upcoming Tasks', icon: Clock },
            { id: 'overdue', label: 'Overdue', icon: AlertCircle },
            { id: 'completed', label: 'Completed', icon: CheckCircle2 },
            { id: 'all', label: 'All Tasks', icon: List }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'bg-indigo-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
          <button 
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors ${
              viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List size={14} />
            <span>List View</span>
          </button>
          <button 
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors ${
              viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarIcon size={14} />
            <span>Calendar View</span>
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <CalendarIcon className="text-indigo-600" size={20} />
            <span>Calendar-Based Task Schedule</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
              <div key={i} className="bg-slate-50 rounded-xl p-4 border border-slate-200 min-h-[350px]">
                <div className="font-bold text-slate-800 text-sm mb-3 pb-2 border-b border-slate-200 flex items-center justify-between">
                  <span>{day}</span>
                  <span className="text-xs text-slate-500 font-normal">Day {i + 1}</span>
                </div>
                <div className="space-y-2">
                  {tasks
                    .filter(t => new Date(t.dueDate).getDay() === (i + 1) % 7)
                    .map(t => (
                      <div key={t._id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm text-xs">
                        <div className="font-bold text-slate-800 mb-1">{t.title}</div>
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded font-semibold text-[10px]">
                          {t.taskType}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="p-16 text-center">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-base font-bold text-slate-800">No tasks found</h3>
              <p className="text-sm text-slate-500 mt-1">You're all caught up with your follow-ups and action items.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map(task => {
                const isOverdue = new Date(task.dueDate) < new Date() && task.status === 'pending';
                return (
                  <div key={task._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-start space-x-4">
                      <div className="p-3 bg-slate-100 rounded-2xl flex-shrink-0 mt-1">
                        {getTaskIcon(task.taskType)}
                      </div>
                      <div>
                        <div className="flex items-center space-x-3 mb-1">
                          <h4 className="font-bold text-slate-900 text-base">{task.title}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            task.taskType === 'Meeting' ? 'bg-purple-100 text-purple-700' :
                            task.taskType === 'Call' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {task.taskType}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                            task.priority === 'urgent' ? 'bg-rose-100 text-rose-700' :
                            task.priority === 'high' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {task.priority}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-2">{task.description || 'No description provided.'}</p>
                        
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                          <span className={`flex items-center space-x-1 font-semibold ${isOverdue ? 'text-rose-600' : 'text-slate-700'}`}>
                            <Clock size={14} />
                            <span>Due: {new Date(task.dueDate).toLocaleString()}</span>
                          </span>
                          {task.assignedTo && (
                            <span className="flex items-center space-x-1">
                              <UserCheck size={14} />
                              <span>Assigned: {task.assignedTo.name}</span>
                            </span>
                          )}
                          {task.relatedLead && (
                            <span className="flex items-center space-x-1 text-indigo-600 font-medium">
                              <span>Lead: {task.relatedLead.name} ({task.relatedLead.companyName || 'N/A'})</span>
                            </span>
                          )}
                        </div>

                        {task.notes && task.notes.length > 0 && (
                          <div className="mt-3 space-y-1.5 pl-3 border-l-2 border-indigo-200">
                            {task.notes.map((n, i) => (
                              <div key={i} className="text-xs text-slate-600">
                                <span className="font-semibold text-indigo-600 uppercase text-[10px] mr-2">[{n.noteType}]</span>
                                <span>{n.content}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end md:self-center">
                      <button 
                        onClick={() => { setSelectedTask(task); setIsNoteModalOpen(true); }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1"
                      >
                        <FileText size={14} />
                        <span>Add Note</span>
                      </button>

                      {task.status !== 'completed' && (
                        <button 
                          onClick={() => markComplete(task._id)}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1"
                        >
                          <Check size={14} />
                          <span>Complete</span>
                        </button>
                      )}

                      <button 
                        onClick={() => deleteTask(task._id)}
                        className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Create New Task</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Task Title</label>
                <input 
                  type="text" 
                  required
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="e.g. Call lead for contract finalization"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Task Type</label>
                  <select 
                    value={formData.taskType} 
                    onChange={e => setFormData({...formData, taskType: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="Call">Call</option>
                    <option value="Email">Email</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="General task">General task</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Priority</label>
                  <select 
                    value={formData.priority} 
                    onChange={e => setFormData({...formData, priority: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Assigned Team Member</label>
                  <select 
                    value={formData.assignedTo} 
                    onChange={e => setFormData({...formData, assignedTo: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">Assign to myself</option>
                    {teamMembers.map(m => (
                      <option key={m._id || m.id} value={m._id || m.id}>{m.name} ({m.role})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Related Lead</label>
                  <select 
                    value={formData.relatedLead} 
                    onChange={e => setFormData({...formData, relatedLead: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">Select lead (optional)</option>
                    {leads.map(l => (
                      <option key={l._id} value={l._id}>{l.name} {l.companyName ? `(${l.companyName})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Due Date & Time</label>
                  <input 
                    type="datetime-local" 
                    required
                    value={formData.dueDate} 
                    onChange={e => setFormData({...formData, dueDate: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reminder Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={formData.reminderDate} 
                    onChange={e => setFormData({...formData, reminderDate: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description</label>
                <textarea 
                  rows={3}
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="Task instructions..."
                ></textarea>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isMeetingModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Schedule Client Meeting</h3>
              <button onClick={() => setIsMeetingModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleScheduleMeeting} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Meeting Title</label>
                <input 
                  type="text" 
                  required
                  value={meetingData.title} 
                  onChange={e => setMeetingData({...meetingData, title: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="e.g. Product Demo & Q&A with Acme Corp"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Related Lead</label>
                  <select 
                    required
                    value={meetingData.relatedLead} 
                    onChange={e => setMeetingData({...meetingData, relatedLead: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">Select lead account</option>
                    {leads.map(l => (
                      <option key={l._id} value={l._id}>{l.name} {l.companyName ? `(${l.companyName})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Host / Assignee</label>
                  <select 
                    value={meetingData.assignedTo} 
                    onChange={e => setMeetingData({...meetingData, assignedTo: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">Host myself</option>
                    {teamMembers.map(m => (
                      <option key={m._id || m.id} value={m._id || m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Meeting Date & Time</label>
                  <input 
                    type="datetime-local" 
                    required
                    value={meetingData.dueDate} 
                    onChange={e => setMeetingData({...meetingData, dueDate: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Duration (Minutes)</label>
                  <select 
                    value={meetingData.durationMinutes} 
                    onChange={e => setMeetingData({...meetingData, durationMinutes: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="15">15 mins</option>
                    <option value="30">30 mins</option>
                    <option value="45">45 mins</option>
                    <option value="60">60 mins</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Location / Platform</label>
                  <input 
                    type="text" 
                    value={meetingData.location} 
                    onChange={e => setMeetingData({...meetingData, location: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Meeting URL</label>
                  <input 
                    type="url" 
                    value={meetingData.meetingUrl} 
                    onChange={e => setMeetingData({...meetingData, meetingUrl: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                    placeholder="https://zoom.us/j/..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Agenda & Notes</label>
                <textarea 
                  rows={3}
                  value={meetingData.description} 
                  onChange={e => setMeetingData({...meetingData, description: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="Meeting agenda items..."
                ></textarea>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsMeetingModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                >
                  Schedule Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNoteModalOpen && selectedTask && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Add Interaction Note</h3>
              <button onClick={() => setIsNoteModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Task: <span className="font-semibold text-slate-800">{selectedTask.title}</span></p>
            <form onSubmit={handleAddNote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Note Type</label>
                <select 
                  value={noteData.noteType} 
                  onChange={e => setNoteData({...noteData, noteType: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="call_note">Call Note</option>
                  <option value="meeting_note">Meeting Note</option>
                  <option value="general">General Note</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Note Content</label>
                <textarea 
                  rows={4}
                  required
                  value={noteData.content} 
                  onChange={e => setNoteData({...noteData, content: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="Record discussion details, customer feedback, next steps..."
                ></textarea>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                >
                  Save Note & Sync Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
