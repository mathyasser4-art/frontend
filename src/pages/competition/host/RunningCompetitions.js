import React, { useEffect, useState } from 'react';
import { getTeacherCompetitions } from '../../../api/competition/competition.api';
import CompetitionBanner from '../../../components/openCompetitions/CompetitionBanner';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Way back for a host who closed the page of a competition that still goes on.
 * Takes no space when there is none.
 */
function RunningCompetitions() {
  const [competitions, setCompetitions] = useState([]);

  useEffect(() => {
    let isCurrent = true;
    getTeacherCompetitions().then((result) => {
      if (!isCurrent || result.message !== 'success') return;
      const yesterday = Date.now() - DAY_MS;
      setCompetitions(
        result.competitions.filter(
          ({ status, createdAt }) =>
            status === 'active' || (status === 'lobby' && new Date(createdAt) > yesterday),
        ),
      );
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <CompetitionBanner
      competitions={competitions.map((item) => ({
        ...item,
        path: `/teacher/competition/${item._id}`,
        isRunning: item.status === 'active',
        isJoined: true,
      }))}
    />
  );
}

export default RunningCompetitions;
