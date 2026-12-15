// Jenkins CI for the local Linux agent.
// The GitHub Actions workflow remains enabled until this pipeline is added to
// branch protection.

pipeline {
  agent { label 'linux-agent-v2' }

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

    stage('Browser and accessibility tests') {
      steps {
        sh 'bash scripts/ci/jenkins-e2e.sh'
      }
    }

    stage('Isolated install matrix') {
      steps {
        sh 'bash scripts/ci/jenkins-install.sh'
      }
    }
  }

  post {
    always {
      archiveArtifacts allowEmptyArchive: true, artifacts: 'test-results/**'
      deleteDir()
    }
  }
}
