// SHIDA POS — root component (full React, no legacy runtime).
import { ToastProvider } from './lib/toast';
import { SessionProvider, useSession } from './context/SessionContext';
import Login from './components/auth/Login';
import Shell from './components/layout/Shell';

function Gate() {
  const { ready, user } = useSession();
  if (!ready) return <div className="min-h-screen w-full flex items-center justify-center bg-dark-950 text-gold-400"><i className="fa-solid fa-spinner fa-spin text-2xl"></i></div>;
  return user ? <Shell /> : <Login />;
}

export default function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </ToastProvider>
  );
}
