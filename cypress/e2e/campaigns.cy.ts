describe('Campaigns', () => {
  const testUser = {
    email: `campaign${Date.now()}@example.com`,
    password: 'password123',
  }

  before(() => {
    cy.register('Campaign Tester', testUser.email, testUser.password)
  })

  beforeEach(() => {
    cy.login(testUser.email, testUser.password)
    cy.visit('/campaigns')
  })

  describe('Campaign List', () => {
    it('should display campaigns page', () => {
      cy.contains('Campaigns').should('be.visible')
      cy.contains('Create and manage your email campaigns').should('be.visible')
    })

    it('should show empty state when no campaigns', () => {
      cy.contains('No campaigns').should('be.visible')
    })

    it('should have a new campaign button', () => {
      cy.contains('New Campaign').should('be.visible')
    })

    it('should have filter options', () => {
      cy.contains('All').should('be.visible')
      cy.contains('Draft').should('be.visible')
      cy.contains('Sent').should('be.visible')
    })
  })

  describe('Campaign Builder', () => {
    it('should open campaign builder', () => {
      cy.contains('New Campaign').click()
      cy.contains('Create Campaign').should('be.visible')
      cy.contains('Campaign Details').should('be.visible')
    })

    it('should validate required fields', () => {
      cy.contains('New Campaign').click()
      cy.contains('Next').click()
      cy.contains('Campaign name is required').should('be.visible')
    })

    it('should progress through steps', () => {
      cy.contains('New Campaign').click()
      
      cy.get('input[id="name"]').type('Test Campaign')
      cy.get('input[id="subject"]').type('Test Subject Line')
      cy.contains('Next').click()

      cy.contains('Recipients').should('be.visible')
      cy.contains('Upload a CSV file').should('be.visible')
    })

    it('should go back to previous step', () => {
      cy.contains('New Campaign').click()
      
      cy.get('input[id="name"]').type('Test Campaign')
      cy.get('input[id="subject"]').type('Test Subject Line')
      cy.contains('Next').click()
      
      cy.contains('Back').click()
      cy.contains('Campaign Details').should('be.visible')
    })

    it('should close campaign builder', () => {
      cy.contains('New Campaign').click()
      cy.get('button').first().click()
      cy.contains('Create Campaign').should('not.exist')
    })
  })
})
