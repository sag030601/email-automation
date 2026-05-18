describe('Authentication', () => {
  const testUser = {
    name: 'Test User',
    email: `test${Date.now()}@example.com`,
    password: 'password123',
  }

  describe('Registration', () => {
    it('should display registration form', () => {
      cy.visit('/register')
      cy.get('input[id="name"]').should('be.visible')
      cy.get('input[id="email"]').should('be.visible')
      cy.get('input[id="password"]').should('be.visible')
      cy.get('input[id="confirmPassword"]').should('be.visible')
      cy.get('button[type="submit"]').should('contain', 'Create account')
    })

    it('should show validation errors for empty fields', () => {
      cy.visit('/register')
      cy.get('button[type="submit"]').click()
      cy.contains('Name must be at least 2 characters').should('be.visible')
    })

    it('should show error for password mismatch', () => {
      cy.visit('/register')
      cy.get('input[id="name"]').type('Test User')
      cy.get('input[id="email"]').type('test@example.com')
      cy.get('input[id="password"]').type('password123')
      cy.get('input[id="confirmPassword"]').type('different123')
      cy.get('button[type="submit"]').click()
      cy.contains("Passwords don't match").should('be.visible')
    })

    it('should successfully register a new user', () => {
      cy.register(testUser.name, testUser.email, testUser.password)
      cy.url().should('include', '/dashboard')
      cy.contains('Welcome back').should('be.visible')
    })
  })

  describe('Login', () => {
    it('should display login form', () => {
      cy.visit('/login')
      cy.get('input[id="email"]').should('be.visible')
      cy.get('input[id="password"]').should('be.visible')
      cy.get('button[type="submit"]').should('contain', 'Sign in')
    })

    it('should show validation errors for empty fields', () => {
      cy.visit('/login')
      cy.get('button[type="submit"]').click()
      cy.contains('Invalid email').should('be.visible')
    })

    it('should show error for invalid credentials', () => {
      cy.visit('/login')
      cy.get('input[id="email"]').type('nonexistent@example.com')
      cy.get('input[id="password"]').type('wrongpassword')
      cy.get('button[type="submit"]').click()
      cy.contains('Invalid credentials').should('be.visible')
    })

    it('should navigate to register page', () => {
      cy.visit('/login')
      cy.contains('Create account').click()
      cy.url().should('include', '/register')
    })
  })

  describe('Protected Routes', () => {
    it('should redirect to login when not authenticated', () => {
      cy.visit('/dashboard')
      cy.url().should('include', '/login')
    })

    it('should redirect to login when accessing campaigns', () => {
      cy.visit('/campaigns')
      cy.url().should('include', '/login')
    })

    it('should redirect authenticated user from login to dashboard', () => {
      cy.register('Redirect Test', `redirect${Date.now()}@example.com`, 'password123')
      cy.visit('/login')
      cy.url().should('include', '/dashboard')
    })
  })
})
