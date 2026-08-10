import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import styles from '../styles/global.module.css';

const Layout = () => {
  return (
    <div className={styles.appLayout}>
      <Sidebar />
      <div className={styles.mainContent}>
        <Header />
        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
