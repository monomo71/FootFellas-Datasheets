import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { GalleryPage } from './pages/GalleryPage';
import { MailPage } from './pages/MailPage';
import { MailTemplatesPage } from './pages/MailTemplatesPage';
import { PublicGalleryPage } from './pages/PublicGalleryPage';
import { UsersPage } from './pages/UsersPage';
import { useAuth } from './auth/AuthContext';

export default function App() {
  const location = useLocation();
  const { auth } = useAuth();

  if (location.pathname === '/public-gallery') {
    return (
      <>
        <Routes>
          <Route path="/public-gallery" element={<PublicGalleryPage />} />
        </Routes>
        <Toaster richColors position="top-right" />
      </>
    );
  }

  if (!auth) {
    return (
      <>
        <Routes>
          <Route path="/public-gallery" element={<PublicGalleryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster richColors position="top-right" />
      </>
    );
  }

  return (
    <>
      <Layout>
        <Routes>
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/public-gallery" element={<PublicGalleryPage />} />
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/mail" element={<MailPage />} />
          <Route path="/mail-templates" element={<MailTemplatesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <Toaster richColors position="top-right" />
    </>
  );
}
