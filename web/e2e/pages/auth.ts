// Page objects of the account pages: Log in, Sign up, Forgot password, Reset password, Account.
// Locators and actions only; the assertions are in the tests.
import type { Locator, Page } from '@playwright/test';
import { typeSecret } from '../support/sign-in';

export const homeHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Home' });
export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
// Home shows "Loading who owes you…" until its data has come.
export const homeLoading = (page: Page) => page.getByTestId('home-loading');

// The browser's own message for a field that is not valid ('' when it is valid).
export const validationMessage = (field: Locator) => field.evaluate((e) => (e as HTMLInputElement).validationMessage);
export const patternMismatch = (field: Locator) => field.evaluate((e) => (e as HTMLInputElement).validity.patternMismatch);

class AuthPage {
  readonly title;
  readonly error;
  readonly notice;
  readonly submit;
  constructor(readonly page: Page) {
    this.title = page.getByTestId('auth-title');
    this.error = page.getByTestId('auth-error');
    this.notice = page.getByTestId('auth-notice');
    this.submit = page.getByTestId('auth-submit-button');
  }
}

export class LoginPage extends AuthPage {
  readonly email;
  readonly password;
  readonly toggle;
  readonly forgot;
  readonly signUp;
  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel('Email');
    this.password = page.getByTestId('login-password-input');
    this.toggle = page.getByTestId('login-password-input-toggle');
    this.forgot = page.getByRole('link', { name: 'Forgot password?' });
    this.signUp = page.getByRole('link', { name: 'Sign up' });
  }
  async open() {
    await this.page.goto('/login');
  }
  // The made-up passwords of the case data (such as "Abc-123"), typed key by key as a person does. Never a real password.
  async typeCaseDataPassword(text: string) {
    await this.password.clear();
    await this.password.pressSequentially(text);
  }
  async logIn(email: string, password: string) {
    await this.email.fill(email);
    await typeSecret(this.password, password);
    await this.submit.click();
  }
  // For the length cases: the made-up text is typed as a person pastes it, so the field's limit applies.
  async pasteIntoPassword(text: string) {
    await this.password.fill(text);
  }
}

export class SignUpPage extends AuthPage {
  readonly name;
  readonly phone;
  readonly email;
  readonly password;
  readonly toggle;
  readonly checkEmailScreen;
  readonly checkEmailAddress;
  constructor(page: Page) {
    super(page);
    this.name = page.getByLabel('Name');
    this.phone = page.getByLabel('Phone');
    this.email = page.getByLabel('Email');
    this.password = page.getByTestId('signup-password-input');
    this.toggle = page.getByTestId('signup-password-input-toggle');
    this.checkEmailScreen = page.getByTestId('check-email-screen');
    this.checkEmailAddress = page.getByTestId('check-email-address');
  }
  async open() {
    await this.page.goto('/signup');
  }
  async fillAll(v: { name: string; phone: string; email: string; password: string }) {
    await this.name.fill(v.name);
    await this.phone.fill(v.phone);
    await this.email.fill(v.email);
    await typeSecret(this.password, v.password);
  }
  // The made-up passwords of the case data (such as "Ab1!x"), typed key by key as a person does: the browser checks a
  // minimum length only for typed text, so typeSecret (which sets the value) would hide the length rule. Never a real password.
  async typeCaseDataPassword(text: string) {
    await this.password.clear();
    await this.password.pressSequentially(text);
  }
  async pasteIntoPassword(text: string) {
    await this.password.fill(text);
  }
}

export class ForgotPage extends AuthPage {
  readonly email;
  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel('Email');
  }
  async open() {
    await this.page.goto('/forgot');
  }
  async send(email: string) {
    await this.email.fill(email);
    await this.submit.click();
  }
}

export class ResetPage extends AuthPage {
  readonly password;
  readonly expired;
  readonly newLink;
  constructor(page: Page) {
    super(page);
    this.password = page.getByTestId('reset-password-input');
    this.expired = page.getByTestId('reset-password-expired-message');
    this.newLink = page.getByTestId('reset-password-new-link-link');
  }
  async save(password: string) {
    await typeSecret(this.password, password);
    await this.submit.click();
  }
  // The made-up passwords of the case data (such as "Ab1!x"), typed key by key as a person does: the browser checks a
  // minimum length only for typed text, so typeSecret (which sets the value) would hide the length rule. Never a real password.
  async typeCaseDataPassword(text: string) {
    await this.password.clear();
    await this.password.pressSequentially(text);
  }
}

export class AccountPage {
  readonly name;
  readonly phone;
  readonly logOut;
  constructor(readonly page: Page) {
    this.name = page.getByLabel('Name');
    this.phone = page.getByLabel('Phone');
    this.logOut = page.getByRole('button', { name: 'Log out' });
  }
  async open() {
    await this.page.goto('/account');
  }
}

export class InvoicePage {
  readonly landlordName;
  readonly landlordPhone;
  constructor(readonly page: Page) {
    this.landlordName = page.getByTestId('invoice-sheet-landlord-name');
    this.landlordPhone = page.getByTestId('invoice-sheet-landlord-phone');
  }
}
