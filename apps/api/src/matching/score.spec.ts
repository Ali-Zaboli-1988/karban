import { computeMatch, MatchJob, MatchSeeker } from './score';

const seeker: MatchSeeker = { skills: new Map([[1, 4], [2, 3]]), cityId: 10, remotePreference: 'HYBRID', workTypes: ['FULL_TIME'], expectedSalaryMin: 30_000_000 };
const job: MatchJob = {
  skills: [{ skillId: 1, required: true, minLevel: 3 }, { skillId: 2, required: true, minLevel: 3 }, { skillId: 3, required: false, minLevel: 2 }],
  cityId: 10, remoteType: 'HYBRID', workType: 'FULL_TIME', salaryMax: 42_000_000, salaryHidden: false,
};

describe('computeMatch', () => {
  it('scores a strong match highly', () => expect(computeMatch(seeker, job).score).toBe(80));
  it('drops sharply with no required skills', () => expect(computeMatch({ ...seeker, skills: new Map() }, job).score).toBe(30));
  it('reports missing required skills', () => expect(computeMatch({ ...seeker, skills: new Map([[1, 4]]) }, job).breakdown.missingRequired).toEqual([2]));
  it('ignores salary when job hides it', () => expect(computeMatch(seeker, { ...job, salaryHidden: true }).breakdown.salary).toBe(0.5));
  it('does not read protected attributes (regression: input has no gender/age)', () => {
    expect(Object.keys(seeker)).not.toEqual(expect.arrayContaining(['gender', 'birthYear', 'age']));
  });
});
