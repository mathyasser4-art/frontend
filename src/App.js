import React, { Suspense, useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import BattleInvites from './components/battleInvites/BattleInvites';
import DashboardLoading from './components/dashboardLoading/DashboardLoading';
import ErrorBoundary from './components/errorBoundary/ErrorBoundary';
import Footer from './components/footer/Footer';
import LiveChatWidget from './components/liveChat/LiveChatWidget';
import ReferralLockModal from './components/referralLockModal/ReferralLockModal';
import SubscriptionLockModal from './components/subscriptionLockModal/SubscriptionLockModal';
import { ENABLE_CUSTOM_QUESTION_BANK, SHOW_PRICING } from './config/api.config';
import lazyPage from './utils/lazyPage';
import { rememberPage } from './utils/loginRedirect';
import { safeLocalStorage, safeSessionStorage } from './utils/safeStorage';
import { getRole, getToken } from './utils/session';
import useHeartbeat from './utils/useHeartbeat';

// Public pages
const Home = lazyPage(() => import('./pages/Home/Home'));
const About = lazyPage(() => import('./pages/about/About'));
const Privacy = lazyPage(() => import('./pages/privacy/Privacy'));
const Pricing = lazyPage(() => import('./pages/pricing/Pricing'));
const ContactMobile = lazyPage(() => import('./pages/contactMobile/ContactMobile'));
const NotFound = lazyPage(() => import('./pages/notFound/NotFound'));

// Accounts
const Login = lazyPage(() => import('./pages/login/Login'));
const Register = lazyPage(() => import('./pages/register/Register'));
const VerifyAccount = lazyPage(() => import('./pages/verifyAccount/VerifyAccount'));
const ResPasEmail = lazyPage(() => import('./pages/resPasEmail/ResPasEmail'));
const ResPasCode = lazyPage(() => import('./pages/resPasCode/ResPasCode'));
const ResetPassword = lazyPage(() => import('./pages/resetPassword/ResetPassword'));
const User = lazyPage(() => import('./pages/user/User'));
const Shop = lazyPage(() => import('./pages/shop/Shop'));
const VipManager = lazyPage(() => import('./pages/vipManager/VipManager'));

// Worksheets
const System = lazyPage(() => import('./pages/system/System'));
const Unit = lazyPage(() => import('./pages/unit/Unit'));
const Question = lazyPage(() => import('./pages/question/Question'));

// Schools
const DashboardSchool = lazyPage(() => import('./pages/dashboardSchool/DashboardSchool'));
const Student = lazyPage(() => import('./pages/student/Student'));
const Class = lazyPage(() => import('./pages/class/Class'));
const ClassHomework = lazyPage(() => import('./pages/classHomework/ClassHomework'));
const Subject = lazyPage(() => import('./pages/subject/Subject'));
const Teacher = lazyPage(() => import('./pages/teacher/Teacher'));
const IT = lazyPage(() => import('./pages/IT/IT'));
const Supervisor = lazyPage(() => import('./pages/supervisor/Supervisor'));
const SupervisorDashboard = lazyPage(
  () => import('./pages/supervisorDashboard/SupervisorDashboard'),
);
const ChatManagement = lazyPage(() => import('./pages/dashboardSchool/ChatManagement'));
const ReportedQuestions = lazyPage(() => import('./pages/dashboardSchool/ReportedQuestions'));
const LevelVisibilityManager = lazyPage(
  () => import('./pages/dashboardSchool/LevelVisibilityManager'),
);
const LiveAdminDashboard = lazyPage(() => import('./pages/dashboardSchool/LiveAdminDashboard'));

// Teachers
const TeacherDashboard = lazyPage(() => import('./pages/teacherDashboard/TeacherDashboard'));
const TeacherQuestionBank = lazyPage(() => import('./pages/teacherDashboard/TeacherQuestionBank'));
const TeacherRegistrationPage = lazyPage(
  () => import('./pages/teacherRegistrationPage/TeacherRegistrationPage'),
);
const TeacherAssignmentReports = lazyPage(
  () => import('./components/teacherReports/TeacherAssignmentReports'),
);
const AssignmentReport = lazyPage(() => import('./pages/assignmentReport/AssignmentReport'));
const StudentHistory = lazyPage(() => import('./components/studentHistory/StudentHistory'));

// Students
const StudentDashboard = lazyPage(() => import('./pages/studentDashboard/StudentDashboard'));
const Assignment = lazyPage(() => import('./pages/assignment/Assignment'));
const StudentReport = lazyPage(() => import('./pages/studentReport/StudentReport'));
const LearningPath = lazyPage(() => import('./pages/learningPath/LearningPath'));
const JourneyHub = lazyPage(() => import('./pages/learningPath/JourneyHub'));
const LiveClassroom = lazyPage(() => import('./pages/liveClassroom/LiveClassroom'));

// Competitions
const StudentBattle = lazyPage(() => import('./pages/competition/student/StudentBattle'));
const MyCompetitions = lazyPage(() => import('./pages/competition/student/MyCompetitions'));
const HostBattle = lazyPage(() => import('./pages/competition/host/HostBattle'));
const HostCompetitions = lazyPage(() => import('./pages/competition/host/HostCompetitions'));
const UpcomingCompetitionsHub = lazyPage(
  () => import('./pages/teacherDashboard/UpcomingCompetitionsHub'),
);

// Games
const GamesMenu = lazyPage(() => import('./pages/studentDashboard/GamesMenu'));
const MathRacer = lazyPage(() => import('./pages/games/MathRacer'));
const SuperMarioGame = lazyPage(() => import('./pages/games/SuperMarioGame'));
const CaveRunner = lazyPage(() => import('./pages/games/CaveRunner'));
const MazeGame = lazyPage(() => import('./pages/games/MazeGame'));
const JetSkiGame = lazyPage(() => import('./pages/games/JetSkiGame'));
const CartoonAirplanesGame = lazyPage(() => import('./pages/games/CartoonAirplanesGame'));
const SudokuGame = lazyPage(() => import('./pages/games/SudokuGame'));
const KenKenGame = lazyPage(() => import('./pages/games/KenKenGame'));
const TanksGame = lazyPage(() => import('./pages/games/TanksGame'));
const MinigolfGame = lazyPage(() => import('./pages/games/MinigolfGame'));

const SCHOOL = ['School', 'IT', 'Organization'];
const HOSTS = ['Teacher', 'Grade', ...SCHOOL];
const PAGES_WITH_FOOTER = ['/', '/pricing', '/about', '/privacy', '/contact'];

/** An old or shortened address: the same page, with everything after the "?". */
function MovedTo({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

/** Who opens an invitation without being logged in comes back to it after the login. */
function LoginFirst() {
  rememberPage();
  return <Navigate to="/auth/login" replace />;
}

function App() {
  const { pathname } = useLocation();
  const isLoggedIn = Boolean(getToken());
  const role = getRole();

  useHeartbeat();

  useEffect(() => {
    safeLocalStorage.removeItem('cartona');
    // The site opened, so the next problem may be repaired by reloading again
    ['chunk_reload_attempted', 'eb_auto_reloaded', 'eb_chunk_auto_reloaded', 'eb_chunk_retries'].forEach(
      (flag) => safeSessionStorage.removeItem(flag),
    );
  }, []);

  /** The page for these roles, everybody else goes to the login or the given page. */
  const only = (roles, page, elsewhere = '/auth/login') =>
    isLoggedIn && roles.includes(role) ? page : <Navigate to={elsewhere} />;
  const loggedIn = (page, elsewhere = '/auth/login') =>
    isLoggedIn ? page : <Navigate to={elsewhere} />;
  const loggedOut = (page) => (isLoggedIn ? <Navigate to="/" /> : page);

  return (
    <ErrorBoundary>
      <Analytics />
      <Suspense fallback={<DashboardLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/contact" element={<ContactMobile />} />
          <Route path="/pricing" element={SHOW_PRICING ? <Pricing /> : <Navigate to="/contact" />} />

          <Route path="/auth/login" element={loggedOut(<Login />)} />
          <Route path="/auth/register" element={loggedOut(<Register />)} />
          <Route path="/login" element={<MovedTo to="/auth/login" />} />
          <Route path="/register" element={<MovedTo to="/auth/register" />} />
          <Route path="/verify/:email" element={loggedOut(<VerifyAccount />)} />
          <Route path="/resetPassword/email" element={loggedOut(<ResPasEmail />)} />
          <Route path="/resetPassword/code/:email" element={loggedOut(<ResPasCode />)} />
          <Route path="/resetPassword/:email" element={loggedOut(<ResetPassword />)} />
          <Route path="/user/info" element={<User />} />
          <Route path="/shop" element={loggedIn(<Shop />, '/')} />
          <Route path="/vip" element={<VipManager />} />
          <Route path="/vip-manager" element={<VipManager />} />

          <Route path="/system/:questionTypeID" element={<System />} />
          <Route path="/Unit/:questionTypeID/:subjectID" element={<Unit />} />
          <Route path="/question/:chapterID/:questionTypeID/:subjectID" element={<Question />} />

          <Route path="/dashboard-school" element={only(SCHOOL, <DashboardSchool />, '/')} />
          <Route path="/dashboard-school/student" element={only(SCHOOL, <Student />, '/')} />
          <Route
            path="/dashboard-school/class"
            element={only([...SCHOOL, 'Teacher'], <Class />, '/')}
          />
          <Route
            path="/dashboard-school/class/:classID/homework"
            element={only([...SCHOOL, 'Teacher'], <ClassHomework />, '/')}
          />
          <Route path="/dashboard-school/subject" element={only(SCHOOL, <Subject />, '/')} />
          <Route path="/dashboard-school/teacher" element={only(SCHOOL, <Teacher />, '/')} />
          <Route path="/dashboard-school/it" element={only(SCHOOL, <IT />, '/')} />
          <Route path="/dashboard-school/supervisor" element={only(SCHOOL, <Supervisor />, '/')} />
          <Route path="/dashboard-school/chats" element={only(SCHOOL, <ChatManagement />, '/')} />
          <Route
            path="/dashboard-school/reported-questions"
            element={only(SCHOOL, <ReportedQuestions />, '/')}
          />
          <Route path="/dashboard-school/live" element={only(SCHOOL, <LiveAdminDashboard />, '/')} />
          <Route
            path="/dashboard-school/visibility"
            element={only(SCHOOL, <LevelVisibilityManager />, '/')}
          />
          <Route
            path="/dashboard/supervisor"
            element={only(['Supervisor'], <SupervisorDashboard />)}
          />

          <Route path="/dashboard/teacher" element={only(['Teacher'], <TeacherDashboard />)} />
          <Route
            path="/teacher/question-bank"
            element={
              ENABLE_CUSTOM_QUESTION_BANK ? (
                only(['Teacher'], <TeacherQuestionBank />)
              ) : (
                <Navigate to="/auth/login" />
              )
            }
          />
          <Route
            path="/teacher/registration"
            element={only(['Teacher', 'School', 'IT'], <TeacherRegistrationPage />)}
          />
          <Route
            path="/teacher/assignmentReport/:studentID/:assignmentID"
            element={only(['Teacher'], <AssignmentReport />)}
          />
          <Route
            path="/teacher/student/:studentID/history"
            element={loggedIn(<StudentHistory />, '/')}
          />
          <Route path="/assignment/:assignmentID/reports" element={<TeacherAssignmentReports />} />
          <Route path="/teacher/live-class" element={loggedIn(<LiveClassroom />)} />

          <Route path="/teacher/competitions" element={only(HOSTS, <HostCompetitions />)} />
          <Route path="/teacher/competition/:competitionId" element={only(HOSTS, <HostBattle />)} />
          <Route
            path="/teacher/competitions-hub"
            element={only(['Teacher', 'School', 'IT'], <UpcomingCompetitionsHub />)}
          />
          <Route
            path="/student/competition/:competitionId"
            element={isLoggedIn ? <StudentBattle /> : <LoginFirst />}
          />
          <Route path="/student/competitions" element={only(['Student'], <MyCompetitions />)} />

          <Route path="/dashboard/student" element={only(['Student'], <StudentDashboard />)} />
          <Route path="/student/homework" element={<MovedTo to="/dashboard/student" />} />
          <Route
            path="/student/assignment/:assignmentID"
            element={only(['Student'], <Assignment />)}
          />
          <Route
            path="/student/myReport/:assignmentID"
            element={only(['Student'], <StudentReport />)}
          />
          <Route path="/student/learning-path" element={<LearningPath />} />
          <Route path="/student/journey-hub" element={<JourneyHub />} />
          <Route path="/student/live-class" element={loggedIn(<LiveClassroom />)} />
          <Route path="/live-classroom" element={<LiveClassroom />} />

          <Route path="/student/games-menu" element={<GamesMenu />} />
          <Route path="/student/games/math-racer" element={<MathRacer />} />
          <Route path="/student/games/super-mario" element={<SuperMarioGame />} />
          <Route path="/student/games/cave-runner" element={<CaveRunner />} />
          <Route path="/student/games/maze" element={<MazeGame />} />
          <Route path="/student/games/jetski" element={<JetSkiGame />} />
          <Route path="/student/games/airplanes" element={<CartoonAirplanesGame />} />
          <Route path="/student/games/sudoku" element={<SudokuGame />} />
          <Route path="/student/games/kenken" element={<KenKenGame />} />
          <Route path="/student/games/tanks" element={<TanksGame />} />
          <Route path="/student/games/minigolf" element={<MinigolfGame />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {pathname === '/' && (!role || role === 'Student') && <LiveChatWidget />}
      {PAGES_WITH_FOOTER.includes(pathname) && <Footer />}
      <SubscriptionLockModal />
      <ReferralLockModal />
      <BattleInvites />
    </ErrorBoundary>
  );
}

export default App;
