import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PayzenStoreProvider } from './context/PayzenStoreContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <PayzenStoreProvider>
      <App />
    </PayzenStoreProvider>
  </ErrorBoundary>
);
