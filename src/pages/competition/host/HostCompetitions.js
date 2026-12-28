import React from 'react';
import MobileNav from '../../../components/mobileNav/MobileNav';
import Navbar from '../../../components/navbar/Navbar';
import CompetitionList from './CompetitionList';

/** /teacher/competitions: for hosts without a teacher dashboard, like a school. */
function HostCompetitions() {
  return (
    <div className="battle battle-theme is-host">
      <MobileNav />
      <Navbar />
      <main className="battle-page">
        <CompetitionList />
      </main>
    </div>
  );
}

export default HostCompetitions;
