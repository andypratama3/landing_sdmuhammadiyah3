#!/bin/bash

# Quality Check Script for SD Muhammadiyah 3 Website
# Run this before every commit

set -e

echo "🔍 SD Muhammadiyah 3 Samarinda - Quality Check"
echo "=============================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
PASS=0
FAIL=0
WARN=0

# 1. TypeScript Check
echo "📘 1. TypeScript Type Check..."
if npm run build > /tmp/build.log 2>&1; then
    echo -e "${GREEN}✅ TypeScript check passed${NC}"
    ((PASS++))
else
    echo -e "${RED}❌ TypeScript errors found${NC}"
    echo "   See /tmp/build.log for details"
    ((FAIL++))
fi
echo ""

# 2. ESLint Check
echo "🔧 2. ESLint Check..."
if npx eslint . --ext .ts,.tsx --max-warnings=10 > /tmp/eslint.log 2>&1; then
    echo -e "${GREEN}✅ ESLint check passed${NC}"
    ((PASS++))
else
    WARNINGS=$(cat /tmp/eslint.log | grep "warning" | wc -l | tr -d ' ')
    ERRORS=$(cat /tmp/eslint.log | grep "error" | wc -l | tr -d ' ')
    
    if [ "$ERRORS" -gt 0 ]; then
        echo -e "${RED}❌ ESLint errors: $ERRORS${NC}"
        ((FAIL++))
    else
        echo -e "${YELLOW}⚠️  ESLint warnings: $WARNINGS${NC}"
        ((WARN++))
    fi
    echo "   See /tmp/eslint.log for details"
fi
echo ""

# 3. Check for console.logs
echo "🚫 3. Checking for console.logs..."
CONSOLE_LOGS=$(grep -r "console\.log" app components lib --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l | tr -d ' ')
if [ "$CONSOLE_LOGS" -eq 0 ]; then
    echo -e "${GREEN}✅ No console.logs found${NC}"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  Found $CONSOLE_LOGS console.logs${NC}"
    echo "   Consider removing before production"
    ((WARN++))
fi
echo ""

# 4. Check for TODO comments
echo "📝 4. Checking for TODO comments..."
TODOS=$(grep -r "TODO\|FIXME\|HACK" app components lib --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l | tr -d ' ')
if [ "$TODOS" -eq 0 ]; then
    echo -e "${GREEN}✅ No TODO/FIXME comments${NC}"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  Found $TODOS TODO/FIXME comments${NC}"
    ((WARN++))
fi
echo ""

# 5. Check for unused dependencies
echo "📦 5. Checking unused dependencies..."
if command -v depcheck &> /dev/null; then
    if depcheck --json > /tmp/depcheck.json 2>&1; then
        UNUSED=$(cat /tmp/depcheck.json | grep -o '"unused":\[.*\]' | wc -l | tr -d ' ')
        if [ "$UNUSED" -eq 0 ]; then
            echo -e "${GREEN}✅ No unused dependencies${NC}"
            ((PASS++))
        else
            echo -e "${YELLOW}⚠️  Found unused dependencies${NC}"
            echo "   Run: npm install -g depcheck && depcheck"
            ((WARN++))
        fi
    else
        echo -e "${YELLOW}⚠️  Could not check dependencies${NC}"
        ((WARN++))
    fi
else
    echo -e "${YELLOW}⚠️  depcheck not installed (npm install -g depcheck)${NC}"
    ((WARN++))
fi
echo ""

# 6. Check bundle size
echo "📊 6. Checking bundle size..."
if [ -d ".next" ]; then
    SIZE=$(du -sh .next | awk '{print $1}')
    echo -e "${GREEN}✅ Build size: $SIZE${NC}"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  No build found, run npm run build first${NC}"
    ((WARN++))
fi
echo ""

# 7. Check for security vulnerabilities
echo "🔒 7. Security Audit..."
VULNS=$(npm audit --json 2>/dev/null | grep -o '"total":[0-9]*' | head -1 | grep -o '[0-9]*')
if [ "$VULNS" -eq 0 ]; then
    echo -e "${GREEN}✅ No security vulnerabilities${NC}"
    ((PASS++))
else
    echo -e "${YELLOW}⚠️  Found $VULNS vulnerabilities${NC}"
    echo "   Run: npm audit fix"
    ((WARN++))
fi
echo ""

# Summary
echo "=============================================="
echo "📊 Quality Check Summary"
echo "=============================================="
echo -e "${GREEN}✅ Passed: $PASS${NC}"
echo -e "${YELLOW}⚠️  Warnings: $WARN${NC}"
echo -e "${RED}❌ Failed: $FAIL${NC}"
echo ""

if [ $FAIL -gt 0 ]; then
    echo -e "${RED}Quality check FAILED. Please fix errors before committing.${NC}"
    exit 1
elif [ $WARN -gt 3 ]; then
    echo -e "${YELLOW}Quality check passed with warnings. Consider fixing them.${NC}"
    exit 0
else
    echo -e "${GREEN}✅ All checks passed! Ready to commit.${NC}"
    exit 0
fi
