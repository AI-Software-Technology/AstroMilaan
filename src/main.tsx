import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/common/AppErrorBoundary';
import './index.css';

function renderBootFallback(container: HTMLElement | null, error: unknown): void {
  const message = error instanceof Error ? error.message : 'Initialization failed.';
  if (import.meta.env.DEV) {
    console.error('[ASTRO MILAAN] Application startup failed:', error);
  }
  const target = container || document.body;
  if (!target) return;

  target.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.className =
    'min-h-screen flex items-center justify-center bg-neutral-50 px-6 py-12 text-neutral-900';

  const card = document.createElement('div');
  card.className =
    'max-w-lg w-full rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm text-center';

  const brand = document.createElement('p');
  brand.className = 'text-xs font-semibold uppercase tracking-[0.2em] text-rose-700 mb-2';
  brand.textContent = 'ASTRO MILAAN';

  const heading = document.createElement('h1');
  heading.className = 'text-2xl font-semibold text-neutral-900 mb-3';
  heading.textContent = 'Unable to start the application';

  const description = document.createElement('p');
  description.className = 'text-sm text-neutral-600 mb-6';
  description.textContent =
    'Something prevented the page from loading cleanly. Please reload to try again.';

  card.append(brand, heading, description);

  if (import.meta.env.DEV) {
    const devBox = document.createElement('pre');
    devBox.className =
      'mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs text-rose-900 whitespace-pre-wrap break-words';
    devBox.textContent = message;
    card.appendChild(devBox);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className =
    'rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 cursor-pointer';
  button.textContent = 'Reload Page';
  button.addEventListener('click', () => window.location.reload());

  card.appendChild(button);
  wrapper.appendChild(card);
  target.appendChild(wrapper);
}

const rootElement = document.getElementById('root');

try {
  if (!rootElement) {
    throw new Error('Root mount container (#root) was not found in index.html.');
  }
  createRoot(rootElement).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
} catch (err) {
  renderBootFallback(rootElement, err);
}
