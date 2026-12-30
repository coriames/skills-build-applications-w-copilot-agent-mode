import { useEffect, useState, type FormEvent } from 'react';
import { getJson, postJson } from '../api/client.js';

type Team = {
  _id?: string;
  name: string;
  mascot: string;
  members: string[];
};

type TeamForm = {
  name: string;
  mascot: string;
  memberIds: string;
};

const emptyForm: TeamForm = { name: '', mascot: '', memberIds: '' };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [form, setForm] = useState<TeamForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams: results }) => {
        if (active) setTeams(results);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : 'Unable to load teams.');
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
      const members = form.memberIds
        .split(',')
        .map((memberId) => memberId.trim())
        .filter(Boolean);
      const { team } = await postJson<{ team: Team }>('/api/teams', {
        name: form.name.trim(),
        mascot: form.mascot.trim(),
        members,
      });
      setTeams((current) => [team, ...current]);
      setForm(emptyForm);
      setSuccess('Team created successfully.');
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : 'Unable to create team.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>

        <form onSubmit={handleSubmit} className="mb-4">
          <div className="mb-3">
            <label className="form-label" htmlFor="team-name">Team name</label>
            <input
              className="form-control"
              id="team-name"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="team-mascot">Mascot</label>
            <input
              className="form-control"
              id="team-mascot"
              required
              value={form.mascot}
              onChange={(event) => setForm({ ...form, mascot: event.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="team-member-ids">Member user IDs (comma-separated, optional)</label>
            <input
              className="form-control"
              id="team-member-ids"
              value={form.memberIds}
              onChange={(event) => setForm({ ...form, memberIds: event.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving team...' : 'Create team'}
          </button>
        </form>

        {success && <p role="status">{success}</p>}
        {submitError && <p role="alert">Unable to create team: {submitError}</p>}
        {loadError && <p role="alert">Unable to load teams: {loadError}</p>}
        {loading && <p role="status">Loading teams...</p>}
        {!loading && !loadError && teams.length === 0 && <p>No teams are available.</p>}
        {!loading && !loadError && teams.length > 0 && (
          <ul className="list-group list-group-flush" aria-label="Teams">
            {teams.map((team, index) => (
              <li className="list-group-item px-0" key={team._id ?? `${team.name}-${index}`}>
                <h3 className="h5">{team.name}</h3>
                <p>Mascot: {team.mascot}</p>
                <p className="mb-0">
                  Members: {team.members.length > 0 ? team.members.join(', ') : 'No members yet.'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
