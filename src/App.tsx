import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthPage } from "./components/AuthPage";
import { Dashboard } from "./components/Dashboard";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { ToastContainer } from "./components/ToastContainer";

function AppShell() {
  const { user, isBootstrapping } = useAuth();

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <ToastContainer />
      <Header />

      <main className="flex-grow max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
        {isBootstrapping ? (
          <div className="flex items-center justify-center py-20 text-sm font-bold text-slate-500">
            Memulihkan sesi CAKRA-TKA...
          </div>
        ) : user ? (
          <Dashboard />
        ) : (
          <AuthPage />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ToastProvider>
  );
}
