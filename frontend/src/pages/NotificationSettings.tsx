import React, { useState, useEffect } from 'react';
import { Bell, Mail, Clock, Save, Loader2 } from 'lucide-react';
import { notificationApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const NotificationSettings: React.FC = () => {
  const [prefs, setPrefs] = useState({ email_notifications: true, push_notifications: false, reminder_hours_before: 24 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    notificationApi.getPreferences()
      .then(res => setPrefs(res.data))
      .catch(() => toast.error('Failed to load preferences'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await notificationApi.updatePreferences(prefs);
      toast.success('Preferences saved!');
    } catch {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 page-enter max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Notification Settings</h1>
        <p className="text-gray-500 dark:text-slate-400">Manage how and when CampusFlow contacts you.</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="glass-card p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                  <Mail size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Email Notifications</h3>
                  <p className="text-sm text-gray-400 dark:text-slate-500">Receive emails for approvals, rejections, and reminders.</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.email_notifications}
                  onChange={e => setPrefs({ ...prefs, email_notifications: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <Bell size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Push Notifications</h3>
                  <p className="text-sm text-gray-400 dark:text-slate-500">Browser push alerts (coming soon).</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.push_notifications}
                  onChange={e => setPrefs({ ...prefs, push_notifications: e.target.checked })}
                  disabled
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white/50 after:rounded-full after:h-5 after:w-5 after:transition-all cursor-not-allowed opacity-50" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                  <Clock size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Reminder Timing</h3>
                  <p className="text-sm text-gray-400 dark:text-slate-500">How many hours before due to send a reminder.</p>
                </div>
              </div>
              <select
                value={prefs.reminder_hours_before}
                onChange={e => setPrefs({ ...prefs, reminder_hours_before: parseInt(e.target.value) })}
                className="glass-input h-10 w-40 text-sm"
              >
                <option value={12}>12h</option>
                <option value={24}>24h</option>
                <option value={48}>48h</option>
                <option value={72}>72h</option>
              </select>
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold gap-2 shadow-lg shadow-cyan-500/20"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {saving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </motion.div>
      )}
    </div>
  );
};

export default NotificationSettings;
