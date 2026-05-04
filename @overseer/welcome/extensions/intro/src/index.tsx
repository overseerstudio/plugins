/** @format */

import './index.css';

import { onReady } from '@overseer-studio/sdk';
import { createRoot } from 'react-dom/client';

import App from './App';

onReady(({ detail: { config, extensionId, language } }) => {
  const root = createRoot(document.getElementById('app') as HTMLDivElement);
  root.render(<App config={config} extensionId={extensionId} language={language} />);
});
