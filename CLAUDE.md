# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GitVegas is a Progressive Web App (PWA) for exploring GitHub activity, built with React, TypeScript, and Vite. It provides comprehensive GitHub search, event tracking, and analytics capabilities with offline support.

## Development Commands

```bash
# Development
npm run dev              # Start development server (localhost:5173)
npm run build            # Build for production (TypeScript + Vite)
npm run preview          # Preview production build

# Testing
npm run test             # Run unit tests with Vitest
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report with V8
npm run test:e2e         # Run Playwright E2E tests
npm run test:e2e:ui      # Run E2E tests with UI
npm run test:e2e:headed  # Run E2E tests with browser visible

# Code Quality
npm run lint             # ESLint with TypeScript rules
npm run format           # Format code with Prettier
npm run format:check     # Check code formatting

# Deployment
npm run deploy           # Deploy to GitHub Pages
```

## Architecture Overview

### Core Structure
- **Hooks-based architecture**: Heavy use of custom React hooks for data fetching, state management, and UI interactions
- **Context-driven state**: FormContext provides shared state across components
- **Multi-storage approach**: IndexedDB for large datasets (events), localStorage for settings and search items
- **PWA implementation**: Service worker with intelligent caching strategies

### Key Components
- **App.tsx**: Main application with FormContext provider and routing logic
- **SearchForm**: User input form with URL state management
- **Views**: EventView, Summary, IssuesAndPRsList - main data display modes
- **SlotMachineLoader**: Animated loading indicator with avatar carousel

### Data Flow
1. **Form state** managed by `useGitHubFormState` hook
2. **Data fetching** via `useGitHubDataFetching` with caching logic
3. **Data processing** through `useGitHubDataProcessing` for filtering/aggregation
4. **Storage** via `useIndexedDBStorage` for events and localStorage for search items

### Storage Strategy
- **IndexedDB**: GitHub events (large datasets, offline capability)
- **localStorage**: Form settings, search items, UI preferences
- **Service Worker**: GitHub API responses and avatar caching (24 hours)

### API Integration
- **GitHub Search API**: For issues and pull requests
- **GitHub Events API**: For activity timeline (300 events max per user)
- **Rate limiting**: Intelligent caching with 30-minute refresh intervals
- **Token support**: Optional GitHub personal access token for enhanced limits

### Testing Structure
- **Unit tests**: 583+ tests with Vitest and React Testing Library
- **E2E tests**: Playwright with cross-browser support (Chrome, Firefox, Safari, Edge)
- **Coverage**: V8 provider with HTML/text reporting
- **Test environment**: jsdom for unit tests, real browsers for E2E

### PWA Features
- **Offline support**: Full app functionality without internet
- **Service worker**: Intelligent caching with background sync
- **App installation**: Native app-like experience on desktop/mobile
- **Background updates**: Automatic content refresh

## Key Patterns

### Custom Hooks
- All data fetching and state management through custom hooks
- Hooks follow single responsibility principle
- Extensive hook testing with mock implementations

### Error Handling
- Centralized error state management
- User-friendly error messages with retry capabilities
- Graceful degradation for offline scenarios

### Performance Optimizations
- Debounced search with `useDebouncedSearch`
- Memoized computations for large datasets
- Lazy loading and code splitting
- Avatar caching with 7-day expiration

### URL State Management
- Search parameters persist in URL for shareability
- Deep linking support for specific searches
- State restoration from URL on page load

## Development Notes

### TypeScript Configuration
- Strict type checking enabled
- Comprehensive type definitions in `src/types.ts`
- Proper typing for GitHub API responses

### Styling
- Primer React components for GitHub-native design
- Responsive design with mobile-first approach
- CSS-in-JS with styled-components for component-specific styles

### Build Configuration
- Vite for fast development and optimized builds
- PWA plugin with workbox for service worker generation
- SVG support with SVGR plugin
- Environment-based configuration for deployment paths