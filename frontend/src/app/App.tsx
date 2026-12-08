import { AppProviders } from './providers';
import { AppRouter } from './router';
import { ToastContainer } from '../components/ui/Toast';

export function App() {
  return (
    <AppProviders>
      <AppRouter />
      <ToastContainer />
    </AppProviders>
  );
}

export default App;
