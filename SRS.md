# **SOFTWARE REQUIREMENTS SPECIFICATION**

## **Sports Facility Reservation System**

**Version 1.0**  
**August 2026**

**Prepared by:**  
Vicente Iñaki B. Villa  
Ethan Leones  
Joseph Pascua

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

## **1.2 Scope**

The first version of the system will focus only on the following sports facilities:

* Basketball Court  
* Volleyball Court  
* Pickleball Court 1  
* Pickleball Court 2  
* Pickleball Court 3  
* Football Field

The three pickleball courts shall be treated as **separate bookable facilities**, allowing each court to have its own schedule, availability, reservations, and maintenance status.

---

## **3\. Sports Facilities**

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

The initial facilities shall include:

* Basketball Court  
* Volleyball Court  
* Pickleball Court 1  
* Pickleball Court 2  
* Pickleball Court 3  
* Football Field

Although Pickleball Courts 1, 2, and 3 belong to the same facility type, each court shall be managed and reserved independently.

Facility status may be:

* Available  
* Unavailable  
* Under Maintenance

---

## **4\. Facility Schedule**

### **4.1 Weekday Schedule**

The following facilities are available from **7:00 PM to 11:00 PM on weekdays**:

| Facility | Available Time |
| ----- | ----- |
| Basketball Court | 7:00 PM – 11:00 PM |
| Volleyball Court | 7:00 PM – 11:00 PM |
| Pickleball Court 1 | 7:00 PM – 11:00 PM |
| Pickleball Court 2 | 7:00 PM – 11:00 PM |
| Pickleball Court 3 | 7:00 PM – 11:00 PM |
| Football Field | To be finalized |

### **4.2 Weekend Schedule**

Basketball, volleyball, and all three pickleball courts are available throughout the day on weekends.

The exact weekend opening and closing times will be finalized with the client.

---

## **5\. Booking Time Slots**

Reservations will normally use two-hour booking periods.

For weekday bookings, users may select:

* 7:00 PM – 9:00 PM  
* 9:00 PM – 11:00 PM  
* 7:00 PM – 11:00 PM

A 7:00 PM – 11:00 PM reservation occupies both available two-hour slots.

Each pickleball court shall have its **own independent booking schedule**.

For example, if Pickleball Court 1 is reserved from 7:00 PM – 9:00 PM, Pickleball Courts 2 and 3 may still be available for the same time period.

Weekend schedules will also be divided into two-hour booking periods based on each facility’s operating hours.

The system shall automatically generate available time slots for each individual court or facility.

---

## **9\. Facility Availability**

The system shall determine facility availability based on:

* Facility operating hours  
* Existing reservations  
* Blocked schedules  
* Maintenance schedules  
* School activities or events

Availability shall be tracked separately for each sports facility, including each individual pickleball court.

For example:

**Pickleball Court 1**  
 August 25, 2026  
 7:00 PM – 9:00 PM  
 Reserved

This reservation shall **not affect the availability of Pickleball Courts 2 and 3**.

Administrators shall also be able to block an individual court without affecting the other courts.

Example:

**Pickleball Court 2**  
 August 25, 2026  
 7:00 PM – 11:00 PM  
 Reason: Maintenance

Blocked schedules shall not appear as available to users.

---

## **10\. Double-Booking Prevention**

The system shall prevent overlapping reservations for the **same individual facility or court**.

Example:

Existing Reservation:

**Pickleball Court 1**  
 7:00 PM – 9:00 PM

Another user shall not be allowed to reserve Pickleball Court 1 for:

* 7:00 PM – 9:00 PM  
* 7:00 PM – 11:00 PM

However, the user may still reserve:

* Pickleball Court 1 from 9:00 PM – 11:00 PM  
* Pickleball Court 2 from 7:00 PM – 9:00 PM  
* Pickleball Court 3 from 7:00 PM – 9:00 PM

The availability check shall be performed by the system and database, not only by the calendar interface.

---

## **14\. Initial Database Components**

The initial system is expected to use the following main database entities:

* Profiles  
* Facilities  
* Facility Operating Hours  
* Facility Blocks  
* Reservations  
* Payments  
* QR / Verification Tokens  
* Audit Logs

Pickleball Courts 1, 2, and 3 shall be stored as **separate facility records** under the facility type **Pickleball Court**. This will allow each court to maintain independent availability, reservations, schedules, and maintenance status.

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

