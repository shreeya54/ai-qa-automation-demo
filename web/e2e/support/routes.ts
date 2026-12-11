// Every page of the app. The every-page tests run on each one, and coverage.spec.ts fails when the app links to a page that is not here.
import type { APIRequestContext } from '@playwright/test';

// What `at` gets: `seed` makes data as anybody, `me` is the person on the page, `cleanup` removes what was made.
export type Make = { seed: APIRequestContext; me: APIRequestContext; cleanup: (undo: () => Promise<unknown>) => void };
export type Refusal = { url?: RegExp; text?: string }; // where others are sent, and what they see

export type Route = {
  path: string; // '/invoices' or '/invoices/:id'
  name: string;
  heading: string | RegExp; // what proves that this page, and not another one, is shown
  roles: string[]; // who may open it; [] means everybody, also signed out
  at?: (make: Make) => Promise<string>; // a real address for a path with :id, with data made for this test
  // What the requirements say others get. Leave it out when no source says it, and ask.
  refused?: { signedOut?: Refusal; otherRole?: Refusal };
  mask?: string[]; // selectors of what changes by itself, such as dates, in screenshots
  allow?: Record<string, string>; // selector: why the layout check may skip it
  limits?: { ttfb?: number; lcp?: number; load?: number; cls?: number }; // milliseconds (cls: score); only limits that a person set
};

// One role: the landlord (qa/context.md; the first version has no tenant or staff logins).
export const roles: string[] = ['landlord'];

// R_006: every app page is behind the login, so a signed-out visitor is sent to /login.
const behindLogin = { signedOut: { url: /\/login$/ } };

export const routes: Route[] = [
  { path: '/login', name: 'Log in', heading: 'Welcome back', roles: [] },
  { path: '/signup', name: 'Sign up', heading: 'Create your account', roles: [] },
  { path: '/forgot', name: 'Forgot password', heading: 'Forgot password?', roles: [] },
  { path: '/', name: 'Home', heading: 'Home', roles: ['landlord'], refused: behindLogin },
  { path: '/buildings', name: 'Buildings', heading: 'Buildings', roles: ['landlord'], refused: behindLogin },
  { path: '/buildings/new', name: 'Add building', heading: 'Add building', roles: ['landlord'], refused: behindLogin },
  { path: '/tenants', name: 'Tenants', heading: 'Tenants', roles: ['landlord'], refused: behindLogin },
  { path: '/tenants/new', name: 'Add tenant', heading: 'Add tenant', roles: ['landlord'], refused: behindLogin },
  { path: '/pay', name: 'Record payment', heading: 'Record payment', roles: ['landlord'], refused: behindLogin },
  { path: '/account', name: 'Account', heading: 'Account', roles: ['landlord'], refused: behindLogin },
];

// Links that the coverage test does not follow, because opening them changes something.
export const doNotOpen = /log-?_?out|sign-?_?out|delete|remove|unsubscribe|export|download/i;
