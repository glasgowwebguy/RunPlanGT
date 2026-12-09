#!/bin/bash

# RunPlan Worker Secrets Management Script
# This script helps update production secrets from .dev.vars

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   RunPlan Worker Secrets Management${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check if .dev.vars exists
if [ ! -f ".dev.vars" ]; then
    echo -e "${RED}❌ Error: .dev.vars file not found${NC}"
    echo -e "${YELLOW}Create .dev.vars with your development secrets first${NC}"
    exit 1
fi

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo -e "${RED}❌ Error: wrangler CLI not found${NC}"
    exit 1
fi

echo -e "${YELLOW}⚠️  WARNING: This will update production secrets${NC}"
echo -e "${YELLOW}Make sure .dev.vars contains PRODUCTION values, not development values${NC}"
echo ""

# Show secrets that will be updated (without values)
echo -e "${BLUE}📝 Secrets in .dev.vars:${NC}"
grep -v '^#' .dev.vars | grep -v '^$' | cut -d'=' -f1 | while read key; do
    echo -e "   ${GREEN}✓${NC} $key"
done
echo ""

read -p "Update production secrets from .dev.vars? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}Cancelled${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}🔐 Updating secrets...${NC}"
echo ""

# Update each secret
while IFS='=' read -r key value; do
    # Skip comments and empty lines
    if [[ $key =~ ^#.*$ ]] || [[ -z $key ]]; then
        continue
    fi

    # Trim whitespace
    key=$(echo "$key" | xargs)
    value=$(echo "$value" | xargs)

    echo -e "   Updating ${BLUE}$key${NC}..."
    if echo "$value" | wrangler secret put "$key" --force > /dev/null 2>&1; then
        echo -e "   ${GREEN}✅ $key updated${NC}"
    else
        echo -e "   ${RED}❌ Failed to update $key${NC}"
    fi
done < .dev.vars

echo ""
echo -e "${GREEN}✅ Secrets update complete${NC}"
echo ""
echo -e "${BLUE}🔍 Next Steps:${NC}"
echo -e "   1. Deploy worker: ${YELLOW}./deploy.sh${NC}"
echo -e "   2. Test API endpoints"
echo ""
