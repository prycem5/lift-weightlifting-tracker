describe ('smoke', () => {
  it('login page redirects for non PWA users', () => {
    cy.visit('/login');
    cy.url().should('not.include', 'login');
  })
});

describe ('smoke', () => {
  it('login page loads (PWA)', () => {
    cy.visitAsPwa('/login');
    cy.get('form').should('exist');
    cy.get('input[id="email-input"]').type('pmmarwolo04@gmail.com');
  })
});
