import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { BackgroundPaths } from '../components/ui/background-paths';
import { Button } from '../components/ui/button';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const Login: React.FC = () => {
  const [email, setEmail] = useState('admin@campus.edu');
  const [password, setPassword] = useState('admin123');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      login(res.data.user, res.data.token);
      toast.success(`Welcome back, ${res.data.user.name}!`);
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const setDemo = (role: string) => {
    const demos: any = {
      Admin: { e: 'admin@campus.edu', p: 'admin123' },
      Faculty: { e: 'smith@campus.edu', p: 'faculty123' },
      Coord: { e: 'john@campus.edu', p: 'coord123' },
    };
    setEmail(demos[role].e);
    setPassword(demos[role].p);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4">
      {/* Premium Background with Hero Text Managed by BackgroundPaths */}
      <BackgroundPaths title="CampusFlow">
        {/* We inject the login card as children to the BackgroundPaths hero area */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="mx-auto mt-12 w-full max-w-md"
        >
          <div className="glass-card p-8 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />
            
            <div className="mb-8 text-center">
               <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Portal Access</h2>
               <p className="text-gray-500 dark:text-slate-400 text-sm mt-2">Enter your credentials to manage resources</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400" size={18} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="glass-input pl-11 h-12"
                    placeholder="name@campus.edu"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Secure Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="glass-input pl-11 pr-11 h-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all active:scale-95"
              >
                {loading ? (
                  <Loader2 className="animate-spin mr-2" />
                ) : (
                  <>Sign In <ArrowRight className="ml-2" size={18} /></>
                )}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/5">
              <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-gray-400 dark:text-slate-600 text-center mb-4">Quick Access Demos</p>
              <div className="grid grid-cols-3 gap-2">
                {['Admin', 'Faculty', 'Coord'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setDemo(role)}
                    className="text-[10px] py-2 font-bold uppercase tracking-widest rounded-lg border border-gray-200 dark:border-white/5 text-gray-400 dark:text-slate-500 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all"
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </BackgroundPaths>
    </div>
  );
};

export default Login;
