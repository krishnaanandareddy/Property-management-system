# Functional Specification & Implementation Plan: Hotel Vihari Grand PMS & Growth Platform

## Executive Summary
This document provides the comprehensive functional specification and system architecture plan for building a modern **Hotel Property Management System (PMS) & Growth Platform** for **Hotel Vihari Grand**, benchmarked against market leaders like **Zotel.ai**.

The platform provides a complete end-to-end hotel operations software stack—combining Front Desk PMS, Direct Booking Engine, Google Hotel Ads integration, 2-Way OTA Channel Manager, AI Dynamic Pricing, WhatsApp Automated Workflows, POS/In-room Dining, Housekeeping Management, and GST-compliant Financial Reporting.

---

## Benchmark Analysis: Zotel.ai vs. Hotel Vihari Grand PMS Scope

| Feature Area | Zotel.ai Capabilities | Hotel Vihari Grand PMS Target Spec |
| :--- | :--- | :--- |
| **Front Desk & PMS** | Grid view, Walk-ins, Folio billing, Night Audit | Interactive Tape Chart, Quick Check-in/Out, GST Invoicing, Aadhaar/ID Scanner |
| **Direct Bookings** | Commission-free engine + Google Hotel Ads | Direct Booking Engine + Instant UPI / Razorpay + Google Free Booking Links |
| **Channel Manager** | 100+ OTA channels sync, zero overbookings | iCal & 2-Way OTA REST API sync (MakeMyTrip, Goibibo, Booking.com, Agoda) |
| **Guest Messaging** | Native WhatsApp workflows (confirmations, feedback) | WhatsApp Business API (Automated PDF Vouchers, Pre-checkin Web Form, QR Check-in) |
| **Revenue & Pricing** | AI Smart Pricing based on occupancy | Occupancy-based automated dynamic rate rules & weekend surge pricing engine |
| **F&B & Inventory** | Restaurant POS & In-room dining folio sync | Room Service KOT & POS billing integrated into guest room folios |
| **Housekeeping** | Live room status & housekeeping mobile view | Real-time status grid (Clean / Dirty / Under Maintenance) + Mobile Web View for staff |
| **Compliance** | Multi-country tax support | Indian GST (CGST/SGST/IGST), Form C / Police Guest Register export |

---

## User Review Required

> [!IMPORTANT]
> **Key Decisions Required from Hotel Management:**
> 1. **Technology Stack Choice for Prototype / Core Application:**
>    - **Option A (Full-stack Web App)**: React / Next.js frontend with Node.js/Express REST APIs & SQLite/PostgreSQL database.
>    - **Option B (Single-Page Interactive App)**: Modern responsive SPA with client-side state & mock backend for rapid prototyping & demonstration.
> 2. **OTA Integration Scope:**
>    - Direct API integration vs iCal synchronization for external channels.
> 3. **WhatsApp Provider Integration:**
>    - Direct Meta WhatsApp Business API vs Twilio / Interakt integration.

---

## Open Questions

> [!WARNING]
> Please review the following operational details for Hotel Vihari Grand:
> 1. **Room Inventory Details**: Exact room count, room categories (e.g., Classic, Deluxe, Executive Suite, Family Room), and base tariff structure.
> 2. **Check-in / Check-out Policy**: Default check-in time (e.g., 12:00 PM) and check-out time (e.g., 11:00 AM) or 24-hour flex check-in rules.
> 3. **GST Tax Slabs**: Standard hotel GST tiering (e.g., 0% for ≤ ₹1,000, 12% for ₹1,001–₹7,500, 18% for > ₹7,500).

---

## Core System Architecture & Modules

```mermaid
graph TD
    A[Guest & OTA Channels] -->|Web Bookings / MMT / Agoda| B(Channel Manager & API Gateway)
    C[Direct Guest / Google Hotels] -->|Zero Commission| D(Direct Booking Engine)
    
    B --> E[Central Reservation System - CRS]
    D --> E
    
    E --> F[Core PMS Engine]
    
    subgraph "Hotel Operations Stack"
        F --> G[Interactive Tape Chart / Front Desk]
        F --> H[Guest Folio & GST Billing]
        F --> I[Housekeeping & Room Status]
        F --> J[In-Room Dining POS & KOT]
    end

    subgraph "Automation & Intelligence"
        F --> K[WhatsApp Workflow Automation]
        F --> L[AI Dynamic Pricing Engine]
        F --> M[Analytics & Compliance Reports]
    end
```

---

## Module Specifications

### Module 1: Front Desk & Interactive Tape Chart (PMS Core)
- **Visual Room Matrix**: Drag-and-drop interactive calendar showing room status across date ranges (Occupied, Reserved, Clean, Dirty, Out of Order).
- **Instant Actions**: Click-to-book, fast walk-in check-in, room switch, extension, and early check-out.
- **Guest CRM & KYC**: Capture guest details, phone number, email, Aadhaar / Passport ID scan, visit history, and special tags (VIP, Corporate, Blacklisted).
- **Folio & Billing Management**:
  - Itemized charges: Room tariffs, extra bed, room service, laundry, late fee.
  - Multi-tax calculation: Auto-calculate CGST + SGST or IGST based on guest state.
  - Payment modes: Cash, Credit Card, UPI / QR, Online Payment, OTA Prepaid, Corporate Bill-to-Company (BTC).
  - Split bills & advance payment receipts.

### Module 2: Direct Booking Engine & Google Hotel Ads Integration
- **Mobile-First Booking Engine**: Embeddable widget or standalone portal with real-time room availability, photo galleries, amenity badges, and transparent pricing.
- **Payment Gateway Integration**: Razorpay / PhonePe with instant UPI payment, credit cards, and auto-refund handling.
- **Google Free Booking Links & Hotel Ads Sync**: Integration Feed for Google Hotel Center to display Hotel Vihari Grand direct rates next to OTAs on Google Search & Maps.

### Module 3: 2-Way OTA Channel Manager
- **Central Inventory Management**: Single master inventory. When a room is booked on MMT or Front Desk, all other OTAs (Booking.com, Agoda, Goibibo) are updated instantaneously.
- **Rate Synchronization**: Pushes base rates, seasonal markups, and minimum length of stay (MLOS) restrictions to channels.
- **Unified Inbox & Feed**: Incoming OTA reservations land directly into the PMS tape chart automatically.

### Module 4: WhatsApp Automation Workflows
- **Instant Booking Confirmation**: Automatic WhatsApp message with PDF confirmation voucher immediately upon booking.
- **Digital Pre-Check-in**: Send pre-arrival link 24 hours prior to check-in to collect ID documents & arrival time, reducing front-desk wait time to < 30 seconds.
- **Express Digital Checkout**: Invoice sent via WhatsApp on checkout with direct payment link and instant Google Review prompt.

### Module 5: AI Dynamic Pricing Engine
- **Occupancy Triggers**: Automatic price escalation (e.g., when occupancy exceeds 75%, rates automatically increase by 15%).
- **Weekend / Season Strategy**: Flexible pricing rules for Friday–Sunday and festival peak dates.
- **Last-Minute Yield Optimization**: Automatic discounting rule for unsold inventory within 12 hours of check-in time.

### Module 6: F&B POS & Housekeeping Management
- **In-Room Dining POS**: Mobile/desktop interface for staff to place food orders, generate Kitchen Order Tickets (KOT), and charge directly to room folio.
- **Housekeeping Grid**: Housekeeper view (clean / dirty / inspect / maintenance lock). Auto-marks room dirty upon guest checkout.

### Module 7: Reports, Analytics & Regulatory Compliance
- **Key Metrics Dashboard**: Occupancy %, ADR (Average Daily Rate), RevPAR, Direct vs OTA revenue distribution.
- **Police Guest Register & C-Form Export**: One-click download of daily guest arrival list formatted for local police station compliance.
- **GST & Daily Shift Reports**: Detailed breakdown of tax collected (CGST/SGST/IGST), cash in drawer, UPI collection, and ledger summary.

---

## Data Model Design

```mermaid
erDiagram
    ROOM_CATEGORY ||--o{ ROOM : contains
    ROOM ||--o{ RESERVATION : hosts
    GUEST ||--o{ RESERVATION : places
    RESERVATION ||--|{ FOLIO : generates
    FOLIO ||--o{ CHARGE_ITEM : includes
    FOLIO ||--o{ PAYMENT : receives
    RESERVATION ||--o{ WHATSAPP_LOG : sends

    ROOM_CATEGORY {
        string id PK
        string name
        decimal base_price
        int capacity
    }

    ROOM {
        string id PK
        string room_number
        string category_id FK
        string status "CLEAN|DIRTY|OCCUPIED|MAINTENANCE"
    }

    GUEST {
        string id PK
        string full_name
        string phone
        string email
        string id_proof_type
        string id_proof_number
    }

    RESERVATION {
        string id PK
        string booking_reference
        string guest_id FK
        string room_id FK
        date check_in
        date check_out
        string source "DIRECT|GOOGLE|MMT|AGODA|WALKIN"
        string status "CONFIRMED|CHECKED_IN|CHECKED_OUT|CANCELLED"
        decimal total_amount
    }

    FOLIO {
        string id PK
        string reservation_id FK
        decimal total_charges
        decimal total_payments
        decimal balance_due
        string invoice_number
    }
```

---

## Verification & Testing Plan

### Automated Testing
- Unit tests for GST calculation logic, room availability collision prevention, and revenue metric calculations.
- API integration test suites for booking flow and folio balancing.

### Manual Verification
- **Front Desk Workflow Test**: Simulate a complete guest journey (Walk-in booking -> Room assignment -> F&B KOT charge -> Folio generation -> Checkout invoice).
- **Tape Chart Performance**: Verify real-time room drag-and-drop performance on desktop and mobile browsers.
- **WhatsApp & PDF Generation**: Validate output format of PDF invoices and guest WhatsApp confirmation message templates.
