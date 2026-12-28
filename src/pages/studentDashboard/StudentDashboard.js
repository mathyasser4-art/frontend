import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/navbar/Navbar'
import MobileNav from '../../components/mobileNav/MobileNav'
import { useNavigate } from 'react-router-dom'
import getClass from '../../api/student/getClass.api'
import DashboardLoading from '../../components/dashboardLoading/DashboardLoading'
import getAllAttempts from '../../api/assignment/getAllAttempts.api'
import TutorialVideoModal from '../../components/tutorialVideoModal/TutorialVideoModal'
import AttemptHistory from '../../components/attemptHistory/AttemptHistory'
import OpenCompetitions from '../../components/openCompetitions/OpenCompetitions'
import API_BASE_URL from '../../config/api.config'
import soundEffects from '../../utils/soundEffects'
import '../../reusable.css'
import './StudentDashboard.css'
import { safeLocalStorage } from '../../utils/safeStorage';

function StudentDashboard() {
    const { t, i18n } = useTranslation()
    const isArabic = i18n?.language === 'ar';
    const navigate = useNavigate()
    const [teacherList, setTeacherList] = useState([])
    const [allAsignment, setAllAsignment] = useState([])
    const [className, setClassName] = useState('')
    const [loading, setLoading] = useState(true)
    const [assignmentsLoading, setAssignmentsLoading] = useState(true)
    const [totalAssignments, setTotalAssignments] = useState(0)
    const [unsolvedAssignments, setUnsolvedAssignments] = useState(0)
    const [showTutorialModal, setShowTutorialModal] = useState(false)
    const [showAttemptHistory, setShowAttemptHistory] = useState(false)
    const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
    const [countdownActive, setCountdownActive] = useState(false)
    const [countdownNum, setCountdownNum] = useState(null)
    const [resultsCache, setResultsCache] = useState({}) // {assignmentId: {score, total}}
    const isAuth = safeLocalStorage.getItem('O_authWEB')
    const userID = safeLocalStorage.getItem('pp_id') || 'unknown'

    // Close modals on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setShowTutorialModal(false);
                setShowAttemptHistory(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Check if an assignment has saved progress in localStorage
    const hasInProgress = (assignmentId) => {
        try {
            const key = `assignment_progress_${assignmentId}_${userID}`
            const saved = safeLocalStorage.getItem(key)
            if (!saved) return false
            const progress = JSON.parse(saved)
            const isRecent = Date.now() - progress.timestamp < 24 * 60 * 60 * 1000
            return isRecent && progress.questionData && progress.questionData.length > 0
        } catch (e) { return false }
    }

    const countdownIntervalRef = React.useRef(null)

    // Full-page countdown 3-2-1 then navigate
    const startCountdown = (assignmentId) => {
        setCountdownActive(true)
        setCountdownNum(3)
        soundEffects.playClick()
        let count = 3
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = setInterval(() => {
            count--
            if (count > 0) {
                setCountdownNum(count)
            } else {
                clearInterval(countdownIntervalRef.current)
                countdownIntervalRef.current = null
                setCountdownActive(false)
                setCountdownNum(null)
                navigate(`/student/assignment/${assignmentId}`)
            }
        }, 900)
    }

    useEffect(() => {
        return () => {
            if (countdownIntervalRef.current) {
                clearInterval(countdownIntervalRef.current)
            }
        }
    }, [])

    // Fetch results for recent completed assignments progressively without overwhelming network
    const fetchCompletedResults = async (assignments) => {
        const completed = assignments.filter(a => a.isCompleted || a.isSubmitted).slice(0, 8)
        for (const a of completed) {
            try {
                const result = await getAllAttempts(a._id)
                if (result.success && result.statistics) {
                    setResultsCache(prev => ({
                        ...prev,
                        [a._id]: {
                            score: result.statistics.bestScore,
                            total: result.statistics.totalPossiblePoints
                        }
                    }))
                }
            } catch (e) { /* ignore */ }
        }
    }

    useEffect(() => {
        const handleGetClass = () => {
            getClass(setLoading, setClassName, setTeacherList)
        }
        if (isAuth) {
            handleGetClass()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch all assignments from all teachers automatically
    useEffect(() => {
        const fetchAllAssignments = async () => {
            if (teacherList && teacherList.length > 0) {
                setAssignmentsLoading(true)
                let combinedAssignments = []
                let totalCount = 0
                let unsolvedCount = 0

                const Token = safeLocalStorage.getItem('O_authWEB')
                const promises = teacherList.map(async (teacher) => {
                    try {
                        const response = await fetch(`${API_BASE_URL}/student/getAssignment/${teacher._id}`, {
                            method: 'get',
                            headers: {
                                'Content-Type': 'application/json',
                                'authrization': `pracYas09${Token}`
                            },
                        })
                        const responseJson = await response.json()
                        if (responseJson.message === 'success' && responseJson.allAssignment) {
                            const assignments = responseJson.allAssignment.map(a => ({
                                ...a,
                                teacherName: teacher.userName,
                                subjectName: teacher?.subject?.schoolSubjectName
                            }))
                            combinedAssignments.push(...assignments)
                        }
                    } catch (e) {
                        console.error('Error fetching assignments for teacher:', teacher.userName, e)
                    }
                })

                await Promise.all(promises)

                totalCount = combinedAssignments.length
                unsolvedCount = combinedAssignments.filter(a => !a.isCompleted && !a.isSubmitted).length

                // Sort strictly from newest to earliest (using createdAt date, falling back to _id timestamp)
                combinedAssignments.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0)
                    const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0)
                    if (dateB - dateA !== 0) {
                        return dateB - dateA
                    }
                    return b._id.localeCompare(a._id)
                })

                setAllAsignment(combinedAssignments)
                setTotalAssignments(totalCount)
                setUnsolvedAssignments(unsolvedCount)
                setAssignmentsLoading(false)
                
                fetchCompletedResults(combinedAssignments)
            } else {
                setAssignmentsLoading(false)
            }
        }

        fetchAllAssignments()
    }, [teacherList])

    const schoolName = safeLocalStorage.getItem('school_name') || '';
    const userName = safeLocalStorage.getItem('pp_name') || '';
    const userRole = safeLocalStorage.getItem('auth_role') || '';
    
    const isTopsoroban = (schoolName.toLowerCase() === 'topsoroban') || 
                        (userRole === 'School' && userName.toLowerCase() === 'topsoroban');

    return (
        <div className={isTopsoroban ? 'topsoroban-theme-global' : ''}>
            <MobileNav role="Student" />
            <Navbar />
            


            <div className="student-dashboard-container">
                {loading ? <DashboardLoading /> : (
                    <div className="dashboard-main-menu">
                        <div className="welcome-header">
                            <h2 className="welcome-title">{t('studentDashboard.hello', 'Hello, {{name}}! 👋', { name: userName })}</h2>
                            {className ? (
                                <p className="class-subtitle">{t('studentDashboard.classLabel', 'Class:')} <span className="class-highlight">{className}</span></p>
                            ) : (
                                <p className="text-red text-center">{t('studentDashboard.noClass', 'You are not placed in any class yet')}</p>
                            )}
                        </div>

                        <OpenCompetitions />

                        {/* Live Classroom Quick Join Banner */}
                        <div 
                            className="student-live-class-promo"
                            onClick={() => {
                                soundEffects.playClick();
                                navigate('/student/live-class');
                            }}
                            style={{
                                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                                border: '1px solid rgba(239, 68, 68, 0.4)',
                                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2), 0 0 20px rgba(239, 68, 68, 0.12)',
                                borderRadius: '18px',
                                padding: '1rem 1.5rem',
                                marginBottom: '1.75rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                flexWrap: 'wrap',
                                gap: '1rem',
                                color: '#f8fafc'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 260px', minWidth: 0 }}>
                                <div style={{
                                    width: '46px',
                                    height: '46px',
                                    borderRadius: '14px',
                                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.5rem',
                                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.45)',
                                    flexShrink: 0
                                }}>
                                    🎥
                                </div>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                        <span style={{
                                            background: 'rgba(239, 68, 68, 0.2)',
                                            border: '1px solid #ef4444',
                                            color: '#ef4444',
                                            padding: '1px 6px',
                                            borderRadius: '999px',
                                            fontSize: '10px',
                                            fontWeight: '800'
                                        }}>
                                            🔴 HEROTALK
                                        </span>
                                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#ffffff' }}>
                                            {isArabic ? 'هيرو توك - الحصة المباشرة' : 'HeroTalk Live Classroom'}
                                        </h4>
                                    </div>
                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#cbd5e1' }}>
                                        {isArabic ? 'انضم لحصة معلمك المباشرة بالفيديو والصوت والسبورة التفاعلية' : 'Join your teacher’s live class with audio, video, & interactive whiteboard'}
                                    </p>
                                </div>
                            </div>
                            <button style={{
                                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '0.65rem 1.25rem',
                                borderRadius: '12px',
                                fontWeight: '800',
                                fontSize: '0.88rem',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.45)',
                                flexShrink: 0
                            }}>
                                🚀 {isArabic ? 'دخول HeroTalk' : 'Join HeroTalk'}
                            </button>
                        </div>

                        {/* Assignment List Header */}
                        <div className="assignment-list-header">
                            <h3>{t('studentDashboard.homeworkListTitle', '📝 Your Homework List')}</h3>
                            <p className="list-tagline">{t('studentDashboard.homeworkListTagline', 'Solve pending assignments or review your grades below.')}</p>
                        </div>

                        {assignmentsLoading ? (
                            <DashboardLoading />
                        ) : allAsignment.length === 0 ? (
                            <div className="no-assignments-box">
                                <span className="box-icon">🎉</span>
                                <h4>{t('studentDashboard.allCaughtUp', 'All caught up!')}</h4>
                                <p>{t('studentDashboard.noAssignments', 'You have no homework assignments at the moment.')}</p>
                            </div>
                        ) : (
                            <div className="assignments-grid-modern">
                                {allAsignment.map(item => {
                                    const isCompleted = item.isCompleted || item.isSubmitted;
                                    const inProgress = !isCompleted && hasInProgress(item._id);
                                    const cachedResult = resultsCache[item._id];

                                    return (
                                        <div 
                                            key={item._id} 
                                            className={`assignment-card-modern ${isCompleted ? 'completed' : inProgress ? 'in-progress' : 'unsolved'}`}
                                            onClick={() => {
                                                if (isCompleted) {
                                                    soundEffects.playClick();
                                                    navigate(`/student/myReport/${item._id}`);
                                                }
                                            }}
                                            style={isCompleted ? { cursor: 'pointer' } : {}}
                                        >
                                            <div className="card-top-header">
                                                <span className="subject-tag">{item.subjectName || 'Math'}</span>
                                                <span className="teacher-tag">👤 {item.teacherName || 'Teacher'}</span>
                                            </div>

                                            <h4 className="card-assignment-title">{item.title}</h4>

                                            <div className="card-stats-row">
                                                <div className="card-stat">
                                                    <span className="card-stat-icon">📋</span>
                                                    <span className="card-stat-value">{item.questionsNumber || 'Multiple'} {t('studentDashboard.qs', 'Qs')}</span>
                                                </div>
                                                <div className="card-stat">
                                                    <span className="card-stat-icon">⏱️</span>
                                                    <span className="card-stat-value">{item.timer ? `${item.timer} ${t('studentDashboard.min', 'Min')}` : t('studentDashboard.unlimited', 'Unlimited')}</span>
                                                </div>
                                                <div className="card-stat">
                                                    <span className="card-stat-icon">🔄</span>
                                                    <span className="card-stat-value">{item.attemptsNumber || 1} {t('studentDashboard.attempts', 'Attempts')}</span>
                                                </div>
                                            </div>

                                            <div className="card-footer-action">
                                                {isCompleted ? (
                                                    <div className="completed-action-row">
                                                        <span className="completed-badge">{t('studentDashboard.completed', '✓ COMPLETED')}</span>
                                                        {cachedResult && (
                                                            <div className="compact-score-display">
                                                                <span className="score-val">{cachedResult.score}</span>
                                                                <span className="score-tot">/{cachedResult.total} {t('studentDashboard.pts', 'pts')}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : inProgress ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            startCountdown(item._id);
                                                        }}
                                                        className="assignment-btn resume"
                                                    >
                                                        {t('studentDashboard.resumeHomework', '▶ Resume Homework')}
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            startCountdown(item._id);
                                                        }}
                                                        className="assignment-btn start"
                                                    >
                                                        {t('studentDashboard.startHomework', '🚀 Start Homework')}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Tutorial Video Modal */}
            <TutorialVideoModal 
                isOpen={showTutorialModal} 
                onClose={() => setShowTutorialModal(false)}
                role="Student"
            />

            {/* Attempt History Modal */}
            {showAttemptHistory && selectedAssignmentId && (
                <AttemptHistory 
                    assignmentID={selectedAssignmentId}
                    onClose={() => {
                        setShowAttemptHistory(false);
                        setSelectedAssignmentId(null);
                    }}
                />
            )}

            {/* Full-page 3-2-1 Countdown Overlay */}
            {countdownActive && (
                <div className="fullpage-countdown-overlay">
                    <div className="fullpage-countdown-content">
                        <div className="fullpage-countdown-ring">
                            <span className="fullpage-countdown-number">{countdownNum}</span>
                        </div>
                        <p className="fullpage-countdown-text">
                            {countdownNum === 3 ? t('studentDashboard.getReady', 'Get Ready...') : countdownNum === 2 ? t('studentDashboard.set', 'Set...') : t('studentDashboard.go', 'Go! 🚀')}
                        </p>
                    </div>
                </div>
            )}
        </div>
    )
}

export default React.memo(StudentDashboard)