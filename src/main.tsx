import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppDataProvider } from '@/core/storage/AppDataContext';
import { I18nProvider } from '@/core/i18n';
import { ToastProvider } from '@/components/ui/Toast';
import { router } from '@/app/router';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root was not found');

createRoot(container).render(
  <StrictMode>
    <AppDataProvider>
      <I18nProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </I18nProvider>
    </AppDataProvider>
  </StrictMode>,
);
