import { faker } from '@faker-js/faker';

/** A made-up password with exactly this many characters, for the password length rules. */
export function buildPassword(length: number): string {
  return faker.internet.password({ length });
}
