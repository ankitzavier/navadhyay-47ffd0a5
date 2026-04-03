

# Smart Library Management SaaS — Admin Panel MVP

## Design System
- **Colors**: Deep navy blue (#1a2332) primary, white backgrounds, soft blue-gray accents
- **Style**: Clean, minimal, card-based UI with rounded corners and subtle shadows
- **Typography**: Inter font, clear hierarchy
- **Mobile-first**: Optimized for 360-400px width, responsive up to desktop

## Backend (Supabase via Lovable Cloud)
- **Auth**: Phone OTP login/registration for admins
- **Database Tables**: libraries, users (members), attendance_logs, seats, billing_records
- **RLS**: Admin can only access their own library's data

## Screens & Features

### 1. Auth Flow
- Phone number input → OTP verification
- New admins redirected to onboarding

### 2. Onboarding (Library Setup)
- Multi-step form: Library name, address, seat count, pricing model (hourly/monthly), operating hours
- Image upload (1-3 photos via Supabase Storage)
- Optional discount/offer setup

### 3. Home Dashboard
- Stats cards: Active users, available/occupied seats, today's revenue
- Peak time insights (simple bar chart)
- Quick action buttons: Add User, Scan Entry, Scan Exit

### 4. User Management
- List view with search/filter
- Add/Edit/Delete members
- Each user: unique ID, auto-generated QR code, name, phone, subscription type
- QR code generation using client-side library

### 5. QR Attendance System
- Camera-based QR scanner (html5-qrcode library)
- Scan → auto-detect entry or exit
- Calculate duration, store timestamped logs
- Attendance history per user

### 6. Seat Management
- Visual grid showing total vs occupied seats
- Assign seat on entry, auto-free on exit
- Real-time status indicators

### 7. Billing (Basic)
- Track usage time per user
- Calculate charges based on pricing model
- Monthly subscription tracking
- Pending payments list with status

### 8. Analytics
- Daily user count trend
- Revenue summary (daily/weekly/monthly)
- Peak usage hours chart
- Built with Recharts library

### 9. Navigation
- Bottom tab bar (Dashboard, Users, Scanner, Billing, More)
- Max 2 taps to any main action

