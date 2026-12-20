/**
 * Rule-based match score (PRD §2.3). Pure function: no DB access, fully unit-testable.
 * Weights: required skills 0.5 · preferred skills 0.2 · location/remote 0.1 · work type 0.1 · salary 0.1
 * NEVER include gender, age or any protected attribute here (regression-tested).
 */
export interface MatchSeeker {
  skills: Map<number, number>; // skillId -> level 1..5
  cityId: number | null;
  remotePreference: 'ONSITE' | 'HYBRID' | 'REMOTE' | 'ANY';
  workTypes: string[];
  expectedSalaryMin: number | null;
}
export interface MatchJob {
  skills: { skillId: number; required: boolean; minLevel: number }[];
  cityId: number | null;
  remoteType: 'ONSITE' | 'HYBRID' | 'REMOTE';
  workType: string;
  salaryMax: number | null;
  salaryHidden: boolean;
}
export interface MatchResult {
  score: number;
  breakdown: {
    required: number;
    preferred: number;
    location: number;
    workType: number;
    salary: number;
    missingRequired: number[];
  };
}

const coverage = (items: MatchJob['skills'], have: Map<number, number>) => {
  if (items.length === 0) return { value: 1, missing: [] as number[] };
  let sum = 0;
  const missing: number[] = [];
  for (const it of items) {
    const level = have.get(it.skillId);
    if (!level) {
      missing.push(it.skillId);
      continue;
    }
    sum += Math.min(1, level / Math.max(1, it.minLevel));
  }
  return { value: sum / items.length, missing };
};

export function computeMatch(seeker: MatchSeeker, job: MatchJob): MatchResult {
  const req = coverage(job.skills.filter((s) => s.required), seeker.skills);
  const pref = coverage(job.skills.filter((s) => !s.required), seeker.skills);

  let location = 0;
  if (job.remoteType === 'REMOTE' || (seeker.remotePreference === 'REMOTE' && job.remoteType !== 'ONSITE')) location = 1;
  else if (seeker.cityId && job.cityId && seeker.cityId === job.cityId) location = 1;
  else if (job.remoteType === 'HYBRID') location = 0.3;

  const workType = seeker.workTypes.length === 0 || seeker.workTypes.includes(job.workType) ? 1 : 0;

  let salary = 0.5;
  if (!job.salaryHidden && job.salaryMax && seeker.expectedSalaryMin) {
    salary = seeker.expectedSalaryMin <= job.salaryMax ? 1 : 0;
  }

  const total = 0.5 * req.value + 0.2 * pref.value + 0.1 * location + 0.1 * workType + 0.1 * salary;
  return {
    score: Math.round(total * 100),
    breakdown: {
      required: round2(req.value),
      preferred: round2(pref.value),
      location,
      workType,
      salary,
      missingRequired: req.missing,
    },
  };
}
const round2 = (n: number) => Math.round(n * 100) / 100;
