"use client";

import { useEffect } from "react";

// Shown when a page cannot load its data, for example when the database is unreachable.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="app-shell app-shell--cream">
      <main className="auth-page">
        <div className="page-heading">
          <div>
            <h1>
              Off the
              <br />
              <span>court.</span>
            </h1>
          </div>
          <p>Something went wrong loading this page. Try again in a moment.</p>
        </div>
        <button type="button" className="ink-button" onClick={reset}>
          Try again
        </button>
      </main>
    </div>
  );
}
