import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyTheme, resolveTheme } from './themes';
import { hideUntilFontsReady } from './themes/fontGate';

const theme = resolveTheme();
applyTheme(theme);
hideUntilFontsReady();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);
root.render(
  <React.StrictMode>
    <App theme={theme} />
  </React.StrictMode>,
);
