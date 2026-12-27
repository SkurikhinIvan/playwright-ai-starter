import { test as teardown } from '@app/fixtures';
import { removeTestAccount } from '@core/auth/accounts';
import { accounts } from '@app/accounts';

teardown('delete the throwaway test account', async ({ request, browser }) => {
  await removeTestAccount(accounts, { request, browser });
});
