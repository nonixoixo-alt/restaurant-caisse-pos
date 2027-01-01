import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import LandingPage from './LandingPage.tsx';
import './index.css';

const isElectron = (
  window as Window & {
    electronAPI?: { isElectron?: boolean }
  }
).electronAPI?.isElectron === true;

createRoot(document.getElementById('root')!).render(
  isElectron ? <App /> : <LandingPage />
);
