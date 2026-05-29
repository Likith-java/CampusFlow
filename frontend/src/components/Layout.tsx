import { Outlet } from 'react-router-dom'
import { FloatingPaths } from './ui/background-paths'
import Navbar from './Navbar'

export default function Layout() {
  return (
    <div className="relative min-h-screen">
      {/* Fixed animated background — covers every page */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-white dark:bg-neutral-950">
        <FloatingPaths position={1} />
        <FloatingPaths position={-1} />
      </div>

      {/* Scrollable content above */}
      <div className="relative z-10">
        <Navbar />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
