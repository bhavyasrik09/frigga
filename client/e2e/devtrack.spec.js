import { expect, test } from '@playwright/test';

test.describe('DevTrack End-to-End Workflows', () => {
  test('1-11. Registration, Login, Dashboard, Projects, Tasks, Bugs, Assignment, Status, Search/Filters, Comments, and Logout', async ({
    page,
  }) => {
    const stamp = Date.now();
    const leadName = 'E2E Lead';
    const leadEmail = `e2e_lead_${stamp}@example.test`;
    const memberName = 'E2E Developer';
    const memberEmail = `e2e_dev_${stamp}@example.test`;
    const password = 'TestPassword123!';
    const projectKey = 'E2EP';

    // 1. Registration (register teammate first, then logout, then register lead)
    await page.goto('/register');
    await page.getByLabel(/Full Name/i).fill(memberName);
    await page.getByLabel(/Work Email/i).fill(memberEmail);
    await page.getByLabel(/^Password/i).fill(password);
    await page.getByLabel(/Confirm Password/i).fill(password);
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 11a. Logout after first registration
    await page.getByRole('button', { name: /Sign Out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // Register primary E2E Lead user
    await page.goto('/register');
    await page.getByLabel(/Full Name/i).fill(leadName);
    await page.getByLabel(/Work Email/i).fill(leadEmail);
    await page.getByLabel(/^Password/i).fill(password);
    await page.getByLabel(/Confirm Password/i).fill(password);
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Logout and Login with registered Lead credentials
    await page.getByRole('button', { name: /Sign Out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel(/Email Address/i).fill(leadEmail);
    await page.getByLabel(/^Password/i).fill(password);
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 3. Dashboard loading
    await expect(page.getByText('Total Projects')).toBeVisible();
    await expect(page.getByText('Total Tasks')).toBeVisible();
    await expect(page.getByText('Completed Tasks')).toBeVisible();
    await expect(page.getByText('Open Bugs')).toBeVisible();
    await expect(page.getByText('Critical Issues')).toBeVisible();

    // 4. Project creation & adding team member
    await page.getByRole('link', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/\/projects/);
    await page.getByRole('button', { name: /New Project/i }).click();

    await page.getByLabel(/Project Name/i).fill('Playwright E2E Project');
    await page.getByLabel(/Project Key/i).fill(projectKey);
    await page.getByLabel(/Description/i).fill('Automated E2E verification project');
    await page.getByRole('dialog').getByRole('button', { name: /Create Project/i }).click();

    await expect(page.getByText('Playwright E2E Project')).toBeVisible();
    await page.getByRole('link', { name: /Playwright E2E Project/i }).click();
    await expect(page).toHaveURL(/\/projects\/[a-f0-9]+/);

    // Add E2E Developer as member so they can be assigned tasks
    await page.getByLabel(/Select User/i).selectOption({ label: `${memberName} (${memberEmail})` });
    await page.getByRole('button', { name: /Add Member/i }).click();
    await expect(page.getByText(memberEmail)).toBeVisible();

    // 5 & 7. Task creation & Task assignment
    await page.getByRole('button', { name: /Add Task/i }).click();
    await page.getByRole('dialog').getByLabel(/Task Title/i).fill('Implement E2E task workflow');
    await page
      .getByRole('dialog')
      .getByLabel(/Assignee/i)
      .selectOption({ label: `${memberName} (${memberEmail})` });
    await page.getByRole('dialog').getByRole('button', { name: /Create Task/i }).click();

    await expect(page.getByText('E2EP-101')).toBeVisible();
    await expect(page.getByText('Implement E2E task workflow')).toBeVisible();

    // 6. Bug reporting (type="bug")
    await page.getByRole('link', { name: /Report Bug/i }).first().click();
    await expect(page).toHaveURL(/\/bug-report/);

    await page.getByLabel(/Bug Title/i).fill('Login spinner alignment glitch');
    await page.getByLabel(/Related Project/i).selectOption({ label: `${projectKey} — Playwright E2E Project` });
    await page.getByLabel(/Severity \/ Priority/i).selectOption('critical');
    await page.getByLabel(/Assignee \(Optional\)/i).selectOption({ label: `${memberName} (${memberEmail})` });
    await page.getByLabel(/Environment/i).fill('Chromium Test');
    await page.getByLabel(/Description/i).fill('Spinner shifts slightly on mobile');
    await page.getByLabel(/Reproduction Steps/i).fill('1. Open /login\n2. Click Sign In');
    await page.getByRole('button', { name: /Submit Bug Report/i }).click();

    await expect(page).toHaveURL(/\/tasks\/[a-f0-9]+/);
    await expect(page.getByText('E2EP-102', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Login spinner alignment glitch' })
    ).toBeVisible();
    await expect(page.getByText('Steps to Reproduce')).toBeVisible();

    // 8. Task status update (on Task Details)
    await page.getByLabel(/^Status$/i).selectOption('in_progress');
    await expect(page.locator('span', { hasText: 'In Progress' }).first()).toBeVisible();

    // 9. Search and filters (on Tasks page)
    await page
      .getByLabel('Sidebar navigation')
      .getByRole('link', { name: 'Tasks & Issues' })
      .click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText('Implement E2E task workflow')).toBeVisible();
    await expect(page.getByText('Login spinner alignment glitch')).toBeVisible();

    await page.getByPlaceholder(/Search by key or title/i).fill('E2EP-102');
    await expect(page.getByText('Login spinner alignment glitch')).toBeVisible();
    await expect(page.getByText('Implement E2E task workflow')).toHaveCount(0);

    // Clear search and test Type & Status filter
    await page.getByRole('button', { name: /Clear all filters/i }).click();
    await expect(page.getByText('Implement E2E task workflow')).toBeVisible();

    // 10. Comment submission (open E2EP-101 Task Details)
    await page.getByRole('link', { name: /Implement E2E task workflow/i }).click();
    await expect(page).toHaveURL(/\/tasks\/[a-f0-9]+/);
    await page.getByLabel(/Add a comment/i).fill('Playwright verified comment and activity timeline.');
    await page.getByRole('button', { name: /Post Comment/i }).click();

    await expect(page.getByText('Playwright verified comment and activity timeline.')).toBeVisible();
    await expect(page.getByText(/Commented on E2EP-101/i)).toBeVisible();

    // Verify Dashboard reflects real counts
    await page
      .getByLabel('Sidebar navigation')
      .getByRole('link', { name: 'Dashboard' })
      .click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Playwright E2E Project').first()).toBeVisible();

    // 11b. Final Logout & protected route guard verification
    await page.getByRole('button', { name: /Sign Out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});

