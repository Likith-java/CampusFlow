import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Package, 
  BookOpen, 
  BarChart2, 
  LogOut, 
  Menu, 
  X, 
  GraduationCap,
  ShieldCheck,
  Sun,
  Moon,
  Bell
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from './ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (location.pathname === '/login') return null;
  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Bookings', path: '/book-resource', icon: <Calendar size={18} /> },
    { name: 'Equipment', path: '/equipment-lending', icon: <Package size={18} /> },
    { name: 'My Activity', path: '/my-requests', icon: <BookOpen size={18} /> },
    ...(isAdmin() ? [
      { name: 'Admin', path: '/admin', icon: <ShieldCheck size={18} /> },
      { name: 'Analytics', path: '/analytics', icon: <BarChart2 size={18} /> },
    ] : []),
  ];

  const handleLogout = () => {
    logout();
    toast.success('Signed out safely');
    navigate('/login');
  };

  return (
    <nav className="sticky top-4 z-50 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="glass-nav rounded-2xl border border-white/10 px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 transition-transform group-hover:scale-110">
              <GraduationCap size={22} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white hidden sm:block">
              Campus<span className="text-cyan-400">Flow</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={`relative flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors duration-200 rounded-xl
                  ${isActive(item.path) 
                    ? 'text-cyan-400 bg-cyan-500/10 border border-cyan-500/20' 
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5'}`}
              >
                {item.icon}
                {item.name}
                {isActive(item.path) && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute -bottom-[1px] left-4 right-4 h-px bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                  />
                )}
              </Link>
            ))}
          </div>

          {/* Theme Toggle */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              to="/notifications"
              className="p-2 rounded-xl text-gray-400 dark:text-slate-500 hover:text-amber-400 hover:bg-amber-400/10 transition-colors"
              title="Notification Settings"
            >
              <Bell size={18} />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-xl text-slate-400 hover:text-amber-400 hover:bg-amber-400/10 transition-colors"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
          </div>

          {/* User Profile & Logout */}
          <div className="hidden md:flex items-center gap-4 pl-4 border-l border-white/10">
            <div className="flex flex-col items-end">
              <p className="text-sm font-semibold text-gray-900 dark:text-white leading-none">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-slate-500 mt-1">{user.role}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="rounded-xl text-gray-500 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10"
            >
              <LogOut size={18} />
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/5"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="lg:hidden absolute top-20 left-4 right-4 z-50 glass-card border border-white/10 p-4 shadow-2xl"
          >
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all
                    ${isActive(item.path) ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5'}`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-3 px-4 mb-4">
                   <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                     {user.name.charAt(0)}
                   </div>
                   <div>
                     <p className="text-sm font-bold text-gray-900 dark:text-white">{user.name}</p>
                     <p className="text-xs text-gray-400 dark:text-slate-500">{user.role}</p>
                   </div>
                </div>
                <Button 
                  variant="destructive" 
                  className="w-full rounded-xl gap-2"
                  onClick={handleLogout}
                >
                  <LogOut size={18} /> Sign Out
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
