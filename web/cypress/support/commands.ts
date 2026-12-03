/// <reference types="cypress" />
// ***********************************************
// This example commands.ts shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })
//
// declare global {
//   namespace Cypress {
//     interface Chainable {
//       login(email: string, password: string): Chainable<void>
//       drag(subject: string, options?: Partial<TypeOptions>): Chainable<Element>
//       dismiss(subject: string, options?: Partial<TypeOptions>): Chainable<Element>
//       visit(originalFn: CommandOriginalFn, url: string, options: Partial<VisitOptions>): Chainable<Element>
//     }
//   }
// }

Cypress.Commands.add('visitAsPwa', (path: string) => {
  cy.viewport('iphone-x');
  cy.visit(path, {
    onBeforeLoad(win) {
      // Standard check: window.matchMedia('(display-mode: standalone)')
      const orig = win.matchMedia.bind(win);
      cy.stub(win, 'matchMedia').callsFake((query: string) =>
        query.includes('display-mode: standalone')
          ? ({
              matches: true,
              media: query,
              addEventListener() {},
              removeEventListener() {},
              addListener() {},
              removeListener() {},
            } as unknown as MediaQueryList)
          : orig(query)
      );

      // iOS Safari check: navigator.standalone
      Object.defineProperty(win.navigator, 'standalone', {
        value: true,
        configurable: true,
      });
    },
  });
});

declare global {
  namespace Cypress {
    interface Chainable {
      visitAsPwa(path: string): Chainable<void>;
    }
  }
}

export {};