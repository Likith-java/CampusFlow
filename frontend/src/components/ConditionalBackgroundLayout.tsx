import { useLocation } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import AnoAI from './ui/animated-shader-background';
import Navbar from './Navbar';

export default function ConditionalBackgroundLayout() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/';

  if (isAuthPage) {
    return <Outlet />;
  }

  return (
    <div className="relative min-h-screen">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <AnoAI />
      </div>
      <div className="relative z-10">
        <Navbar />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
