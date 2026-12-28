import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import MobileNav from '../../components/mobileNav/MobileNav';
import Navbar from '../../components/navbar/Navbar';
import './NotFound.css';

/** Every address that does not exist. */
function NotFound() {
  const { t } = useTranslation();
  return (
    <>
      <MobileNav />
      <Navbar />
      <main className="not-found">
        <p className="not-found-code">404</p>
        <h1>{t('notFound.title')}</h1>
        <p>{t('notFound.text')}</p>
        <Link to="/">{t('notFound.home')}</Link>
      </main>
    </>
  );
}

export default NotFound;
