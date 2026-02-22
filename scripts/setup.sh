#!/bin/bash

set -e

echo "======================================"
echo "Leave Management System Setup"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is not installed. Please install Node.js first."
  exit 1
fi

echo "✓ Node.js $(node --version) found"

# Setup Backend
echo ""
echo "Setting up Backend..."
cd backend
if [ ! -d "node_modules" ]; then
  npm install
fi

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "✓ Backend .env file created. Edit if needed."
fi

# Initialize database
echo "Initializing database..."
npm run init-db

# Seed database
echo "Seeding database with sample data..."
npm run seed-db

cd ..

# Setup Frontend
echo ""
echo "Setting up Frontend..."
cd frontend

if [ ! -d "node_modules" ]; then
  npm install
fi

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "✓ Frontend .env file created."
fi

cd ..

echo ""
echo "======================================"
echo "Setup Complete!"
echo "======================================"
echo ""
echo "To start the application:"
echo ""
echo "Terminal 1 - Backend:"
echo "  cd backend"
echo "  npm run dev"
echo ""
echo "Terminal 2 - Frontend:"
echo "  cd frontend"
echo "  npm start"
echo ""
echo "Demo Credentials:"
echo "  Admin Username: admin"
echo "  Admin Password: admin123"
echo "  Employee Username: emp001"
echo "  Employee Password: emp123"
echo ""
echo "API Documentation: http://localhost:5000/api/docs"
echo "Application: http://localhost:3000"
echo ""
