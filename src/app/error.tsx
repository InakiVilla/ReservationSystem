"use client";

import { useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";

// Shown when a page cannot load its data, for example when the database is unreachable.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shop-page form-page">
      <main className="auth-page">
        <div className="page-heading">
          <div>
            <h1>Off the court</h1>
          </div>
          <p>Something went wrong loading this page. Try again in a moment.</p>
        </div>
        <Button variant="primary" size="lg" label="Try again" onClick={reset} />
      </main>
    </div>
  );
}
