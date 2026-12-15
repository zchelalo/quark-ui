// Jenkins CI for the local Linux agent.
// The GitHub Actions workflow remains enabled until this pipeline is added to
// branch protection.

pipeline {
  agent { label 'linux' }

  options {
    timeout(time: 45, unit: 'MINUTES')
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '30'))
  }

  environment {
    CI = 'true'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install dependencies') {
      steps {
        sh 'pnpm install --frozen-lockfile'
      }
    }

    stage('Validate workspace') {
      steps {
        sh '''
          pnpm lint
          pnpm typecheck
          pnpm test
          pnpm build
        '''
      }
    }

    stage('Install Playwright Chromium') {
      steps {
        sh 'pnpm exec playwright install --with-deps chromium'
      }
    }

    stage('Browser and accessibility tests') {
      steps {
        sh 'pnpm test:e2e'
      }
    }

    stage('Isolated install matrix') {
      steps {
        sh 'pnpm test:install'
      }
    }
  }

  post {
    always {
      deleteDir()
    }
  }
}
