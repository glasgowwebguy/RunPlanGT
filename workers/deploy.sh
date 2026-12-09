#!/bin/bash

# RunPlan Worker Automated Deployment Script
# This script automates the deployment of the Cloudflare Worker
# with proper checks and error handling

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   RunPlan Worker Deployment${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check if we're in the workers directory
if [ ! -f "wrangler.jsonc" ]; then
    echo -e "${RED}❌ Error: wrangler.jsonc not found${NC}"
    echo -e "${YELLOW}Please run this script from the workers directory${NC}"
    exit 1
fi

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo -e "${RED}❌ Error: wrangler CLI not found${NC}"
    echo -e "${YELLOW}Install it with: npm install -g wrangler${NC}"
    exit 1
fi

# Check if logged in to Cloudflare
echo -e "${BLUE}🔐 Checking Cloudflare authentication...${NC}"
if ! wrangler whoami &> /dev/null; then
    echo -e "${RED}❌ Error: Not logged in to Cloudflare${NC}"
    echo -e "${YELLOW}Login with: wrangler login${NC}"
    exit 1
fi

ACCOUNT=$(wrangler whoami 2>&1 | grep "Account Name" | cut -d':' -f2 | xargs)
echo -e "${GREEN}✅ Logged in as: ${ACCOUNT}${NC}"
echo ""

# Optional: Check for uncommitted changes (if using git)
if command -v git &> /dev/null && [ -d "../.git" ]; then
    if ! git diff-index --quiet HEAD -- 2>/dev/null; then
        echo -e "${YELLOW}⚠️  Warning: You have uncommitted changes${NC}"
        read -p "Continue anyway? (y/n) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${RED}Deployment cancelled${NC}"
            exit 1
        fi
    fi
fi

# Check for required environment variables in .dev.vars
if [ ! -f ".dev.vars" ]; then
    echo -e "${YELLOW}⚠️  Warning: .dev.vars file not found${NC}"
    echo -e "${YELLOW}Make sure secrets are configured in production${NC}"
    echo ""
else
    echo -e "${GREEN}✅ Found .dev.vars file${NC}"
    echo ""
fi

# Optional: Run type check if available
if [ -f "../tsconfig.json" ]; then
    echo -e "${BLUE}🔍 Running TypeScript type check...${NC}"
    if npm run --silent check &> /dev/null; then
        echo -e "${GREEN}✅ Type check passed${NC}"
    else
        echo -e "${YELLOW}⚠️  Type check not available or failed${NC}"
    fi
    echo ""
fi

# Show what will be deployed
echo -e "${BLUE}📦 Deployment Configuration:${NC}"
echo -e "   Worker Name: ${GREEN}runplan-api${NC}"
echo -e "   Environment: ${GREEN}production${NC}"
echo -e "   Route: ${GREEN}https://runplan.run/api/*${NC}"
echo ""

# Ask for confirmation unless --yes flag is passed
if [[ "$1" != "--yes" ]] && [[ "$1" != "-y" ]]; then
    read -p "Deploy worker to production? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}Deployment cancelled${NC}"
        exit 1
    fi
fi

# Deploy the worker
echo ""
echo -e "${BLUE}🚀 Deploying worker to Cloudflare...${NC}"
echo ""

if wrangler deploy; then
    echo ""
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✅ Deployment successful!${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${BLUE}📊 Deployment Info:${NC}"
    echo -e "   URL: ${GREEN}https://runplan.run${NC}"
    echo -e "   API: ${GREEN}https://runplan.run/api/health${NC}"
    echo ""
    echo -e "${BLUE}🔍 Next Steps:${NC}"
    echo -e "   1. Test API endpoint: ${YELLOW}curl https://runplan.run/api/health${NC}"
    echo -e "   2. Monitor logs: ${YELLOW}wrangler tail${NC}"
    echo -e "   3. View dashboard: ${YELLOW}https://dash.cloudflare.com${NC}"
    echo ""

    # Optional: Test the health endpoint
    echo -e "${BLUE}🏥 Testing health endpoint...${NC}"
    sleep 2  # Wait for deployment to propagate
    if curl -f -s "https://runplan.run/api/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Health check passed${NC}"
    else
        echo -e "${YELLOW}⚠️  Health check failed (may need a moment to propagate)${NC}"
    fi
    echo ""

else
    echo ""
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${RED}❌ Deployment failed${NC}"
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${YELLOW}Troubleshooting:${NC}"
    echo -e "   1. Check wrangler.jsonc configuration"
    echo -e "   2. Verify account permissions"
    echo -e "   3. Check for syntax errors in worker code"
    echo -e "   4. Review error message above"
    echo ""
    exit 1
fi
