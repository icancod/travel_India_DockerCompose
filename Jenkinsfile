pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        DOCKERHUB_NAMESPACE = 'sachindev404'
        BACKEND_IMAGE = 'sachindev404/travel-india-backend'
        FRONTEND_IMAGE = 'sachindev404/travel-india-frontend'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()

                    echo "Building images with tag: ${env.IMAGE_TAG}"
                }
            }
        }

        stage('Validate') {
            steps {
                sh '''
                    set -eu

                    echo "Checking required project files..."

                    test -f backend/Dockerfile
                    test -f backend/server.js
                    test -f backend/package.json
                    test -f frontend/Dockerfile
                    test -f frontend/index.html
                    test -f frontend/css/style.css
                    test -f frontend/scripts/script.js

                    echo "All required files are present."

                    echo "Validating Helm chart..."
                    helm lint ./travel-india

                    echo "Validation completed successfully."
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    set -eu

                    echo "Building backend image..."

                    docker build \
                        -t "$BACKEND_IMAGE:$IMAGE_TAG" \
                        -f backend/Dockerfile \
                        backend

                    echo "Building frontend image..."

                    docker build \
                        -t "$FRONTEND_IMAGE:$IMAGE_TAG" \
                        -f frontend/Dockerfile \
                        frontend

                    echo "Both Docker images built successfully."
                '''
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USER',
                        passwordVariable: 'DOCKERHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set -eu

                        trap 'docker logout >/dev/null 2>&1 || true' EXIT

                        echo "Logging in to Docker Hub..."

                        printf '%s' "$DOCKERHUB_TOKEN" | \
                            docker login \
                            --username "$DOCKERHUB_USER" \
                            --password-stdin

                        echo "Pushing backend image..."
                        docker push "$BACKEND_IMAGE:$IMAGE_TAG"

                        echo "Pushing frontend image..."
                        docker push "$FRONTEND_IMAGE:$IMAGE_TAG"

                        echo "Both images pushed successfully."
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([
                    file(
                        credentialsId: 'docker-desktop-kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        set -eu

                        echo "Checking Kubernetes connection..."
                        kubectl get nodes

                        echo "Deploying application using Helm..."

                        helm upgrade --install travel-india ./travel-india \
                            --namespace default \
                            --set-string backend.image.repository="$BACKEND_IMAGE" \
                            --set-string backend.image.tag="$IMAGE_TAG" \
                            --set backend.image.pullPolicy=Always \
                            --set-string frontend.image.repository="$FRONTEND_IMAGE" \
                            --set-string frontend.image.tag="$IMAGE_TAG" \
                            --set frontend.image.pullPolicy=Always

                        echo "Waiting for backend rollout..."
                        kubectl rollout status deployment/backend --timeout=180s

                        echo "Waiting for frontend rollout..."
                        kubectl rollout status deployment/frontend --timeout=180s

                        echo "Final Kubernetes status:"
                        kubectl get deployments,pods,services

                        echo "Deployment completed successfully."
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the stage logs for details.'
        }
    }
}
