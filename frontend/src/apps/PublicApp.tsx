import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { HomePage } from '../pages/public/HomePage';
import { AboutPage } from '../pages/public/AboutPage';
import { AcademicsPage } from '../pages/public/AcademicsPage';
import { InfrastructurePage } from '../pages/public/InfrastructurePage';
import { FacultyPage } from '../pages/public/FacultyPage';
import { GalleryPage } from '../pages/public/GalleryPage';
import { AchievementsPage } from '../pages/public/AchievementsPage';
import { NoticeBoardPage } from '../pages/public/NoticeBoardPage';
import { NoticeDetailPage } from '../pages/public/NoticeDetailPage';
import { ContactPage } from '../pages/public/ContactPage';

export const PublicApp: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/academics" element={<AcademicsPage />} />
          <Route path="/infrastructure" element={<InfrastructurePage />} />
          <Route path="/faculty" element={<FacultyPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/notices" element={<NoticeBoardPage />} />
          <Route path="/notices/:id" element={<NoticeDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default PublicApp;
