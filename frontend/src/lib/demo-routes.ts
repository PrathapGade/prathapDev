/**
 * Public demo paths — keep in sync with `backend/scripts/seed-demo.ts`
 * (`wefundyourfuture` + `virtual-education-loan-expo-india`).
 */
export const DEMO_TENANT_SLUG = 'wefundyourfuture';
export const DEMO_EVENT_SLUG = 'virtual-education-loan-expo-india';

export const demoTenantPath = `/t/${DEMO_TENANT_SLUG}`;
export const demoEventPath = `/t/${DEMO_TENANT_SLUG}/e/${DEMO_EVENT_SLUG}`;
export const demoEventSpatialPath = `${demoEventPath}/spatial`;
