'use client';
import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Home, Calendar, User, Bell, Wrench } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';
import NotificationPanel from './NotificationPanel';

const MobileBottomNav: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { unreadCount } = useNotifications();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
  }, [pathname]);

  const handleNotificationClick = () => {
    if (isLoggedIn) {
      setShowNotifications(!showNotifications);
    }
  };

  const navItems = [
    { icon: Home, label: isLoggedIn ? 'Dashboard' : 'Home', path: isLoggedIn ? '/dashboard' : '/', key: 'home' },
    { icon: Calendar, label: 'Book', path: '/book', key: 'book' },
    { icon: Bell, label: 'Alerts', key: 'notifications', badge: unreadCount, onClick: handleNotificationClick, hideWhenLoggedOut: true },
    { icon: Wrench, label: 'Services', path: '/services', key: 'services' },
    { icon: User, label: isLoggedIn ? 'Account' : 'Login', path: isLoggedIn ? '/profile' : '/user-login', key: 'account' }
  ];

  const isActive = (key: string) => {
    if (key === 'home') return isLoggedIn ? pathname === '/dashboard' : pathname === '/';
    if (key === 'account') return pathname === '/profile' || pathname === '/user-login';
    if (key === 'book') return pathname === '/book';
    if (key === 'services') return pathname === '/services';
    if (key === 'notifications') return showNotifications;
    return false;
  };

  return (
    <>
      {/* Mobile Notification Panel */}
      {showNotifications && isLoggedIn && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-[60] animate-fade-in" onClick={() => setShowNotifications(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl h-[75vh] animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <NotificationPanel isMobile onClose={() => setShowNotifications(false)} />
          </div>
        </div>
      )}
      
      {/* Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-gray-200 z-50 pb-safe">
        <div className="flex items-center justify-around py-1 px-1">
          {navItems.filter(item => !(item.hideWhenLoggedOut && !isLoggedIn)).map(({ icon: Icon, label, path, key, badge, onClick }) => (
            <button
              key={key}
              onClick={() => onClick ? onClick() : path && router.push(path)}
              className={`relative flex flex-col items-center py-2 px-3 transition-all duration-200 min-w-[50px] ${
                isActive(key)
                  ? 'text-blue-600'
                  : 'text-gray-500'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 mb-0.5 transition-all ${
                  isActive(key) ? 'scale-110' : ''
                }`} />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 rounded-full h-2 w-2 animate-pulse"></span>
                )}
              </div>
              <span className={`text-[10px] font-medium transition-all ${
                isActive(key) ? 'font-semibold' : ''
              }`}>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};

export default MobileBottomNav;