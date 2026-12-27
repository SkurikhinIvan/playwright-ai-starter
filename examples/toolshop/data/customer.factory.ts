/**
 * Test data factory: builds realistic, unique customers with Faker.
 * Every test gets its own data, so tests never fight over shared records.
 */
import { faker } from '@faker-js/faker';
import { uniqueId } from '@core/utils/unique';

export interface NewCustomer {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  dob: string;
  address: { street: string; city: string; state: string; country: string; postal_code: string };
}

export function buildCustomer(overrides: Partial<NewCustomer> = {}): NewCustomer {
  const first = faker.person.firstName();
  const last = faker.person.lastName();
  return {
    first_name: first,
    last_name: last,
    // example.com is reserved for testing, so these addresses never reach a real inbox.
    email: `${uniqueId(first.toLowerCase())}@example.com`,
    password: `Pw!${faker.string.alphanumeric(10)}9a`,
    phone: faker.string.numeric(10),
    dob: faker.date.birthdate({ mode: 'age', min: 21, max: 70 }).toISOString().slice(0, 10),
    address: {
      street: faker.location.streetAddress(),
      city: faker.location.city(),
      state: faker.location.state({ abbreviated: true }),
      country: 'US',
      postal_code: faker.location.zipCode('#####'),
    },
    ...overrides,
  };
}
