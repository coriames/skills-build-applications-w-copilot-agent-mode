import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type WorkoutSuggestion = {
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason: string;
};

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ suggestions: WorkoutSuggestion[] }>(
      `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
    )
      .then(({ suggestions: results }) => {
        if (active) setSuggestions(results);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Unable to load workout suggestions.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {!loading && error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {!loading && !error && suggestions.length === 0 && <p>No workout suggestions are available.</p>}
        {!loading && !error && suggestions.length > 0 && (
          <ul className="list-group list-group-flush">
            {suggestions.map((suggestion, index) => {
              const details = [
                suggestion.focus,
                suggestion.minutes ? `${suggestion.minutes} minutes` : undefined,
                suggestion.difficulty,
              ].filter(Boolean);

              return (
                <li className="list-group-item px-0" key={`${suggestion.title}-${index}`}>
                  <h3 className="h5">{suggestion.title}</h3>
                  {details.length > 0 && <p>{details.join(' · ')}</p>}
                  <p className="mb-0"><strong>Why recommended:</strong> {suggestion.reason}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
