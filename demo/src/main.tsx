import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app';
import './styles.css';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('The demo page is missing its #root element.');
}
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
