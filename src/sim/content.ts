import { z } from 'zod';
import baseline from './baseline.json';

const dateSchema = z.iso.date();
const sourceSchema = z.object({
  title: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
  checked: dateSchema,
});
const ruleSchema = z.object({
  name: z.string(),
  jurisdiction: z.string(),
  effectiveFrom: dateSchema.nullable(),
  sources: z.array(z.string()).min(1),
  treatment: z.enum(['legal constraint', 'gameplay abstraction']),
  detail: z.string(),
});
export const sectors = ['federal', 'state', 'city', 'private'] as const;
const officeSchema = z.object({
  agency: z.string(),
  junior: z.string(),
  senior: z.string(),
  pay: z.number().int().positive(),
  caseName: z.string(),
  record: z.string(),
  missing: z.string(),
  recommendation: z.string(),
  approver: z.string(),
  source: z.string(),
});
const regionSchema = z.object({
  id: z.string(),
  name: z.string(),
  home: z.string(),
  housing: z.number().int().positive(),
  offices: z.object({
    federal: officeSchema, state: officeSchema, city: officeSchema, private: officeSchema,
  }),
});
export const contentSchema = z.object({
  id: z.string(),
  cutoff: dateSchema,
  sources: z.record(z.string(), sourceSchema),
  rules: z.record(z.string(), ruleSchema),
  regions: z.array(regionSchema).min(1),
}).superRefine((pack, ctx) => {
  const invalidSources = [
    ...Object.values(pack.rules).flatMap(rule => rule.sources),
    ...pack.regions.flatMap(region => sectors.map(sector => region.offices[sector].source)),
  ].filter(source => !Object.hasOwn(pack.sources, source));
  if (invalidSources.length) {
    ctx.addIssue({ code: 'custom', message: 'Missing source IDs: ' + invalidSources.join(', ') });
  }
  if (new Set(pack.regions.map(region => region.id)).size !== pack.regions.length) {
    ctx.addIssue({ code: 'custom', message: 'Region IDs must be unique.' });
  }
});
export const pack = contentSchema.parse(baseline);
export type Region = z.infer<typeof regionSchema>;
export type Sector = typeof sectors[number];
export const sectorNames: Record<Sector, string> = {
  federal: 'Federal', state: 'State', city: 'Local', private: 'Private',
};

export function regionById(id: string): Region {
  const region = pack.regions.find(candidate => candidate.id === id);
  if (!region) throw new Error('Unknown region: ' + id);
  return region;
}
