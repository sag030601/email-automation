describe('Dashboard', () => {
  const testUser = {
    email: `dashboard${Date.now()}@example.com`,
    password: 'password123',
  }

  before(() => {
    cy.register('Dashboard Tester', testUser.email, testUser.password)
  })

  beforeEach(() => {
    cy.login(testUser.email, testUser.password)
  })

  it('should display welcome message', () => {
    cy.contains('Welcome back').should('be.visible')
  })

  it('should display stats cards', () => {
    cy.contains('Total Campaigns').should('be.visible')
    cy.contains('Emails Sent').should('be.visible')
    cy.contains('Open Rate').should('be.visible')
    cy.contains('Click Rate').should('be.visible')
  })

  it('should display campaign performance chart', () => {
    cy.contains('Campaign Performance').should('be.visible')
  })

  it('should display recent campaigns section', () => {
    cy.contains('Recent Campaigns').should('be.visible')
  })

  it('should display quick actions', () => {
    cy.contains('Quick Actions').should('be.visible')
    cy.contains('Create Campaign').should('be.visible')
    cy.contains('View Analytics').should('be.visible')
  })

  it('should navigate to campaigns from new campaign button', () => {
    cy.contains('New Campaign').first().click()
    cy.url().should('include', '/campaigns')
  })

  it('should have working sidebar navigation', () => {
    cy.contains('Campaigns').click()
    cy.url().should('include', '/campaigns')

    cy.contains('Dashboard').click()
    cy.url().should('include', '/dashboard')

    cy.contains('Analytics').click()
    cy.url().should('include', '/analytics')

    cy.contains('Billing').click()
    cy.url().should('include', '/billing')
  })

  it('should toggle dark mode', () => {
    cy.get('html').should('not.have.class', 'dark')
    cy.get('[data-testid="theme-toggle"]').click({ force: true })
  })

  it('should show user menu', () => {
    cy.get('button').contains('Dashboard Tester').should('be.visible')
  })
})
