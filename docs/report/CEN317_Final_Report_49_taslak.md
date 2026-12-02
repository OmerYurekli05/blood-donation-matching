<!--
CEN317 Final Report, project 49: editable draft.
The .docx is generated from this file:  python docs/report/_araclar/build_final.py
Notation used by the generator:
  # / ## / ###                 headings (numbered headings as written; "#" starts a new page)
  !fig[Figure 4.1. Caption.](path)          figure (blank line before/after, caption below)
  !table[Table 3.1. Caption.]{widths}       caption + following pipe table
  !listing[A.1|Title|source file|name1,name2]   verbatim source code from the current repository
  !formula ...                              centred formula
  - item                                    dash list item
  **bold**, *italic*, [[...]] placeholder (highlighted in the .docx)
The "BEKLEYENLER" list at the end is in Turkish and is not part of the report.

PLAN (bölüm bölüm): T = vizeden taşındı, G = güncellendi, Y = yeni, B = 6 Aralık'ı bekliyor
  Kapak: G (PROJECT REPORT, DECEMBER 2026)       Özet: G + B (M9 sonucu, test sayısı)
  Kısaltmalar: G                                  1. Introduction: 1.1 T, 1.2 G, 1.3 G
  2. Literature: T (2.4'e bir cümle eklendi; yeni kaynak yok)
  3. Materials: 3.1 G (Tablo 3.1), 3.2 G (yeni Şekil 3.1), 3.3 G, 3.4 T + B (X2, M7), 3.5 G + Y (kabul/ret, Şekil 3.3) + B (N8, N2, F9),
                3.6 Y (giriş, roller, gizlilik, KVKK, istek sınırı), 3.7 Y + B (M8), 3.8 G (Tablo 3.5) + B (M8, H5 uçları),
                3.9 Y + B (X3 canlı adres), 3.10 G
  4. The Project: 4.1–4.5 Y (yeni ekran görüntüleri) + B (F14, F9, H5), 4.6.1 Y (README ile aynı tablo), 4.6.2 G (aynı senaryo, final durumlarıyla),
                  4.6.3 B (M9), 4.6.4 B (test sayıları), 4.7 Y
  5. Conclusions: Y (Tablo 5.1: vizede planlananların durumu; 5.2 gelecek planı)
  Acknowledgements, References: T     Authors: G + B (bitmeyen görevler)     Ek A: G (10 listeleme, güncel koddan)
  Ek B: Y     Ek C: G
-->

%% COVER
title: BLOOD DONATION MATCHING SYSTEM
students: 2023556089 - ÖMER YÜREKLİ | 2023556453 - EDA NUR BAŞBAYAN | 2023556459 - BARIŞ AY | 2024556451 - DENİZ SEVDİ
month: DECEMBER
year: 2026

%% ABSTRACT

Patients who need blood urgently depend on suitable donors being reached quickly, yet finding a donor with a compatible blood type who is also close enough to the hospital is still largely a manual process of phone calls and social-media announcements. This project developed a web-based Blood Donation Matching System that connects emergency blood requests with volunteer donors according to blood type compatibility and geographic proximity, and notifies the selected donors automatically.

The system is a TypeScript monorepo with a React and Vite frontend, an Express REST API and a PostgreSQL database accessed through the Prisma ORM. Donors, requesters and administrators sign in with JSON Web Tokens and see role-specific pages. When a requester creates a request, a matching engine selects available donors with an ABO/Rh red-cell compatibility matrix and eligibility rules, computes great-circle distances with the Haversine formula and widens the search radius step by step (5, 10, 25 and 50 km) until three donors per requested unit are found. The candidates are ranked by a weighted score of distance, exact blood group and past response rate. For the five best-ranked candidates, road distance and driving time are obtained from the Open Source Routing Machine (OSRM) and the scores are recomputed, with the Haversine value as a fallback. The best donors receive an e-mail with signed links to accept or decline; a donor's phone number and exact location are released to the requester only after the donor accepts.

The final version covers the full flow from registration to donation: registration with role selection, phone validation and consent; request creation and management; a result map with the ranked donor list and the road route of donors who accept; automatic e-mails to donors and requesters; acceptance or refusal from the e-mail or the donor dashboard; recording of donations; expiry of requests after 48 hours; rate limiting; an admin panel; and a Turkish and English interface. The whole system can be started with a single Docker Compose command. In a distance experiment with 8 hospitals and 20 donor locations in Adana, road distances were on average 1.57 times the straight-line distances, and for every hospital the order of the five nearest donors changed when road distance was used. All 485 automated tests pass.

%% KEYWORDS: Blood donation, Donor matching, Blood type compatibility, Road distance, Web application

%% ABBREVIATIONS
ABO | ABO blood group system
AI | Artificial Intelligence
API | Application Programming Interface
CSS | Cascading Style Sheets
GPS | Global Positioning System
HTML | HyperText Markup Language
HTTP | Hypertext Transfer Protocol
IP | Internet Protocol
JSON | JavaScript Object Notation
JWT | JSON Web Token
KVKK | Kişisel Verilerin Korunması Kanunu (Turkish Personal Data Protection Law)
LTS | Long-Term Support
ORM | Object-Relational Mapping
OSM | OpenStreetMap
OSRM | Open Source Routing Machine
REST | Representational State Transfer
Rh | Rhesus blood group system
RhD | Rhesus D antigen
SMS | Short Message Service
SMTP | Simple Mail Transfer Protocol
UI | User Interface
%% SYMBOLS
d | Great-circle (Haversine) distance between two points, km
K | Target number of donors to notify (3 × units needed)
R | Mean radius of the Earth, 6371 km
φ | Latitude
λ | Longitude
Δφ, Δλ | Difference in latitude and longitude between two points
e | 1 if the donor's blood group equals the patient's, otherwise 0
r | Donor's response rate (share of earlier notified matches accepted)
Rmax | Final search radius of a request, km

# 1. PROJECT INTRODUCTION

## 1.1. Background and Motivation

Blood transfusion is an essential part of emergency care, surgery and the treatment of many chronic conditions, and safe blood can only be obtained from donors. The World Health Organization reports persistent gaps in the supply, safety and equitable availability of blood, particularly in low- and middle-income countries (World Health Organization, 2026). In an emergency the problem is not only the total amount of blood available but also time: a donor must have a blood type that is compatible with the patient, must be available to donate, and must be close enough to the hospital to arrive in time.

In practice, relatives of patients and hospital staff often look for donors through phone calls and social-media posts. These channels do not check blood type compatibility, do not consider distance and reach many people who cannot help. Mobile and web applications for blood donation exist, but a large review of free blood donation applications found that most of them focus on listing donors and that many do not alert users to donation requests (Ouhbi et al., 2015). A system that automatically selects compatible donors near the request location and notifies them can shorten the search considerably.

## 1.2. Objectives and Scope

The aim of the project is to develop a platform that matches patients in urgent need of blood with volunteer donors who have a compatible blood type and a suitable location. The project definition sets three mandatory requirements:

- calculating the distance between the emergency request location and the donors' locations using a map API,
- automatic matching according to a blood type compatibility matrix, and
- establishing a notification mechanism.

At the interim stage the team built one complete flow: donor registration, request creation, compatibility- and distance-based matching with road distances, automatic e-mail notification and a result map. For the final version the system was extended into a multi-user platform. Donors, requesters and administrators now sign in and see their own pages; requests belong to the user who created them; donors can accept or decline a request directly from the e-mail; personal data is protected until a donor accepts; requests expire automatically; and an admin panel shows the state of the system. Features that were considered but deliberately left out of the final scope are discussed in Section 5.

## 1.3. Structure of the Report

Section 2 reviews related studies on blood donation applications, blood type compatibility and map-based distance calculation. Section 3 describes the technologies, the system architecture, the database, the matching and notification algorithms, security and privacy, the REST API, deployment and testing. Section 4 presents the finished system with screenshots, shows how each mandatory requirement is met, and reports an example run, the distance experiment and the test results. Section 5 summarises the results and the possible future work. Selected source code, additional figures and the folder structure of the project are given in the appendices.

# 2. RELEVANT STUDIES AND LITERATURE REVIEW

## 2.1. Blood Donation Applications

Ouhbi et al. (2015) searched the major mobile application stores and assessed 169 free blood donation applications. Most of the applications were developed for Android and mainly aimed to help users find donors. About half of the installable applications required no authentication, roughly 60% did not alert users to donation events or requests, and most offered no donation recommendations. The authors concluded that better-featured applications are needed to attract more volunteer donors. These findings show that notifying suitable donors about a specific request, which is one of the mandatory requirements of this project, is a common gap in existing applications.

Iparraguirre-Villanueva et al. (2022) developed a location-based mobile application for blood donor search and reported a 39.58% increase in the number of donors and a 53.2% reduction in search time after its introduction. Their results support the central idea of this project: taking the donor's location into account when searching for donors makes the process faster and reaches more people.

Several systems combine the donor's location with automatic alerts. Parikh et al. (2014) proposed a mobile service that follows volunteers' current positions through GPS or the mobile network and notifies the nearest donors by SMS; if no volunteer responds, the details of a nearby blood bank are sent to the requester. Tatikonda and El-Ocla (2017) developed BLOODR, a mobile application in which donors are notified of a request only when their blood type is compatible and they are in the same city or region. In these systems donors are chosen by their current location or by a fixed city or region; the present project adds a step-by-step expansion of the search radius and re-ranks the nearest candidates by real road distance.

## 2.2. Blood Type Compatibility

A person's blood type is determined by antigens on the surface of red blood cells; the ABO and Rh systems are among the most important for transfusion, because transfusing red cells that carry antigens the recipient lacks can trigger a harmful immune reaction (Dean, 2005). For red cell transfusion this leads to the well-known rules that group O RhD-negative donors can give to all recipients, group AB RhD-positive recipients can receive from all groups, and RhD-negative recipients should receive RhD-negative blood. The matching engine of this project encodes these rules as a fixed compatibility matrix (Table 3.3).

## 2.3. Maps, Geographic Distance and Road Routing

OpenStreetMap (OSM) is a volunteer-built, freely editable map of the world, produced in a peer-production model similar to Wikipedia (Haklay & Weber, 2008). Because its data is free to use, it is the basis of many open mapping and routing tools; this project uses OSM map tiles both for selecting locations and for displaying the matching result.

The straight-line (great-circle) distance between two coordinates can be computed with the Haversine formula, which is fast and needs no external service, but it ignores the road network: rivers, bridges and one-way streets can make the real travel distance much longer. Road distance requires a routing engine. The Open Source Routing Machine (OSRM) computes shortest routes on OSM data in real time (Luxen & Vetter, 2011). Its original implementation builds on contraction hierarchies, a preprocessing technique that adds shortcut edges to the road graph so that queries visit only a small part of it (Geisberger et al., 2008). OSRM offers a public HTTP API whose table service returns the travel distances and durations from one point to many points in a single request (Project OSRM, n.d.).

## 2.4. Summary and Positioning of the Project

The reviewed work shows that location awareness improves donor search, that blood type compatibility follows well-defined rules, and that open map data and routing engines make real road distances available without commercial map services. The proposed system combines these elements in one automated pipeline: compatibility filtering, fast Haversine pre-filtering with an expanding search radius, road distances from OSRM for the best candidates, and automatic notification of the selected donors. Unlike the reviewed applications, it also lets the donor answer a request with one click from the e-mail and keeps the donor's contact details hidden from the requester until the donor accepts.

# 3. PROJECT MATERIALS

This section describes the software, tools and methods used to build the system. No special hardware or external dataset is required: the system runs on an ordinary computer, and a set of 20 synthetic donors around Adana, one demonstration requester and one administrator account are generated for development and demonstration.

## 3.1. Development Environment and Technologies

The technology stack was chosen by the team on 17 October 2026. The criteria were industry adoption, suitability for AI-assisted development, early detection of errors through static typing, and trouble-free installation on Windows. TypeScript is used on both the backend and the frontend, and validation schemas are shared between them. All package versions are pinned exactly, and the selected versions were installed and tested together before development started (Table 3.1).

!table[Table 3.1. Technologies and tools used in the project.]{2100,3300,3662}
| Layer | Technology (version) | Purpose |
| --- | --- | --- |
| Language and runtime | TypeScript 6.0, Node.js 24 LTS, npm workspaces | Typed code on both sides; monorepo with shared, backend and frontend packages |
| Backend | Express 5 | REST API returning JSON |
| Database | PostgreSQL 16, Prisma ORM 7.10 | Relational storage, schema migrations, type-safe queries |
| Validation | Zod 4 | Request validation; the same schemas are used by the frontend forms |
| Security | bcryptjs, jsonwebtoken | Password hashing; signed login tokens and signed e-mail response links |
| Frontend | React 19, Vite 8, React Router 8 | Single-page web application |
| UI | Tailwind CSS 4, shadcn/ui | Styling and UI components |
| Data fetching | Axios, TanStack Query 5 | API client and request state |
| Maps | Leaflet 1.9, react-leaflet 5, OpenStreetMap tiles | Location selection and result map (no API key needed) |
| Road distance | OSRM table service | Road distance and driving time (map API) |
| E-mail | Nodemailer 10, Ethereal | E-mail sending; Ethereal test inbox during development |
| Testing and quality | Vitest 5, ESLint 10, Prettier 3 | Automated tests, static analysis, code formatting |
| Deployment | Docker Compose, Render Blueprint | One-command local start; configuration for a hosted demonstration |
| Collaboration | Git, GitHub issues and pull requests | Version control, task tracking and code review |

Source code was written with the support of AI coding assistants, which was a deliberate team decision. Every change was nevertheless reviewed in a pull request, checked by the type checker, linter and automated tests, and tried manually before it was merged.

## 3.2. System Architecture

The system follows a four-layer architecture (Figure 3.1). Users work with a React single-page application in the browser; each of the three roles (donor, requester and admin) has its own pages and menu. The frontend communicates with the Express backend through a JSON REST API, and every protected request carries the user's token. The backend is divided into modules for authentication, requests, the matching engine, notifications, and the donor and admin functions. It stores its data in PostgreSQL and uses two external services: the OSRM routing service for road distances and an SMTP server for e-mail.

!fig[Figure 3.1. System architecture.](sekiller/final/d_architecture.png)

The main flow is as follows: a requester creates a request; the request service stores it and runs the matching engine; the engine selects compatible and nearby donors and writes them to the matches table in ranked order; the notification service sends the best donors an e-mail with links to accept or decline; and the frontend displays the ranked result on a map and as a list (Figure 3.2, Listing A.6). When a donor answers, the status of the match changes, the requester is informed by e-mail and sees the answer on the request page.

!fig[Figure 3.2. Matching pipeline.](sekiller/final/d_pipeline.png)

## 3.3. Database Design

The database has five tables (Table 3.2). Identifiers are collision-resistant string identifiers (cuid). A donor's primary key is the identifier of the corresponding user, so every donor is also a user. An index on blood type and availability supports the matching query, an index on the requester supports the "my requests" list, and a unique constraint on the request and donor pair prevents the same donor from being matched twice to the same request. Schema changes are applied through versioned Prisma migrations.

!table[Table 3.2. Database tables.]{1700,5000,2362}
| Table | Main fields | Role |
| --- | --- | --- |
| users | id, name, email (unique), phone, password_hash, role (donor / requester / admin), created_at | All accounts |
| donors | user_id, blood_type, gender, birth_date, latitude, longitude, is_available, last_donation_date | Donor profile and location |
| blood_requests | id, requester_id, patient_blood_type, units_needed, hospital_name, latitude, longitude, urgency, status (open / fulfilled / cancelled / expired), search_radius_km, created_at, expires_at | Emergency requests (valid for 48 hours) |
| matches | id, request_id, donor_id, rank, distance_km, road_distance_km, road_duration_min, distance_source (osrm / haversine), score, status (pending / notified / accepted / declined / expired / donated), notified_at, responded_at | Ranked donors for each request and their answers |
| notifications | id, user_id, match_id, channel, status (sent / failed), error, sent_at | Log of every sending attempt |

## 3.4. Matching Algorithm

The matching engine is implemented as pure functions that do not depend on the database or the web framework, which makes them easy to test. When a request is created, it runs the steps below in order.

### 3.4.1. Blood type compatibility

The recipient's blood type is mapped to the list of donor blood types that can give red cells to it, using a fixed matrix defined in backend/src/services/matching/compatibility.ts (Table 3.3, Listing A.1). Blood types are stored as A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS and O_NEG and shown to users as labels such as "A Rh+" and "0 Rh−" (Turkish labels use the digit 0 for group O).

!table[Table 3.3. Red blood cell compatibility matrix used by the matching engine.]{2500,6562}
| Recipient | Compatible donors |
| --- | --- |
| O Rh− | O Rh− |
| O Rh+ | O Rh−, O Rh+ |
| A Rh− | O Rh−, A Rh− |
| A Rh+ | O Rh−, O Rh+, A Rh−, A Rh+ |
| B Rh− | O Rh−, B Rh− |
| B Rh+ | O Rh−, O Rh+, B Rh−, B Rh+ |
| AB Rh− | O Rh−, A Rh−, B Rh−, AB Rh− |
| AB Rh+ | All groups |

### 3.4.2. Availability and eligibility

Only donors who have marked themselves as available and whose blood type is compatible are loaded from the database; a donor can switch availability on and off in the donor dashboard. The matching engine then applies the eligibility rules defined in the project plan (Listing A.11): at least 90 days must have passed since a man's last donation and at least 120 days since a woman's (90 days if the gender is not given), and the donor must be between 18 and 65 years old. If the birth date or the date of the last donation is not known, the corresponding rule is not applied. When a donation is recorded (Section 3.7), the donor's last donation date is updated, so the rule excludes the donor from new requests automatically.

### 3.4.3. Haversine distance

The great-circle distance between the request location and each donor is calculated with the Haversine formula (Listing A.2), where φ is latitude, λ is longitude and R = 6371 km is the mean radius of the Earth:

!formula d = 2R · arcsin( √( sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2) ) )

The implementation was verified against a known value: the distance between the centres of Adana (36.9914, 35.3308) and Mersin (36.8121, 34.6415) is approximately 64.5 km.

### 3.4.4. Radius expansion

The search starts with a radius of 5 km. The target number of donors is K = 3 × the number of units requested. If fewer than K compatible donors are found within the current radius, the radius is widened to 10, 25 and finally 50 km (Listing A.3). Donors farther than 50 km are never matched. The final radius is stored with the request and drawn on the result map.

### 3.4.5. Weighted score and ranking

The candidates found within the final radius are ranked by a weighted score (Listing A.12):

!formula score = 0.60 · (1 − min(d / Rmax, 1)) + 0.25 · e + 0.15 · r

where d is the donor's distance, Rmax is the final search radius, e is 1 if the donor's blood group is exactly the patient's group and 0 otherwise, and r is the donor's response rate, the share of the donor's earlier notified matches that were accepted or donated (0.5 for a donor without history). Distance has the largest weight because time matters most in an emergency. The exact-group term prefers donors of the patient's own group, so that universal donors such as group O Rh− are not used up for every request, and the response-rate term favours donors who have answered positively before. Ties are broken by distance. The ranked matches are stored in the matches table together with their score and rank (Listing A.4).

### 3.4.6. Road distance with OSRM

For the five best-ranked candidates, road distance and driving time are requested from the OSRM table service in a single HTTP call, with a timeout of three seconds (Project OSRM, n.d.; Listing A.5). The scores of these candidates are recomputed with the road distance, and the five are re-ordered among themselves. If OSRM does not respond in time or returns an error, the Haversine distance is used, so a request never fails because of the external service. Each match records which distance was used (osrm or haversine). For a donor who accepts, the route service of OSRM is also used to draw the road route from the donor to the hospital on the result map. The route is provided only for donors who accepted, because it would reveal a donor's exact location, and it is kept in memory so that the service is not called again for the same match. This step fulfils the requirement of calculating the distance with a map API.

### 3.4.7. Matching new donors to open requests

Matching also runs in the other direction. When a donor registers, changes their location or becomes available again, the system checks the open requests that have not expired and to which the donor is not yet matched. If the donor is compatible, eligible and within the request's final search radius, a new match is added, the ranks of that request are recalculated by score, and the donor is notified if fewer than K donors of the request have been notified so far. The initial notifications and the later additions therefore share the same limit of K e-mails per request.

## 3.5. Notification Mechanism and Donor Responses

Matches are created in the pending state. After the request and its matches are saved, the best K donors receive an e-mail containing the patient's blood type, the number of units, the hospital, the urgency level and their distance (Listing A.7). The e-mails are sent in parallel; when a message is delivered, the match becomes notified and the time of notification is stored, and every attempt is logged in the notifications table as sent or failed. A failure to send an e-mail never makes the request fail. The e-mail has an HTML and a plain-text version, and values entered by users are escaped before being placed in the HTML template. The sending mode is configurable: during development the Ethereal test SMTP service is used, so no real person receives e-mails; with SMTP settings the same code sends through a real server such as Gmail; and in a log mode, intended for hosting platforms whose SMTP ports are closed, e-mails are not sent but written to the server log.

Each e-mail contains two buttons, "Bağış yapabilirim" (I can donate) and "Bu sefer yapamam" (Not this time). Both point to the API with a signed token that identifies only this match and is valid until the request expires. The token is marked as a response token, so it cannot be used to sign in. Opening a link does not change anything: the API verifies the token and redirects the donor to a confirmation page in the web application, and the answer is recorded only when the donor confirms it with a button there. This two-step design prevents mail security scanners, which open every link in a message, from answering on the donor's behalf. A signed-in donor can give the same answer with the buttons in the donor dashboard. Only a notified match can be answered: an answer is rejected if it was already given, if the request is no longer open or if it has expired, and the status is changed with a conditional update so that two quick clicks cannot both be recorded (Listing A.8). Figure 3.3 shows the life cycle of a match.

The requester is also informed by e-mail. When a donor accepts, the e-mail gives the donor's name, blood group, distance and phone number; when no compatible donor is found within 50 km, the requester is advised to contact the nearest Turkish Red Crescent blood centre; and when the request is fulfilled, a summary is sent.

!fig[Figure 3.3. Life cycle of a match.](sekiller/final/d_states.png)

## 3.6. Authentication, Authorisation and Privacy

Users register once with a role. Donors must also give their blood type, their location on the map and a mobile phone number; gender, birth date and the date of the last donation are optional. Phone numbers are accepted in common Turkish formats and stored in the international form +905XXXXXXXXX. Registration also requires explicit consent to the processing of personal data, with a link to an information notice prepared under the Turkish Personal Data Protection Law (KVKK). Passwords are stored only as bcrypt hashes. At login, a wrong e-mail address and a wrong password produce the same message, and a password comparison is performed even for unknown addresses, so that the response does not reveal whether an address is registered.

After registration or login, the API returns a JSON Web Token that contains the user's identifier and role and is valid for seven days. Two middleware functions protect the endpoints (Listing A.10): one rejects requests without a valid token (401), and the other rejects users whose role is not allowed for the endpoint (403). In addition, a request can only be read or changed by the requester who created it; for anyone else the API answers as if the request did not exist (404). Table 3.4 summarises the access rules.

!table[Table 3.4. Roles and access rules.]{1700,7362}
| Role | What the role can do |
| --- | --- |
| Donor | View and edit own profile and location, switch availability, see incoming requests, accept or decline a request |
| Requester | Create requests, see own requests with their matches on a map, close a request as fulfilled or cancel it |
| Admin | See statistics, list users and requests with paging and filters, delete a fake or abusive request |
| Anyone | Register, log in, answer a request through the signed link in the e-mail |

Privacy rules limit what the requester sees about donors (Listing A.9). Until a donor accepts, the donor's location is rounded to a grid of 0.005 degrees (about 0.5 km) and the phone number is withheld. After the donor accepts, the exact location and the phone number are shown on the request page so that the requester can contact the donor. A donor's e-mail address is never shown to the requester.

Two rate limits protect the system from abuse. Registration and login accept at most 20 attempts per IP address in 15 minutes, and a requester can create at most five requests per hour. When the API runs behind a proxy, as on the hosting platform, it reads the client's real IP address from the forwarding header, so that the limit applies per user rather than to all users together.

## 3.7. Request Life Cycle

A request is valid for 48 hours. While it is open, the requester can close it as fulfilled or cancel it. A scheduled job in the API checks every minute for open requests whose validity has passed and marks them as expired. When a request is closed, cancelled or expired, the matches that are still waiting for an answer (pending or notified) are marked as expired, while matches that were accepted or declined keep their status. When a donor who accepted has given blood, the requester marks the match as donated on the request page. The donor's last donation date is then set to the current day, and when the number of donations reaches the number of units, the request is closed as fulfilled automatically and the requester receives a summary e-mail.

## 3.8. REST API

The API contract was written and frozen before implementation (19 October 2026) so that the frontend and backend could be developed in parallel, and it was extended for the final version. Request and response fields use camelCase JSON, identifiers are cuid strings, errors are returned in a common format with Turkish messages, and request bodies are validated with the shared Zod schemas. Table 3.5 lists the endpoints.

!table[Table 3.5. REST API endpoints.]{3900,3462,1700}
| Method and path | Function | Access |
| --- | --- | --- |
| GET /api/health | Health check | Anyone |
| POST /api/auth/register | Registers a donor or a requester; returns a token | Anyone |
| POST /api/auth/login | Logs in; returns a token | Anyone |
| GET /api/auth/me | Returns the signed-in user | Signed in |
| POST /api/requests | Creates a request, runs matching, sends e-mails | Requester |
| GET /api/requests | Lists the requester's own requests | Requester |
| GET /api/requests/:id | Returns a request | Owner |
| GET /api/requests/:id/matches | Returns the ranked matches (privacy rule applied) | Owner |
| PATCH /api/requests/:id/status | Closes a request as fulfilled or cancels it | Owner |
| GET /api/requests/:id/matches/:matchId/route | Returns the road route of an accepted donor | Owner |
| PATCH /api/requests/:id/matches/:matchId | Marks a match as donated | Owner |
| GET, PUT /api/donors/me | Returns or updates the donor profile | Donor |
| PATCH /api/donors/me/availability | Switches availability | Donor |
| GET /api/donors/me/matches | Lists the requests sent to the donor | Donor |
| GET /api/matches/respond | Opens the confirmation page for the e-mail link | Signed link |
| POST /api/matches/respond | Records the answer confirmed on that page | Signed link |
| POST /api/matches/:id/respond | Accepts or declines from the dashboard | Donor (own match) |
| GET /api/admin/users, /api/admin/requests | Lists users and requests with paging | Admin |
| DELETE /api/admin/requests/:id | Deletes a request | Admin |
| GET /api/admin/stats | Returns system statistics | Admin |

## 3.9. Deployment and Development Workflow

The whole system (database, API and web interface) can be started with a single Docker Compose command; the API applies the database migrations itself when it starts, and sample data can be loaded with one more command. For a public demonstration, a Render Blueprint file describes the database, the API and the static web site, so that the three parts can be created on the hosting platform in one step. The configuration and a step-by-step deployment guide are ready in the repository, and the live deployment is planned shortly before the final presentation. Because the free plan closes the outgoing SMTP ports, the hosted version uses the e-mail log mode (Section 3.5) while the rest of the flow works; e-mail delivery is demonstrated on the local installation.

The team of four worked on GitHub with one long-lived branch per person. The main branch is protected: changes are merged only through pull requests that are reviewed by a team member. The final tasks were tracked as 31 GitHub issues with acceptance criteria, dependencies and deadlines, and defects found during testing were opened as separate issues. A continuous-integration workflow that runs type checking, linting, formatting checks, the tests and a frontend build on every pull request was prepared; it was kept disabled so as not to spend the repository's automation quota, and the same checks were run locally before every merge.

## 3.10. Testing and Code Quality

Automated tests are written with Vitest. Unit tests cover the compatibility matrix for all eight blood groups, the Haversine function (including the Adana–Mersin reference distance), radius expansion, the eligibility rules (including boundary days), the weighted score, the matching function, the OSRM client, the e-mail templates, token handling, rate limiting and the privacy rule, as well as the frontend pages, components and both interface languages. Integration tests run the HTTP endpoints against a real PostgreSQL database, including authentication, ownership, request status changes, expiry, donor responses, re-matching of new donors, recorded donations, requester notifications and the admin endpoints. External services (OSRM and SMTP) are replaced by test doubles, so that the tests do not depend on the network. TypeScript type checking, ESLint and Prettier are run before every merge. The results are given in Section 4.6.

# 4. THE PROJECT

This section describes the finished system with screenshots taken from the running application and reports its results. The screenshots were taken on a local installation with the synthetic sample data (20 donors around Adana, a demonstration requester and an administrator); the names in them are not real people. The user interface is available in Turkish and English and can be switched with a language selector in the menu; the screenshots show the Turkish version, the language of its intended users, and an English page is shown in Figure B.5. The related source code is given in Appendix A.

## 4.1. Registration, Login and Navigation

The home page introduces the service and leads to registration or to creating a request (Figure B.1). On the registration page the user first chooses whether they want to donate or to request blood (Figure 4.1); the form is grouped into personal, donation and location sections. Donors enter their name, e-mail address, password, phone number and blood type, optionally their gender, birth date and last donation date, and select their location by clicking on the map, by choosing a preset location or by using the browser's location. The form is validated with the same schemas as the backend and cannot be sent without the consent checkbox. After registration or login (Figure B.2) the user is taken to the page of their role, and the menu shows only the pages that the role can use. The layout adapts to narrow screens; on a mobile phone the menu collapses into a single button (Figure B.4).

!fig[Figure 4.1. Registration form with role selection, grouped into personal, donation and location sections, with map-based location and consent.](sekiller/final/c_register.png)

## 4.2. Creating a Request and the Matching Result

A requester creates a request by entering the patient's blood type, the number of units (1–10) and the hospital name, choosing the urgency level (critical, high or normal) from three selection cards, and selecting the hospital location on the map (Figure 4.2). On submission the backend runs the matching pipeline described in Section 3.4 and sends the e-mails, and the requester is taken to the request detail page.

!fig[Figure 4.2. Emergency blood request form.](sekiller/final/c_create.png)

The request detail page shows a summary of the request (Figure B.3) and a result map (Figure 4.3) with the hospital as a red marker, the matched donors as blue markers numbered by rank, donors who accepted as green markers and the final search radius as a dashed circle; for each donor who accepted, the road route to the hospital is drawn in green. The map positions of donors who have not accepted are the rounded positions described in Section 3.6. Below the map, a summary line shows how many donors were notified, accepted, declined or are still waiting, and the donors are listed in ranked order with a status badge, the time the e-mail was sent and the source of the distance (Figure 4.4). For the five best-ranked donors the road distance and estimated driving time from OSRM are shown next to the straight-line distance. For a donor who accepted, the phone number and a button to record the donation appear. While the request is open, the page refreshes itself every 15 seconds.

!fig[Figure 4.3. Result map: hospital, matched donors, accepted donor with road route, and search radius.](sekiller/final/c_detail_map.png)

!fig[Figure 4.4. Matched donors ranked by score, with status, OSRM road distances and the accepted donor's phone number.](sekiller/final/c_detail_list.png)

## 4.3. Notification and the Donor's Answer

Immediately after the matches are saved, the best K donors receive the emergency e-mail automatically (Figure 4.5). The subject line states the urgency, the blood type and the hospital, and the message gives the number of units, the donor's distance and the two answer buttons. A button opens a confirmation page that names the hospital and explains that the phone number will be shared with the requester after acceptance (Figure 4.6); only after the donor confirms is the answer recorded and a result page shown (Figure 4.7). Declining, an expired request, a repeated answer and an invalid link each lead to their own message. When a donor accepts, the requester receives an e-mail with the donor's name, blood group, distance and phone number (Figure 4.8).

!fig[Figure 4.5. Emergency e-mail with accept and decline buttons, received by a matched donor (Ethereal test inbox).](sekiller/final/c_email.png)

!fig[Figure 4.6. Confirmation page opened by the link in the e-mail.](sekiller/final/c_respond_confirm.png)

!fig[Figure 4.7. Result page after the donor confirms the acceptance.](sekiller/final/c_respond.png)

!fig[Figure 4.8. E-mail to the requester after a donor accepts (Ethereal test inbox).](sekiller/final/c_email_requester.png)

## 4.4. Donor Dashboard and Request Management

In the donor dashboard (Figure 4.9) a donor sees and edits their profile and location and switches their availability with one button. The incoming requests section lists the requests sent to the donor with the hospital, blood type, units, urgency, distance, remaining time and answer status; a request that is still waiting for an answer has the same two buttons as the e-mail (Figure 4.10), and an accepted request offers a directions link to the hospital.

!fig[Figure 4.9. Donor dashboard of a donor who accepted a request.](sekiller/final/c_donor.png)

!fig[Figure 4.10. Incoming request with accept and decline buttons in the donor dashboard.](sekiller/final/c_donor_incoming.png)

A requester sees all of their requests on the "My Requests" page, newest first, with the blood type, units, urgency, number of matched donors and status (Figure 4.11). Open requests can be closed as fulfilled or cancelled from this page.

!fig[Figure 4.11. "My Requests" page of a requester.](sekiller/final/c_my_requests.png)

## 4.5. Admin Panel

The admin panel (Figure 4.12) has three tabs. The summary tab shows the total and available donors, the open requests, the acceptance rate (the share of notified donors who accepted), the e-mail delivery rate and the average matching distance, together with distributions of donors by blood type, requests by status and matches by status. The other two tabs list users and requests page by page with filters by role and status, and a fake or abusive request can be deleted.

!fig[Figure 4.12. Summary tab of the admin panel.](sekiller/final/c_admin.png)

## 4.6. Results

### 4.6.1. Fulfilment of the mandatory requirements

Table 4.1 summarises how each of the three mandatory requirements is met; the same mapping, with links to the code, endpoints, tests and screenshots, is kept in the README file of the repository.

!table[Table 4.1. Fulfilment of the mandatory project requirements.]{2300,5262,1500}
| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Distance calculation using a map API | Haversine pre-filtering; road distance and driving time from the OSRM table service for the five best-ranked candidates, with Haversine fallback; road route of accepted donors from the OSRM route service; OpenStreetMap maps for location selection and results; distance experiment | Figures 4.3, 4.4, 4.13; Table 4.3; Listings A.2, A.5 |
| Automatic matching by blood type compatibility matrix | Fixed red-cell compatibility matrix, availability and eligibility rules, radius expansion and weighted score run automatically when a request is created; new or newly available donors are matched to open requests | Tables 3.3, 4.2; Figure 3.2; Listings A.1, A.3, A.4, A.11, A.12 |
| Notification mechanism | Automatic e-mail to the best K donors, pending → notified status, log of every attempt, accept / decline from a confirmed e-mail link or the dashboard, contact details released after acceptance, e-mails to the requester on acceptance, no match and fulfilment | Figures 3.3, 4.5–4.10; Listings A.7, A.8 |

### 4.6.2. Example run

Using the synthetic donors located around Adana, a critical request for 2 units of A Rh+ blood at Çukurova University Balcalı Hospital produced the result in Table 4.2. With K = 6, only three compatible donors were found within 5 km, so the radius was expanded to 10 km, where eight compatible, available and eligible donors (groups O Rh−, O Rh+, A Rh− and A Rh+) were found; two compatible donors who had marked themselves as unavailable were not considered. The weighted score changed the order compared with distance alone: the A Rh+ donor 1.33 km away was ranked ahead of the O Rh− donor 1.02 km away, because the exact-group term keeps the universal O Rh− donor for patients who need that group. Road distances were obtained from OSRM for the five best-ranked donors; for the fifth donor the road distance (11.84 km) was almost twice the straight-line distance (6.06 km) and longer than the search radius, which reduced the donor's score. E-mails were sent automatically to the six best-ranked donors, whose matches became notified; the remaining two stayed pending. The first donor then accepted the request and the third declined it. The accepted donor appeared on the map in green at the exact location, with the road route to the hospital and with a phone number, and the requester received an e-mail, while the other donors remained at rounded positions without contact details. The screenshots in this section were taken from this run.

!table[Table 4.2. Matched donors in the example run.]{800,1300,1500,1300,1400,1162,1600}
| Rank | Blood type | Straight-line (km) | Road (km) | Driving time (min) | Score | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A Rh+ | 1.33 | 4.49 | 8 | 0.656 | accepted |
| 2 | O Rh− | 1.02 | 1.69 | 3 | 0.574 | notified |
| 3 | A Rh+ | 4.86 | 6.84 | 11 | 0.515 | declined |
| 4 | O Rh+ | 5.19 | 6.69 | 10 | 0.274 | notified |
| 5 | A Rh− | 6.06 | 11.84 | 14 | 0.075 | notified |
| 6 | O Rh− | 8.21 | – | – | 0.182 | notified |
| 7 | A Rh− | 8.69 | – | – | 0.154 | pending |
| 8 | O Rh+ | 9.85 | – | – | 0.084 | pending |

Table 4.2 also shows how the two ranking steps interact. Ranks 1 to 5 are the five candidates sent to OSRM, ordered among themselves by their recomputed scores; the sixth donor, for whom no road distance was requested, keeps its place after them even though its straight-line score is higher than the road-based score of the fifth donor.

### 4.6.3. Straight-line and road distance

To measure how much road distance differs from straight-line distance, a separate script (backend/src/scripts/distance-experiment.ts) computed both distances between 8 hospitals in Adana, whose coordinates were taken from OpenStreetMap, and the 20 synthetic donor locations, without blood type or eligibility filters. One OSRM table request was sent per hospital, with at least 1.1 seconds between requests and a timeout of three seconds. Table 4.3 and Figure 4.13 summarise the 160 hospital–donor pairs.

!table[Table 4.3. Comparison of straight-line (Haversine) and road (OSRM) distances.]{5562,3500}
| Measure | Value |
| --- | --- |
| Hospital–donor pairs (pairs without road distance) | 160 (0) |
| Ratio of road to straight-line distance, mean / median | 1.569 / 1.466 |
| Ratio of road to straight-line distance, minimum / maximum | 1.023 / 4.483 |
| Hospitals in which the order of the five nearest donors changed | 8 of 8 |
| Hospitals in which the nearest donor changed | 2 of 8 |
| OSRM response time, mean / 95th percentile (ms) | 140 / 460 |
| Timeouts or errors | 0 |

!fig[Figure 4.13. Road (OSRM) distance against straight-line (Haversine) distance for 160 hospital–donor pairs; the dashed line marks equal distances.](final/mesafe-deneyi-sacilim.png)

On average the road distance was 1.57 times the straight-line distance (median 1.47) and, for one pair, almost 4.5 times. For all eight hospitals the order of the five nearest donors was different when road distance was used, and for two hospitals even the nearest donor changed. OSRM answered every request, with a mean response time of 140 ms. These results apply to the chosen hospitals, the synthetic donor locations and the public OSRM server at the time of measurement, but they show that ranking by straight-line distance alone would often contact a donor who is not the closest by road.

### 4.6.4. Test results

All 485 automated tests in 41 test files pass (Table 4.4, Figure 4.14). Type checking, linting and formatting checks report no errors.

!table[Table 4.4. Automated test results.]{3800,1700,1700,1862}
| Package | Test files | Tests | Result |
| --- | --- | --- | --- |
| shared (validation schemas) | 1 | 36 | Passed |
| backend (matching, OSRM, e-mail, API) | 22 | 322 | Passed |
| frontend (pages, components, languages) | 18 | 127 | Passed |
| Total | 41 | 485 | Passed |

!fig[Figure 4.14. Output of the automated test suite (Node.js warnings and Vitest hints omitted).](sekiller/final/f_tests.png){width=12}

## 4.7. Limitations

Some limitations remain in the final version. On a local installation e-mails go to a test inbox or to a real SMTP server, but the free hosting plan closes the SMTP ports, so the hosted version only writes e-mails to its log. Road distances and routes come from the public OSRM demonstration server, which is suitable for a demonstration but not for heavy use; when it does not answer, straight-line distances are used and no route is drawn. The rate limits and the route cache are kept in the memory of a single API process, so they are reset when the API restarts. On the free hosting plan the API sleeps after a period without requests, and the expiry job runs only while it is awake. Donors are notified in a single wave: if the first K donors do not answer, further donors are contacted only when a new or newly available donor is added (Section 3.4.7). Finally, the eligibility rules depend on the dates entered by donors and on the donations recorded by requesters.

# 5. CONCLUSIONS

## 5.1. Summary

The project produced a working web platform that matches emergency blood requests with compatible volunteer donors near the hospital and notifies them automatically. All three mandatory requirements are met: distances are calculated with the OSRM routing API on top of a Haversine pre-filter, matching follows the red-cell compatibility matrix with an expanding search radius, and the selected donors are notified by e-mail and can answer with one click. Compared with the interim version, the system now supports three roles with authentication, ranks donors by a weighted score with eligibility rules, matches new donors to open requests, protects donors' personal data until they accept, informs the requester, records donations, manages the life cycle of requests, offers an admin panel and is available in Turkish and English. The distance experiment showed that road distance is on average about 1.6 times the straight-line distance and changes the order of the nearest donors for every tested hospital, which justifies the use of a routing service. All 485 automated tests pass.

Table 5.1 shows what happened to each improvement that was planned in the interim report.

!table[Table 5.1. Status of the improvements planned in the interim report.]{3700,1700,3662}
| Planned improvement | Status | Notes |
| --- | --- | --- |
| Login, JWT and role-based access; requests visible only to their owner | Done | Sections 3.6 and 4.1 |
| Result map refinements and live status | Done | Numbered markers, road route of accepted donors; status badges and refresh every 15 seconds instead of live updates |
| Accept / decline from the e-mail and closing the request | Done | With a confirmation step; closed automatically when donations reach the number of units |
| Multi-wave notification | Future work | Section 5.2 |
| Real e-mail delivery | Done (local) | Through SMTP settings, e.g. Gmail; log mode on the free hosting plan (Section 3.9) |
| Donor dashboard and request management | Done | Profile, availability, answering requests, My Requests |
| Weighted scoring and eligibility rules | Done | Sections 3.4.2 and 3.4.5 |
| Privacy until acceptance | Done | Rounded location, phone after acceptance |
| Address search (geocoding) | Not done | Location is selected on the map, from presets or from the browser |
| Mobile-friendly interface and admin panel | Done | |
| Push notifications and live updates | Not done | E-mail was chosen as the single channel; Section 5.2 |
| Public demonstration version | Prepared | Configuration and guide ready; live deployment before the final presentation |

## 5.2. Future Work

The following improvements were deliberately left outside the final scope and are possible directions for further development:

- **Multi-wave notification.** If not enough donors accept within a waiting time that depends on urgency (for example 15, 30 or 60 minutes), the next K donors could be notified automatically, up to a fixed number of waves. This needs a scheduler and per-request state, which is why the single wave was kept.
- **Live status updates.** The request page could be updated instantly with WebSocket-based messaging (for example Socket.IO) when a donor answers, instead of refreshing at intervals.
- **Reliable e-mail delivery when hosted.** A paid hosting plan or an e-mail delivery service that works over HTTPS would allow e-mails to be sent from the hosted version.
- **Additional channels and data.** Push notifications or SMS, address search with a geocoding service, and integration with blood bank stock information could widen the reach of the system.

# ACKNOWLEDGEMENTS

We would like to thank our course instructor for the guidance and feedback provided throughout the CEN317 Engineering Design course. We also thank the OpenStreetMap contributors and the developers of the open-source OSRM, Leaflet and other libraries used in this project.

# REFERENCES

Dean, L. (2005). *Blood groups and red cell antigens*. National Center for Biotechnology Information (US). https://www.ncbi.nlm.nih.gov/books/NBK2261/

Geisberger, R., Sanders, P., Schultes, D., & Delling, D. (2008). Contraction hierarchies: Faster and simpler hierarchical routing in road networks. In C. C. McGeoch (Ed.), *Lecture notes in computer science: Vol. 5038. Experimental algorithms* (pp. 319–333). Springer. https://doi.org/10.1007/978-3-540-68552-4_24

Haklay, M., & Weber, P. (2008). OpenStreetMap: User-generated street maps. *IEEE Pervasive Computing, 7*(4), 12–18. https://doi.org/10.1109/MPRV.2008.80

Iparraguirre-Villanueva, O., Sierra-Liñan, F., & Cabanillas-Carbonell, M. (2022). Location-based mobile application for blood donor search. *International Journal of Advanced Computer Science and Applications, 13*(4), 154–161. https://doi.org/10.14569/IJACSA.2022.0130418

Luxen, D., & Vetter, C. (2011). Real-time routing with OpenStreetMap data. In *Proceedings of the 19th ACM SIGSPATIAL International Conference on Advances in Geographic Information Systems* (pp. 513–516). Association for Computing Machinery. https://doi.org/10.1145/2093973.2094062

Ouhbi, S., Fernández-Alemán, J. L., Toval, A., Idri, A., & Pozo, J. R. (2015). Free blood donation mobile applications. *Journal of Medical Systems, 39*(5), Article 52. https://doi.org/10.1007/s10916-015-0228-0

Parikh, S., Kathiria, P., Vaghela, Y., Shah, H., & Dholakiya, D. (2014). A geo-location based mobile service that dynamically locates and notifies the nearest blood donors for blood donation during medical emergencies. *International Journal of Computer Applications, 88*(3), 33–39. https://doi.org/10.5120/15335-3669

Project OSRM. (n.d.). *OSRM API documentation* (Version 5.24.0). Retrieved October 25, 2026, from https://project-osrm.org/docs/v5.24.0/api/

Tatikonda, V. K., & El-Ocla, H. (2017). BLOODR: Blood donor and requester mobile application. *mHealth, 3*, Article 40. https://doi.org/10.21037/mhealth.2017.08.08

World Health Organization. (2026). *Global status report on blood safety and availability 2025*. https://www.who.int/publications/i/item/9789240121546

# ABOUT THE AUTHORS AND AUTHOR CONTRIBUTIONS

**Ömer Yürekli** (2023556089) is an undergraduate student in the Department of Computer Engineering at Çukurova University. Coordinated the project: planned and assigned the tasks of both stages, reviewed and merged the team's pull requests, maintained the Git workflow, and prepared the final report. For the interim stage, set up the monorepo, the shared validation package and the Express application skeleton; wrote the API contract; designed the database schema and migrations; and implemented the registration endpoint, the seed data, the request endpoints and the integration of the matching engine into the request flow (B8, B1, B2, B9, B3, M6, B6, B7), and prepared the end-to-end demonstration and the screenshots (T2). For the final stage, implemented login, JSON Web Tokens and role-based access (B4), the pending status of matches (B15), the admin backend and the admin panel with statistics (B13, F11), the one-command Docker Compose setup (D1), the continuous-integration workflow (C1), the deployment configuration with the e-mail log mode (X3) and the requirement mapping in the README (R1), completed the translation of the donor dashboard, and carried out the final end-to-end check of the system (T3).

**Eda Nur Başbayan** (2023556453) is an undergraduate student in the Department of Computer Engineering at Çukurova University. Responsible for the matching engine and the map components: implemented the blood type compatibility matrix, the Haversine distance calculation, the main matching function and the OSRM road distance integration, and developed the Leaflet-based location picker and the result map (M1, M2, M4, H1, H2, M5). For the final stage, implemented the request service rules: request ownership (B10), the scheduled job that closes expired requests (B17), the requester's request list and status changes (B11) and the privacy rule (B12); and extended the matching engine with the eligibility rules and the weighted score (X2), the matching of new or newly available donors to open requests (M7), the road route of accepted donors on the result map (H5) and the distance experiment comparing straight-line and road distances (M9). Also led the literature review.

**Barış Ay** (2023556459) is an undergraduate student in the Department of Computer Engineering at Çukurova University. Wrote the unit tests of the matching engine, implemented the radius expansion algorithm, and developed the e-mail service with the emergency request template and the automatic notification of matched donors (T1, M3, N1, N3). For the final stage, implemented the donor dashboard endpoints (B5), accepting and declining a request through signed e-mail links and the dashboard endpoint together with the result page (N4+N5), mandatory phone validation for donors (B18), rate limiting (B16), e-mail notifications to the requester (N8), recording of donations (M8), match status badges and automatic refresh on the request page (F14), the accept and decline buttons in the donor dashboard (F9), real SMTP delivery (N2) and the confirmation step for answers given from the e-mail.

**Deniz Sevdi** (2024556451) is an undergraduate student in the Department of Computer Engineering at Çukurova University. Responsible for the frontend: set up the React, Vite, Tailwind CSS, shadcn/ui and React Router project; implemented the API client with Axios and TanStack Query; and developed the donor registration page, the emergency request form and the request detail page with the ranked list of matched donors (F1, F2, F4, F6, F7, H3). For the final stage, developed the login page, the session handling and the protected, role-based pages (F3), the additional registration fields and requester registration (F12, F13), the consent step and privacy notice (F15), the donor dashboard (F5), the "My Requests" page (F10), the refinements of the result map (H4), the mobile-friendly layout and the home page (F8), the Turkish and English interface, fixes found during testing such as the numbered map markers and the required phone field, and the visual redesign of the interface (common colour theme and components).

# APPENDICES

## Appendix A: Source Code

The complete source code is kept in the project's GitHub repository (github.com/OmerYurekli05/blood-donation-matching). The repository is private; access can be granted to the course instructor or any evaluator on request. The listings below show selected functions of the matching engine, the OSRM integration, the request flow, the notification and response services, the privacy rule, the access control, and the eligibility and scoring rules.

!listing[A.1|Compatibility matrix|backend/src/services/matching/compatibility.ts|COMPATIBILITY,getCompatibleDonorTypes]
!listing[A.2|Haversine distance|backend/src/services/matching/haversine.ts|calculateDistance]
!listing[A.3|Radius expansion|backend/src/services/matching/radius.ts|expandRadius]
!listing[A.4|Main matching function|backend/src/services/matching/matcher.ts|findMatches]
!listing[A.5|OSRM road distances|backend/src/services/matching/osrm.ts|getRoadDistances]
!listing[A.6|Request creation with matching, road distance and notification|backend/src/services/requests.ts|createRequest]
!listing[A.7|Automatic notification of matched donors|backend/src/services/notification.ts|notifyMatchedDonors,notifyNewMatch,notifyRequestMatches]
!listing[A.8|Accepting or declining a match|backend/src/services/match-response.ts|respondToMatch]
!listing[A.9|Matches with the privacy rule|backend/src/services/requests.ts|getRequestMatches]
!listing[A.10|Authentication and role checks|backend/src/middleware/auth.ts|requireAuth,requireRole]
!listing[A.11|Eligibility rules|backend/src/services/matching/eligibility.ts|isEligible]
!listing[A.12|Weighted score|backend/src/services/matching/scoring.ts|calculateScore]

## Appendix B: Additional Figures

!fig[Figure B.1. Home page.](sekiller/final/f_home.png)

!fig[Figure B.2. Login page.](sekiller/final/f_login.png)

!fig[Figure B.3. Request summary on the request detail page.](sekiller/final/c_detail_summary.png)

!fig[Figure B.4. Home page on a mobile phone.](sekiller/final/f_mobile_home.png){width=5}

!fig[Figure B.5. Request detail page in English.](sekiller/final/c_detail_en.png)

## Appendix C: Folder Structure

!tree
blood-donation-matching/
├── package.json            npm workspaces root
├── docker-compose.yml      database, API and web interface
├── render.yaml             deployment blueprint
├── docs/                   API contract, task plan, deployment guide
│   └── report/             reports, figures, distance experiment
├── shared/src/             shared Zod schemas, enums, labels, types
├── backend/
│   ├── prisma/             schema.prisma, migrations, seed data
│   ├── src/
│   │   ├── app.ts, server.ts
│   │   ├── config/         environment validation
│   │   ├── middleware/     auth, roles, rate limit, validation, errors
│   │   ├── routes/         health, auth, requests, donors, matches, admin
│   │   ├── services/
│   │   │   ├── matching/   compatibility, eligibility, haversine, radius,
│   │   │   │               scoring, matcher, osrm, rematch
│   │   │   └── *.ts        auth, requests, notification, email,
│   │   │                   requester-notification, match-response,
│   │   │                   rematch, privacy, expiration, donors, admin
│   │   ├── utils/          JWT, signed response tokens, HTTP errors
│   │   └── scripts/        expiry, sample e-mail, distance experiment
│   └── tests/              unit and integration tests
└── frontend/src/
    ├── api/                Axios client, TanStack Query setup
    ├── context/            authentication context
    ├── i18n/               Turkish and English texts
    ├── components/         Layout, NavBar, LocationPicker, ResultMap,
    │                       MatchCard, IncomingRequests, admin/, ui/
    └── pages/              Home, Login, Register, CreateRequest,
                            RequestDetail, MyRequests, DonorDashboard,
                            RespondConfirm, RespondResult, Admin, Privacy
!endtree

%% BEKLEYENLER
<!-- Bu bölüm rapora girmez (docx'te son sayfada sarı olarak görünür, teslimden önce build --teslim ile çıkar). -->

## BEKLEYENLER (1 Aralık 2026: tamamlandı)

Kod 1 Aralık'ta bitti; bütün yer tutucular dolduruldu (testler 485, M9, X2, M7, H5, N8, M8, F14, F9, N2, #127, I18N). Rapora girmeyen tek iş X3'ün canlı yayını: kodu ve rehberi hazır, sunumdan önce yapılacak; 3.9 ve Tablo 5.1 buna göre yazıldı ("live deployment before the final presentation"). Canlı adres eklenirse 3.9'a bir cümle yazılır. Teslim dosyası `python docs/report/_araclar/build_final.py --teslim` ile üretilir (bu liste docx'e girmez).

2 Aralık: #133 arayüz yenilemesi, şekiller yeniden çekildi (#134).
