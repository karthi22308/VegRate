"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityServices {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        element: HTMLElement,
        options: {
          theme: "outline";
          size: "large";
          shape: "rect";
          text: "continue_with";
          width: number;
        }
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

let googleInitialized = false;
let activeCredentialHandler: ((credential: string) => Promise<void>) | null = null;
let activeErrorHandler: ((message: string) => void) | null = null;

export function GoogleSignInButton({
  onCredential,
  disabled = false,
}: {
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    activeCredentialHandler = onCredential;
    activeErrorHandler = setError;
    return () => {
      if (activeErrorHandler === setError) {
        activeCredentialHandler = null;
        activeErrorHandler = null;
      }
    };
  }, [onCredential]);

  const initializeButton = useCallback(() => {
    const element = containerRef.current;
    const google = window.google;
    if (!clientId || !element || !google) return;

    if (!googleInitialized) {
      google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (!credential) {
            activeErrorHandler?.("Google did not return an ID token. Please try again.");
            return;
          }
          const handler = activeCredentialHandler;
          if (!handler) return;
          activeErrorHandler?.("");
          void handler(credential).catch((cause: unknown) => {
            activeErrorHandler?.(
              cause instanceof Error ? cause.message : "Google sign-in failed. Please try again."
            );
          });
        },
      });
      googleInitialized = true;
    }

    element.replaceChildren();
    google.accounts.id.renderButton(element, {
      theme: "outline",
      size: "large",
      shape: "rect",
      text: "continue_with",
      width: Math.max(200, Math.floor(element.getBoundingClientRect().width)),
    });
  }, [clientId]);

  if (!clientId) {
    return (
      <p className="rounded-md border border-[#DDE6DF] px-4 py-3 text-center text-sm text-[#68736B] dark:border-[#28382E] dark:text-[#A1B0A6]">
        Google sign-in is unavailable until it is configured.
      </p>
    );
  }

  return (
    <div>
      <Script
        id="google-identity-services"
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={initializeButton}
        onError={() => setError("Google sign-in could not be loaded. Please try again later.")}
      />
      <div
        ref={containerRef}
        aria-label="Continue with Google"
        aria-disabled={disabled}
        className={disabled ? "pointer-events-none opacity-60" : undefined}
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
