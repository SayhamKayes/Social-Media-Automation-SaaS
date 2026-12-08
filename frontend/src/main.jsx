import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { initSecurityGuard } from './lib/securityGuard';
import { handleOAuthPopupCallback } from './lib/socialOAuth';

/* Initialize Anti-Inspect and Security Guard */
initSecurityGuard();

/* If this window is a Meta / LinkedIn OAuth callback popup, pass code to opener and close */
if (!handleOAuthPopupCallback()) {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
