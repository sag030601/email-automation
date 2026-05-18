import './commands'

Cypress.on('uncaught:exception', () => {
  return false
})

beforeEach(() => {
  cy.clearLocalStorage()
})
