import React from 'react';
import CompetitionBanner from './CompetitionBanner';
import useOpenCompetitions from './useOpenCompetitions';

/** The competitions a student can join now, or go back to. */
function OpenCompetitions({ whenEmpty = null }) {
  const competitions = useOpenCompetitions();
  if (!competitions) return null;
  if (competitions.length === 0) return whenEmpty;
  return (
    <CompetitionBanner
      competitions={competitions.map((item) => ({
        ...item,
        path: `/student/competition/${item._id}`,
        isRunning: item.status === 'active',
        isJoined: item.joined,
      }))}
    />
  );
}

export default OpenCompetitions;
