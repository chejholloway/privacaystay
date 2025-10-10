# Private Vacation Rentals

A modern, invite-only vacation rental marketplace built with Next.js, TypeScript, and Supabase. This platform provides an exclusive community for short and long-term homestays, experiences, and services across various countries and regions.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd private-vacation-rentals
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Open [http://localhost:3000](http://localhost:3000)
   - Use test credentials to explore the app:

### 🔑 Test Credentials

The app includes a **mock authentication system** for immediate testing:

| Role  | Email | Password |
|-------|-------|----------|
| **Admin** | `admin@privatestays.com` | `demo123` |
| **Host** | `host@privatestays.com` | `demo123` |
| **Guest** | `guest@privatestays.com` | `demo123` |

**Invite Codes for Registration:**
- `ADMIN2024` - Creates admin users
- `HOST2024` - Creates host users  
- `DEMO2024` - Creates guest users
- `UNLIMITED` - General access code

## 🏠 Features

### Current Features
- **Invite-Only Access**: Exclusive community with invite code system
- **Property Listings**: Comprehensive property management for hosts
- **Advanced Search**: Location-based property search with filters
- **Booking System**: Complete reservation management with status tracking
- **User Profiles**: Host and guest profile management
- **Messaging System**: Direct communication between hosts and guests
- **Review System**: Bidirectional reviews between hosts and guests
- **Admin Dashboard**: Administrative controls and user management
- **Responsive Design**: Mobile-first, accessible interface
- **Mock Data System**: Works without database setup for development

### Development Mode
The application includes a **fallback authentication system** that works without Supabase:
- Automatic mock data loading
- Full feature testing without database
- Clean console output (no connection errors)
- Seamless transition to production database

## 🚀 Tech Stack

### Frontend
- **Next.js 14.2.0** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **Radix UI** - Accessible component primitives
- **Lucide React** - Beautiful icons
- **React Hook Form** - Form handling with validation
- **Zod** - Schema validation

### Backend & Database
- **Supabase** - Backend-as-a-Service with PostgreSQL
- **Row Level Security** - Database-level security policies
- **Real-time Subscriptions** - Live data updates
- **Authentication** - Built-in auth with social providers

### Development Tools
- **ESLint** - Code linting
- **TypeScript Compiler** - Type checking
- **Mock Authentication** - Development-friendly auth system

## 🗄️ Database Setup (Optional)

The app works immediately with mock data, but for production setup:

### Prerequisites
- Supabase account
- Docker (for local Supabase)

### Production Database Setup

1. **Environment Configuration**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Configure your environment variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

2. **Database Setup**
   ```bash
   # Initialize Supabase
   npx supabase init
   
   # Start local Supabase (optional)
   npx supabase start
   
   # Run migrations
   npx supabase db push
   ```

3. **Create Demo Data**
   ```bash
   # Run demo setup scripts
   npm run db:setup-codes
   npm run db:setup-admin
   ```

## 🏗️ Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── admin/             # Admin dashboard
│   ├── bookings/          # Booking management
│   ├── host/              # Host-specific pages
│   ├── login/             # Authentication
│   ├── messages/          # Messaging system
│   ├── profile/           # User profiles
│   ├── properties/        # Property listings
│   └── signup/            # User registration
├── components/            # Reusable React components
│   ├── ui/               # Base UI components (Radix UI)
│   ├── booking-modal.tsx # Booking interface
│   ├── navbar.tsx        # Navigation component
│   ├── property-card.tsx # Property display card
│   └── protected-route.tsx # Route protection
├── contexts/             # React Context providers
│   └── auth-context.tsx  # Authentication context
├── hooks/                # Custom React hooks
│   └── use-toast.ts      # Toast notifications
├── lib/                  # Utility libraries
│   ├── auth.ts           # Authentication utilities
│   ├── supabase.ts       # Supabase client
│   └── utils.ts          # General utilities
├── supabase/             # Database migrations
│   └── migrations/       # SQL migration files
├── types/                # TypeScript type definitions
│   ├── database.ts       # Database types
│   └── index.ts          # Application types
└── .kiro/                # Kiro AI specifications
    └── specs/            # Feature specifications
```

## 🗄️ Database Schema

### Core Tables
- **profiles** - User profiles and authentication
- **properties** - Property listings and details
- **bookings** - Reservation management
- **reviews** - Host and guest reviews
- **messages** - Communication system
- **invite_codes** - Invite-only access control

### Key Features
- Row Level Security (RLS) policies
- Geospatial indexing for location-based search
- Full-text search capabilities
- Real-time subscriptions for live updates

## 🔐 Authentication & Security

### Authentication Flow
1. **Invite Code Validation** - Users must have valid invite code
2. **Email Verification** - Secure email-based registration
3. **Profile Creation** - Complete user profile setup
4. **Role Assignment** - Host/Guest role management

### Security Features
- Row Level Security (RLS) on all tables
- JWT-based authentication
- Secure API endpoints
- Input validation and sanitization
- CSRF protection

## 🎨 UI/UX Design

### Design System
- **Consistent Typography** - Inter font family
- **Color Palette** - Slate-based neutral colors
- **Component Library** - Radix UI primitives
- **Responsive Design** - Mobile-first approach
- **Accessibility** - WCAG 2.1 AA compliance

### Key Components
- Property cards with image galleries
- Interactive booking modals
- Advanced search filters
- Real-time messaging interface
- Responsive navigation

## 🧪 Testing & Development

### Available Scripts
```bash
# Start development server
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Build verification
npm run build

# Start production server
npm start

# Supabase commands (when using database)
npm run supabase:start    # Start local Supabase
npm run supabase:stop     # Stop local Supabase
npm run supabase:status   # Check Supabase status
```

### Development Features
- **Hot reload** with Next.js development server
- **Mock authentication** for immediate testing
- **Sample data** included (3 properties, reviews, users)
- **Error-free console** in development mode
- **TypeScript** for type safety

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Setup
- Configure production environment variables
- Set up Supabase production database
- Configure domain and SSL certificates
- Set up monitoring and analytics

### Recommended Platforms
- **Vercel** - Optimized for Next.js
- **Netlify** - JAMstack deployment
- **Railway** - Full-stack deployment
- **Supabase** - Database and backend services

## 📊 Performance

### Optimization Features
- Image optimization with Next.js Image component
- Code splitting and lazy loading
- Database query optimization
- Caching strategies for search results
- Progressive Web App (PWA) capabilities

### Monitoring
- Real-time error tracking
- Performance monitoring
- User analytics
- Database performance metrics

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Code Standards
- Follow TypeScript best practices
- Use Prettier with Airbnb configuration
- Write comprehensive tests
- Document complex logic
- Follow semantic commit messages

## 📝 API Documentation

### Core Endpoints
- `GET /api/properties` - Property listings with filters
- `POST /api/bookings` - Create new booking
- `GET /api/messages` - User conversations
- `POST /api/reviews` - Submit property review
- `GET /api/admin/users` - Admin user management

### Authentication
All API endpoints require valid JWT token in Authorization header:
```
Authorization: Bearer <jwt_token>
```

## 🎯 Key Features Showcase

### What You Can Test Immediately
1. **Browse Properties** - View 3 sample vacation rentals
2. **Property Details** - Click any property to see full details, photos, amenities
3. **User Roles** - Test different user types (Admin, Host, Guest)
4. **Search & Filter** - Search by location, filter by price, guests, bedrooms
5. **Booking Flow** - Initiate bookings (mock data)
6. **Admin Dashboard** - Access admin features with admin account
7. **Host Management** - Create and manage properties as a host
8. **Responsive Design** - Test on mobile, tablet, desktop

### Sample Properties Included
- **Luxury Beach House** (Malibu, CA) - $450/night
- **Mountain Cabin Retreat** (Aspen, CO) - $320/night  
- **Downtown Penthouse** (New York, NY) - $650/night

## 🔧 Configuration

### Environment Variables (Optional)
For production database setup:
```env
# Supabase Configuration (Optional - app works without these)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### Development vs Production
- **Development**: Uses mock data, no database required
- **Production**: Connects to Supabase for real data
- **Automatic Detection**: App detects environment and switches accordingly

## 📞 Support

### Documentation
- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Radix UI Documentation](https://www.radix-ui.com/docs)

### Community
- GitHub Issues for bug reports
- Discussions for feature requests
- Discord community for real-time help

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- Supabase for the backend infrastructure
- Radix UI for accessible components
- Tailwind CSS for the utility-first approach
- The open-source community for inspiration

---

**Built with ❤️ for the vacation rental community**