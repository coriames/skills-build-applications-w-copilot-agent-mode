import { useEffect, useState, type FormEvent } from 'react';
import { getJson, postJson } from '../api/client.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
};

type ActivityForm = {
  userId: string;
  teamId: string;
  type: string;
  minutes: string;
};

const emptyForm: ActivityForm = { userId: '', teamId: '', type: '', minutes: '' };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [form, setForm] = useState<ActivityForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then(({ activities: results }) => {
        if (active) setActivities(results);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : 'Unable to load activities.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSuccess(null);

    try {
      const { activity } = await postJson<{ activity: Activity }>('/api/activities', {
        userId: form.userId.trim(),
        teamId: form.teamId.trim(),
        type: form.type.trim(),
        minutes: Number(form.minutes),
      });
      setActivities((current) => [activity, ...current]);
      setForm(emptyForm);
      setSuccess('Activity created successfully.');
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : 'Unable to create activity.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>

        <form onSubmit={handleSubmit} className="mb-4">
          <div className="mb-3">
            <label className="form-label" htmlFor="activity-user-id">User ID</label>
            <input
              className="form-control"
              id="activity-user-id"
              required
              value={form.userId}
              onChange={(event) => setForm({ ...form, userId: event.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="activity-team-id">Team ID</label>
            <input
              className="form-control"
              id="activity-team-id"
              required
              value={form.teamId}
              onChange={(event) => setForm({ ...form, teamId: event.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="activity-type">Activity type</label>
            <input
              className="form-control"
              id="activity-type"
              required
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="activity-minutes">Minutes</label>
            <input
              className="form-control"
              id="activity-minutes"
              type="number"
              min="0.1"
              step="any"
              required
              value={form.minutes}
              onChange={(event) => setForm({ ...form, minutes: event.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving activity...' : 'Create activity'}
          </button>
        </form>

        {success && <p role="status">{success}</p>}
        {submitError && <p role="alert">Unable to create activity: {submitError}</p>}
        {loadError && <p role="alert">Unable to load activities: {loadError}</p>}
        {loading && <p role="status">Loading activities...</p>}
        {!loading && !loadError && activities.length === 0 && <p>No activities are available.</p>}
        {!loading && !loadError && activities.length > 0 && (
          <ul className="list-group list-group-flush" aria-label="Activity records">
            {activities.map((activity, index) => (
              <li className="list-group-item px-0" key={activity._id ?? `${activity.type}-${activity.occurredAt ?? index}`}>
                <strong>{activity.type}</strong> · {activity.minutes} minutes · {activity.points} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
