# 🚀 HabitPilot AI
### Your Personal AI Habit & Lifestyle Coach

HabitPilot AI is a web-based habit management application designed to help individuals build positive habits, maintain consistency, track daily activities and achieve their personal lifestyle goals.

The application provides a centralized platform for managing daily habits, monitoring progress, setting reminders and maintaining personal development records.

**Project Status:** Core full-stack application implemented and deployed. Gemini AI integration is planned for the next development phase.

🌐 **Live Application:** https://fit-tracker-app-omega.vercel.app

---

## 📌 1. Project Overview

Building and maintaining positive habits is challenging without proper tracking, consistency and motivation.

HabitPilot AI aims to address this problem by providing a simple and user-friendly platform where users can:

- Create and manage personal habits.
- Track daily activities and completion.
- Monitor habit streaks and progress.
- Set personal reminders.
- Maintain profile and progress information.
- Access personal data across devices through cloud storage.

The long-term vision is to transform HabitPilot AI into an intelligent personal habit and lifestyle coaching platform using generative AI.

---

## 🎯 2. Project Objectives

- Encourage consistency in daily routines.
- Help users develop positive lifestyle habits.
- Provide an organized habit management experience.
- Track personal progress over time.
- Maintain user data securely through cloud integration.
- Introduce AI-powered personalized coaching in future development.

---

## ✨ 3. Key Features

### 🔐 User Authentication
- Email and password authentication.
- Secure login using Supabase Auth.
- Forgot password functionality.
- Persistent user sessions.
- Individual user accounts.

### 📋 Habit Management
- Create new personal habits.
- Track daily habit completion.
- Monitor habit streaks.
- Delete unwanted habits.
- Maintain habit records in cloud storage.

### 📊 Personal Dashboard
- Personalized user dashboard.
- Daily habit overview.
- Habit completion tracking.
- Water and gym reminders.
- Personal activity monitoring.

### 📈 Progress Tracking
- Monitor habit completion.
- View progress statistics.
- Upload personal progress photos.
- Maintain progress records.

### 👤 Profile Management
- Update personal information.
- Manage fitness and lifestyle goals.
- Upload and manage profile photos.
- Configure personal reminder preferences.

### ☁️ Cloud Integration
- Supabase PostgreSQL database.
- Cloud-based profile and habit storage.
- Private photo storage.
- User-specific data access.
- Row Level Security (RLS).

---

## 🛠️ 4. Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| TypeScript | Type-safe development |
| Vite | Development server and build tool |
| Tailwind CSS | UI styling |
| Supabase | Backend services |
| Supabase Auth | User authentication |
| PostgreSQL | Database management |
| Supabase Storage | Image storage |
| Git | Version control |
| GitHub | Source code management |
| Vercel | Application deployment |

---

## 🏗️ 5. Application Architecture

HabitPilot AI follows a frontend and backend service architecture.

**Frontend:**
- React.js
- TypeScript
- Tailwind CSS
- Vite

**Backend Services:**
- Supabase Authentication
- Supabase PostgreSQL Database
- Supabase Storage
- Row Level Security

**Deployment:**
- GitHub for source code management.
- Vercel for production hosting.

### Application Workflow

1. Users authenticate through Supabase Auth.
2. Authenticated users access their personal dashboard.
3. Habit information is stored in PostgreSQL.
4. Supabase RLS policies restrict access to user-specific records.
5. Profile and progress photos are uploaded to private Supabase Storage.
6. Users can access their saved information across devices.

---

## 🗄️ 6. Database Structure

The application uses Supabase PostgreSQL with the following primary tables:

| Table | Description |
|---|---|
| `profiles` | Stores user profile information |
| `habits` | Stores personal habits and completion records |
| `reminders` | Stores water and gym reminder preferences |
| `progress_photos` | Stores progress photo references |

### Database Security

- Row Level Security enabled on application tables.
- User-specific access policies.
- Authenticated access restrictions.
- Private photo storage bucket.
- Storage policies based on authenticated user IDs.

---

## 🤖 7. Gemini AI Integration: Development Decision & Future Roadmap

One of the original objectives of HabitPilot AI was to introduce an intelligent personal habit coach powered by Google's Gemini AI.

However, during development, I decided to prioritize building a reliable full-stack application before integrating generative AI capabilities.

There were three important considerations behind this decision.

### 1. Technical Understanding and Integration Challenges

Integrating Gemini AI involves more than connecting an API. It requires understanding API communication, prompt engineering, response handling, backend architecture and secure API key management.

As part of my learning process, I wanted to develop a stronger understanding of these concepts before introducing AI functionality into the application.

### 2. API Usage and Cost Considerations

External AI services introduce considerations such as API usage limits, rate limits and potential costs.

I wanted to evaluate a suitable integration strategy and understand how to manage API consumption without making the application's core functionality unnecessarily dependent on an external service.

### 3. Establishing a Reliable Full-Stack Foundation

I prioritized completing the essential application components first, including:

- User authentication.
- Cloud database integration.
- Habit management.
- Progress tracking.
- Reminder management.
- Secure user-specific data access.
- Production deployment.

Establishing a reliable foundation was an important step before introducing additional AI-driven functionality.

### Planned Gemini AI Features

The next development phase will focus on integrating Gemini AI to introduce:

**1. AI Personal Habit Coach**

Provides personalized habit-building guidance based on user goals and preferences.

**2. AI Daily Planner**

Generates suggested daily routines based on personal goals and existing habits.

**3. AI Progress Analysis**

Analyzes habit completion patterns and identifies areas where users can improve consistency.

**4. Smart Habit Recommendations**

Suggests improvements based on user activity, progress and missed habits.

**5. AI Chat Assistant**

Provides an interactive conversational experience for habit-building, productivity and lifestyle guidance.

### Long-Term Vision

The goal is to evolve HabitPilot AI from a conventional habit-tracking application into a personalized AI-powered habit and lifestyle coaching platform.

*Note: Gemini AI integration and the AI-powered features listed above are planned enhancements. They are not currently implemented in the live application.*

---

## 💻 8. Installation and Setup

Follow these steps to run HabitPilot AI locally.

### Prerequisites

- Node.js
- npm
- Git
- Supabase account

### Step 1: Clone the Repository

```bash
git clone https://github.com/yashwanth4405/fit-tracker-app-.git
```

### Step 2: Navigate to the Project Directory

```bash
cd fit-tracker-app-
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env.local` file in the root directory.

Add the following configuration:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the example values with your own Supabase project URL and publishable key.

### Step 5: Start the Development Server

```bash
npm run dev
```

### Step 6: Build the Application

```bash
npm run build
```

---

## 🔒 9. Security Considerations

Security is an important part of HabitPilot AI.

The application uses:

- Supabase authentication.
- PostgreSQL Row Level Security.
- User-specific database access policies.
- Private Supabase Storage.
- Environment variables for frontend configuration.

**Important:** Never expose Supabase service-role keys, secret keys or database passwords in frontend code or public repositories.

---

## 🚀 10. Deployment

The application is deployed using Vercel.

The deployment workflow:

1. Source code maintained in GitHub.
2. GitHub repository connected to Vercel.
3. Supabase environment variables configured in Vercel.
4. Production build generated automatically.
5. Application deployed to the production environment.

**Live Application:** https://fit-tracker-app-omega.vercel.app

---

## 🔮 11. Future Enhancements

Planned improvements include:

- Gemini AI-powered personal habit coach.
- AI-based daily routine generation.
- Intelligent progress analysis.
- Personalized habit recommendations.
- Interactive AI chatbot.
- Advanced habit analytics.
- Improved notification and reminder system.
- Additional personalization features.

---

## 🎓 12. Learning Outcomes

Through the development of HabitPilot AI, I gained practical experience in:

- Building frontend applications using React and TypeScript.
- Developing reusable UI components.
- Managing application state.
- Integrating Supabase authentication.
- Working with PostgreSQL databases.
- Implementing Row Level Security.
- Integrating cloud storage.
- Managing environment variables.
- Using Git and GitHub.
- Deploying applications using Vercel.
- Understanding the architecture required for future AI integration.

---

## 👨‍💻 13. Developer

**Yashwanth S**

Project Name: HabitPilot AI  
Project Category: Full-Stack Web Application  
Project Focus: Habit Management, Productivity and AI-Based Lifestyle Coaching

---

## 📄 14. License

This project was developed as a hackathon and learning project.

---

### ⭐ Acknowledgement

HabitPilot AI represents my effort to combine full-stack web development, cloud technologies and the future possibilities of generative AI into a practical personal productivity application.