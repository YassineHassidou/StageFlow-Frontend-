import { Route, Routes } from 'react-router-dom';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import EtudiantHome from './pages/EtudiantHome.jsx';
import EntrepriseHome from './pages/EntrepriseHome.jsx';
import AdminHome from './pages/AdminHome.jsx';
import EtudiantOffresPage from './pages/EtudiantOffresPage.jsx';
import OffreDetailPage from './pages/OffreDetailPage.jsx';
import EntrepriseOffresPage from './pages/EntrepriseOffresPage.jsx';
import OffreFormPage from './pages/OffreFormPage.jsx';
import EtudiantCandidaturesPage from './pages/EtudiantCandidaturesPage.jsx';
import EntrepriseCandidaturesPage from './pages/EntrepriseCandidaturesPage.jsx';
import AppLayout from './components/AppLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import EtudiantProfilPage from './pages/EtudiantProfilPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AdminOffresPage from './pages/AdminOffresPage.jsx';
import AdminCandidaturesPage from './pages/AdminCandidaturesPage.jsx';

export default function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/etudiant" element={<ProtectedRoute allowedRoles={['ETUDIANT']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<EtudiantHome />} />
        <Route path="offres" element={<EtudiantOffresPage />} />
        <Route path="offres/:id" element={<OffreDetailPage />} />
        <Route path="candidatures" element={<EtudiantCandidaturesPage />} />
        <Route path="profil" element={<EtudiantProfilPage />} />
      </Route>
      <Route path="/entreprise" element={<ProtectedRoute allowedRoles={['ENTREPRISE']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<EntrepriseHome />} />
        <Route path="offres" element={<EntrepriseOffresPage />} />
        <Route path="offres/nouvelle" element={<OffreFormPage mode="creation" />} />
        <Route path="offres/:id/modifier" element={<OffreFormPage mode="edition" />} />
        <Route path="candidatures" element={<EntrepriseCandidaturesPage />} />
      </Route>
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<AdminHome />} />
        <Route path="offres" element={<AdminOffresPage />} />
        <Route path="candidatures" element={<AdminCandidaturesPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </ErrorBoundary>
  );
}
