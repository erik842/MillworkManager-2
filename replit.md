# Ward Millwork Manager - Interior Millwork Management System

## Overview

Ward Millwork Manager is a comprehensive web application designed for managing interior millwork operations. The system provides integrated tools for time tracking with payroll export, comprehensive job management with scheduling and materials tracking, shop management, and intelligent cutlist generation. Built as a full-stack application with a React frontend and Express backend, it enables complete business management for millwork companies from project inception to completion.

## Recent Changes

- **August 7, 2025**: Enhanced baseboard cutlist generator with professional millwork features:
  - ✅ **Auto-generated Pieces**: Each room now starts with 5 baseboard pieces for quick setup
  - ✅ **Material Standardization**: Changed default material from Pine to Poplar across all generators
  - ✅ **Thickness Update**: Baseboard thickness defaults to 3/4" instead of 11/16"
  - ✅ **2-Piece Base Support**: Added option for 2-piece baseboard with cap pieces
  - ✅ **Shoe Moulding Integration**: Optional shoe moulding pieces with proper dimensions
  - ✅ **Room-by-Room Configuration**: Individual piece entry with custom dimensions per piece
  - ✅ **End Treatment Options**: Miter, cope, square, and scribe options for both piece ends
  - ✅ **Smart Piece Management**: Add/remove pieces as needed with organized room structure
  - ✅ **Professional Cutlist Output**: Each piece labeled by room and number with complete specifications
  - ✅ **Joinery Specifications**: Automatic notes for biscuit and glue joints, including special casing connection details
  - ✅ **Measuring Instructions**: Clear clockwise measuring protocol from left wall for consistent field measurements
  - ✅ **Short Piece Management**: Pieces under 12" excluded from cutlist (cut in place) unless specifically noted
  - ✅ **Standalone Operation**: Cutlists can be created without job association for flexible project management
  - ✅ **Exact Dimensions**: Input dimensions are used exactly as entered (pieces made slightly long for on-site trimming)

- **August 7, 2025**: Team-only authentication system implemented:
  - ✅ **Replit Auth Integration**: Complete authentication system using Replit's OpenID Connect
  - ✅ **Database Authentication**: PostgreSQL-backed user accounts with role-based access control
  - ✅ **Team Approval Process**: New users are inactive by default and require admin approval
  - ✅ **Landing Page**: Professional landing page for non-authenticated users
  - ✅ **Pending Approval Page**: Clear status page for users awaiting team approval
  - ✅ **Home Dashboard**: Authenticated user dashboard with team member profile display
  - ✅ **Role System**: Admin, manager, and employee roles with proper permission controls
  - ✅ **Session Management**: Secure database-backed sessions with PostgreSQL storage

- **August 7, 2025**: Major cutlist system reorganization completed:
  - ✅ **Separated Shop Cutlists**: Created dedicated cabinetry cutlists section in Shop tab
  - ✅ **Removed Cabinetry from Main**: Eliminated cabinetry section from main cutlist interface
  - ✅ **Closets Relocated**: Moved closets back to Interior Trim category where they belong
  - ✅ **Generator Button Repositioned**: Moved cutlist generator to far left with search next to it
  - ✅ **Shop Tab Enhancement**: Added fourth tab for cabinetry cutlists with cabinet doors, face frames, and cabinet boxes
  - ✅ **Streamlined Interface**: Main cutlist now focuses only on interior trim work
  - ✅ **Proper Categorization**: Interior trim vs shop cabinetry properly separated by workspace

- **August 6, 2025**: Added Slack-like job communication system:
  - ✅ **Slack-style Interface**: Modern chat UI with channel-style header showing job name as #channel
  - ✅ **Smart Message Grouping**: Messages from same author within 5 minutes are grouped without repeating header
  - ✅ **Avatar System**: Circular avatars with user initials and color coding
  - ✅ **Enhanced Time Display**: Smart formatting showing time for today, date+time for older messages
  - ✅ **Hover Actions**: Message reactions and actions appear on hover like Slack
  - ✅ **Keyboard Shortcuts**: Enter to send, Shift+Enter for new line
  - ✅ **Priority & Type Indicators**: Visual emoji indicators for message types and priorities
  - ✅ **Empty State**: Welcoming empty state encouraging first message
  - ✅ **Message Threading**: Foundation laid for future reply threading support
  - ✅ **Responsive Design**: Fixed height layout optimized for team conversations

- **August 6, 2025**: Completed coffered ceiling visualization with synchronized joint displays:
  - ✅ Fixed fractional dimension calculations with proper 16th precision rounding
  - ✅ Resolved division by zero errors for oversized beam calculations 
  - ✅ Implemented intelligent seaming for beams over 16' - splits at center with 2 pieces per beam
  - ✅ All dimension displays now show proper fractions (e.g., "62 11/16") instead of decimals (62.7)
  - ✅ Enhanced material optimization notes for seamed beams vs standard stock
  - ✅ Complete functionality restored for rooms with large dimensions like 200x200
  - ✅ **CORRECTED BEAM ORIENTATION**: Main beams (200" long) now display as vertical green beams, cross beams as horizontal yellow beams
  - ✅ **PERFECTED SEAM POSITIONING**: Red seam lines now appear horizontally across vertical main beams at cross beam center intersections
  - ✅ Enhanced shop copy with comprehensive visual diagrams:
    - Layout preview with room grid and joint locations showing correct beam orientation
    - Detailed parts diagrams showing beam cross-sections and coffer box specs
    - Seamed beam assembly details for oversized beams
  - ✅ **SYNCHRONIZED SYSTEMS**: Both configuration preview and shop copy now show identical seam locations on the same cross beam
  - ✅ Fixed room dimension hardcoded defaults that were overriding user input (216→200)
  - ✅ Corrected SVG coordinate system with proper scaling for seam line visibility
  - ✅ **STRUCTURAL ACCURACY**: Seam joints positioned at cross beam centers for proper structural support in millwork construction

- **August 3, 2025**: Enhanced cutlist generation with comprehensive coffered ceiling generator:
  - ✅ Room dimensions input in inches (e.g., 180x180)
  - ✅ Configurable coffer box layouts (square, rectangular, custom grid)
  - ✅ Visual preview showing beam and coffer box layout
  - ✅ Intelligent calculation of box dimensions based on beam placement
  - ✅ Complete material breakdown including beams, intersection blocks, panels, and optional trim
  - ✅ Edit functionality that takes users back to generator with pre-populated parameters
  - ✅ Professional layout visualization with scaled preview
  - ✅ One-click export functionality with dual format support (TXT configuration and CSV material list)
  - ✅ Detailed export includes room specifications, beam calculations, and material quantities
  - ✅ Perimeter beam options with full, half-width, or custom width/depth configurations
  - ✅ Automatic corner block calculations for perimeter beam connections
  - ✅ Enhanced material exports include perimeter beam specifications and quantities
  - ✅ Comprehensive trim options system with fascia trim, crown moulding, and ceiling trim
  - ✅ Fascia trim calculations for beam sides with configurable height and thickness
  - ✅ Crown moulding options with separate wall coverage and ceiling coverage inputs
  - ✅ Ceiling trim system with flat stock and optional panel moulding layering
  - ✅ Intelligent material calculations for all trim components with export integration

- **January 31, 2025**: Major system expansion completed:
  - ✅ Enhanced timesheet functionality with multi-tab interface (Time Clock, Records, Payroll Export, Job Locations)
  - ✅ Comprehensive geolocation tracking for employee punch in/out with automatic address lookup
  - ✅ Automatic 30-minute lunch deduction system with admin-only override capability
  - ✅ Enhanced time records display with location data and working hours calculations
  - ✅ Admin lunch management dashboard for payroll accuracy
  - ✅ Comprehensive job location management with geofencing capabilities
  - ✅ Real-time distance calculation and geofence alerts during clock in/out
  - ✅ Visual indicators for employees outside job geofence areas
  - ✅ Complete multilingual support (Portuguese/English) with admin/employee language modes
  - ✅ Language switcher with admin mode toggle for Brazilian employees
  - ✅ Comprehensive job folder management with detailed tabs (Overview, Schedule, Contacts, Plans, Costs, Tasks)
  - ✅ Shop management system with materials inventory, requests, and scheduling
  - ✅ Advanced cutlist generation with algorithmic capabilities for common millwork (doors, crown, coffered ceilings, baseboards, paneling)
  - ✅ Professional business styling with comprehensive navigation
  - ✅ Export functionality for payroll integration including BizChecks format
  - ✅ Material linking between jobs and shop with priority tracking
  - ✅ Punch list management and return visit scheduling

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
  - Jobs: Comprehensive project management with scheduling, contacts, plans, materials, and task tracking
  - Job Contacts: Client and contractor contact management per job
  - Job Plans: Document storage for architectural plans, shop drawings, and cabinet plans
  - Job Tasks: Task management with projected vs actual hours and delay tracking
  - Extra Work: Change order and additional work tracking
  - Material Purchases: Job-specific material cost tracking
  - Cutlists: Material cutting lists with algorithmic generation capabilities
  - Cutlist Items: Individual pieces within cutlists with completion status
  - Shop Materials: Inventory management with stock levels and supplier information
  - Material Requests: Priority-based material ordering system
  - Shop Schedule: Task scheduling and employee assignments
  - Timesheet Exports: Payroll export tracking and history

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
- **Time Tracking**: Clock in/out functionality with active session management and payroll export
- **Job Management**: Comprehensive project lifecycle with scheduling, materials, contacts, and task tracking
- **Shop Management**: Material inventory, requests, and shop scheduling system
- **Cutlist Management**: Material planning with algorithmic generation and item-level progress tracking
- **Contact Management**: Client and contractor information linked to jobs
- **Plan Management**: Document storage and retrieval for architectural plans
- **Export Systems**: Payroll integration with multiple format support (CSV, BizChecks)
- **Logging**: Request/response logging for API monitoring and debugging