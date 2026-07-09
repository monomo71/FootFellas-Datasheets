import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Box, FileText, Home, Images, LayoutTemplate, LogOut, Mail, Settings2, Tags, Users } from 'lucide-react';
import { cn } from '../lib/cn';
import { useAuth } from '../auth/AuthContext';
import { Button } from './ui/Button';

const navItems = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/products', label: 'Products', icon: Box },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/gallery', label: 'PDF Gallery', icon: Images },
  { to: '/mail', label: 'Mail', icon: Mail },
  { to: '/mail-templates', label: 'Mail Templates', icon: LayoutTemplate },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings2 },
];

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { auth, logout } = useAuth();

  return (
    <div className="min-h-screen text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="hidden w-72 shrink-0 border-r border-[hsl(var(--border))] bg-white/80 backdrop-blur md:flex md:flex-col">
          <div className="border-b border-[hsl(var(--border))] px-6 py-5">
            <div className="text-xs uppercase tracking-[0.32em] text-slate-500">FootFellas</div>
            <div className="mt-1 text-lg font-semibold">Technical Data Sheets</div>
          </div>
          <nav className="flex-1 px-3 py-4">
            <div className="space-y-1">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-4 py-3 text-sm font-medium transition-colors',
                      active ? 'bg-[hsl(var(--primary))] text-white shadow-soft' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </nav>
          <div className="border-t border-[hsl(var(--border))] px-6 py-4 text-xs text-slate-500">
            MVP voor beheer, PDF generatie, gallery en mail.
          </div>
        </aside>

        <div className="flex min-h-screen flex-1 flex-col">
          <header className="border-b border-[hsl(var(--border))] bg-white/70 px-5 py-4 backdrop-blur md:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="text-sm text-slate-500">Admin</div>
                <div className="text-xl font-semibold">FootFellas TDS Manager</div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <NavLink to="/public-gallery" className="hidden md:block">
                  <Button variant="secondary">
                    <FileText className="h-4 w-4" />
                    Publieke gallery
                  </Button>
                </NavLink>
                <div className="hidden text-right text-sm md:block">
                  <div className="font-medium text-slate-700">{auth?.user.name}</div>
                  <div className="text-xs text-slate-500">{auth?.user.role}</div>
                </div>
                <div className="rounded-md border border-[hsl(var(--border))] bg-white px-4 py-2 text-sm text-slate-600">
                  {location.pathname === '/' ? 'Dashboard' : location.pathname.slice(1)}
                </div>
                <Button variant="secondary" onClick={logout} aria-label="Uitloggen">
                  <LogOut className="h-4 w-4" />
                  Uitloggen
                </Button>
              </div>
            </div>
            <nav className="mt-4 flex gap-2 overflow-x-auto md:hidden">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium',
                      active ? 'bg-[hsl(var(--primary))] text-white' : 'border border-[hsl(var(--border))] bg-white text-slate-600',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </header>

          <main className="flex-1 px-5 py-6 md:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
