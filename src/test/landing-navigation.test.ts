import { describe, expect, it } from 'vitest';
import { landingNavigation } from '@/components/landing/landingNavigation';

describe('landing navigation', () => {
  it('keeps the student menu labels in the requested order without pricing', () => {
    expect(landingNavigation.student.map((group) => group.label)).toEqual([
      'Product',
      'Solution',
      'Marketplace & Tools',
      'Resources',
    ]);
    expect(landingNavigation.student.some((group) => group.label === 'Pricing')).toBe(false);
  });

  it('keeps Business pricing between Business and Resources', () => {
    expect(landingNavigation.owner.map((group) => group.label)).toEqual([
      'Product',
      'Solution',
      'Business',
      'Pricing',
      'Resources',
    ]);
    const pricing = landingNavigation.owner.find((group) => group.label === 'Pricing');
    expect(pricing?.direct).toBe(true);
    expect(pricing?.items[0].to).toBe('#pricing');
    expect(pricing?.items[0].description).toContain('₹99/month');
    expect(pricing?.items[0].description).toContain('3-month free trial');
  });

  it('links resources to real blog, tutorial, help, and meeting destinations', () => {
    const studentDestinations = landingNavigation.student.flatMap((group) => group.items.map((item) => item.to));
    const ownerDestinations = landingNavigation.owner.flatMap((group) => group.items.map((item) => item.to));

    expect(studentDestinations).toEqual(expect.arrayContaining(['/blog', '/help/getting-started', '/help/troubleshooting']));
    expect(ownerDestinations).toEqual(expect.arrayContaining(['/blog', '/help/owners', '/help/troubleshooting', '/admin/book-meeting']));
  });
});
