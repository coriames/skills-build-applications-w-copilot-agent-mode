import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.js';

function renderRoute(route: string) {
  return render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
}

const capabilities = [
  { route: '/activities', empty: { activities: [] }, emptyText: /no activities/i },
  { route: '/teams', empty: { teams: [] }, emptyText: /no teams/i },
  { route: '/leaderboard', empty: { leaderboard: [] }, emptyText: /no (leaderboard|rankings|scores)/i },
  { route: '/workouts', empty: { suggestions: [] }, emptyText: /no (workout|suggestions)/i },
];

describe('OctoFit presentation contract', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/activities') && init?.method === 'POST') {
        return new Response(JSON.stringify({ activity: { type: 'run', minutes: 30, points: 30 } }), { status: 201 });
      }
      if (url.includes('/api/activities')) return new Response(JSON.stringify({ activities: [{ type: 'run', minutes: 30, points: 30 }] }), { status: 200 });
      if (url.endsWith('/api/teams') && init?.method === 'POST') {
        return new Response(JSON.stringify({ team: { name: 'Codecats', mascot: 'Copilot', members: ['507f1f77bcf86cd799439011'] } }), { status: 201 });
      }
      if (url.includes('/api/teams')) return new Response(JSON.stringify({ teams: [{ name: 'Octocats', members: ['Mona'] }] }), { status: 200 });
      if (url.includes('/api/leaderboard')) {
        return new Response(JSON.stringify({ leaderboard: [
          { teamName: 'Robocats', totalPoints: 35, rank: 1 },
          { teamName: 'Octocats', totalPoints: 25, rank: 2 },
        ] }), { status: 200 });
      }
      if (/\/api\/workouts\/suggestions\/mona(%40|@)example\.com$/.test(url)) return new Response(JSON.stringify({ suggestions: [{ title: 'Intervals', reason: 'Build endurance' }] }), { status: 200 });
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 });
    }));
  });

  it('renders activity data from the API', async () => {
    renderRoute('/activities');
    expect(screen.getByRole('heading', { name: /activities/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/run/i)).toBeInTheDocument());
  });

  it('creates an activity using the API contract fields', async () => {
    renderRoute('/activities');
    fireEvent.change(screen.getByLabelText(/user id/i), { target: { value: '507f1f77bcf86cd799439011' } });
    fireEvent.change(screen.getByLabelText(/team id/i), { target: { value: '507f1f77bcf86cd799439012' } });
    fireEvent.change(screen.getByLabelText(/activity type/i), { target: { value: 'run' } });
    fireEvent.change(screen.getByLabelText(/minutes/i), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: /create activity/i }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/activities', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: '507f1f77bcf86cd799439011',
        teamId: '507f1f77bcf86cd799439012',
        type: 'run',
        minutes: 30,
      }),
    })));
    expect(await screen.findByText(/activity created successfully/i)).toBeInTheDocument();
  });

  it('lists team members from the API', async () => {
    renderRoute('/teams');
    expect(await screen.findByText('Octocats')).toBeInTheDocument();
    expect(screen.getByText(/Members: Mona/)).toBeInTheDocument();
  });

  it('creates a team with its name, mascot, and member IDs', async () => {
    renderRoute('/teams');
    fireEvent.change(screen.getByLabelText(/team name/i), { target: { value: 'Codecats' } });
    fireEvent.change(screen.getByLabelText(/mascot/i), { target: { value: 'Copilot' } });
    fireEvent.change(screen.getByLabelText(/member user ids/i), {
      target: { value: '507f1f77bcf86cd799439011, 507f1f77bcf86cd799439012' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create team/i }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/teams', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Codecats',
        mascot: 'Copilot',
        members: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
      }),
    })));
    expect(await screen.findByText(/team created successfully/i)).toBeInTheDocument();
    expect(screen.getAllByText('Codecats').length).toBeGreaterThan(0);
  });

  it('renders teams, leaderboard, and workout suggestions with accessible content', async () => {
    const teams = renderRoute('/teams');
    await waitFor(() => expect(screen.getByText(/Octocats/)).toBeInTheDocument());
    teams.unmount();
    const leaderboard = renderRoute('/leaderboard');
    await waitFor(() => expect(screen.getByText('35')).toBeInTheDocument());
    leaderboard.unmount();
    renderRoute('/workouts');
    await waitFor(() => expect(screen.getByText(/Intervals/)).toBeInTheDocument());
  });

  it('renders leaderboard entries in rank order', async () => {
    renderRoute('/leaderboard');
    const rows = await screen.findAllByRole('row');
    expect(rows[1]).toHaveTextContent(/1\s*Robocats\s*35/);
    expect(rows[2]).toHaveTextContent(/2\s*Octocats\s*25/);
  });

  it('requests workout suggestions for a specific user', async () => {
    renderRoute('/workouts');
    await waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/workouts\/suggestions\/mona(%40|@)example\.com$/)));
  });

  it('shows why each workout was recommended', async () => {
    renderRoute('/workouts');
    await waitFor(() => expect(screen.getByText(/Build endurance/)).toBeInTheDocument());
  });

  for (const capability of capabilities) {
    describe(capability.route, () => {
      it('announces a loading state while the API request is pending', () => {
        vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
        renderRoute(capability.route);
        expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
      });

      it('shows a meaningful empty state', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(capability.empty), { status: 200 })));
        renderRoute(capability.route);
        await waitFor(() => expect(screen.getByText(capability.emptyText)).toBeInTheDocument());
      });

      it('announces API failures as an accessible alert', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'Unavailable' }), { status: 503 })));
        renderRoute(capability.route);
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/unable|unavailable|error/i));
      });
    });
  }
});
