# Private Vacation Rentals

A modern, invite-only vacation rental marketplace built with Next.js, TypeScript, and Supabase. This platform provides an exclusive community for short and long-term homestays, experiences, and services across various countries and regions.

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

### Upcoming Features
- **Advanced Search & Filtering**: Map-based search, saved searches, personalized recommendations
- **Payment Processing**: Secure payment handling with Stripe integration
- **Enhanced Messaging**: Real-time chat with file sharing and translation
- **Mobile Applications**: Native iOS and Android apps
- **Multi-language Support**: Internationalization and localization
- **Dynamic Pricing**: AI-powered pricing optimization

## 🚀 Tech Stack

### Frontend
- **Next.js 13.5.1** - React framework with App Router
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
- **Prettier** - Code formatting (Airbnb config)
- **TypeScript Compiler** - Type checking

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd private-vacation-rentals
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp .env.example .env.local
   ```
   
   Configure your environment variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

4. **Database Setup**
   ```bash
   # Run Supabase migrations
   npx supabase db push
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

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

## 🧪 Testing

### Testing Strategy
```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build verification
npm run build
```

### Test Coverage
- Component unit tests
- API endpoint testing
- Database query validation
- Authentication flow testing
- End-to-end user journeys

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

## 🔧 Configuration

### Environment Variables
```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Application Configuration
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_APP_NAME="Private Vacation Rentals"

# Feature Flags
NEXT_PUBLIC_ENABLE_ANALYTICS=true
NEXT_PUBLIC_ENABLE_CHAT=true
```

### Feature Flags
- Analytics tracking
- Real-time chat
- Advanced search features
- Payment processing
- Multi-language support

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