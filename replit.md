# Overview

This is a Discord bot designed for ticket management, identity documentation, and member verification for the Los Ángeles RP community. The bot provides an interactive ticket system with three main categories: Soporte General, Asuntos Internos, and Propietarios. It features automated ticket management with inactivity timeouts, staff role permissions, a comprehensive verification system with roleplay questions, and a database for storing ticket information, identity user data, and verification responses with Roblox integration.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Bot Framework
- **Discord.js v14**: Modern Discord API wrapper providing slash commands, button interactions, and embed support
- **Node.js Runtime**: Event-driven architecture with modular command and event handling
- **Slash Commands**: Modern Discord interaction system replacing traditional prefix commands

## Database Layer
- **SQLite3**: Lightweight embedded database for local data persistence
- **Three-table Schema**: 
  - `tickets` table for ticket lifecycle management (creation, status tracking, timestamps)
  - `ine_data` table for Los Angeles identity document storage with user association
  - `verificaciones` table for member verification process with roleplay assessment
- **Promise-based Operations**: Asynchronous database operations with error handling

## Ticket System Architecture
- **Category-based Organization**: Three predefined ticket types (general support, internal affairs, owners)
- **Channel-based Isolation**: Each ticket creates a private Discord channel with role-based permissions
- **Auto-cleanup Mechanism**: 24-hour inactivity timer with automatic ticket closure
- **State Management**: Open/closed status tracking with activity timestamps

## Verification System Architecture
- **Multi-step Process**: Sequential modal-based data collection system
- **Roleplay Assessment**: 10 comprehensive questions testing RP knowledge and experience
- **Scoring Algorithm**: Automated scoring based on response quality and length
- **Staff Review Interface**: Commands for reviewing, approving, and rejecting applications
- **State Tracking**: Pending, approved, and rejected status management with timestamps

## Permission System
- **Role-based Access Control**: Staff role configuration for ticket management
- **Channel Permissions**: Dynamic permission overwrites for ticket privacy
- **Command Restrictions**: Admin-only commands protected by Discord permission flags

## Interactive Components
- **Button-driven Interface**: React-based ticket creation through Discord buttons
- **Embed-rich Messages**: Consistent visual formatting with color-coded status indicators
- **Real-time Updates**: Activity tracking updates for ticket engagement monitoring

## Configuration Management
- **Environment Variables**: Sensitive data (tokens, IDs) stored in .env file
- **Centralized Config**: Shared configuration object for colors, timeouts, and categories
- **Modular Structure**: Separated utilities, commands, and event handlers for maintainability

# External Dependencies

## Core Dependencies
- **discord.js**: Discord API interaction library for bot functionality
- **sqlite3**: Database engine for local data storage
- **dotenv**: Environment variable management for configuration

## Discord Platform Integration
- **Discord Gateway**: Real-time event streaming for message and interaction handling
- **Discord REST API**: HTTP-based operations for channel/role management
- **Discord Slash Commands**: Modern command registration and execution system

## Development Environment
- **Node.js**: JavaScript runtime environment
- **NPM**: Package management and dependency resolution

## Optional External Services
- **Logging Channel**: Configurable Discord channel for audit trail logging
- **Custom Emoji Support**: External emoji URLs for enhanced visual presentation

The architecture emphasizes modularity, with clear separation between database operations, Discord interactions, and business logic, enabling easy maintenance and feature expansion.