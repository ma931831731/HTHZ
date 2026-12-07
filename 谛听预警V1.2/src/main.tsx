import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

// Ensure URL explicitly uses hash format (#/...) on initial load, mapping pathname to hash if present
if (!window.location.hash) {
  const initialPath = window.location.pathname.replace(/^\/+/, '') || '';
  const targetHash = initialPath ? `#/${initialPath}` : '#/';
  window.history.replaceState(null, '', `${targetHash}${window.location.search}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
