# MillworkPro - Interior Millwork Management System

## Overview

MillworkPro is a comprehensive web application designed for managing interior millwork operations. The system provides tools for tracking employee hours, managing job folders, and handling cutlists for millwork projects. Built as a full-stack application with a React frontend and Express backend, it enables efficient project management, time tracking, and resource allocation for millwork businesses.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **UI Framework**: Shadcn/ui components built on Radix UI primitives for accessible, customizable interface elements
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for RESTful API endpoints
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Database ORM**: Drizzle ORM for type-safe database operations and schema management
- **API Design**: RESTful endpoints following standard HTTP methods and status codes
- **Error Handling**: Centralized error handling middleware with proper HTTP status codes

### Database Design
- **Database**: PostgreSQL via Neon Database serverless platform
- **Schema Management**: Drizzle Kit for migrations and schema evolution
- **Core Entities**:
  - Employees: User management with hourly rates and active status
  - Time Entries: Clock in/out tracking with job association and automatic hour calculation
  - Jobs: Project management with status tracking, budgets, and progress monitoring
  - Cutlists: Material cutting lists with progress tracking and waste estimation
  - Cutlist Items: Individual pieces within cutlists with completion status

### Data Storage Strategy
- **Primary Storage**: PostgreSQL for persistent data with ACID compliance
- **Development Storage**: In-memory storage implementation for testing and development
- **Schema Validation**: Zod schemas for runtime type checking and API validation
- **Connection Management**: Pooled connections via Neon's serverless driver

### Authentication & Session Management
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Security**: Cookie-based sessions with secure configuration
- **Development Mode**: Session persistence for development workflow

### Development & Deployment
- **Development Server**: Vite dev server with HMR for frontend, tsx for backend hot reloading
- **Build Process**: Vite for frontend bundling, esbuild for backend compilation
- **Environment**: Environment variables for database connections and configuration
- **Replit Integration**: Optimized for Replit development environment with banner integration

### API Architecture
- **Employee Management**: CRUD operations for employee records with validation
- **Time Tracking**: Clock in/out functionality with active session management
- **Job Management**: Project lifecycle management with status and progress tracking
- **Cutlist Management**: Material planning with item-level progress tracking
- **Logging**: Request/response logging for API monitoring and debugging