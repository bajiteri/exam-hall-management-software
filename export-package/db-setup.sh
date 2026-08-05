#!/bin/bash
echo "============================================="
echo "  Database Table Setup"
echo "============================================="
echo ""
echo "Creating database tables..."
echo ""
npx drizzle-kit push
echo ""
echo "Database setup complete!"
echo "You can now run ./start.sh to start the application."
