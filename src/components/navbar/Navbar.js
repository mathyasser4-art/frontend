import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import logo from '../../logo.png'
import soundEffects from '../../utils/soundEffects'
import { safeLocalStorage } from '../../utils/safeStorage'
import { getSchoolCompetitionEvents } from '../../api/competitionEvent/competitionEvent.api'
import { fetchAndCacheTeacherScope } from '../../utils/teacherFilter'
import { isFeaturesUnlocked, openReferralLockModal } from '../../utils/featureLock'
import '../../reusable.css'
import './Navbar.css'

const CreateHomeworkModal = lazy(() => import('./CreateHomeworkModal'));
const CreateCompetition = lazy(() => import('../../pages/competition/create/CreateCompetition'));

const Navbar = () => {
    const { t, i18n } = useTranslation();
    const isArabic = i18n.language === 'ar';
    const isAuth = safeLocalStorage.getItem('O_authWEB')
    const role = safeLocalStorage.getItem('auth_role')

    const [showCreateHomework, setShowCreateHomework] = useState(false)
    const [showCreateCompetition, setShowCreateCompetition] = useState(false)
    const [hasUnreadEvents, setHasUnreadEvents] = useState(false)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const [featuresUnlocked, setFeaturesUnlocked] = useState(isFeaturesUnlocked())

    useEffect(() => {
        const handleUnlocked = () => {
            setFeaturesUnlocked(isFeaturesUnlocked());
        };
        window.addEventListener('features-unlocked', handleUnlocked);
        window.addEventListener('storage', handleUnlocked);
        return () => {
            window.removeEventListener('features-unlocked', handleUnlocked);
            window.removeEventListener('storage', handleUnlocked);
        };
    }, []);

    // Check for unread competition events published by school for teacher accounts
    useEffect(() => {
        if (isAuth && role === 'Teacher') {
            fetchAndCacheTeacherScope();
            getSchoolCompetitionEvents().then(res => {
                if (res.message === 'success' && Array.isArray(res.events) && res.events.length > 0) {
                    const lastView = safeLocalStorage.getItem('teacher_last_competitions_view');
                    if (!lastView) {
                        setHasUnreadEvents(true);
                    } else {
                        const lastViewTime = new Date(lastView).getTime();
                        const hasNewer = res.events.some(e => new Date(e.createdAt || e.updatedAt || 0).getTime() > lastViewTime);
                        setHasUnreadEvents(hasNewer);
                    }
                }
            }).catch(err => console.error("Error checking competition events in navbar", err));
        }
    }, [isAuth, role]);

    return (
        <nav>
            <div className={`nav-container d-flex justify-content-space-between align-items-center ${role === 'Student' ? 'has-center' : ''}`}>
                <Link to={'/'} onClick={() => soundEffects.playClick()}><img src={logo} alt="Egypt Schools" /></Link>
                
                {/* Desktop Center Links removed */}

                {/* Student Centered Header Homework Button */}
                {role === 'Student' && (
                    <div className="student-header-hw-center">
                        <Link to={'/dashboard/student'} onClick={() => soundEffects.playClick()}>
                            <div className="student-navbar-hw-btn">
                                <span>📝 {t('navbar.homework', 'HOMEWORK')}</span>
                            </div>
                        </Link>
                        <Link to={'/student/learning-path'} onClick={() => soundEffects.playClick()}>
                            <div className="student-navbar-hw-btn">
                                <span>🗺️ {t('navbar.journey')}</span>
                            </div>
                        </Link>
                    </div>
                )}

                {/* Mobile Menu Toggle */}
                {isAuth && (
                    <button 
                        className="mobile-menu-toggle"
                        aria-expanded={isMobileMenuOpen}
                        aria-label="Menu"
                        onClick={() => {
                            soundEffects.playClick();
                            setIsMobileMenuOpen(!isMobileMenuOpen);
                        }}
                    >
                        <i className={isMobileMenuOpen ? "fa fa-times" : "fa fa-bars"}></i>
                    </button>
                )}

                <div className={`nav-right-side d-flex align-items-center ${isAuth ? 'auth-menu' : 'unauth-menu'} ${isMobileMenuOpen ? 'mobile-open' : ''}`} onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="nav-language">
                        <div 
                            className="nav-btn nav-btn-language"
                            onClick={(e) => {
                                e.stopPropagation();
                                soundEffects.playClick();
                                i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar');
                            }}
                        >
                            <Globe size={16} /> {i18n.language === 'ar' ? 'English' : 'العربية'}
                        </div>
                    </div>
                    {(role === 'School' || role === 'Organization') ? <Link to={'/dashboard-school'} onClick={() => soundEffects.playClick()}><div className="homework-btn"><span className="text-desktop">{t('navbar.homework', 'HOMEWORK')}</span><span className="text-mobile">HW</span></div></Link> : null}
                    {role === 'Teacher' ? (
                        <>
                            <Link to={'/teacher/live-class'} onClick={() => soundEffects.playClick()} style={{ textDecoration: 'none' }}>
                                <div 
                                    className="nav-btn"
                                    style={{
                                        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                        color: '#ffffff',
                                        border: 'none',
                                        fontWeight: '900',
                                        fontSize: '12px',
                                        padding: '0.45rem 0.85rem',
                                        borderRadius: '12px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        marginRight: '6px',
                                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
                                    }}
                                >
                                    <span style={{ fontSize: '14px' }}>🎙️</span>
                                    <span>{isArabic ? 'هيرو توك' : 'HEROTALK'}</span>
                                </div>
                            </Link>
                            <Link to={'/student/games-menu'} onClick={() => soundEffects.playClick()}><div className="games-btn" style={{ marginRight: '10px' }}>{t('navbar.games', 'GAMES')} {!featuresUnlocked ? '🔒' : ''}</div></Link>
                        </>
                    ) : null}
                    {role === 'Teacher' ? (
                        <div className="create-homework-nav-btn" onClick={() => { soundEffects.playClick(); setShowCreateHomework(true); }}>
                            <span className="text-desktop">{t('navbar.createHw', 'CREATE HW')}</span><span className="text-mobile">+HW</span>
                        </div>
                    ) : null}
                    {role === 'Teacher' ? (
                        <div 
                            className="nav-btn"
                            onClick={() => {
                                soundEffects.playClick();
                                openReferralLockModal();
                            }}
                            style={{
                                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                                color: '#ffffff',
                                border: 'none',
                                fontWeight: '800',
                                fontSize: '12px',
                                padding: '0.45rem 0.85rem',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                marginRight: '6px',
                                boxShadow: '0 4px 10px rgba(245, 158, 11, 0.3)'
                            }}
                        >
                            <span>🎁</span>
                            <span>{isArabic ? 'ادعُ معلماً' : 'Invite Teacher'}</span>
                        </div>
                    ) : null}
                    
                    {isAuth && (role === 'Teacher' || role === 'School' || role === 'IT' || role === 'Organization') ? (
                        <div 
                            className="nav-btn create-competition-3d-btn"
                            onClick={() => {
                                soundEffects.playClick();
                                if (role === 'Teacher' && !featuresUnlocked) {
                                    openReferralLockModal();
                                    return;
                                }
                                setShowCreateCompetition(true);
                            }}
                            style={{
                                background: featuresUnlocked 
                                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                                    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                color: '#ffffff',
                                border: 'none',
                                fontWeight: '900',
                                fontSize: '13px',
                                padding: '0.45rem 1rem',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                marginRight: '6px',
                                boxShadow: featuresUnlocked 
                                    ? '0 4px 12px rgba(16, 185, 129, 0.35), inset 0 -3px 0 rgba(0,0,0,0.2)' 
                                    : '0 4px 12px rgba(100, 116, 139, 0.35), inset 0 -3px 0 rgba(0,0,0,0.2)',
                                transition: 'transform 0.1s, box-shadow 0.1s',
                            }}
                            onMouseDown={(e) => {
                                e.currentTarget.style.transform = 'translateY(2px)';
                                e.currentTarget.style.boxShadow = '0 2px 6px rgba(16, 185, 129, 0.35), inset 0 -1px 0 rgba(0,0,0,0.2)';
                            }}
                            onMouseUp={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.35), inset 0 -3px 0 rgba(0,0,0,0.2)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.35), inset 0 -3px 0 rgba(0,0,0,0.2)';
                            }}
                        >
                            {t('navbar.createCompetition', '⚔️ CREATE COMPETITION')} {!featuresUnlocked ? '🔒' : ''}
                        </div>
                    ) : null}
                    {isAuth && (role === 'Teacher' || role === 'School' || role === 'IT') ? (
                        <Link 
                            to="/teacher/competitions-hub" 
                            onClick={(e) => {
                                soundEffects.playClick();
                                if (role === 'Teacher' && !featuresUnlocked) {
                                    e.preventDefault();
                                    openReferralLockModal();
                                    return;
                                }
                                if (hasUnreadEvents) {
                                    setHasUnreadEvents(false);
                                    safeLocalStorage.setItem('teacher_last_competitions_view', new Date().toISOString());
                                }
                            }}
                            style={{ textDecoration: 'none', marginRight: '6px' }}
                        >
                            <div
                                className={`nav-btn ${hasUnreadEvents ? 'competitions-btn-red-glow' : ''}`}
                                style={{
                                    background: hasUnreadEvents ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' : 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
                                    color: hasUnreadEvents ? '#ffffff' : '#000000',
                                    border: 'none',
                                    fontWeight: '900',
                                    fontSize: '13px',
                                    padding: '0.45rem 1rem',
                                    borderRadius: '12px',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: hasUnreadEvents ? '0 4px 14px rgba(239, 68, 68, 0.45)' : '0 4px 12px rgba(245, 158, 11, 0.35)'
                                }}
                            >
                                {t('navbar.competitionsHub', '🏆 JOIN A COMPETITION')} {!featuresUnlocked ? '🔒' : ''}
                                {hasUnreadEvents && (
                                    <span style={{
                                        backgroundColor: '#ffffff',
                                        color: '#dc2626',
                                        borderRadius: '10px',
                                        padding: '2px 6px',
                                        fontSize: '10px',
                                        fontWeight: '800',
                                        marginLeft: '4px'
                                    }}>
                                        NEW
                                    </span>
                                )}
                            </div>
                        </Link>
                    ) : null}

                    {role === 'Teacher' ? <Link to={'/dashboard/teacher'} onClick={() => soundEffects.playClick()}><div className="homework-btn teacher-reports-btn"><span className="text-desktop">{t('navbar.homeworkReports', 'HOMEWORK REPORTS')}</span><span className="text-mobile">REPORTS</span></div></Link> : null}
                    {role === 'Student' ? (
                        <>
                            <Link to={'/student/live-class'} onClick={() => soundEffects.playClick()} style={{ textDecoration: 'none' }}>
                                <div 
                                    className="nav-btn"
                                    style={{
                                        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                        color: '#ffffff',
                                        border: 'none',
                                        fontWeight: '900',
                                        fontSize: '12px',
                                        padding: '0.45rem 0.85rem',
                                        borderRadius: '12px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        marginRight: '6px',
                                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
                                    }}
                                >
                                    <span style={{ fontSize: '14px' }}>🎙️</span>
                                    <span>{isArabic ? 'هيرو توك' : 'HEROTALK'}</span>
                                </div>
                            </Link>
                            <Link to={'/student/games-menu'} onClick={() => soundEffects.playClick()}>
                                <div className="games-btn" style={{ marginRight: '10px' }}>
                                    {t('navbar.games', 'GAMES')} {!featuresUnlocked ? '🔒' : ''}
                                </div>
                            </Link>
                            {!featuresUnlocked && (
                                <div 
                                    className="nav-btn"
                                    onClick={() => {
                                        soundEffects.playClick();
                                        openReferralLockModal();
                                    }}
                                    style={{
                                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                        color: '#ffffff',
                                        border: 'none',
                                        fontWeight: '800',
                                        fontSize: '12px',
                                        padding: '0.45rem 0.85rem',
                                        borderRadius: '12px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        marginRight: '6px',
                                        boxShadow: '0 4px 10px rgba(16, 185, 129, 0.3)'
                                    }}
                                >
                                    <span>🎁</span>
                                    <span>{isArabic ? 'افتح الألعاب' : 'Unlock Games'}</span>
                                </div>
                            )}
                        </>
                    ) : null}
                    {role === 'IT' ? <Link to={'/dashboard-school'} onClick={() => soundEffects.playClick()}><div className="homework-btn"><span className="text-desktop">{t('navbar.homework', 'HOMEWORK')}</span><span className="text-mobile">HW</span></div></Link> : null}
                    {role === 'Supervisor' ? <Link to={'/dashboard/supervisor'} onClick={() => soundEffects.playClick()}><div className="homework-btn"><span className="text-desktop">{t('navbar.homework', 'HOMEWORK')}</span><span className="text-mobile">HW</span></div></Link> : null}
                    {isAuth && role !== 'Teacher' ? (
                        <Link to={'/shop'} onClick={() => soundEffects.playClick()}>
                          <div className="nav-btn" style={{ backgroundColor: '#fbbf24', color: '#000', border: 'none', marginRight: '10px', fontWeight: 'bold' }}>
                            {t('navbar.shop', 'SHOP 🪙')}
                          </div>
                        </Link>
                    ) : null}
                    {isAuth ? (
                        <Link to={'/user/info'} onClick={() => soundEffects.playClick()}>
                          <div className="nav-btn nav-btn-profile" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            {safeLocalStorage.getItem('user_profile_avatar') ? (
                                safeLocalStorage.getItem('user_profile_avatar').length <= 6 && !safeLocalStorage.getItem('user_profile_avatar').startsWith('data:') ? (
                                    <span style={{ fontSize: '1.2rem' }}>{safeLocalStorage.getItem('user_profile_avatar')}</span>
                                ) : (
                                    <img src={safeLocalStorage.getItem('user_profile_avatar')} alt="avatar" className="nav-profile-avatar-img" />
                                )
                            ) : null}
                            <span>{safeLocalStorage.getItem('pp_name') || t('navbar.profile', 'PROFILE')}</span>
                          </div>
                        </Link>
                    ) : (
                        <>
                            <Link to={'/auth/register'} onClick={() => soundEffects.playClick()} style={{ marginRight: '10px', textDecoration: 'none' }}>
                                <div className="nav-btn nav-btn-signup" style={{ 
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 
                                    color: 'white', 
                                    border: 'none',
                                    fontWeight: '700',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                                    borderRadius: '10px',
                                    padding: '8px 14px'
                                }}>
                                    <span>{isArabic ? 'إنشاء حساب' : 'Sign Up'}</span>
                                </div>
                            </Link>
                            <Link to={'/auth/login'} onClick={() => soundEffects.playClick()}>
                                <div className="nav-btn">
                                    {t('common.login')}
                                </div>
                            </Link>
                        </>
                    )}
                </div>
            </div>
            {showCreateHomework && (
                <Suspense fallback={null}>
                    <CreateHomeworkModal
                        onClose={() => setShowCreateHomework(false)}
                    />
                </Suspense>
            )}
            {showCreateCompetition && (
                <Suspense fallback={null}>
                    <CreateCompetition onClose={() => setShowCreateCompetition(false)} />
                </Suspense>
            )}
        </nav>
    );
}

export default Navbar;
