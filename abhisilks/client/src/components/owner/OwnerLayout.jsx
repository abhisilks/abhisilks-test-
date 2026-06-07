// OwnerLayout.jsx — Owner panel shell. Dark theme by default.
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Brain, CheckSquare, MessageSquare, Film, Package,
  DollarSign, Shield, BarChart2, Sprout, Settings,
  Menu, X, LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { VoiceMic } from '../VoiceMic';
import { VoiceGreeting } from '../VoiceGreeting';

const NAV = [
  { to: '/owner/brain',       icon: Brain,         label: 'Brain'       },
  { to: '/owner/approvals',   icon: CheckSquare,   label: 'Approvals'   },
  { to: '/owner/conversations',icon: MessageSquare, label: 'Conversations'},
  { to: '/owner/creative',    icon: Film,          label: 'Creative'    },
  { to: '/owner/operations',  icon: Package,       label: 'Operations'  },
  { to: '/owner/finance',     icon: DollarSign,    label: 'Finance'     },
  { to: '/owner/security',    icon: Shield,        label: 'Security'    },
  { to: '/owner/analytics',   icon: BarChart2,     label: 'Analytics'   },
  { to: '/owner/growth',      icon: Sprout,        label: 'Growth'      },
  { to: '/owner/system',      icon: Settings,      label: 'System'      },
];

export default function OwnerLayout({ children }) {
  const [open, setOpen]   = useState(false);
  const { logout }        = useAuth();
  const navigate          = useNavigate();
  const content           = children || <Outlet />;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-56 bg-gray-900 border-r border-gray-800 flex flex-col transition-transform duration-200
        ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static`}>

        {/* Logo */}
        <div className="p-4 border-b border-gray-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black"
            style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}>A</div>
          <div>
            <div className="text-sm font-bold text-white">AbhiSilks</div>
            <div className="text-[10px] text-brand-red font-medium tracking-wider uppercase">Owner Panel</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gray-800 text-white border-r-2 border-brand-red'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-800">
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-gray-900/80 backdrop-blur border-b border-gray-800 px-4 h-14 flex items-center gap-3">
          <button className="lg:hidden p-1" onClick={() => setOpen(o => !o)}>
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="text-sm text-gray-400 ml-auto">
            {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
          </span>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          {content}
        </main>
      </div>

      {/* Voice interface (owner panel) */}
      <VoiceGreeting panel="owner" />
      <VoiceMic />
    </div>
  );
}
