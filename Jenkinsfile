pipeline {
    agent any

    environment {
        // Update these with your actual Docker Hub username and repository name
        DOCKERHUB_CREDENTIALS = credentials('docker-hub-credentials')
        IMAGE_NAME = "your-dockerhub-username/mcq-frontend"
        REGISTRY = "docker.io"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('mcq-hyre-FE') {
                    sh 'npm ci'
                }
            }
        }

        stage('Lint & Test') {
            steps {
                dir('mcq-hyre-FE') {
                    // Running lint to ensure code quality before building
                    sh 'npm run lint'
                    // If you have tests: sh 'npm test'
                }
            }
        }

        stage('Build Application') {
            steps {
                dir('mcq-hyre-FE') {
                    sh 'npm run build'
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                dir('mcq-hyre-FE') {
                    script {
                        // The Dockerfile handles both build and serving, but we already built locally to verify. 
                        // Actually, the Dockerfile is multi-stage and builds inside Docker. 
                        // So the previous 'Build Application' stage is just for verification.
                        dockerImage = docker.build("${IMAGE_NAME}:${BUILD_NUMBER}")
                    }
                }
            }
        }

        stage('Push Docker Image') {
            steps {
                script {
                    docker.withRegistry("https://${REGISTRY}", 'docker-hub-credentials') {
                        dockerImage.push()
                        dockerImage.push('latest')
                    }
                }
            }
        }
    }

    post {
        always {
            cleanWs()
            sh "docker rmi ${IMAGE_NAME}:${BUILD_NUMBER} || true"
            sh "docker rmi ${IMAGE_NAME}:latest || true"
        }
        success {
            echo 'Frontend Pipeline succeeded!'
        }
        failure {
            echo 'Frontend Pipeline failed!'
        }
    }
}
