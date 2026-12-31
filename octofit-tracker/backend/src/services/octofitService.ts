import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw Object.assign(new Error('Activity input must be an object'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input;
  const validationErrors: string[] = [];
  if (typeof userId !== 'string' || !Types.ObjectId.isValid(userId)) {
    validationErrors.push('userId: A valid user ID is required');
  }
  if (typeof teamId !== 'string' || !Types.ObjectId.isValid(teamId)) {
    validationErrors.push('teamId: A valid team ID is required');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    validationErrors.push('type: Activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    validationErrors.push('minutes: Positive minutes are required');
  }
  if (validationErrors.length > 0) {
    throw Object.assign(new Error(`Invalid activity fields: ${validationErrors.join('; ')}`), { status: 400 });
  }

  const activityType = typeof type === 'string' ? type.trim() : '';
  const [userExists, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.findOne({ _id: teamId }).lean(),
  ]);
  if (!userExists || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }
  const isMember = team.members.some((memberId) => memberId.toString() === userId);
  if (!isMember) {
    throw Object.assign(new Error('User is not a member of the selected team'), { status: 400 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: activityType,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw Object.assign(new Error('Team input must be an object'), { status: 400 });
  }

  const { name } = input;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }

  return Team.create({
    ...input,
    name: name.trim(),
    members: input.members ?? [],
  });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);

  const pointsByTeam = new Map<string, number>();
  for (const { _id, totalPoints } of pointTotals) {
    pointsByTeam.set(_id.toString(), totalPoints);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.totalPoints - a.totalPoints ||
        a.teamName.localeCompare(b.teamName),
    )
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail })
    .select('_id fitnessGoal')
    .lean();

  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  let workouts = await Workout.find({ focus: user.fitnessGoal.toLowerCase() }).lean();
  let reason = `This workout matches your ${user.fitnessGoal} fitness goal.`;

  if (workouts.length === 0) {
    const recentActivity = await Activity.findOne({ user: user._id })
      .sort({ occurredAt: -1 })
      .select('type')
      .lean();

    if (recentActivity) {
      const activityType = recentActivity.type.toLowerCase();
      const activityFocus = ['run', 'running', 'cycle', 'cycling', 'walk', 'walking'].includes(activityType)
        ? 'endurance'
        : activityType;
      workouts = await Workout.find({ focus: activityFocus }).lean();
      reason = `Suggested based on your recent ${recentActivity.type} activity.`;
    }
  }

  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
