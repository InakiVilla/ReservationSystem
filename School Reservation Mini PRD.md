# **SOFTWARE REQUIREMENTS SPECIFICATION**

## **Sports Facility Reservation System**

**Version 1.0**  
**August 2026**

**Prepared by:**  
Vicente Iñaki B. Villa  
\[Other Team Members\]

---

# **1\. Introduction**

## **1.1 Purpose**

The Sports Facility Reservation System is a web-based application designed to allow students and staff to reserve school sports facilities easily.

The system aims to:

* Prevent double-booking of sports facilities.  
* Allow users to view available schedules.  
* Allow administrators to approve or reject reservation requests.  
* Support payment verification for paid facilities.  
* Generate QR codes for confirmed reservations.  
* Allow administrators to verify reservations when users arrive.

## **1.2 Scope**

The first version of the system will focus only on the following sports facilities:

* Basketball Court  
* Volleyball Court  
* Pickleball Court  
* Football Field

The system will have two main types of users:

### **End User**

Students or staff who want to reserve a sports facility.

### **Administrator**

Facility personnel responsible for managing facilities, reservations, payments, and user verification.

---

# **2\. User Roles**

## **2.1 Student / Staff**

Users shall be able to:

* Register and log in.  
* Browse available sports facilities.  
* View facility information.  
* View available dates and time slots.  
* Request a reservation.  
* View the status of their reservation.  
* Submit payment when required.  
* View their confirmed reservation QR code.  
* View current and previous reservations.  
* Cancel a reservation when allowed.

## **2.2 Administrator**

Administrators shall be able to:

* Log in to the administrator dashboard.  
* View all reservations.  
* Approve or reject reservation requests.  
* Provide a reason when rejecting a reservation.  
* Manage sports facilities.  
* Enable or disable facilities.  
* Manage operating schedules.  
* Block specific dates or time periods.  
* Verify payments.  
* View reservation calendars.  
* Scan reservation QR codes.  
* Search reservations manually.

---

# **3\. Sports Facilities**

Each facility shall contain:

* Facility name  
* Facility type  
* Description  
* Location  
* Photo  
* Capacity  
* Rate  
* Facility status  
* Operating schedule

Facility status may be:

* Available  
* Unavailable  
* Under Maintenance

---

# **4\. Facility Schedule**

## **4.1 Weekday Schedule**

The following facilities are available from **7:00 PM to 11:00 PM on weekdays**:

| Facility | Available Time |
| ----- | ----- |
| Basketball Court | 7:00 PM – 11:00 PM |
| Volleyball Court | 7:00 PM – 11:00 PM |
| Pickleball Court | 7:00 PM – 11:00 PM |
| Football Field | To be finalized |

## **4.2 Weekend Schedule**

Basketball, volleyball, and pickleball facilities are available throughout the day on weekends.

The exact weekend opening and closing times will be finalized with the client.

---

# **5\. Booking Time Slots**

Reservations will normally use **two-hour booking periods**.

For weekday bookings, users may select:

* 7:00 PM – 9:00 PM  
* 9:00 PM – 11:00 PM  
* 7:00 PM – 11:00 PM

A 7:00 PM – 11:00 PM reservation occupies both available two-hour slots.

Weekend schedules will also be divided into two-hour booking periods based on the facility's operating hours.

The system shall automatically generate the available time slots.

---

# **6\. Reservation Process**

The normal reservation process shall be:

**1\. Select Facility**  
The user selects the sports facility they want to reserve.

**2\. Select Date**  
The user selects an available date.

**3\. Select Time**  
The system displays available two-hour booking slots.

**4\. Submit Request**  
The user provides the required reservation information and submits the request.

**5\. Admin Review**  
The administrator approves or rejects the request.

**6\. Payment**  
If payment is required, the user completes the payment process.

**7\. Confirmation**  
Once payment is verified, the reservation becomes confirmed.

**8\. QR Pass**  
The system generates a QR code for the reservation.

**9\. Facility Check-In**  
The administrator scans the QR code when the user arrives.

---

# **7\. Reservation Status**

A reservation may have the following statuses:

* Pending  
* Approved  
* Rejected  
* Confirmed  
* Cancelled  
* Expired  
* Completed

### **Typical Reservation Flow**

**Pending → Approved → Confirmed → Completed**

A reservation may also become:

**Pending → Rejected**

or

**Approved → Expired**

if required payment is not completed within the allowed period.

---

# **8\. Payment**

Some facilities may require payment.

After a reservation is approved, the user may select from available payment methods such as:

* GCash  
* Maya  
* Cash / Physical Payment

For the first version of the system, payments will be **manually verified by an administrator**.

Users paying electronically may upload proof of payment.

For cash payments, the administrator may manually mark the payment as received.

Payment statuses may include:

* Not Required  
* Unpaid  
* Pending Verification  
* Paid  
* Rejected  
* Refunded

---

# **9\. Facility Availability**

The system shall determine facility availability based on:

* Facility operating hours  
* Existing reservations  
* Blocked schedules  
* Maintenance schedules  
* School activities or events

Administrators shall be able to block a specific date or time.

Example:

**Basketball Court**  
August 25, 2026  
7:00 PM – 11:00 PM  
Reason: Varsity Training

Blocked schedules shall not appear as available to users.

---

# **10\. Double-Booking Prevention**

The system shall prevent overlapping reservations for the same facility.

Example:

Existing Reservation:

**Basketball Court**  
7:00 PM – 9:00 PM

Another user shall not be allowed to reserve:

* 7:00 PM – 9:00 PM  
* 7:00 PM – 11:00 PM

However, the user may reserve:

* 9:00 PM – 11:00 PM

The availability check shall be performed by the system and database, not only by the calendar interface.

---

# **11\. QR Reservation Pass**

Once a reservation is confirmed, the system shall generate a unique QR code.

The QR code shall identify the reservation securely without directly storing sensitive personal information.

When scanned by an administrator, the system shall display:

* Reservation validity  
* User name  
* Facility  
* Reservation date  
* Reservation time  
* Reservation status

The result shall display:

**VALID** – Reservation can be used.

**INVALID** – Reservation is expired, cancelled, incorrect, or does not exist.

If QR verification cannot be performed, the administrator may manually search for the reservation and verify the user's school ID.

---

# **12\. Main System Modules**

The system shall contain the following major modules:

### **Authentication**

Handles user login, registration, roles, and access.

### **Facilities**

Handles sports facility information and schedules.

### **Reservations**

Handles reservation requests and booking status.

### **Availability**

Determines which dates and time slots are available.

### **Payments**

Handles payment submission and verification.

### **QR Verification**

Generates and validates reservation QR codes.

### **Administration**

Allows administrators to manage the overall reservation system.

---

# **13\. Proposed Technology Stack**

The initial recommended technology stack is:

### **Frontend and Application**

**Next.js with TypeScript**

### **Styling**

**Tailwind CSS**

### **Database**

**PostgreSQL**

### **Backend Platform**

**Supabase**

### **Authentication**

**Supabase Authentication**

### **File Storage**

**Supabase Storage**

### **Source Control**

**GitHub**

### **Development Environment**

**Visual Studio Code**

### **Deployment**

**Vercel**

The application will use a **three-tier modular monolith architecture** consisting of:

1. Presentation Layer  
2. Application Layer  
3. Data Layer

---

# **14\. Initial Database Components**

The initial system is expected to use the following main database entities:

* Profiles  
* Facilities  
* Facility Operating Hours  
* Facility Blocks  
* Reservations  
* Payments  
* QR / Verification Tokens  
* Audit Logs

The final database structure will be designed after all business rules are finalized.

---

# **15\. Requirements Still to Be Finalized**

The following requirements still require confirmation from the client:

* Football field operating schedule  
* Exact weekend opening and closing hours  
* Rates for each sports facility  
* Reservation cancellation rules  
* Payment deadline  
* Whether pending reservations temporarily block a slot  
* Whether reservations are limited to students and staff  
* Maximum reservation duration  
* Whether administrators can override existing reservations

These requirements should be finalized before the complete database and booking logic are implemented.

