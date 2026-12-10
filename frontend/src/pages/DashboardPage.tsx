import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import MenuManager from '../components/dashboard/MenuManager';
import AppearanceEditor from '../components/dashboard/AppearanceEditor';
import QrStudio from '../components/dashboard/QrStudio';

export default function DashboardPage() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Navigate to="menu" replace />} />
        <Route path="menu" element={<MenuManager />} />
        <Route path="appearance" element={<AppearanceEditor />} />
        <Route path="qr" element={<QrStudio />} />
        <Route path="*" element={<Navigate to="menu" replace />} />
      </Route>
    </Routes>
  );
}
