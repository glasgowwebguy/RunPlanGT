#!/bin/bash

# RunPlan API Endpoint Testing Script
# Tests key endpoints to verify deployment

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Default to production, but allow override
API_URL="${1:-https://runplan.run}"

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   RunPlan API Endpoint Tests${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "   Testing: ${GREEN}${API_URL}${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

PASSED=0
FAILED=0

# Test function
test_endpoint() {
    local name=$1
    local url=$2
    local expected_code=${3:-200}

    echo -ne "Testing ${BLUE}${name}${NC}... "

    response=$(curl -s -w "\n%{http_code}" "${url}")
    status_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)

    if [ "$status_code" -eq "$expected_code" ]; then
        echo -e "${GREEN}✅ PASS${NC} (HTTP $status_code)"
        ((PASSED++))
        if [ ! -z "$body" ] && [ "$body" != "{}" ]; then
            echo -e "   ${GREEN}Response:${NC} $(echo "$body" | head -c 100)"
        fi
    else
        echo -e "${RED}❌ FAIL${NC} (HTTP $status_code, expected $expected_code)"
        ((FAILED++))
        if [ ! -z "$body" ]; then
            echo -e "   ${RED}Response:${NC} $body"
        fi
    fi
    echo ""
}

echo -e "${BLUE}📝 Core Endpoints${NC}"
echo ""

# Health check
test_endpoint "Health Check" "${API_URL}/api/health" 200

# Public endpoints
test_endpoint "Coaches List" "${API_URL}/api/coaches" 200

echo -e "${BLUE}🔒 Authentication Endpoints${NC}"
echo ""

# These should return 400 without proper params
test_endpoint "Strava Status (no userId)" "${API_URL}/api/strava/status" 400

echo -e "${BLUE}📊 Summary${NC}"
echo ""
echo -e "   ${GREEN}Passed:${NC} $PASSED"
echo -e "   ${RED}Failed:${NC} $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✅ All tests passed!${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    exit 0
else
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${RED}❌ Some tests failed${NC}"
    echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    exit 1
fi
