# Ward Millwork Manager - Interior Millwork Management System

## Overview
Ward Millwork Manager is a comprehensive web application designed for managing interior millwork operations. It provides integrated tools for time tracking with payroll export, comprehensive job management including scheduling and materials tracking, shop management, and intelligent cutlist generation. This full-stack application, with a React frontend and Express backend, enables complete business management for millwork companies from project inception to completion. Key capabilities include generating intelligent cutlists for various millwork components (e.g., baseboards, coffered ceilings), managing team authentication and roles, and facilitating job-specific communication. The project aims to streamline operations, enhance productivity, and provide precise material planning for interior millwork businesses.

## User Preferences
- **Communication style**: Simple, everyday language
- **Business focus**: Interior millwork company operations
- **Team composition**: Brazilian employees who speak Portuguese as primary language
- **Language requirements**: Employees use Portuguese interface, admin reviews in English
- **Key priorities**: Payroll integration, comprehensive job tracking, shop management, intelligent cutlist generation
- **Integration needs**: External payroll systems (BizChecks mentioned), spreadsheet exports for payroll
- **Administrative control**: Lunch deductions require admin approval to prevent abuse and ensure payroll accuracy
- **Geolocation requirements**: Job site location tracking with geofencing alerts for accurate time tracking

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **UI Framework**: Shadcn/ui components built on Radix UI
- **Styling**: Tailwind CSS with CSS variables
- **State Management**: TanStack Query (React Query)
- **Build Tool**: Vite

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM
- **API Design**: RESTful endpoints
- **Error Handling**: Centralized middleware

### Database Design
- **Database**: PostgreSQL via Neon Database serverless platform
- **Schema Management**: Drizzle Kit
- **Core Entities**: Employees, Time Entries, Jobs, Job Contacts, Job Plans, Job Tasks, Extra Work, Material Purchases, Cutlists, Cutlist Items, Shop Materials, Material Requests, Shop Schedule, Timesheet Exports.
- **Data Storage Strategy**: PostgreSQL for persistent data, Zod schemas for validation, pooled connections.

### Authentication & Session Management
- **Session Storage**: PostgreSQL-backed sessions using `connect-pg-simple`
- **Security**: Cookie-based sessions
- **Authentication**: Replit's OpenID Connect for team-only access with role-based access control and admin approval for new users.

### Core Features & Design Patterns
- **Cutlist Generation**: Algorithmic generation for various millwork components (baseboards, coffered ceilings, cabinetry), with professional output, material standardization, and support for complex configurations (e.g., 2-piece base, shoe moulding, seamed beams for oversized pieces). Visual previews and synchronized shop copy details for coffered ceilings.
- **Time Management**: Multi-tab interface with geolocation tracking, automatic lunch deduction (admin override), and payroll export (e.g., BizChecks format).
- **Job Management**: Comprehensive job folder management with tabs for Overview, Schedule, Contacts, Plans, Costs, and Tasks. Includes lockbox code field for secure site access information and schedule event types for subcontractors (painting, wood floors, tile, other subcontractors).
- **Shop Management**: Materials inventory, requests, and scheduling.
- **Communication System**: Slack-style job communication with message grouping, avatars, and smart time displays.
- **Workflow Recommendations**: AI-powered Personalized Workflow Recommendation Engine for analyzing work patterns and providing optimization suggestions.
- **Internationalization**: Complete multilingual support (Portuguese/English) with admin/employee language modes.
- **UI/UX**: Professional business styling with comprehensive navigation, fixed-height layouts for specific features (e.g., chat), and responsive design.

## External Dependencies
- **Database**: Neon Database (PostgreSQL serverless)
- **Authentication**: Replit's OpenID Connect
- **Payroll Integration**: BizChecks format (export functionality)
- **Mapping/Geolocation**: Used for automatic address lookup and geofencing during punch-in/out.
- **NPM Packages**: `wouter`, `shadcn/ui`, `radix-ui/react-*-*`, `tailwindcss`, `tanstack/react-query`, `vite`, `express`, `drizzle-orm`, `drizzle-kit`, `connect-pg-simple`, `tsx`, `zod`, `esbuild`.

## Recent Changes

### August 10, 2025
- **Reorganized Plan Management**: Moved cabinet plans from job plans section to shop drawings section in shop management
- Cabinet plans now appear under Shop → Shop Drawings instead of Job → Plans
- Updated schema to consolidate cabinet_plan type into shop_drawing type
- Enhanced shop interface with dedicated shop drawings tab for better organization
- **Streamlined Job Information**: Removed redundant client field from job management since it was always the same as builder
- Job forms now only show "Customer (Builder)" field instead of separate client/builder fields
- Updated job display to show builder information as "Customer" for clarity
- **Improved Messaging Interface**: Redesigned job communication layout for better usability
- Moved attachment and emoji buttons outside text area to prevent typing interference
- Created larger, cleaner text input with organized toolbar below for type and priority selection

### August 11, 2025 (Notifications & Admin Controls)
- **Complete Notification System**: Implemented full notification system for task assignments
- Created notifications database table with proper schema and relationships
- Added backend API endpoints for notification management and automatic creation
- Built notification bell component with unread count and mark-as-read functionality
- Integrated notification display into main home page header
- **Employee Management System**: Built comprehensive employee management with admin-only access
- Created dedicated employee management page with full CRUD operations
- Added employee creation form with name, username, hourly rate, and phone number fields
- **Admin Access Controls**: Enhanced security with proper role-based permissions
- Employee management functionality only accessible to users with 'admin' role
- Employee card on home page hidden for non-admin users
- Backend API endpoints protected with requireRole('admin') middleware

### August 12, 2025 (Complete Mobile Optimization & Shop Management Enhancement)
- **Comprehensive Mobile-First Transformation**: Successfully optimized entire application for mobile phone usage
- **All Pages Optimized**: Landing, PendingApproval, Employees, Home, Jobs, TimeSheet, Shop, Cutlists, Workflow, and Gamification pages now mobile-friendly
- **Universal Tab System Fix**: Implemented flexible wrapping tab layouts across all components using `flex flex-wrap` instead of fixed grids
- **Touch-Friendly Interface**: All buttons now meet 44px minimum touch target requirements with proper spacing (py-3, text-base)
- **Responsive Grid Layouts**: Converted all layouts to mobile-first patterns (grid-cols-1 sm:grid-cols-2 lg:grid-cols-4)
- **Mobile Header Optimization**: Headers now stack vertically on mobile with centered text and full-width buttons
- **Component-Specific Mobile Design**: Shop, Cutlists, Workflow, and Gamification components optimized with mobile navigation and content layouts
- **Advanced Tab Wrapping**: All tab systems (Shop: 7 tabs, Workflow: 4 tabs, Gamification: 5 tabs) wrap properly on mobile screens
- **Mobile Typography**: Responsive text sizing (text-xs sm:text-sm, text-xl sm:text-2xl lg:text-3xl) for optimal readability
- **iOS Safari Optimizations**: 16px font size on inputs prevents unwanted zooming, proper touch target sizing
- **Complete Shop Schedule Management**: Fixed schedule creation errors, added status update functionality, and implemented "Done" tab for completed tasks
- **Material Request Completion**: Added "Complete" status and "Prior" tab for completed material requests with full mobile responsiveness
- **Seamless Status Workflow**: Tasks and requests automatically move to respective prior/done tabs when marked complete

### August 13, 2025 (File Upload & Shop Drawings Enhancement)
- **Shop Drawings File Upload System**: Implemented comprehensive file upload functionality for shop drawings
- **Object Storage Integration**: Set up secure cloud storage for drawing files with authentication and access control
- **Multi-Format Support**: Upload support for PDF, DWG, JPG, PNG files up to 50MB
- **Viewing and Download**: Added view and download buttons for uploaded drawings with proper file handling
- **Empty State Design**: Created user-friendly empty state for when no drawings are uploaded
- **Mobile Tab Layout Fix**: Fixed Time Tracking tab spacing issues with responsive grid layout (2 cols mobile, 3 tablet, 6 desktop)
- **File Management Interface**: Professional file management with upload progress, error handling, and success feedback

### August 23, 2025 (Production Deployment Preparation)
- **Payroll Export System**: Complete timesheet export system with BizChecks, CSV, Excel, PDF formats and audit trails
- **Contact Management Fix**: Fixed job contact updating functionality with proper ID validation
- **Database Schema**: Updated timesheet exports table with all required production columns
- **Bundle Optimization**: Removed backup components to reduce bundle size from 1.1MB
- **TypeScript Cleanup**: Addressed critical type safety issues for production deployment
- **Production Readiness**: App is fully configured for Replit deployment with proper secrets and build process

### August 28, 2025 (Standard Operating Procedures System)
- **SOP Main Page**: Added Standard Operating Procedures tab to home page with professional card design
- **Three Core Categories**: Installation Procedures, Training & Development, and Daily Operations
- **Individual Procedure Pages**: Created dedicated pages for each SOP category with detailed templates
- **Structured Content Framework**: Each procedure includes status tracking, step-by-step outlines, and customization buttons
- **Mobile-Responsive Design**: Full mobile optimization for field access on phones and tablets
- **Navigation System**: Proper routing between main SOP page and individual category pages
- **Ready for Customization**: Framework in place for adding company-specific procedures, photos, and standards

### August 31, 2025 (Recent Rework & Field Tasks Enhancement)
- **Recent Rework System**: Implemented comprehensive project issue tracking system with root cause analysis, solutions, and prevention planning
- **Issue Management**: Complete workflow for documenting problems, tracking solutions, and building knowledge base to prevent recurring issues
- **Team Directory Enhancement**: Verified and optimized company directory showing all employee contact information accessible to all authenticated users
- **Field Tasks Documentation**: Added comprehensive list of 9 core millwork installation procedures to SOP system:
  - Door Install, Pocket Doors, Exterior Door Trim, Cased Openings, Window Trim, Baseboard, Crown Moulding, Wall Paneling, Coffered Ceilings
- **Professional Procedure Framework**: Each field task includes 5-step installation workflow with professional descriptions and ready status
- **Expandable System**: Framework prepared for additional field tasks as requested by user (list to be uploaded later)