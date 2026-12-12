'use client';

import { useEffect } from 'react';

export default function ConsoleManager() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Intercept browser extension port disconnects and unhandled third-party rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const message = reason?.message || (typeof reason === 'string' ? reason : '');
      const isExtensionError =
        message.includes('message channel closed before a response was received') ||
        message.includes('listener indicated an asynchronous response') ||
        message.includes('Extension context invalidated') ||
        message.includes('Receiving end does not exist');

      if (isExtensionError || (reason && typeof reason === 'object' && !('stack' in reason) && !('message' in reason))) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return null;
}
