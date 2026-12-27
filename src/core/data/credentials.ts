import { faker } from '@faker-js/faker';

export interface MadeUpCredentials {
  username: string;
  email: string;
  password: string;
}

/**
 * Login details that belong to no real account, for "wrong login" tests.
 * Never try wrong passwords on a real or shared account: many sites lock it after a few tries,
 * which breaks everyone else's tests (see knowledge/guardrails.md).
 *
 *   const nobody = buildMadeUpCredentials();
 *   await loginPage.logIn(nobody.email, nobody.password);
 */
export function buildMadeUpCredentials(): MadeUpCredentials {
  const username = `nobody_${faker.string.alphanumeric(8).toLowerCase()}`;
  return {
    username,
    email: `${username}@example.com`,
    password: faker.internet.password({ length: 14 }),
  };
}
