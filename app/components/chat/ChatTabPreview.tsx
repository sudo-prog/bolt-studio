import { useEffect, useRef, useState } from 'react';
import { classNames } from '~/utils/classNames';
import React from 'react';

export interface ChatTabPreviewProps {
  /** The URL to load inside the iframe preview. */
  url: string;
  /** Optional extra classNames applied to the preview container. */
  className?: string;
  /** Maximum time (in ms) to wait for the iframe to load before surfacing an error. */
  timeoutMs?: number;
}

type LoadStatus = 'loading' | 'loaded' | 'error';

export const ChatTabPreview: React.FC<ChatTabPreviewProps> = ({
  url,
  className,
  timeoutMs = 15000,
}) => {
  const [status, setStatus] = useState<LoadStatus>(url ? 'loading' : 'error');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    // Reset state for a new url.
    setStatus(url ? 'loading' : 'error');
    setErrorMessage(null);

    if (!url) {
      setErrorMessage('No URL provided.');
      return;
    }

    // Validate the URL format up front so we don't render a broken iframe.
    try {
      new URL(url);
    } catch {
      setStatus('error');
      setErrorMessage('The URL entered is invalid.');
      return;
    }

    const frame = iframeRef.current;
    if (frame) {
      frame.onload = () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        setStatus('loaded');
      };
      frame.onerror = () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        setStatus('error');
        setErrorMessage('Failed to load the preview. Please check the URL and try again.');
      };
    }

    // Fallback error if the page never reports a load event.
    timeoutRef.current = setTimeout(() => {
      setStatus('error');
      setErrorMessage('The preview is taking too long to respond. Please try again.');
    }, timeoutMs);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [url, timeoutMs]);

  const renderContent = () => {
    if (status === 'error') {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3 text-center p-6">
          <div className="i-ph:warning-duotone text-4xl text-bolt-elements-textTertiary" />
          <p className="text-sm text-bolt-elements-textSecondary">{errorMessage ?? 'Something went wrong.'}</p>
        </div>
      );
    }

    return (
      <>
        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center bg-bolt-elements-background-depth-2">
            <div className="i-svg-spinners:90-ring-with-bg text-bolt-elements-loader-progress text-3xl animate-spin" />
            <p className="text-sm text-bolt-elements-textSecondary">Loading preview…</p>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={url}
          title="Tab preview"
          className={classNames(
            'absolute inset-0 w-full h-full border-0',
            status === 'loaded' ? 'block' : 'hidden',
          )}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        />
      </>
    );
  };

  return (
    <div
      className={classNames(
        'relative flex items-center justify-center bg-bolt-elements-background-depth-2 rounded-lg border border-bolt-elements-borderColor overflow-hidden',
        className,
      )}
    >
      {renderContent()}
    </div>
  );
};
