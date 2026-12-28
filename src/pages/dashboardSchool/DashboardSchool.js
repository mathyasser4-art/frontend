import React, { useEffect, useState } from 'react';
import { AlertTriangle, MessageCircle, Sliders, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/request';
import MobileNav from '../../components/mobileNav/MobileNav';
import Navbar from '../../components/navbar/Navbar';
import TeachersList from '../../components/teachersList/TeachersList';
import classBanner from '../../img/classes.png';
import itBanner from '../../img/it.png';
import supervisorBanner from '../../img/sopreviser-bannar.png';
import studentBanner from '../../img/student-bannar.png';
import subjectBanner from '../../img/subject-bannar.PNG';
import teacherBanner from '../../img/teacher-bannar.png';
import '../../reusable.css';
import { getRole, getUserName } from '../../utils/session';
import EventCards from '../competition/events/EventCards';
import './DashboardSchool.css';

const BANNERS = [
  { to: 'student', image: studentBanner },
  { to: 'teacher', image: teacherBanner },
  { to: 'subject', image: subjectBanner },
  { to: 'supervisor', image: supervisorBanner },
  { to: 'class', image: classBanner },
];

const TILES = [
  { to: 'chats', name: 'liveChats', Icon: MessageCircle },
  { to: 'live', name: 'liveDashboard', Icon: Users },
  { to: 'visibility', name: 'levelVisibility', Icon: Sliders },
  { to: 'reported-questions', name: 'flaggedQuestions', Icon: AlertTriangle },
];

function DashboardSchool() {
  const { t } = useTranslation();
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    apiRequest('/question/reports').then(({ reports }) => {
      if (Array.isArray(reports)) setReportCount(reports.length);
    });
  }, []);

  return (
    <>
      <MobileNav />
      <Navbar />
      <div className="dashboard-school">
        <div className="dashboard-school-header">
          <p className="text-purple">{t('school.welcomeTo')}</p>
          <p>{t('school.dashboardOf', { name: getUserName() })}</p>
        </div>
        <div className="dashboard-school-body">
          <div className="fs-col d-flex justify-content-space-around align-items-center flex-wrap">
            {BANNERS.map(({ to, image }) => (
              <Link key={to} to={`/dashboard-school/${to}`}>
                <img src={image} alt={to} />
              </Link>
            ))}
            {getRole() === 'IT' ? (
              <img src={itBanner} alt="IT" />
            ) : (
              <Link to="/dashboard-school/it">
                <img src={itBanner} alt="IT" />
              </Link>
            )}
            {TILES.map(({ to, name, Icon }) => (
              <Link key={to} to={`/dashboard-school/${to}`} className={`school-tile is-${to}`}>
                <Icon size={40} />
                <h3>{t(`school.${name}`)}</h3>
                {to === 'reported-questions' && reportCount > 0 && <span>{reportCount}</span>}
              </Link>
            ))}
          </div>
          <EventCards />
        </div>
        <TeachersList />
      </div>
    </>
  );
}

export default DashboardSchool;
