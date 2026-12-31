import { Link, useLocation } from 'react-router-dom';
import { Compass, BookOpen, Calendar, User, MessageCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';

export default function MobileNav() {
  const location = useLocation();
  const path = location.pathname;
  const { user, profile } = useAuth();

  const accountDestination = !user 
    ? '/login' 
    : (profile?.role === 'admin' || profile?.role === 'staff')
      ? '/admin'
      : profile?.role === 'supplier'
        ? '/supplier'
        : profile?.role === 'agent'
          ? '/agent'
          : profile?.role === 'superadmin'
            ? '/superadmin'
            : '/customer/dashboard';

  const navItems = [
    { label: 'Explore', path: '/', icon: Compass },
    { label: 'Inspire', path: '/blog', icon: BookOpen },
    { label: 'Plan', path: '/planner', icon: Calendar },
    { label: 'Chat', icon: MessageCircle, isAction: true },
    { label: 'Account', path: accountDestination, icon: User },
  ];

  const handleAction = (item: any) => {
    if (item.label === 'Chat') {
      window.dispatchEvent(new CustomEvent('chat:toggle'));
    }
  };

  return (
    <nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 z-[60] bg-white/95 backdrop-blur-md border-t border-slate-200/90 flex items-center justify-around h-[68px] px-2 pb-safe md:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = !item.isAction && (path === item.path || (item.path !== '/' && path.startsWith(item.path!)));
        
        if (item.isAction) {
          return (
            <button
              key={item.label}
              onClick={() => handleAction(item)}
              className="flex flex-col items-center gap-0.5 min-w-[60px] py-1 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <div className="p-1.5 rounded-lg transition-colors bg-transparent">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        }

        // Redirect to login if guest and clicking protected route
        const targetPath = (!user && item.path !== '/' && item.path !== '/blog') ? '/login' : item.path!;
        
        return (
          <Link
            key={item.label}
            to={targetPath}
            className={cn(
              "flex flex-col items-center gap-0.5 min-w-[60px] py-1 transition-colors",
              isActive ? "text-primary" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-lg transition-colors",
              isActive ? "bg-primary/10" : "bg-transparent"
            )}>
              <Icon className={cn("h-5 w-5", isActive && "stroke-[2.25]")} />
            </div>
            <span className={cn("text-[11px] tracking-tight", isActive ? "font-semibold" : "font-medium")}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

