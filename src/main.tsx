import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { listenForInstall } from './utils/install';

listenForInstall();

// Tras publicar una versión nueva, una pestaña vieja pide archivos que ya no existen: se recarga una vez.
window.addEventListener('vite:preloadError', (e) => {
  try {
    const last = Number(sessionStorage.getItem('bizly-recarga') || 0);
    if (Date.now() - last < 30000) return;
    sessionStorage.setItem('bizly-recarga', String(Date.now()));
  } catch {
    return;
  }
  e.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
