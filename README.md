# 💰 FamilyVault — Family Self-Help & Savings Group Web Application

A full-stack, secure, role-based web application tailored for a **Family Self-Help & Savings Group (SHG / Chit Fund / Family Savings Circle)**.

---

## 🌟 Key Objectives & Features

### 1. 🔐 Authentication (Strictly Username/Name & Password)
- **Zero Email Requirement**: Log in using **Username** (e.g. `admin`, `sarah`, `david`) or **Full Name** (e.g. `Sarah Miller`).
- **Secure Hashing**: Passwords stored using bcrypt with cryptographic salting.
- **JWT Authorization**: Session management with role enforcement.
- **One-Click Demo Switcher**: Instant login buttons on the login view for rapid testing across Host and Member personas.

### 2. 🛡️ Role-Based Access Control (RBAC)

#### 👑 Host (Admin)
- **Full Group Control**: Full CRUD over family members and transaction logs.
- **Data Entry**: Log deposits, regular monthly savings contributions, and emergency aid withdrawals for any family member.
- **Group Treasury Analytics**: View total family treasury pool, lifetime savings, emergency aid disbursed, and active members.
- **Member Savings Matrix**: Live breakdown of each member's total deposited, total withdrawn, net balance, and 6-month target progress.
- **Audit & Management**: Modify or delete any transaction record or family member with security confirmations.
- **Export**: One-click CSV export of the entire family transaction ledger.

#### 👤 Family Member (User)
- **Personal Dashboard**: View personal total savings, net balance, and individual contribution history.
- **Read-Only Group Metrics**: Total group treasury snapshot and group-wide savings goals for complete family trust and transparency.
- **Privacy Lock**: Members **cannot** edit/delete any records or add members, and personal queries are strictly isolated to their own transaction records.
- **Personal Statement**: One-click download of personal savings statement.

---

## 🗄️ Database & Schema Design (SQLite)

The application uses an embedded **SQLite** database (`server/data/family_savings.db`) with foreign key constraints and automated indexation.

### `users` Table
| Column | Type | Description |
|---|---|---|
| `id` | INTEGER PRIMARY KEY | Auto-incrementing member ID |
| `full_name` | TEXT | Display name (e.g. "Robert Miller", "Sarah Miller") |
| `username` | TEXT UNIQUE | Login username (case-insensitive) |
| `password_hash` | TEXT | Bcrypt password hash |
| `role` | TEXT | `'host'` or `'member'` |
| `relationship` | TEXT | Family relation (e.g. "Patriarch", "Daughter", "Son") |
| `phone` | TEXT | Contact number |
| `monthly_target` | REAL | Monthly savings commitment ($) |
| `joined_date` | TEXT | Date joined (YYYY-MM-DD) |
| `created_at` | TEXT | Timestamp |

### `transactions` Table
| Column | Type | Description |
|---|---|---|
| `id` | INTEGER PRIMARY KEY | Auto-incrementing transaction ID |
| `user_id` | INTEGER | FOREIGN KEY REFERENCES `users(id)` |
| `date` | TEXT | Transaction date (YYYY-MM-DD) |
| `amount` | REAL | Amount in dollars (must be > 0) |
| `type` | TEXT | `'monthly_savings'`, `'deposit'`, `'withdrawal'` |
| `notes` | TEXT | Description / reason (e.g. "Appliance repair aid") |
| `category` | TEXT | Category (e.g. "Monthly Pool", "Emergency Aid") |
| `created_by` | INTEGER | Host user ID who logged the record |
| `created_at` | TEXT | Timestamp |

---

## 👥 Default Demo Credentials

You can log in manually with the following credentials or use the one-click demo badges:

| Role | Name | Username | Password | Relationship |
|---|---|---|---|---|
| 👑 **Host (Admin)** | Robert "Grandpa" Miller | `admin` | `admin123` | Patriarch / Elder |
| 👤 **Member** | Sarah Miller | `sarah` | `member123` | Elder Daughter |
| 👤 **Member** | David Miller | `david` | `member123` | Son |
| 👤 **Member** | Priya Sharma-Miller | `priya` | `member123` | Daughter-in-law |
| 👤 **Member** | Alex Miller | `alex` | `member123` | Grandson (Student) |
| 👤 **Member** | Emily Watson | `emily` | `member123` | Aunt / Sister |

---

## 🚀 Getting Started

### 1. Installation
Install all dependencies for backend and frontend:
```bash
# Install root dependencies
npm install

# Install client dependencies
npm --prefix client install
```

### 2. Seed Database
Populate the database with realistic family members and 6 months of historical transactions:
```bash
npm run seed
```

### 3. Run Automated Tests
Execute the 19 automated integration and RBAC security tests:
```bash
npm test
```

### 4. Build & Launch Server
Build the frontend and launch the application server on port `5000`:
```bash
npm run build
npm start
```
Once launched, open your browser at **`http://localhost:5000`**.

For active client-side development with hot reload:
```bash
# Terminal 1: Backend API
npm run server:dev

# Terminal 2: Vite Dev Server
npm run client:dev
```
Open **`http://localhost:3000`** in your browser.

---

## 📡 REST API Reference

### Authentication
- `POST /api/auth/login` — Login with `{ username, password }`
- `GET /api/auth/me` — Get current logged-in user profile (Requires Token)
- `GET /api/auth/demo-users` — Get demo account list for quick logins

### Members (Host Only for Mutations)
- `GET /api/members` — List all members with calculated balances and targets
- `GET /api/members/:id` — Get member details
- `POST /api/members` — Create new family member (Host only)
- `PUT /api/members/:id` — Update member profile / reset password (Host only)
- `DELETE /api/members/:id` — Delete member and cascade transactions (Host only)

### Transactions
- `GET /api/transactions` — Query transactions (Host sees all, Member sees only their own)
- `POST /api/transactions` — Record new deposit/savings/withdrawal (Host only)
- `PUT /api/transactions/:id` — Update transaction record (Host only)
- `DELETE /api/transactions/:id` — Delete transaction record (Host only)

### Statistics & Analytics
- `GET /api/stats/group-summary` — Family treasury pool, total savings, withdrawals, active count
- `GET /api/stats/monthly-trends` — Monthly historical breakdown of savings vs withdrawals
- `GET /api/stats/my-summary` — Personal metrics for logged-in member
