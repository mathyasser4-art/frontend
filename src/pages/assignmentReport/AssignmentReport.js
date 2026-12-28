import React, { useState, useEffect } from 'react';
import Navbar from '../../components/navbar/Navbar';
import MobileNav from '../../components/mobileNav/MobileNav';
import { useParams } from 'react-router-dom';
import getAnswers from '../../api/assignment/getAnswers.api';
import DashboardLoading from '../../components/dashboardLoading/DashboardLoading';
import MathInput from 'react-math-keyboard';
import '../../reusable.css';
import './AssignmentReport.css';
import AIAssignmentInsights from '../../components/aiInsights/AIAssignmentInsights';
import { safeLocalStorage } from '../../utils/safeStorage';
import { readableQuestion } from '../../utils/questionText';

function AssignmentReport() {
  const [allAnswers, setAllAnswers] = useState([]);
  const [result, setResult] = useState('');
  const [time, setTime] = useState('');
  const [assignmentData, setAssignmentData] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { studentID, assignmentID } = useParams();
  let number = 1;
  const isAuth = safeLocalStorage.getItem('O_authWEB');

  useEffect(() => {
    const handleGetAnswer = () => {
      getAnswers(
        setAllAnswers,
        setTime,
        setAssignmentData,
        setResult,
        setError,
        setLoading,
        studentID,
        assignmentID,
      );
    };
    if (isAuth) handleGetAnswer();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fallback: if API didn't return time, try localStorage (written by MyTimer)
  useEffect(() => {
    if (!time) {
      const stored =
        safeLocalStorage.getItem(`time:${assignmentID}`) || safeLocalStorage.getItem('time');
      if (stored) setTime(stored);
    }
  }, [time, assignmentID]);

  const formatTimeSpent = (timeStr) => {
    if (
      !timeStr ||
      timeStr === '0:00' ||
      timeStr === '0 00' ||
      timeStr === '00:00' ||
      timeStr === '—'
    ) {
      return 'Untimed';
    }
    if (timeStr.includes('m') || timeStr.includes('s')) return timeStr;

    const parts = timeStr.split(/[:\s]+/);
    if (parts.length === 2) {
      const minutes = parseInt(parts[0], 10) || 0;
      const seconds = parseInt(parts[1], 10) || 0;
      if (minutes === 0 && seconds === 0) return 'Untimed';
      return `${minutes}m ${seconds}s`;
    }
    return timeStr;
  };

  return (
    <>
      <MobileNav role="Teacher" />
      <Navbar />
      <div className="assignment-report-container">
        {loading ? (
          <DashboardLoading />
        ) : error ? (
          <div className="d-flex justify-content-center">
            <div className="error">{error}</div>
          </div>
        ) : (
          <div className="assignment-report-body">
            <table>
              <thead>
                <tr>
                  <th></th>
                  {/* <th>Question Picture</th> */}
                  <th>Question</th>
                  <th>Student Answer</th>
                  {/* <th>Second Answer</th> */}
                  {/* <th>Solution Steps</th> */}
                  <th>Status</th>
                  <th>Points</th>
                </tr>
              </thead>

              <tbody>
                {allAnswers?.map((item) => {
                  return (
                    <tr key={item._id}>
                      <td>{number++}</td>
                      <td>
                        <div className="d-flex justify-content-center">
                          <p className="question-assignment-title" dir="auto">
                            {readableQuestion(item.question)}
                          </p>
                        </div>
                      </td>
                      <td>
                        {item.firstAnswer ? (
                          <div className="mcq-answer assignment-report-answer">
                            <div className="mcq-answer-layout">
                              <input
                                className="d-none"
                                type="radio"
                                id="berries_1"
                                value={item.firstAnswer}
                                name="berries"
                              />
                              <MathInput size="small" initialLatex={item.firstAnswer} />
                              <div className="answer-layout"></div>
                            </div>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      {/* <td>{item.secondAnswer ? ... : '-'}</td> */}
                      {/* {item?.stepsPic ? <td onClick={() => openModelAnswer(item.stepsPic)}><img src={item.stepsPic} alt=''></img></td> : <td>-</td>} */}
                      {item.isCorrect ? (
                        <td className="success">Success</td>
                      ) : item.notAnswer ? (
                        <td className="wrong">Not Answered</td>
                      ) : (
                        <td className="wrong">Wrong</td>
                      )}
                      <td>
                        {item.isCorrect
                          ? `${item.questionPoints} From ${item.questionPoints}`
                          : `-${item.questionPoints}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Keep these if you still want them below; otherwise you can remove this block */}
            <div className="d-flex">
              <div className="result d-flex align-items-center">
                <h4>Result:</h4>
                <p>
                  {result}/{assignmentData?.totalPoints}
                </p>
              </div>
              <div className="timer d-flex align-items-center">
                <h4>Time:</h4>
                <p>{formatTimeSpent(time)}</p>
              </div>
            </div>

            {/* AI Diagnostics and Tutoring assistant */}
            {allAnswers && allAnswers.length > 0 && (
              <AIAssignmentInsights allAnswers={allAnswers} timeSpent={time} />
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default AssignmentReport;
