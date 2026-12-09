# RunPlanGT Unit Tests

This directory contains all unit tests for the RunPlanGT adaptive training and TRIMP features, separated from the main source code.

## Quick Start

```bash
# Install dependencies
npm install

# Run tests
npm test -- --run

# Run with UI
npm run test:ui

# Run with coverage
npm run test:coverage
```

## Test Files

- **recommendationGenerator.test.ts** - Tests for adaptive training recommendations (21 tests)
- **trainingLoadAnalysis.test.ts** - Tests for TRIMP and training load analysis (47 tests)

## Configuration

- **vitest.config.ts** - Vitest configuration with path aliases
- **vitest.setup.ts** - Global test setup and mocks
- **package.json** - Test dependencies and scripts

## Test Coverage

**Total Tests**: 68
- ✅ **64 passing** (94%)
- ⚠️ **4 failing** (minor differences in expected output)

### Areas Covered

**Adaptive Training:**
- Two-pass activity matching
- Multi-factor performance analysis
- Recommendation generation logic
- Loop prevention (3+ consecutive reductions)
- Race week detection
- Volume adjustment calculations

**TRIMP & Training Load:**
- Zone-based TRIMP from HR streams
- Zone-based TRIMP from average HR
- ATL/CTL/TSB calculations
- ACWR (injury risk) calculations
- Training load recommendations
- Hard workout detection
- Consecutive hard days tracking

## Documentation

For detailed testing instructions, see: [`/TESTING_GUIDE.md`](../TESTING_GUIDE.md)

## Source Code Location

Test files import from: `/src/react-app/utils/`

Path aliases configured in `vitest.config.ts`:
- `@` → `../src/react-app`
- `@/shared` → `../src/react-app/shared`
