/** @format */

import './index.css';

import { onReady } from '@overseer-studio/sdk';
import { createRoot } from 'react-dom/client';

import App from './App';

onReady(({ detail: { state } }) => {
  const root = createRoot(document.getElementById('app') as HTMLDivElement);
  root.render(<App initialState={state} />);
});
