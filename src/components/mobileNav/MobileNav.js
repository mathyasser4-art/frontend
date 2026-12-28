import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, BookOpen, User, LogOut } from 'lucide-react';
import soundEffects from '../../utils/soundEffects';
import { safeLocalStorage, clearUserSession } from '../../utils/safeStorage';
import './MobileNav.css';

const MobileNav = () => {
  const location = useLocation();
  const isAuth = safeLocalStorage.getItem('O_authWEB');
  const role = safeLocalStorage.getItem('auth_role');
  const { t } = useTranslation();

  const getDashboardPath = () => {
    if (role === 'Student') return '/dashboard/student';
    if (role === 'Teacher') return '/dashboard/teacher';
    if (role === 'School' || role === 'IT' || role === 'Organization') return '/dashboard-school';
    if (role === 'Supervisor') return '/dashboard/supervisor';
    return '/';
  };

  const handleLogout = () => {
    soundEffects.playClick();
    clearUserSession();
    window.location.href = '/auth/login';
  };

  if (!isAuth) return null;

  return (
    <nav className="mobile-bottom-nav">
      <Link 
        to="/" 
        className={`mobile-nav-item ${location.pathname === '/' ? 'active' : ''}`}
        onClick={() => soundEffects.playClick()}
      >
        <Home size={20} />
        <span>{t('mobileNav.home')}</span>
      </Link>

      <Link 
        to={getDashboardPath()} 
        className={`mobile-nav-item ${location.pathname.includes('/dashboard') ? 'active' : ''}`}
        onClick={() => soundEffects.playClick()}
      >
        <LayoutDashboard size={20} />
        <span>{t('mobileNav.dashboard')}</span>
      </Link>

      {role === 'Student' && (
        <Link 
          to="/student/journey-hub" 
          className={`mobile-nav-item ${(location.pathname.includes('/learning-path') || location.pathname.includes('/journey-hub')) ? 'active' : ''}`}
          onClick={() => soundEffects.playClick()}
        >
          <span style={{ fontSize: '20px', lineHeight: 1 }}>🗺️</span>
          <span>{t('mobileNav.adventure')}</span>
        </Link>
      )}

      {(role === 'School' || role === 'IT' || role === 'Teacher') && (
        <Link 
          to="/dashboard-school/class" 
          className={`mobile-nav-item ${location.pathname.includes('/class') ? 'active' : ''}`}
          onClick={() => soundEffects.playClick()}
        >
          <BookOpen size={20} />
          <span>{t('mobileNav.classes')}</span>
        </Link>
      )}

      <Link 
        to="/user/info" 
        className={`mobile-nav-item ${location.pathname === '/user/info' ? 'active' : ''}`}
        onClick={() => soundEffects.playClick()}
      >
        <User size={20} />
        <span>{t('mobileNav.profile')}</span>
      </Link>

      <button className="mobile-nav-item logout-btn" onClick={handleLogout}>
        <LogOut size={20} />
        <span>{t('mobileNav.logout')}</span>
      </button>
    </nav>
  );
};

export default MobileNav;
